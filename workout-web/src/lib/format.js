export function formatAmount(ex) {
    if (ex.unit === 'reps')
        return `${ex.reps ?? 0} cái`;
    if (ex.unit === 'seconds')
        return `${ex.durationSeconds ?? 0} giây`;
    if (ex.unit === 'minutes')
        return `${Math.round((ex.durationSeconds ?? 0) / 60)} phút`;
    if (ex.unit === 'km')
        return `${ex.distance ?? 0} km`;
    return `${ex.reps ?? 0}`;
}
export function formatTime24(ts) {
    if (!ts)
        return null;
    const d = ts.toDate();
    return `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
}
// Live workout-session clock (Strong/Hevy-style "0:12:34" while logging) —
// clamps negative input (clock skew from an edited "Thời gian tập") to 0
// instead of rendering a negative duration.
export function formatElapsedClock(seconds) {
    const total = Math.max(0, Math.floor(seconds));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    const mm = String(m).padStart(2, '0');
    const ss = String(s).padStart(2, '0');
    return h > 0 ? `${h}:${mm}:${ss}` : `${m}:${ss}`;
}
