import { describe, it, expect } from 'vitest';
import { buildMonthlyReport, buildMonthlyShareText, daysInYm, firstLoggedYm, pctChange, recapPromptYm, shiftYm, ymLabel, } from '../lib/monthlyReport';
let seq = 0;
function ex(presetId, reps, sets = 3, weight) {
    return { presetId, name: presetId, category: weight ? 'dumbbell' : 'strength', unit: 'reps', sets, reps, ...(weight ? { weight } : {}) };
}
function log(date, exercises, extra = {}) {
    seq += 1;
    return {
        id: `l${seq}`, userId: 'u', date, exercises,
        totalDurationMinutes: 20, intensityScore: 5, intensity: 'moderate', caloriesEstimate: 100,
        source: 'manual', syncedToSheets: false, ...extra,
    };
}
describe('month helpers', () => {
    it('shiftYm crosses year boundaries', () => {
        expect(shiftYm('2026-01', -1)).toBe('2025-12');
        expect(shiftYm('2025-12', 1)).toBe('2026-01');
        expect(shiftYm('2026-03', -14)).toBe('2025-01');
    });
    it('daysInYm handles leap years', () => {
        expect(daysInYm('2024-02')).toBe(29);
        expect(daysInYm('2026-02')).toBe(28);
        expect(daysInYm('2026-11')).toBe(30);
    });
    it('ymLabel', () => expect(ymLabel('2026-04')).toBe('Tháng 4/2026'));
    it('pctChange returns null without baseline', () => {
        expect(pctChange(5, 0)).toBeNull();
        expect(pctChange(15, 10)).toBe(50);
        expect(pctChange(5, 10)).toBe(-50);
    });
});
describe('buildMonthlyReport', () => {
    const logs = [
        log('2026-09-20', [ex('pushup', 10)]), // baseline before Oct
        log('2026-10-01', [ex('pushup', 12)]), // PR (12 > 10)
        log('2026-10-02', [ex('pushup', 11), ex('squat', 20)]), // squat first time: no PR
        log('2026-10-03', [ex('db_curl', 10, 3, 8)]),
        log('2026-10-10', [ex('db_curl', 10, 3, 10), ex('pushup', 15)]), // weight PR + reps PR
        log('2026-10-10', [ex('plank_like', 5)]), // same day second session
        log('2026-10-20', [ex('squat', 25)], { deleted: true }), // ignored
        log('2026-11-05', [ex('pushup', 9)]),
    ];
    it('totals only include live logs of the month', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        expect(r.inProgress).toBe(false);
        expect(r.totals.workouts).toBe(5);
        expect(r.totals.activeDays).toBe(4);
        expect(r.totals.minutes).toBe(100);
        expect(r.totals.kcal).toBe(500);
        expect(r.totals.sets).toBe(21);
        // volume only for weighted reps: 3*10*8 + 3*10*10
        expect(r.totals.volumeKg).toBe(540);
        expect(r.trainedDates).toEqual(['2026-10-01', '2026-10-02', '2026-10-03', '2026-10-10']);
    });
    it('longest streak counts consecutive days', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        expect(r.longestStreak).toBe(3);
    });
    it('PRs compare against all earlier history and keep the latest per exercise', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        const ids = r.prs.map((p) => p.presetId).sort();
        expect(ids).toEqual(['db_curl', 'pushup']);
        const push = r.prs.find((p) => p.presetId === 'pushup');
        expect(push.date).toBe('2026-10-10');
        expect(push.label).toContain('15');
    });
    it('top exercises sorted by sessions', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        expect(r.topExercises[0]).toMatchObject({ presetId: 'pushup', sessions: 3, sets: 9 });
    });
    it('muscle split sums to ~100% and uses fullBody fallback', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        const total = r.muscles.reduce((s, m) => s + m.pct, 0);
        expect(total).toBeGreaterThanOrEqual(98);
        expect(total).toBeLessThanOrEqual(102);
        expect(r.muscles.some((m) => m.group === 'fullBody')).toBe(true);
    });
    it('in-progress month compares against same elapsed days of previous month', () => {
        const l2 = [
            log('2026-10-03', [ex('pushup', 10)]),
            log('2026-10-20', [ex('pushup', 10)]), // beyond day 5 → excluded from prev
            log('2026-11-02', [ex('pushup', 10)]),
            log('2026-11-04', [ex('pushup', 10)]),
        ];
        const r = buildMonthlyReport(l2, '2026-11', '2026-11-05');
        expect(r.inProgress).toBe(true);
        expect(r.daysElapsed).toBe(5);
        expect(r.end).toBe('2026-11-05');
        expect(r.prevTotals.workouts).toBe(1);
        expect(r.totals.workouts).toBe(2);
    });
    it('clamps previous-month window for short months (Mar 31 vs Feb)', () => {
        const l3 = [log('2026-02-28', [ex('pushup', 10)]), log('2026-03-31', [ex('pushup', 10)])];
        const r = buildMonthlyReport(l3, '2026-03', '2026-03-31');
        expect(r.prevTotals.workouts).toBe(1);
    });
    it('empty month yields zeros and no crash', () => {
        const r = buildMonthlyReport([], '2026-07', '2026-12-01');
        expect(r.totals.workouts).toBe(0);
        expect(r.bestWeek).toBeNull();
        expect(r.topWeekday).toBeNull();
        expect(r.longestStreak).toBe(0);
        expect(r.prs).toEqual([]);
    });
    it('best week and top weekday', () => {
        const r = buildMonthlyReport(logs, '2026-10', '2026-12-01');
        // 2026-10-01 is a Thursday → week starts Mon 2026-09-28 with 3 days (1,2,3)
        expect(r.bestWeek).toEqual({ start: '2026-09-28', activeDays: 3 });
        expect(r.topWeekday).not.toBeNull();
    });
    it('ignores logs with malformed dates', () => {
        const bad = { ...log('2026-10-05', [ex('pushup', 5)]), date: '' };
        const r = buildMonthlyReport([bad], '2026-10', '2026-12-01');
        expect(r.totals.workouts).toBe(0);
    });
});
describe('share text / prompts', () => {
    it('share text contains key lines', () => {
        const r = buildMonthlyReport([log('2026-10-01', [ex('pushup', 12)]), log('2026-10-02', [ex('pushup', 14)])], '2026-10', '2026-12-01');
        const txt = buildMonthlyShareText(r);
        expect(txt).toContain('Báo cáo Tháng 10/2026');
        expect(txt).toContain('2 buổi');
        expect(txt).toContain('1 kỷ lục mới');
        expect(txt.endsWith('— WorkoutTracker')).toBe(true);
    });
    it('recapPromptYm only during first 7 days and when last month has data', () => {
        const l = [log('2026-11-15', [ex('pushup', 10)])];
        expect(recapPromptYm(l, '2026-12-01')).toBe('2026-11');
        expect(recapPromptYm(l, '2026-12-07')).toBe('2026-11');
        expect(recapPromptYm(l, '2026-12-08')).toBeNull();
        expect(recapPromptYm([], '2026-12-01')).toBeNull();
        expect(recapPromptYm([log('2025-12-20', [ex('pushup', 1)])], '2026-01-03')).toBe('2025-12');
    });
    it('firstLoggedYm skips deleted logs', () => {
        expect(firstLoggedYm([log('2026-01-05', [], { deleted: true }), log('2026-03-01', [])])).toBe('2026-03');
        expect(firstLoggedYm([])).toBeNull();
    });
});
