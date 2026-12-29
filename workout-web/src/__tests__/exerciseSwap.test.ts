import { describe, it, expect, vi } from 'vitest';

// workoutStore imports the Firestore-backed services; replaceExercise is pure
// state logic, so stub them out to keep this test offline.
vi.mock('../services/workoutService', () => ({ logWorkout: vi.fn(), updateWorkoutLog: vi.fn(), getLogsForHeatmap: vi.fn() }));
vi.mock('../services/userService', () => ({ updateStreakAfterLog: vi.fn(), updateWeeklyMinutes: vi.fn() }));
vi.mock('../services/bodyService', () => ({ getLatestBodyMetric: vi.fn() }));
vi.mock('../services/prService', () => ({ computeNewPRs: vi.fn(() => []) }));

import { findSwapCandidates, buildSwappedEntry, muscleGroupOf } from '../lib/exerciseSwap';
import { SYSTEM_PRESETS } from '../constants/exercises';
import { useWorkoutStore } from '../stores/workoutStore';
import { ExerciseEntry, WorkoutLog, WorkoutPreset } from '../types/workout';

const preset = (id: string): WorkoutPreset => {
  const p = SYSTEM_PRESETS.find((x) => x.id === id);
  if (!p) throw new Error(`missing preset ${id}`);
  return p;
};

const log = (exercises: Partial<ExerciseEntry>[], extra: Partial<WorkoutLog> = {}): WorkoutLog => ({
  id: Math.random().toString(36), userId: 'u', date: '2026-12-01',
  exercises: exercises as ExerciseEntry[], totalDurationMinutes: 30, intensityScore: 5,
  intensity: 'moderate', caloriesEstimate: 100, source: 'manual', syncedToSheets: false, ...extra,
});

describe('findSwapCandidates', () => {
  it('offers only same-muscle strength exercises for a muscle-specific source', () => {
    const res = findSwapCandidates(preset('pullup'), SYSTEM_PRESETS);
    expect(res.length).toBeGreaterThan(0);
    for (const c of res) {
      expect(muscleGroupOf(c.preset)).toBe('back');
      expect(['cardio', 'mobility', 'recovery', 'sport']).not.toContain(c.preset.category);
    }
    expect(res.map((c) => c.preset.id)).toContain('db_single_arm_row');
    expect(res[0].reason).toBe('Cùng nhóm cơ · Lưng');
  });

  it('never offers the source itself nor anything already in the draft', () => {
    const res = findSwapCandidates(preset('pullup'), SYSTEM_PRESETS, { excludeIds: ['db_bent_row'] });
    const ids = res.map((c) => c.preset.id);
    expect(ids).not.toContain('pullup');
    expect(ids).not.toContain('db_bent_row');
  });

  it('ranks same category before cross-category alternatives', () => {
    const res = findSwapCandidates(preset('db_bicep_curl'), SYSTEM_PRESETS);
    const firstOther = res.findIndex((c) => c.preset.category !== 'dumbbell');
    const lastSame = res.map((c) => c.preset.category).lastIndexOf('dumbbell');
    if (firstOther !== -1) expect(lastSame).toBeLessThan(firstOther);
    expect(res.map((c) => c.preset.id)).toContain('dip'); // bodyweight arms option
  });

  it('matches cardio/sport/fullBody sources by category only', () => {
    const run = findSwapCandidates(preset('running'), SYSTEM_PRESETS);
    expect(run.length).toBeGreaterThan(0);
    expect(run.every((c) => c.preset.category === 'cardio')).toBe(true);
    expect(run[0].reason).toBe('Cùng loại · Cardio');
    const burpee = findSwapCandidates(preset('burpee'), SYSTEM_PRESETS);
    expect(burpee.every((c) => c.preset.category === 'strength')).toBe(true);
    expect(burpee.map((c) => c.preset.id)).not.toContain('sport_golf');
  });

  it('boosts favourites and recently used exercises, and flags recent ones', () => {
    const base = findSwapCandidates(preset('pullup'), SYSTEM_PRESETS);
    const lastDb = [...base].reverse().find((c) => c.preset.category === 'dumbbell')!;
    const boosted = findSwapCandidates(preset('pullup'), SYSTEM_PRESETS, {
      favoriteIds: [lastDb.preset.id],
      recentLogs: [log([{ presetId: lastDb.preset.id }])],
    });
    const top = boosted[0];
    expect(top.preset.id).toBe(lastDb.preset.id);
    expect(top.recentlyUsed).toBe(true);
    expect(top.score).toBe(lastDb.score + 2);
  });

  it('ignores soft-deleted logs for the "Đã tập" flag', () => {
    const res = findSwapCandidates(preset('pullup'), SYSTEM_PRESETS, {
      recentLogs: [log([{ presetId: 'db_bent_row' }], { deleted: true })],
    });
    expect(res.find((c) => c.preset.id === 'db_bent_row')!.recentlyUsed).toBe(false);
  });

  it('falls back to same category for custom presets without a muscle group', () => {
    const custom: WorkoutPreset = { id: 'custom_x', name: 'X', nameVi: 'Bài tự tạo', category: 'dumbbell', unit: 'reps', defaultValue: 10, icon: '', isCustom: true, usageCount: 0 };
    const res = findSwapCandidates(custom, [custom, ...SYSTEM_PRESETS]);
    expect(res.length).toBeGreaterThan(0);
    expect(res.every((c) => c.preset.category === 'dumbbell')).toBe(true);
  });

  it('respects limit and de-duplicates presets', () => {
    const res = findSwapCandidates(preset('pullup'), [...SYSTEM_PRESETS, ...SYSTEM_PRESETS], { limit: 3 });
    expect(res).toHaveLength(3);
    expect(new Set(res.map((c) => c.preset.id)).size).toBe(3);
  });
});

describe('buildSwappedEntry', () => {
  const oldCurl: ExerciseEntry = { presetId: 'db_bicep_curl', name: 'Curl', category: 'dumbbell', unit: 'reps', sets: 4, reps: 12, weight: 8 };

  it('prefers the last values logged for the new exercise', () => {
    const e = buildSwappedEntry(oldCurl, preset('db_hammer_curl'), { ...oldCurl, presetId: 'db_hammer_curl', reps: 9, weight: 10 });
    expect(e).toMatchObject({ presetId: 'db_hammer_curl', name: preset('db_hammer_curl').nameVi, sets: 4, reps: 9, weight: 10 });
  });

  it('carries reps and weight between dumbbell exercises when no history', () => {
    const e = buildSwappedEntry(oldCurl, preset('db_hammer_curl'));
    expect(e).toMatchObject({ sets: 4, reps: 12, weight: 8 });
  });

  it('drops weight when swapping to a bodyweight exercise', () => {
    const e = buildSwappedEntry(oldCurl, preset('dip'));
    expect(e.weight).toBeUndefined();
    expect(e.reps).toBe(12);
    expect(e.category).toBe('strength');
  });

  it('uses the preset default when the unit changes', () => {
    const e = buildSwappedEntry({ ...oldCurl, presetId: 'crunch', category: 'core' }, preset('plank'));
    expect(e.unit).toBe('seconds');
    expect(e.reps).toBeUndefined();
    expect(e.durationSeconds).toBe(preset('plank').defaultValue);
    const run = buildSwappedEntry({ presetId: 'running', name: 'Chạy', category: 'cardio', unit: 'minutes', sets: 1, durationSeconds: 1500 }, preset('jump_rope'));
    expect(run.durationSeconds).toBe(1500);
  });

  it('never produces 0 sets', () => {
    expect(buildSwappedEntry({ ...oldCurl, sets: 0 }, preset('db_hammer_curl')).sets).toBe(1);
  });
});

describe('workoutStore.replaceExercise', () => {
  const a: ExerciseEntry = { presetId: 'pushup', name: 'Hít đất', category: 'strength', unit: 'reps', sets: 3, reps: 20 };
  const b: ExerciseEntry = { presetId: 'pullup', name: 'Kéo xà', category: 'strength', unit: 'reps', sets: 3, reps: 8 };
  const c: ExerciseEntry = { presetId: 'squat', name: 'Squat', category: 'strength', unit: 'reps', sets: 3, reps: 20 };

  const seed = () => useWorkoutStore.setState((s) => ({ draft: { ...s.draft, exercises: [a, b, c] } }));

  it('swaps in place, keeping order', () => {
    seed();
    const row: ExerciseEntry = { ...b, presetId: 'db_single_arm_row', name: 'Kéo tạ một tay', category: 'dumbbell' };
    useWorkoutStore.getState().replaceExercise('pullup', row);
    expect(useWorkoutStore.getState().draft.exercises.map((e) => e.presetId)).toEqual(['pushup', 'db_single_arm_row', 'squat']);
  });

  it('refuses a presetId already elsewhere in the draft', () => {
    seed();
    const before = useWorkoutStore.getState().draft;
    useWorkoutStore.getState().replaceExercise('pullup', { ...c });
    expect(useWorkoutStore.getState().draft).toBe(before);
  });

  it('is a no-op for an unknown old presetId', () => {
    seed();
    const before = useWorkoutStore.getState().draft;
    useWorkoutStore.getState().replaceExercise('nope', { ...b, presetId: 'dip' });
    expect(useWorkoutStore.getState().draft).toBe(before);
  });
});

import { foldVi, matchesSearch } from '../lib/search';
describe('Vietnamese accent-insensitive search', () => {
  it('folds đ/Đ to d (NFD alone leaves them untouched)', () => {
    expect(foldVi('Hít đất')).toBe('hit dat');
    expect(foldVi('ĐẠP XE')).toBe('dap xe');
  });
  it('matches across any field, empty query matches all', () => {
    expect(matchesSearch('hit dat', 'Hít đất', 'Push Up')).toBe(true);
    expect(matchesSearch('push', 'Hít đất', 'Push Up')).toBe(true);
    expect(matchesSearch('  ', 'x')).toBe(true);
    expect(matchesSearch('keo xa', 'Hít đất', undefined)).toBe(false);
  });
});
