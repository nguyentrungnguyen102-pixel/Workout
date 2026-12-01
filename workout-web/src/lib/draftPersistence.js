export const DRAFT_STORAGE_KEY = 'workoutDraft';
// An in-progress workout left untouched this long is treated as abandoned,
// not resumed — otherwise a draft from a session the user gave up on days
// ago could silently reappear and get logged with a stale start time.
export const MAX_DRAFT_AGE_MS = 24 * 60 * 60 * 1000;
function defaultStorage() {
    if (typeof localStorage === 'undefined') {
        return { getItem: () => null, setItem: () => { }, removeItem: () => { } };
    }
    return localStorage;
}
function isValidIntensity(value) {
    return value === 'light' || value === 'moderate' || value === 'heavy';
}
function isValidExerciseEntry(value) {
    if (!value || typeof value !== 'object')
        return false;
    const e = value;
    return typeof e.presetId === 'string' && typeof e.name === 'string' && typeof e.sets === 'number';
}
export function serializeDraft(draft) {
    return JSON.stringify(draft);
}
// Parses raw persisted JSON back into a DraftWorkout, or null if it's
// missing, corrupt, empty, or too old to resume (see MAX_DRAFT_AGE_MS).
export function parseDraft(raw, now = new Date()) {
    let parsed;
    try {
        parsed = JSON.parse(raw);
    }
    catch {
        return null;
    }
    if (!parsed || typeof parsed !== 'object')
        return null;
    const p = parsed;
    if (!Array.isArray(p.exercises) || p.exercises.length === 0)
        return null;
    if (!p.exercises.every(isValidExerciseEntry))
        return null;
    let startedAt = null;
    if (typeof p.startedAt === 'string') {
        const parsedDate = new Date(p.startedAt);
        if (isNaN(parsedDate.getTime()))
            return null;
        if (now.getTime() - parsedDate.getTime() > MAX_DRAFT_AGE_MS)
            return null;
        startedAt = parsedDate;
    }
    return {
        exercises: p.exercises,
        startedAt,
        intensity: isValidIntensity(p.intensity) ? p.intensity : 'moderate',
        notes: typeof p.notes === 'string' ? p.notes : '',
        location: typeof p.location === 'string' ? p.location : '',
    };
}
export function loadPersistedDraft(storage = defaultStorage(), now = new Date()) {
    const raw = storage.getItem(DRAFT_STORAGE_KEY);
    if (!raw)
        return null;
    const draft = parseDraft(raw, now);
    if (!draft)
        storage.removeItem(DRAFT_STORAGE_KEY);
    return draft;
}
// A draft with no exercises yet is not worth resuming — store nothing
// (and clear anything stale) rather than persist an empty shell.
export function savePersistedDraft(draft, storage = defaultStorage()) {
    if (draft.exercises.length === 0) {
        storage.removeItem(DRAFT_STORAGE_KEY);
        return;
    }
    storage.setItem(DRAFT_STORAGE_KEY, serializeDraft(draft));
}
export function clearPersistedDraft(storage = defaultStorage()) {
    storage.removeItem(DRAFT_STORAGE_KEY);
}
