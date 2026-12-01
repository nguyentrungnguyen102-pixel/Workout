import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ComposedChart, Line, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, } from 'recharts';
import { exerciseMinutes } from '../../lib/energy';
import { seriesColor } from '../../constants/chartColors';
import { useChartTheme } from '../../lib/chartTheme';
// Cap on overlaid lines so the chart doesn't turn into spaghetti (dataviz
// guidance: avoid more than ~6 overlaid series).
const MAX_EXERCISES = 6;
function formatDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime()))
        return dateStr;
    return `${d.getDate()}/${d.getMonth() + 1}`;
}
export default function DailyExerciseChart({ periodLogs }) {
    const [hidden, setHidden] = useState(new Set());
    const chartTheme = useChartTheme();
    const { chartData, series, truncated } = useMemo(() => {
        const dayMap = new Map();
        const metaMap = new Map();
        for (const log of periodLogs) {
            if (!log.date)
                continue;
            const bucket = dayMap.get(log.date) || { totalMinutes: 0, reps: new Map() };
            for (const ex of log.exercises || []) {
                if (!ex.presetId)
                    continue;
                const mins = exerciseMinutes(ex);
                const reps = ex.reps ?? 0;
                bucket.totalMinutes += mins;
                bucket.reps.set(ex.presetId, (bucket.reps.get(ex.presetId) || 0) + reps);
                const meta = metaMap.get(ex.presetId) || { name: ex.name, category: ex.category, totalReps: 0 };
                meta.totalReps += reps;
                metaMap.set(ex.presetId, meta);
            }
            dayMap.set(log.date, bucket);
        }
        const ranked = Array.from(metaMap.entries()).sort((a, b) => b[1].totalReps - a[1].totalReps);
        const topPresets = ranked.slice(0, MAX_EXERCISES);
        const truncated = ranked.length > MAX_EXERCISES;
        // Each exercise gets its own distinct high-contrast color (not grouped
        // by category) — with only ≤6 lines on screen, per-exercise color reads
        // far more clearly than same-category lines sharing a hue + dash pattern.
        const series = topPresets.map(([presetId, meta], idx) => ({
            presetId,
            name: meta.name,
            color: seriesColor(idx),
        }));
        const chartData = Array.from(dayMap.entries())
            .sort((a, b) => a[0].localeCompare(b[0]))
            .map(([date, bucket]) => {
            const row = {
                date: formatDateShort(date),
                totalMinutes: Math.round(bucket.totalMinutes),
            };
            for (const [presetId] of topPresets) {
                row[presetId] = bucket.reps.has(presetId) ? bucket.reps.get(presetId) : null;
            }
            return row;
        });
        return { chartData, series, truncated };
    }, [periodLogs]);
    const toggle = (key) => {
        setHidden((prev) => {
            const next = new Set(prev);
            if (next.has(key))
                next.delete(key);
            else
                next.add(key);
            return next;
        });
    };
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-1", children: "B\u00E0i t\u1EADp theo ng\u00E0y" }), truncated && _jsx("p", { className: "text-xs text-text-secondary mb-3", children: "Hi\u1EC7n 6 b\u00E0i nhi\u1EC1u nh\u1EA5t" }), chartData.length === 0 || series.length === 0 ? (_jsx("p", { className: "text-xs text-text-secondary text-center py-10", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u trong k\u1EF3 n\u00E0y" })) : (_jsx(ResponsiveContainer, { width: "100%", height: 280, children: _jsxs(ComposedChart, { data: chartData, margin: { top: 5, right: 5, bottom: 0, left: -20 }, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: chartTheme.grid, vertical: false }), _jsx(XAxis, { dataKey: "date", tick: { fontSize: 10, fill: chartTheme.tick } }), _jsx(YAxis, { yAxisId: "left", tick: { fontSize: 10, fill: chartTheme.tick }, label: { value: 'cái', angle: -90, position: 'insideLeft', fontSize: 10, fill: chartTheme.tick } }), _jsx(YAxis, { yAxisId: "right", orientation: "right", tick: { fontSize: 10, fill: chartTheme.tick }, label: { value: 'phút', angle: 90, position: 'insideRight', fontSize: 10, fill: chartTheme.tick } }), _jsx(Tooltip, { contentStyle: { fontSize: 12, borderRadius: 8, border: `1px solid ${chartTheme.tooltipBorder}`, backgroundColor: chartTheme.tooltipBg, color: chartTheme.tooltipText } }), _jsx(Legend, { wrapperStyle: { fontSize: 11, color: chartTheme.tickStrong }, onClick: (e) => e?.dataKey && toggle(String(e.dataKey)) }), _jsx(Bar, { yAxisId: "right", dataKey: "totalMinutes", name: "T\u1ED5ng s\u1ED1 ph\u00FAt", fill: chartTheme.barMuted, radius: [4, 4, 0, 0], barSize: 14, hide: hidden.has('totalMinutes') }), series.map((s) => (_jsx(Line, { yAxisId: "left", type: "monotone", dataKey: s.presetId, name: s.name, stroke: s.color, strokeWidth: 2.2, dot: { r: 2.5 }, connectNulls: true, hide: hidden.has(s.presetId) }, s.presetId)))] }) }))] }));
}
