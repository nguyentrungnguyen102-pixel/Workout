import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../services/workoutService', () => ({ logWorkout: vi.fn(), updateWorkoutLog: vi.fn(), getLogsForHeatmap: vi.fn() }));
vi.mock('../services/userService', () => ({ updateStreakAfterLog: vi.fn(), updateWeeklyMinutes: vi.fn() }));
vi.mock('../services/bodyService', () => ({ getLatestBodyMetric: vi.fn() }));
vi.mock('../services/prService', () => ({ computeNewPRs: vi.fn(() => []) }));
const { persist } = vi.hoisted(() => ({ persist: vi.fn() }));
vi.mock('../lib/draftPersistence', () => ({ loadPersistedDraft: () => null, savePersistedDraft: persist }));

import { useWorkoutStore } from '../stores/workoutStore';
import { WorkoutLog } from '../types/workout';

const log = (id: string): WorkoutLog => ({
  id, userId: 'u', date: '2026-12-01',
  exercises: [{ presetId: 'pushup', name: 'Hít đất', category: 'strength', unit: 'reps', sets: 3, reps: 10 }],
  totalDurationMinutes: 10, intensityScore: 5, intensity: 'moderate', caloriesEstimate: 50, source: 'manual', syncedToSheets: false,
});
const store = () => useWorkoutStore.getState();

// A stale editingLogId makes the next save overwrite an old workout, so every
// action that starts a different session has to leave edit mode.
describe('leaving edit mode', () => {
  beforeEach(() => { store().cancelEdit(); store().startEditLog(log('old')); });

  it.each([
    ['setDraftFromLog', () => store().setDraftFromLog(log('other'))],
    ['setDraftFromExercises', () => store().setDraftFromExercises(log('other').exercises)],
    ['resetDraft', () => store().resetDraft()],
    ['cancelEdit', () => store().cancelEdit()],
    ['repeatYesterday', () => { useWorkoutStore.setState({ yesterdayLog: log('y') }); return store().repeatYesterday('u'); }],
  ])('%s clears editingLogId', async (_name, act) => {
    expect(store().editingLogId).toBe('old');
    await act();
    expect(store().editingLogId).toBeNull();
  });

  it('does not persist an edit as if it were an unsaved new workout', () => {
    persist.mockClear();
    store().updateExercise('pushup', { reps: 12 });
    expect(persist).not.toHaveBeenCalled();
    store().setDraftFromLog(log('other'));
    expect(persist).toHaveBeenCalledTimes(1);
  });
});
