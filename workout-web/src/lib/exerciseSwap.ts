// "Thay bài" (exercise swap) — Phase 21 / v2.38.0.
//
// Reference behaviour: Hevy "Replace exercise" + Fitbod "Swap" — while a
// workout is being built, swap one exercise for another that trains the
// same muscles (machine busy, no pull-up bar at home, a wrist that hurts…)
// WITHOUT losing its position in the session or re-entering sets/reps.
//
// Pure functions only (no React / Firestore) so the ranking rules are unit
// tested in __tests__/exerciseSwap.test.ts.
import { ExerciseEntry, WorkoutLog, WorkoutPreset } from '../types/workout';
import { CATEGORY_LABELS, MUSCLE_GROUP_LABELS, PRESET_MUSCLE_GROUP } from '../constants/exercises';

export interface SwapCandidate {
  preset: WorkoutPreset;
  score: number;
  // Short Vietnamese reason shown under the name, e.g. "Cùng nhóm cơ · Ngực".
  reason: string;
  // True when this exercise appears in the user's recent history — shown as
  // a "Đã tập" chip so familiar alternatives are easy to spot.
  recentlyUsed: boolean;
}

export interface SwapOptions {
  // presetIds already in the draft — never offered (the store refuses a
  // duplicate presetId anyway, see workoutStore.replaceExercise).
  excludeIds?: Iterable<string>;
  favoriteIds?: Iterable<string>;
  recentLogs?: WorkoutLog[];
  limit?: number;
}

// Categories whose "muscleGroup" is just a placeholder 'fullBody' (running,
// yoga, football…). Matching those by muscle group would offer golf as a
// swap for burpees, so they only ever match within their own category.
const NON_STRENGTH_CATEGORIES = new Set(['cardio', 'mobility', 'recovery', 'sport']);

export function muscleGroupOf(preset: Pick<WorkoutPreset, 'id' | 'muscleGroup'>): string | undefined {
  return preset.muscleGroup ?? PRESET_MUSCLE_GROUP[preset.id];
}

/**
 * Ranked alternatives for `source` (the preset of the draft entry being
 * replaced). Eligibility:
 *  - strength-type source with a specific muscle group (chest/back/…): any
 *    strength-type preset with the same muscle group;
 *  - 'fullBody' or non-strength source (or custom preset without a group):
 *    same category only.
 * Ranking: same category > same unit > favourite > recently used, then name.
 */
export function findSwapCandidates(
  source: WorkoutPreset,
  presets: WorkoutPreset[],
  opts: SwapOptions = {},
): SwapCandidate[] {
  const exclude = new Set(opts.excludeIds ?? []);
  exclude.add(source.id);
  const favorites = new Set(opts.favoriteIds ?? []);
  const recent = new Set<string>();
  for (const log of opts.recentLogs ?? []) {
    if (log.deleted) continue;
    for (const e of log.exercises) recent.add(e.presetId);
  }

  const srcGroup = muscleGroupOf(source);
  const byMuscle = !!srcGroup && srcGroup !== 'fullBody' && !NON_STRENGTH_CATEGORIES.has(source.category);

  const seen = new Set<string>();
  const out: SwapCandidate[] = [];
  for (const p of presets) {
    if (exclude.has(p.id) || seen.has(p.id)) continue;
    seen.add(p.id);

    let reason: string;
    if (byMuscle) {
      if (NON_STRENGTH_CATEGORIES.has(p.category)) continue;
      if (muscleGroupOf(p) !== srcGroup) continue;
      reason = `Cùng nhóm cơ · ${MUSCLE_GROUP_LABELS[srcGroup!] ?? srcGroup}`;
    } else {
      if (p.category !== source.category) continue;
      reason = `Cùng loại · ${CATEGORY_LABELS[p.category] ?? p.category}`;
    }

    let score = 0;
    if (p.category === source.category) score += 4;
    if (p.unit === source.unit) score += 2;
    if (favorites.has(p.id)) score += 1;
    const recentlyUsed = recent.has(p.id);
    if (recentlyUsed) score += 1;
    out.push({ preset: p, score, reason, recentlyUsed });
  }

  out.sort((a, b) => b.score - a.score || a.preset.nameVi.localeCompare(b.preset.nameVi, 'vi'));
  return opts.limit && opts.limit > 0 ? out.slice(0, opts.limit) : out;
}

/**
 * The draft entry that replaces `old`. Values, in priority order:
 *  1. what the user did last time on the NEW exercise (`lastEntry`) — the
 *     same auto-fill rule QuickAdd uses when adding an exercise;
 *  2. the old entry's value when both share a unit (12 reps stays 12 reps);
 *  3. the new preset's default.
 * `sets` always carries over. Weight is kept only for dumbbell exercises
 * (the only category with a kg input), so swapping curl → chin-up doesn't
 * silently attach 10 kg to a bodyweight move.
 */
export function buildSwappedEntry(
  old: ExerciseEntry,
  preset: WorkoutPreset,
  lastEntry?: ExerciseEntry,
): ExerciseEntry {
  const sameUnit = old.unit === preset.unit;
  const entry: ExerciseEntry = {
    presetId: preset.id,
    name: preset.nameVi,
    category: preset.category,
    unit: preset.unit,
    sets: old.sets > 0 ? old.sets : 1,
  };

  if (preset.unit === 'reps') {
    entry.reps = lastEntry?.reps ?? (sameUnit && old.reps ? old.reps : preset.defaultValue);
  } else if (preset.unit === 'seconds' || preset.unit === 'minutes') {
    const fallback = preset.unit === 'seconds' ? preset.defaultValue : preset.defaultValue * 60;
    entry.durationSeconds = lastEntry?.durationSeconds ?? (sameUnit && old.durationSeconds ? old.durationSeconds : fallback);
  } else if (preset.unit === 'km') {
    entry.distance = lastEntry?.distance ?? (sameUnit && old.distance ? old.distance : preset.defaultValue);
  }

  if (preset.category === 'dumbbell') {
    const w = lastEntry?.weight ?? (old.category === 'dumbbell' ? old.weight : undefined);
    if (w !== undefined) entry.weight = w;
  }
  return entry;
}
