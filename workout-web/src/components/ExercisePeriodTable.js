import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { CATEGORY_LABELS, SYSTEM_PRESETS } from '../constants/exercises';
import ExerciseIcon from './ExerciseIcon';
// Aggregates raw exercise values per presetId across a set of logs.
// - reps: sums raw reps (matches the goal-tracking convention used
//   elsewhere in the app — not sets×reps).
// - seconds/minutes: sums durationSeconds.
// - km: sums distance.
// "best" is the highest single-session (one log) value in the period —
// entries for the same presetId within one log are summed first so a log
// with two Squat entries counts as one session's worth.
function aggregate(logs) {
    const map = new Map();
    for (const log of logs) {
        const perLogValue = new Map();
        const meta = new Map();
        for (const ex of log.exercises || []) {
            if (!ex.presetId)
                continue;
            let v = 0;
            if (ex.unit === 'reps')
                v = ex.reps || 0;
            else if (ex.unit === 'seconds' || ex.unit === 'minutes')
                v = ex.durationSeconds || 0;
            else if (ex.unit === 'km')
                v = ex.distance || 0;
            perLogValue.set(ex.presetId, (perLogValue.get(ex.presetId) || 0) + v);
            if (!meta.has(ex.presetId))
                meta.set(ex.presetId, { unit: ex.unit, category: ex.category, name: ex.name });
        }
        for (const [presetId, v] of perLogValue) {
            const m = meta.get(presetId);
            const cur = map.get(presetId) || {
                presetId, name: m.name, category: m.category, unit: m.unit, sessions: 0, total: 0, best: 0,
            };
            cur.sessions += 1;
            cur.total += v;
            cur.best = Math.max(cur.best, v);
            map.set(presetId, cur);
        }
    }
    return map;
}
function formatUnitValue(unit, value, perSession) {
    const suffix = perSession ? '/buổi' : '';
    if (unit === 'reps')
        return `${Math.round(value)} cái${suffix}`;
    if (unit === 'km')
        return `${value.toFixed(1)} km${suffix}`;
    if (unit === 'minutes')
        return `${Math.round(value / 60)} phút${suffix}`;
    if (unit === 'seconds') {
        if (value < 60)
            return `${Math.round(value)}s${suffix}`;
        return `${Math.round(value / 60)} phút${suffix}`;
    }
    return `${value}${suffix}`;
}
function formatSignedUnitValue(unit, delta) {
    const sign = delta > 0 ? '+' : delta < 0 ? '-' : '';
    return `${sign}${formatUnitValue(unit, Math.abs(delta), false)}`;
}
export default function ExercisePeriodTable({ periodLogs, prevPeriodLogs, presets, periodDays, prevPeriodDays }) {
    const presetList = presets ?? SYSTEM_PRESETS;
    const { groups, isEmpty } = useMemo(() => {
        const current = aggregate(periodLogs);
        const prev = aggregate(prevPeriodLogs);
        const presetById = new Map(presetList.map((p) => [p.id, p]));
        // Prorate the previous period's totals to the current period's
        // elapsed-day count — same reasoning as coach.ts's buildCoachInsights:
        // callers pass prevPeriodDays === periodDays for two closed periods, so
        // this is a no-op (ratio 1) there.
        const prorateRatio = prevPeriodDays > 0 ? periodDays / prevPeriodDays : 1;
        const byCategory = new Map();
        for (const agg of current.values()) {
            const preset = presetById.get(agg.presetId);
            const name = preset?.nameVi || agg.name;
            const prevAgg = prev.get(agg.presetId);
            const prevTotalRaw = prevAgg?.total || 0;
            const prevTotal = prevTotalRaw * prorateRatio;
            const delta = agg.total - prevTotal;
            const deltaPct = prevTotal > 0 ? Math.round((delta / prevTotal) * 100) : 0;
            const groupEntry = byCategory.get(agg.category) || { sessions: 0, rows: [] };
            groupEntry.sessions += agg.sessions;
            groupEntry.rows.push({
                presetId: agg.presetId,
                category: preset?.category || agg.category,
                name,
                sessions: agg.sessions,
                totalLabel: formatUnitValue(agg.unit, agg.total, false),
                bestLabel: formatUnitValue(agg.unit, agg.best, true),
                deltaNode: prevTotalRaw === 0
                    ? 'new'
                    : { positive: delta >= 0, valueLabel: formatSignedUnitValue(agg.unit, delta), pctLabel: `${deltaPct >= 0 ? '+' : ''}${deltaPct}%` },
            });
            byCategory.set(agg.category, groupEntry);
        }
        const groupsArr = Array.from(byCategory.entries())
            .map(([category, g]) => ({
            category,
            sessions: g.sessions,
            rows: g.rows.sort((a, b) => b.sessions - a.sessions),
        }))
            .sort((a, b) => b.sessions - a.sessions);
        return { groups: groupsArr, isEmpty: periodLogs.length === 0 };
    }, [periodLogs, prevPeriodLogs, presetList, periodDays, prevPeriodDays]);
    const navigate = useNavigate();
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "\uD83D\uDCCB Chi ti\u1EBFt b\u00E0i t\u1EADp trong k\u1EF3" }), isEmpty ? (_jsx("p", { className: "text-xs text-text-secondary text-center py-4", children: "Ch\u01B0a c\u00F3 bu\u1ED5i t\u1EADp trong k\u1EF3 n\u00E0y" })) : (_jsx("div", { className: "space-y-4", children: groups.map((g) => (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("span", { className: "text-xs font-black text-text-secondary tracking-wide uppercase", children: CATEGORY_LABELS[g.category] || g.category }), _jsxs("span", { className: "text-xs text-text-muted", children: [g.sessions, " bu\u1ED5i"] })] }), _jsx("div", { className: "space-y-1", children: g.rows.map((row) => (_jsxs("button", { onClick: () => navigate(`/stats/exercise/${row.presetId}`), className: "w-full flex flex-col gap-1 px-2 py-2 rounded-xl hover:bg-card-2 active:scale-[0.99] transition-all text-left", children: [_jsxs("span", { className: "flex items-center gap-2 min-w-0", children: [_jsx(ExerciseIcon, { presetId: row.presetId, category: row.category, size: 18, className: "text-text-secondary flex-shrink-0" }), _jsx("span", { className: "text-sm font-semibold text-text-main truncate flex-1", children: row.name }), _jsxs("span", { className: "text-xs text-text-secondary flex-shrink-0", children: [row.sessions, " bu\u1ED5i"] })] }), _jsxs("span", { className: "flex items-center justify-between gap-2 pl-7 flex-wrap", children: [_jsxs("span", { className: "text-xs text-text-muted", children: [row.totalLabel, " \u00B7 TB t\u1ED1t nh\u1EA5t ", row.bestLabel] }), _jsx("span", { className: "text-xs font-bold", children: row.deltaNode === 'new' ? (_jsx("span", { className: "text-text-muted", children: "m\u1EDBi" })) : (_jsxs("span", { className: row.deltaNode.positive ? 'text-success' : 'text-danger', children: [row.deltaNode.positive ? '▲' : '▼', " ", row.deltaNode.valueLabel, " (", row.deltaNode.pctLabel, ")"] })) })] })] }, row.presetId))) })] }, g.category))) }))] }));
}
