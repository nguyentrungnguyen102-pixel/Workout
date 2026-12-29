import { ExerciseEntry, WorkoutLog, WorkoutPreset } from '../types/workout';
import { ProgramDay } from '../types/program';
import { findPreviousEntry } from './previousPerformance';

// "Tập theo hướng dẫn" (v2.41.0, Phase 24) — walks the user through the draft
// one set at a time, like Nike Training Club / Hevy's live workout. Pure
// functions only; progress is a plain map presetId -> finished sets that lives
// on the draft (DraftWorkout.doneSets), so it survives a reload and resets
// with the draft.

export type DoneSets = Record<string, number>;

// Runs, yoga, matches... are one continuous effort, never split into sets.
export function isContinuous(ex: Pick<ExerciseEntry, 'unit'>): boolean {
  return ex.unit === 'minutes' || ex.unit === 'km';
}

export function targetSets(ex: ExerciseEntry): number {
  if (isContinuous(ex)) return 1;
  return Number.isFinite(ex.sets) ? Math.max(1, Math.floor(ex.sets)) : 1;
}

export function finishedSets(ex: ExerciseEntry, done: DoneSets = {}): number {
  return Math.min(targetSets(ex), Math.max(0, done[ex.presetId] ?? 0));
}

export function isExerciseDone(ex: ExerciseEntry, done?: DoneSets): boolean {
  return finishedSets(ex, done) >= targetSets(ex);
}

export function sessionProgress(exercises: ExerciseEntry[], done?: DoneSets) {
  const total = exercises.reduce((s, e) => s + targetSets(e), 0);
  const finished = exercises.reduce((s, e) => s + finishedSets(e, done), 0);
  return { total, finished, complete: total > 0 && finished === total };
}

// Next exercise with sets left, searching forward from `afterId` and wrapping
// round, so an exercise skipped earlier comes back at the end. Falls back to
// `afterId` itself when it is the only one left; null when all are done.
export function nextUnfinished(exercises: ExerciseEntry[], done: DoneSets | undefined, afterId?: string | null): string | null {
  const n = exercises.length;
  const start = exercises.findIndex((e) => e.presetId === afterId); // -1 -> begins at 0
  for (let i = 1; i <= n; i++) {
    const ex = exercises[(start + i) % n];
    if (!isExerciseDone(ex, done)) return ex.presetId;
  }
  return null;
}

// What actually gets logged: only finished sets, untouched exercises dropped.
export function applyProgress(exercises: ExerciseEntry[], done?: DoneSets): ExerciseEntry[] {
  return exercises
    .filter((e) => finishedSets(e, done) > 0)
    .map((e) => (isContinuous(e) ? e : { ...e, sets: finishedSets(e, done) }));
}

// Program day -> draft entries. Sets/reps come from the program; the weight
// (which programs don't prescribe) from the last time the exercise was logged.
// A day listing the same exercise twice is merged, because presetId is the
// entry key everywhere in the draft.
export function programDayToEntries(day: ProgramDay, presets: WorkoutPreset[], recentLogs: WorkoutLog[]): ExerciseEntry[] {
  const out: ExerciseEntry[] = [];
  for (const pe of day.exercises) {
    const sets = Math.max(1, pe.sets || 1);
    // "2 × 10 phút" is logged as one 20-minute effort (see isContinuous).
    const continuousSec = (pe.durationSeconds ?? 600) * sets;
    const dup = out.find((e) => e.presetId === pe.presetId);
    if (dup) {
      if (isContinuous(dup)) dup.durationSeconds = (dup.durationSeconds ?? 0) + continuousSec;
      else dup.sets += sets;
      continue;
    }
    const preset = presets.find((p) => p.id === pe.presetId);
    const previous = findPreviousEntry(recentLogs, pe.presetId)?.entry;
    const entry: ExerciseEntry = {
      presetId: pe.presetId,
      name: preset?.nameVi ?? pe.nameVi,
      category: preset?.category ?? previous?.category ?? 'strength',
      unit: pe.unit,
      sets: isContinuous(pe) ? 1 : sets,
    };
    if (pe.unit === 'reps') entry.reps = pe.reps ?? preset?.defaultValue ?? 10;
    else if (pe.unit === 'minutes') entry.durationSeconds = continuousSec;
    else entry.durationSeconds = pe.durationSeconds ?? 30;
    if (previous?.weight) entry.weight = previous.weight;
    out.push(entry);
  }
  return out;
}

export const COUNTDOWN_PREP_SEC = 5;

export interface CountdownState {
  phase: 'prep' | 'work' | 'done';
  remainingSec: number;
}

// Timestamp-based like lib/intervalTimer.ts: never drifts in the background.
export function countdownAt(elapsedMs: number, workSec: number): CountdownState {
  const left = COUNTDOWN_PREP_SEC * 1000 - elapsedMs;
  if (left > 0) return { phase: 'prep', remainingSec: Math.ceil(left / 1000) };
  const work = left + workSec * 1000;
  if (work > 0) return { phase: 'work', remainingSec: Math.ceil(work / 1000) };
  return { phase: 'done', remainingSec: 0 };
}
