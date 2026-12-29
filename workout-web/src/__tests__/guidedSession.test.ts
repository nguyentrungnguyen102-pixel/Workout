import { describe, it, expect } from 'vitest';
import {
  applyProgress, countdownAt, finishedSets, nextUnfinished, programDayToEntries, sessionProgress, targetSets,
} from '../lib/guidedSession';
import { parseDraft, serializeDraft } from '../lib/draftPersistence';
import { PROGRAM_TEMPLATES } from '../constants/programTemplates';
import { SYSTEM_PRESETS } from '../constants/exercises';
import { ExerciseEntry, WorkoutLog } from '../types/workout';
import { ProgramDay } from '../types/program';

const ex = (presetId: string, extra: Partial<ExerciseEntry> = {}): ExerciseEntry =>
  ({ presetId, name: presetId, category: 'dumbbell', unit: 'reps', sets: 3, reps: 10, ...extra });
const a = ex('a'), b = ex('b', { sets: 2 }), run = ex('run', { unit: 'minutes', sets: 3, reps: undefined, durationSeconds: 600 });
const day = (exercises: ProgramDay['exercises']): ProgramDay => ({ id: 'd', order: 1, nameVi: 'D', focusVi: '', emoji: '', exercises });

describe('sets and progress', () => {
  it('counts continuous exercises as one block and tolerates bad set counts', () => {
    expect(targetSets(run)).toBe(1);
    expect(targetSets(ex('x', { sets: 0 }))).toBe(1);
    expect(targetSets(ex('x', { sets: NaN }))).toBe(1);
  });
  it('clamps finished sets when the target is lowered afterwards', () => {
    expect(finishedSets(b, { b: 5 })).toBe(2);
    expect(finishedSets(b, { b: -1 })).toBe(0);
  });
  it('sums the session', () => {
    expect(sessionProgress([a, b, run], { a: 3, b: 1 })).toEqual({ total: 6, finished: 4, complete: false });
    expect(sessionProgress([a], { a: 3 }).complete).toBe(true);
    expect(sessionProgress([]).complete).toBe(false);
  });
});

describe('nextUnfinished', () => {
  it('starts at the first exercise, goes forward, then wraps to skipped ones', () => {
    expect(nextUnfinished([a, b, run], undefined)).toBe('a');
    expect(nextUnfinished([a, b, run], {}, 'a')).toBe('b');
    expect(nextUnfinished([a, b, run], { b: 2, run: 1 }, 'run')).toBe('a');
  });
  it('returns the same exercise when it is the only one left, null when none', () => {
    expect(nextUnfinished([a, b], { b: 2 }, 'a')).toBe('a');
    expect(nextUnfinished([a, b], { a: 3, b: 2 }, 'a')).toBeNull();
    expect(nextUnfinished([], {})).toBeNull();
  });
});

describe('applyProgress', () => {
  it('logs only finished sets and leaves the input alone', () => {
    const out = applyProgress([a, b, run], { a: 2, run: 1 });
    expect(out.map((e) => [e.presetId, e.sets])).toEqual([['a', 2], ['run', 3]]);
    expect(a.sets).toBe(3);
  });
});

describe('programDayToEntries', () => {
  const log = { id: 'l', date: '2026-12-01', exercises: [ex('db_goblet_squat', { weight: 8, rpe: 9 })] } as WorkoutLog;
  it('uses the program sets/reps and last weight, never last RPE', () => {
    const [e] = programDayToEntries(day([{ presetId: 'db_goblet_squat', nameVi: 'S', sets: 4, reps: 12, unit: 'reps' }]), SYSTEM_PRESETS, [log]);
    expect(e).toMatchObject({ sets: 4, reps: 12, weight: 8, category: 'dumbbell' });
    expect(e.rpe).toBeUndefined();
  });
  it('merges duplicates and totals minute blocks', () => {
    const out = programDayToEntries(day([
      { presetId: 'pushup', nameVi: 'P', sets: 2, reps: 10, unit: 'reps' },
      { presetId: 'pushup', nameVi: 'P', sets: 1, reps: 8, unit: 'reps' },
      { presetId: 'running', nameVi: 'R', sets: 2, durationSeconds: 600, unit: 'minutes' },
    ]), SYSTEM_PRESETS, []);
    expect(out).toHaveLength(2);
    expect(out[0].sets).toBe(3);
    expect(out[1]).toMatchObject({ sets: 1, durationSeconds: 1200 });
  });
  it('turns every built-in program day into loggable entries', () => {
    for (const p of PROGRAM_TEMPLATES) for (const d of p.days) {
      const out = programDayToEntries(d, SYSTEM_PRESETS, []);
      expect(new Set(out.map((e) => e.presetId)).size).toBe(out.length);
      for (const e of out) {
        expect(SYSTEM_PRESETS.some((s) => s.id === e.presetId), `${p.id}/${e.presetId}`).toBe(true);
        expect((e.unit === 'reps' ? e.reps : e.durationSeconds) ?? 0, `${p.id}/${e.presetId}`).toBeGreaterThan(0);
        if (e.unit === 'minutes') expect(e.durationSeconds, `${p.id}/${e.presetId}`).toBeGreaterThanOrEqual(60);
      }
    }
  });
});

describe('countdownAt', () => {
  it('goes prep -> work -> done from elapsed time alone', () => {
    expect(countdownAt(0, 30)).toEqual({ phase: 'prep', remainingSec: 5 });
    expect(countdownAt(5000, 30)).toEqual({ phase: 'work', remainingSec: 30 });
    expect(countdownAt(34_999, 30)).toEqual({ phase: 'work', remainingSec: 1 });
    expect(countdownAt(35_000, 30).phase).toBe('done');
    expect(countdownAt(9e9, 30).phase).toBe('done');
  });
});

describe('progress persistence', () => {
  const draft = { exercises: [a], startedAt: null, intensity: 'moderate' as const, notes: '', location: '' };
  it('survives a reload and drops corrupt values', () => {
    expect(parseDraft(serializeDraft({ ...draft, doneSets: { a: 2 } }))?.doneSets).toEqual({ a: 2 });
    expect(parseDraft(JSON.stringify({ ...draft, doneSets: { a: 'x', b: -1, c: 1 } }))?.doneSets).toEqual({ c: 1 });
    expect(parseDraft(JSON.stringify({ ...draft, doneSets: [1] }))).toEqual(draft);
  });
});
