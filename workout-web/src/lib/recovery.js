import { addDaysString } from './date';
const CONSIDER_REST_AT = 6;
const STRONG_REST_AT = 9;
// Consecutive trained days ending today or yesterday — a streak with no
// activity for 2+ days reads as 0 (it's over, not a live overtraining risk).
// `logs` only needs a `date` field per entry; the 35-day window the Home
// page already loads is plenty since both thresholds above are well under it.
export function currentConsecutiveDays(logs, todayStr) {
    const trainedDates = new Set(logs.filter((l) => l.date).map((l) => l.date));
    const yesterdayStr = addDaysString(todayStr, -1);
    if (!trainedDates.has(todayStr) && !trainedDates.has(yesterdayStr))
        return 0;
    let cursor = trainedDates.has(todayStr) ? todayStr : yesterdayStr;
    let count = 0;
    while (trainedDates.has(cursor)) {
        count++;
        cursor = addDaysString(cursor, -1);
    }
    return count;
}
export function buildRecoveryInsight(logs, todayStr) {
    const streakDays = currentConsecutiveDays(logs, todayStr);
    if (streakDays < CONSIDER_REST_AT)
        return null;
    const level = streakDays >= STRONG_REST_AT ? 'strong' : 'consider';
    const message = level === 'strong'
        ? `Đã tập ${streakDays} ngày liên tiếp — nên nghỉ hẳn hôm nay để cơ phục hồi, tránh chấn thương do quá tải.`
        : `Đã tập ${streakDays} ngày liên tiếp — cân nhắc nghỉ 1 hôm hoặc tập nhẹ (giãn cơ/đi bộ) để cơ phục hồi.`;
    return { level, streakDays, message };
}
