import { create } from 'zustand';
import {
  DraftWorkout,
  ExerciseEntry,
  Intensity,
  WorkoutLog,
} from '../types/workout';
import { logWorkout as saveLog, updateWorkoutLog, getLogsForHeatmap } from '../services/workoutService';
import { updateStreakAfterLog, updateWeeklyMinutes } from '../services/userService';
import { getLatestBodyMetric } from '../services/bodyService';
import { computeNewPRs, PersonalRecord } from '../services/prService';
import { todayString, yesterdayString } from '../lib/date';
import { aggregateExercises } from '../lib/dayTimeline';
import { exerciseMinutes } from '../lib/energy';
import { loadPersistedDraft, savePersistedDraft } from '../lib/draftPersistence';
import { applyProgress } from '../lib/guidedSession';
import { copyEntryForRepeat } from '../lib/previousPerformance';

interface WorkoutStore {
  draft: DraftWorkout;
  isLogging: boolean;
  // Non-null while editing an already-saved log (LogDetailPage → "Sửa") —
  // logWorkout() branches to update that doc in place instead of creating a
  // new one. Null means "logging a brand-new workout", the default flow.
  editingLogId: string | null;
  // True only right after an unfinished draft was restored from a previous
  // browser session (see draftPersistence.ts) — lets the UI tell the user
  // why exercises already appear before they've added anything themselves.
  draftResumed: boolean;

  yesterdayLog: WorkoutLog | null;
  todayLog: WorkoutLog | null;
  recentLogs: WorkoutLog[];
  newPRs: PersonalRecord[];

  startDraft: () => void;
  addExercise: (exercise: ExerciseEntry) => void;
  removeExercise: (presetId: string) => void;
  updateExercise: (presetId: string, updates: Partial<ExerciseEntry>) => void;
  replaceExercise: (oldPresetId: string, entry: ExerciseEntry) => void;
  setDraftFromLog: (log: WorkoutLog) => void;
  // Replaces the draft with a generated session ("Buổi tạ đơn gợi ý hôm nay").
  setDraftFromExercises: (exercises: ExerciseEntry[]) => void;
  startEditLog: (log: WorkoutLog) => void;
  cancelEdit: () => void;
  // Guided session: finished sets of one exercise (0 clears it).
  setDoneSets: (presetId: string, count: number) => void;
  // Keeps only what was actually done, ready for the summary modal.
  finishGuidedSession: () => void;
  setIntensity: (intensity: Intensity) => void;
  setNotes: (notes: string) => void;
  setLocation: (location: string) => void;
  setStartedAt: (date: Date) => void;
  resetDraft: () => void;
  dismissDraftResumed: () => void;

  logWorkout: (uid: string) => Promise<void>;
  clearNewPRs: () => void;
  repeatYesterday: (uid: string) => Promise<void>;
  loadYesterdayLog: (uid: string) => Promise<void>;
  loadTodayLog: (uid: string) => Promise<void>;
  loadRecentLogs: (uid: string) => Promise<void>;
}

const emptyDraft = (): DraftWorkout => ({
  exercises: [],
  startedAt: null,
  intensity: 'moderate',
  notes: '',
  location: '',
});

function withoutKey(map: Record<string, number> | undefined, key: string): Record<string, number> | undefined {
  if (!map || !(key in map)) return map;
  const next = { ...map };
  delete next[key];
  return next;
}

// Merge exercises from multiple logs (deduplicated by presetId, keep most recent)
function mergeExercises(logs: WorkoutLog[]): WorkoutLog['exercises'] {
  const merged: WorkoutLog['exercises'] = [];
  const seen = new Set<string>();
  logs.forEach((log) => {
    log.exercises.forEach((e) => {
      if (!seen.has(e.presetId)) {
        seen.add(e.presetId);
        merged.push(e);
      }
    });
  });
  return merged;
}

const initialPersistedDraft = loadPersistedDraft();

export const useWorkoutStore = create<WorkoutStore>((set, get) => ({
  draft: initialPersistedDraft ?? emptyDraft(),
  isLogging: false,
  editingLogId: null,
  draftResumed: initialPersistedDraft !== null,
  yesterdayLog: null,
  todayLog: null,
  recentLogs: [],
  newPRs: [],

  startDraft: () =>
    set((s) => ({
      draft: {
        ...s.draft,
        startedAt: s.draft.startedAt ?? new Date(),
      },
    })),

  addExercise: (exercise) =>
    set((s) => {
      if (s.draft.exercises.find((e) => e.presetId === exercise.presetId)) return s;
      return {
        draft: { ...s.draft, exercises: [...s.draft.exercises, exercise] },
      };
    }),

  removeExercise: (presetId) =>
    set((s) => ({
      draft: {
        ...s.draft,
        doneSets: withoutKey(s.draft.doneSets, presetId),
        exercises: s.draft.exercises.filter((e) => e.presetId !== presetId),
      },
    })),

  updateExercise: (presetId, updates) =>
    set((s) => ({
      draft: {
        ...s.draft,
        exercises: s.draft.exercises.map((e) =>
          e.presetId === presetId ? { ...e, ...updates } : e
        ),
      },
    })),

  // "Thay bài" (lib/exerciseSwap.ts): swaps one draft entry for another IN
  // PLACE so the session order is kept. No-op when the old entry is gone or
  // the new presetId is already elsewhere in the draft — presetId is the
  // entry key everywhere (update/remove/React keys), so a duplicate would
  // make two rows edit each other.
  replaceExercise: (oldPresetId, entry) =>
    set((s) => {
      const idx = s.draft.exercises.findIndex((e) => e.presetId === oldPresetId);
      if (idx === -1) return s;
      if (entry.presetId !== oldPresetId && s.draft.exercises.some((e) => e.presetId === entry.presetId)) return s;
      const exercises = s.draft.exercises.slice();
      exercises[idx] = entry;
      const doneSets = entry.presetId === oldPresetId ? s.draft.doneSets : withoutKey(s.draft.doneSets, oldPresetId);
      return { draft: { ...s.draft, exercises, doneSets } };
    }),

  setDraftFromLog: (log) =>
    set({
      draft: {
        exercises: log.exercises.map(copyEntryForRepeat),
        startedAt: new Date(),
        intensity: log.intensity,
        notes: '',
        location: '',
      },
      // This replaces the draft outright (e.g. "Tập lại") — not the same
      // draft the resumed-session banner was describing, so it must not
      // keep claiming this fresh one was "restored from last time".
      draftResumed: false,
      // Must also leave edit mode: if the user walked away from "Sửa" and
      // then hit "Tập lại", a stale id would make the save overwrite the
      // old log instead of creating a new one.
      editingLogId: null,
    }),

  setDraftFromExercises: (exercises) =>
    set((s) => ({
      draft: {
        exercises: exercises.map((e) => ({ ...e })),
        startedAt: new Date(),
        intensity: s.draft.intensity || 'moderate',
        notes: '',
        location: '',
      },
      // A brand-new session — never let it overwrite a log being edited.
      editingLogId: null,
      draftResumed: false,
    })),

  // Unlike setDraftFromLog (used for "repeat this workout" — a fresh session
  // starting now), this preserves the original date/time/notes/location so
  // the summary modal shows the actual thing being corrected.
  startEditLog: (log) =>
    set({
      editingLogId: log.id,
      draft: {
        exercises: log.exercises.map((e) => ({ ...e })),
        startedAt: log.startedAt ? log.startedAt.toDate() : new Date(`${log.date}T00:00:00`),
        intensity: log.intensity,
        notes: log.notes || '',
        location: log.location || '',
      },
      draftResumed: false,
    }),

  cancelEdit: () => set({ editingLogId: null, draft: emptyDraft(), draftResumed: false }),

  setDoneSets: (presetId, count) =>
    set((s) => ({
      draft: {
        ...s.draft,
        doneSets: count > 0 ? { ...s.draft.doneSets, [presetId]: count } : withoutKey(s.draft.doneSets, presetId),
      },
    })),

  finishGuidedSession: () =>
    set((s) => ({ draft: { ...s.draft, exercises: applyProgress(s.draft.exercises, s.draft.doneSets) } })),

  setIntensity: (intensity) =>
    set((s) => ({ draft: { ...s.draft, intensity } })),

  setNotes: (notes) =>
    set((s) => ({ draft: { ...s.draft, notes } })),

  setLocation: (location) =>
    set((s) => ({ draft: { ...s.draft, location } })),

  setStartedAt: (date) =>
    set((s) => ({ draft: { ...s.draft, startedAt: date } })),

  resetDraft: () => set({ draft: emptyDraft(), draftResumed: false, editingLogId: null }),

  dismissDraftResumed: () => set({ draftResumed: false }),

  logWorkout: async (uid) => {
    const { draft, editingLogId } = get();
    set({ isLogging: true });
    try {
      // Latest recorded bodyweight drives the MET-based calorie estimate;
      // a missing body-metric record just falls back to DEFAULT_WEIGHT_KG
      // (see lib/energy.ts).
      const latestMetric = await getLatestBodyMetric(uid).catch(() => null);

      if (editingLogId) {
        // Editing an already-saved log: overwrite it in place. Skips PR /
        // streak / weekly-minutes bookkeeping — those already ran once when
        // the log was first created, and re-running them here (against a
        // possibly-changed set of exercises) risks awarding or revoking a PR
        // for a session the user isn't actively completing right now.
        await updateWorkoutLog(editingLogId, draft, latestMetric?.weight);
        set({ draft: emptyDraft(), isLogging: false, editingLogId: null, draftResumed: false });
        await get().loadRecentLogs(uid);
        return;
      }

      // PR baseline must come from logs saved BEFORE this one — fetch it
      // ahead of the write so the just-saved entries aren't counted against
      // themselves. '2000-01-01' matches the full-history fetch StatsPage
      // uses for the same computePRs() call.
      const existingLogs = await getLogsForHeatmap(uid, '2000-01-01');
      const savedLog = await saveLog(uid, draft, latestMetric?.weight);
      const newPRs = computeNewPRs(existingLogs, savedLog);
      await updateStreakAfterLog(uid);
      await updateWeeklyMinutes(uid, draft.exercises.reduce((sum, e) => sum + exerciseMinutes(e), 0));
      set({ draft: emptyDraft(), isLogging: false, draftResumed: false, newPRs });
      await get().loadRecentLogs(uid);
    } catch (err) {
      set({ isLogging: false });
      throw err;
    }
  },

  clearNewPRs: () => set({ newPRs: [] }),

  repeatYesterday: async (uid) => {
    const { yesterdayLog } = get();
    if (!yesterdayLog) return;
    set({
      draft: {
        exercises: yesterdayLog.exercises.map(copyEntryForRepeat),
        startedAt: new Date(),
        intensity: yesterdayLog.intensity,
        notes: '',
        location: '',
      },
      draftResumed: false,
      editingLogId: null,
    });
  },

  // Fetches recent logs and derives todayLog + yesterdayLog from the same dataset.
  // Uses a date-range fetch (last 35 days) rather than a fixed doc count — a
  // count-based cap silently undercounts "days trained this week/month" for
  // users who log more than once a day, since older days get pushed out of
  // the window before the month/week does.
  loadRecentLogs: async (uid) => {
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - 35);
    const cutoffStr = `${cutoff.getFullYear()}-${String(cutoff.getMonth() + 1).padStart(2, '0')}-${String(cutoff.getDate()).padStart(2, '0')}`;
    const logs = await getLogsForHeatmap(uid, cutoffStr);
    const today = todayString();
    const yesterday = yesterdayString();

    const todayLogs = logs.filter((l) => l.date === today);
    const todayLog = todayLogs.length
      ? { ...todayLogs[0], exercises: aggregateExercises(todayLogs) }
      : null;

    const yesterdayLogs = logs.filter((l) => l.date === yesterday);
    let yesterdayLog: WorkoutLog | null = null;
    if (yesterdayLogs.length === 1) {
      yesterdayLog = yesterdayLogs[0];
    } else if (yesterdayLogs.length > 1) {
      yesterdayLog = { ...yesterdayLogs[0], exercises: mergeExercises(yesterdayLogs) };
    }

    set({ recentLogs: logs, todayLog, yesterdayLog });
  },

  loadYesterdayLog: async (uid) => { await get().loadRecentLogs(uid); },
  loadTodayLog: async (uid) => { await get().loadRecentLogs(uid); },
}));

// Mirror `draft` into localStorage on every change so an in-progress workout
// (exercises added but not yet saved) survives an accidental tab close or
// refresh instead of silently vanishing — the store has no persist
// middleware, this is the entire persistence path. Runs off a plain
// subscribe rather than folding into every setter above so no individual
// action can forget to persist.
//
// Edits of an already-saved log are NOT mirrored: only the draft is persisted
// (not editingLogId), so a reload mid-edit would bring the old session back as
// a brand-new unsaved one, and saving it would duplicate the workout.
useWorkoutStore.subscribe((state, prevState) => {
  if (state.editingLogId) return;
  if (state.draft !== prevState.draft) savePersistedDraft(state.draft);
});
