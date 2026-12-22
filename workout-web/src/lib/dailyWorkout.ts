import { ExerciseEntry, WorkoutLog, WorkoutPreset } from '../types/workout';
import { MUSCLE_GROUP_LABELS, SYSTEM_PRESETS } from '../constants/exercises';
import { buildMuscleRecovery, MuscleRecoveryRow } from './muscleRecovery';
import { daysBetween } from './date';
import { exerciseMinutes } from './energy';

// "Buổi tạ đơn gợi ý hôm nay" (v2.39.0) — a Fitbod-style auto-generated
// home dumbbell session: pick the muscle groups that are recovered (2+ days
// since last trained, or never trained), then fill a short session with
// dumbbell exercises for those groups. Deterministic for a given
// (today, seed) pair so the card doesn't reshuffle on every re-render;
// "Đổi bài khác" just bumps the seed.
//
// Same in-app heuristic spirit as muscleRecovery.ts — not a clinical
// prescription, just a sensible "what to do today with one pair of
// dumbbells" starting point the user can edit before saving.

// Groups a dumbbell session can target. 'fullBody' is not a focus on its own
// (it's the fallback bucket) — full-body moves are used as a finisher instead.
const TARGET_GROUPS = ['chest', 'back', 'shoulders', 'arms', 'legs', 'core'] as const;
const MAX_FOCUS_GROUPS = 3;
const DEFAULT_EXERCISE_COUNT = 5;
// An exercise done this recently is skipped when an alternative exists, so
// consecutive suggested sessions rotate through the dumbbell library.
const VARIETY_WINDOW_DAYS = 3;

export const DUMBBELL_PRESETS: WorkoutPreset[] = SYSTEM_PRESETS.filter((p) => p.category === 'dumbbell');

export interface DailyWorkoutExercise {
  preset: WorkoutPreset;
  entry: ExerciseEntry;
  // True when values came from the user's own last session of this exercise
  // (vs. the preset defaults) — shown as "theo lần trước" in the UI.
  fromHistory: boolean;
}

export interface DailyWorkoutPlan {
  kind: 'dumbbell' | 'rest';
  focusGroups: string[];
  focusLabels: string[];
  exercises: DailyWorkoutExercise[];
  estimatedMinutes: number;
  reason: string;
}

// Small deterministic PRNG (mulberry32) seeded from a string hash, so the
// same day + seed always yields the same session.
function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: T[], rand: () => number): T[] {
  const out = [...items];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

// Latest entry (by log date) for each presetId — order-independent, so it
// works whatever order the caller's log window is sorted in.
function lastEntries(logs: WorkoutLog[]): Map<string, { entry: ExerciseEntry; date: string }> {
  const map = new Map<string, { entry: ExerciseEntry; date: string }>();
  for (const log of logs) {
    if (!log?.date || log.deleted) continue;
    for (const ex of log.exercises || []) {
      if (!ex?.presetId) continue;
      const prev = map.get(ex.presetId);
      if (!prev || log.date > prev.date) map.set(ex.presetId, { entry: ex, date: log.date });
    }
  }
  return map;
}

function groupPriority(row: MuscleRecoveryRow): number {
  // Never trained (in the window) first, then the longest-rested groups.
  if (row.status === 'no_data') return Number.MAX_SAFE_INTEGER;
  return row.daysSince ?? 0;
}

function buildEntry(
  preset: WorkoutPreset,
  last: ExerciseEntry | undefined
): { entry: ExerciseEntry; fromHistory: boolean } {
  const sets = preset.defaultSets || 3;
  const fromHistory = !!last && last.unit === preset.unit;
  const entry: ExerciseEntry = {
    presetId: preset.id,
    name: preset.nameVi,
    category: preset.category,
    unit: preset.unit,
    sets,
  };
  if (preset.unit === 'reps') {
    entry.reps = fromHistory && last?.reps ? last.reps : preset.defaultValue;
  } else {
    const fallback = preset.unit === 'minutes' ? preset.defaultValue * 60 : preset.defaultValue;
    entry.durationSeconds = fromHistory && last?.durationSeconds ? last.durationSeconds : fallback;
  }
  // Any unit: timed carries (farmer's / suitcase) are loaded too.
  if (fromHistory && last?.weight) entry.weight = last.weight;
  return { entry, fromHistory };
}

export interface DailyWorkoutOptions {
  seed?: number;
  count?: number;
}

export function buildDailyDumbbellWorkout(
  logs: WorkoutLog[],
  todayStr: string,
  options: DailyWorkoutOptions = {}
): DailyWorkoutPlan {
  const seed = options.seed ?? 0;
  const count = Math.max(1, options.count ?? DEFAULT_EXERCISE_COUNT);
  const rand = mulberry32(hashString(`${todayStr}#${seed}`));
  const activeLogs = (logs || []).filter((l) => l && !l.deleted);

  const recovery = buildMuscleRecovery(activeLogs, todayStr);
  const readyRows = recovery
    .filter((r) => (TARGET_GROUPS as readonly string[]).includes(r.group))
    .filter((r) => r.status === 'ready' || r.status === 'no_data')
    .sort((a, b) => {
      const diff = groupPriority(b) - groupPriority(a);
      if (diff !== 0) return diff;
      return TARGET_GROUPS.indexOf(a.group as typeof TARGET_GROUPS[number])
        - TARGET_GROUPS.indexOf(b.group as typeof TARGET_GROUPS[number]);
    });

  if (readyRows.length === 0) {
    return {
      kind: 'rest',
      focusGroups: [],
      focusLabels: [],
      exercises: [],
      estimatedMinutes: 0,
      reason: 'Mọi nhóm cơ đều vừa được tập trong 1–2 ngày qua — hôm nay nên nghỉ hoặc đi bộ/giãn cơ nhẹ.',
    };
  }

  // Rotate which equally-rested groups lead when the user shuffles, so
  // "Đổi bài khác" can also change focus, not only exercises.
  const topPriority = groupPriority(readyRows[0]);
  const tied = readyRows.filter((r) => groupPriority(r) === topPriority);
  const rest = readyRows.filter((r) => groupPriority(r) !== topPriority);
  const ordered = [...(seed > 0 ? shuffled(tied, rand) : tied), ...rest];
  const focusRows = ordered.slice(0, MAX_FOCUS_GROUPS);
  const focusGroups = focusRows.map((r) => r.group);

  const history = lastEntries(activeLogs);
  const recentlyDone = (presetId: string) => {
    const h = history.get(presetId);
    return !!h && daysBetween(h.date, todayStr) < VARIETY_WINDOW_DAYS;
  };

  // Per-group candidate queues: fresh exercises first (shuffled), recently
  // done ones only as a fallback when the group has nothing else.
  const queues = new Map<string, WorkoutPreset[]>();
  for (const g of focusGroups) {
    const all = DUMBBELL_PRESETS.filter((p) => p.muscleGroup === g);
    const fresh = shuffled(all.filter((p) => !recentlyDone(p.id)), rand);
    const stale = shuffled(all.filter((p) => recentlyDone(p.id)), rand);
    queues.set(g, [...fresh, ...stale]);
  }

  const picked: WorkoutPreset[] = [];
  // Round-robin across focus groups so a 3-group day gets a balanced mix.
  let progress = true;
  while (picked.length < count && progress) {
    progress = false;
    for (const g of focusGroups) {
      if (picked.length >= count) break;
      const q = queues.get(g)!;
      const next = q.shift();
      if (next) {
        picked.push(next);
        progress = true;
      }
    }
  }

  // Fill any remaining slot with a full-body finisher (thruster, carry...).
  if (picked.length < count) {
    const finishers = shuffled(
      DUMBBELL_PRESETS.filter((p) => p.muscleGroup === 'fullBody' && !picked.includes(p)),
      rand
    );
    while (picked.length < count && finishers.length) picked.push(finishers.shift()!);
  }

  const exercises: DailyWorkoutExercise[] = picked.map((preset) => {
    const { entry, fromHistory } = buildEntry(preset, history.get(preset.id)?.entry);
    return { preset, entry, fromHistory };
  });

  const estimatedMinutes = Math.round(
    exercises.reduce((sum, ex) => {
      // exerciseMinutes counts timed entries as a single block; scale by sets
      // for timed dumbbell moves (carries) which are done per set here.
      const base = exerciseMinutes(ex.entry);
      return sum + (ex.entry.unit === 'reps' ? base : base * (ex.entry.sets || 1));
    }, 0)
  );

  const focusLabels = focusGroups.map((g) => MUSCLE_GROUP_LABELS[g] || g);
  const neverTrained = focusRows.filter((r) => r.status === 'no_data').length;
  const reason = neverTrained === focusRows.length
    ? `Chưa thấy tập ${focusLabels.join(', ')} gần đây — bắt đầu với các nhóm này.`
    : `${focusLabels.join(', ')} đã hồi phục (nghỉ ≥ 2 ngày) — sẵn sàng tập lại.`;

  return { kind: 'dumbbell', focusGroups, focusLabels, exercises, estimatedMinutes, reason };
}
