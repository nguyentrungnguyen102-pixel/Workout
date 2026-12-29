import { describe, it, expect } from 'vitest';
import { buildDailyDumbbellWorkout, DUMBBELL_PRESETS } from '../lib/dailyWorkout';
import { buildMuscleRecovery } from '../lib/muscleRecovery';
import { addDaysString } from '../lib/date';
import { PRESET_MUSCLE_GROUP } from '../constants/exercises';
import { ExerciseEntry, WorkoutLog } from '../types/workout';

const TODAY = '2026-12-15';

function mkLog(date: string, entries: Partial<ExerciseEntry>[], extra: Partial<WorkoutLog> = {}): WorkoutLog {
  return {
    id: date + entries.map((e) => e.presetId).join(','),
    userId: 'u1',
    date,
    exercises: entries.map((e) => ({
      name: e.presetId!, category: 'dumbbell', unit: 'reps', sets: 3, reps: 10, ...e,
    })) as ExerciseEntry[],
    totalDurationMinutes: 20,
    intensityScore: 1,
    intensity: 'moderate',
    caloriesEstimate: 100,
    source: 'manual',
    syncedToSheets: false,
    ...extra,
  };
}

describe('buildDailyDumbbellWorkout', () => {
  it('builds a 5-exercise dumbbell session for a brand-new user', () => {
    const plan = buildDailyDumbbellWorkout([], TODAY);
    expect(plan.kind).toBe('dumbbell');
    expect(plan.exercises).toHaveLength(5);
    expect(plan.focusGroups.length).toBeGreaterThan(0);
    expect(plan.focusGroups.length).toBeLessThanOrEqual(3);
    expect(plan.estimatedMinutes).toBeGreaterThan(0);
    for (const ex of plan.exercises) {
      expect(ex.preset.category).toBe('dumbbell');
      expect(ex.entry.presetId).toBe(ex.preset.id);
      expect(ex.entry.sets).toBeGreaterThan(0);
      expect(ex.fromHistory).toBe(false);
    }
    // no duplicates
    expect(new Set(plan.exercises.map((e) => e.preset.id)).size).toBe(5);
  });

  it('is deterministic for the same day + seed and changes with seed', () => {
    const a = buildDailyDumbbellWorkout([], TODAY, { seed: 0 }).exercises.map((e) => e.preset.id);
    const b = buildDailyDumbbellWorkout([], TODAY, { seed: 0 }).exercises.map((e) => e.preset.id);
    expect(a).toEqual(b);
    const variants = new Set<string>();
    for (let s = 0; s < 6; s++) {
      variants.add(buildDailyDumbbellWorkout([], TODAY, { seed: s }).exercises.map((e) => e.preset.id).join('|'));
    }
    expect(variants.size).toBeGreaterThan(1);
  });

  it('skips muscle groups trained today or yesterday', () => {
    const logs = [
      mkLog(TODAY, [{ presetId: 'db_chest_press' }]), // chest today
      mkLog(addDaysString(TODAY, -1), [{ presetId: 'db_goblet_squat' }]), // legs yesterday
    ];
    const plan = buildDailyDumbbellWorkout(logs, TODAY);
    expect(plan.focusGroups).not.toContain('chest');
    expect(plan.focusGroups).not.toContain('legs');
    for (const ex of plan.exercises) {
      const g = PRESET_MUSCLE_GROUP[ex.preset.id];
      expect(['chest', 'legs']).not.toContain(g);
    }
  });

  it('prioritises the longest-rested groups among trained ones', () => {
    const logs = [
      mkLog(addDaysString(TODAY, -2), [{ presetId: 'db_bicep_curl' }]), // arms 2d
      mkLog(addDaysString(TODAY, -6), [{ presetId: 'db_bent_row' }]), // back 6d
      mkLog(addDaysString(TODAY, -4), [{ presetId: 'db_shoulder_press' }]), // shoulders 4d
      mkLog(addDaysString(TODAY, -1), [
        { presetId: 'db_chest_press' }, { presetId: 'db_goblet_squat' }, { presetId: 'db_side_bend' },
      ]),
    ];
    const plan = buildDailyDumbbellWorkout(logs, TODAY);
    expect(plan.focusGroups).toEqual(['back', 'shoulders', 'arms']);
  });

  it('reuses the last logged reps/weight for an exercise', () => {
    // Only back is ready, so db_bent_row (or another back move) is picked;
    // seed through until the bent row appears.
    const logs = [
      mkLog(addDaysString(TODAY, -5), [{ presetId: 'db_bent_row', reps: 14, weight: 12 }]),
      mkLog(addDaysString(TODAY, -4), [{ presetId: 'db_bent_row', reps: 10, weight: 8 }]),
      mkLog(TODAY, [
        { presetId: 'db_chest_press' }, { presetId: 'db_goblet_squat' }, { presetId: 'db_side_bend' },
        { presetId: 'db_bicep_curl' }, { presetId: 'db_shoulder_press' },
      ]),
    ];
    const plan = buildDailyDumbbellWorkout(logs, TODAY, { count: 10 });
    expect(plan.focusGroups).toEqual(['back']);
    const row = plan.exercises.find((e) => e.preset.id === 'db_bent_row');
    expect(row).toBeDefined();
    // the most recent session (-4 days) wins over the older one (-5)
    expect(row!.entry.reps).toBe(10);
    expect(row!.entry.weight).toBe(8);
    // and array order doesn't matter
    const reversed = buildDailyDumbbellWorkout([...logs].reverse(), TODAY, { count: 10 });
    expect(reversed.exercises.find((e) => e.preset.id === 'db_bent_row')!.entry.reps).toBe(10);
    expect(row!.fromHistory).toBe(true);
  });

  it('avoids exercises done in the last 3 days when alternatives exist', () => {
    const logs = [mkLog(addDaysString(TODAY, -2), [{ presetId: 'db_bicep_curl' }, { presetId: 'db_hammer_curl' }])];
    for (let s = 0; s < 5; s++) {
      const plan = buildDailyDumbbellWorkout(logs, TODAY, { seed: s, count: 4 });
      const ids = plan.exercises.map((e) => e.preset.id);
      expect(ids).not.toContain('db_bicep_curl');
      expect(ids).not.toContain('db_hammer_curl');
    }
  });

  it('suggests rest when every target group was trained in the last day', () => {
    const logs = [mkLog(TODAY, [
      { presetId: 'db_chest_press' }, { presetId: 'db_bent_row' }, { presetId: 'db_shoulder_press' },
      { presetId: 'db_bicep_curl' }, { presetId: 'db_goblet_squat' }, { presetId: 'db_side_bend' },
    ])];
    const plan = buildDailyDumbbellWorkout(logs, TODAY);
    expect(plan.kind).toBe('rest');
    expect(plan.exercises).toHaveLength(0);
  });

  it('ignores soft-deleted logs', () => {
    const logs = [mkLog(TODAY, [{ presetId: 'db_chest_press' }], { deleted: true })];
    const plan = buildDailyDumbbellWorkout(logs, TODAY);
    expect(plan.kind).toBe('dumbbell');
    // chest counts as not trained, so the never-trained ordering puts it first
    expect(plan.focusGroups[0]).toBe('chest');
  });

  it('timed dumbbell presets get durationSeconds, not reps', () => {
    const carry = DUMBBELL_PRESETS.find((p) => p.unit === 'seconds')!;
    expect(carry).toBeDefined();
    // run many seeds until a timed preset appears, then validate shape
    for (let s = 0; s < 40; s++) {
      const plan = buildDailyDumbbellWorkout([], TODAY, { seed: s, count: 8 });
      const timed = plan.exercises.find((e) => e.preset.unit === 'seconds');
      if (timed) {
        expect(timed.entry.durationSeconds).toBeGreaterThan(0);
        expect(timed.entry.reps).toBeUndefined();
        return;
      }
    }
  });

  it('buildMuscleRecovery honours an explicit today', () => {
    const rows = buildMuscleRecovery([mkLog('2026-12-10', [{ presetId: 'db_chest_press' }])], '2026-12-11');
    expect(rows.find((r) => r.group === 'chest')!.status).toBe('recovering');
  });
});
