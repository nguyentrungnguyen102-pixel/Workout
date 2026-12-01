import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo } from 'react';
import { BarChart, Bar, Cell, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import { MUSCLE_GROUP_LABELS, MUSCLE_GROUP_KEYS, PRESET_MUSCLE_GROUP } from '../../constants/exercises';
import { seriesColor } from '../../constants/chartColors';
import { useChartTheme } from '../../lib/chartTheme';
export default function MuscleBalanceChart({ periodLogs }) {
    const chartTheme = useChartTheme();
    const { chartData, total, weakest } = useMemo(() => {
        const setsByGroup = new Map();
        for (const log of periodLogs) {
            for (const ex of log.exercises || []) {
                const group = PRESET_MUSCLE_GROUP[ex.presetId] || 'fullBody';
                setsByGroup.set(group, (setsByGroup.get(group) || 0) + (ex.sets || 1));
            }
        }
        const total = Array.from(setsByGroup.values()).reduce((s, v) => s + v, 0);
        const chartData = MUSCLE_GROUP_KEYS.map((group, i) => {
            const sets = setsByGroup.get(group) || 0;
            return {
                group,
                label: MUSCLE_GROUP_LABELS[group],
                sets,
                pct: total > 0 ? Math.round((sets / total) * 100) : 0,
                color: seriesColor(i),
            };
        }).sort((a, b) => b.sets - a.sets);
        // The bar with the fewest sets, i.e. the muscle group most neglected
        // this period — gives the raw counts a concrete "so what" instead of
        // leaving the reader to eyeball 7 bars for the shortest one.
        const weakest = total > 0 ? chartData.reduce((a, b) => (b.sets < a.sets ? b : a)) : null;
        return { chartData, total, weakest };
    }, [periodLogs]);
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-1", children: "C\u00E2n b\u1EB1ng nh\u00F3m c\u01A1" }), _jsx("p", { className: "text-xs text-text-secondary mb-3", children: "S\u1ED1 hi\u1EC7p trong k\u1EF3 \u0111ang ch\u1ECDn" }), total === 0 ? (_jsx("p", { className: "text-xs text-text-secondary text-center py-10", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u trong k\u1EF3 n\u00E0y" })) : (_jsxs(_Fragment, { children: [_jsx(ResponsiveContainer, { width: "100%", height: 240, children: _jsxs(BarChart, { data: chartData, layout: "vertical", margin: { top: 5, right: 16, bottom: 0, left: 4 }, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: chartTheme.grid, horizontal: false }), _jsx(XAxis, { type: "number", allowDecimals: false, tick: { fontSize: 10, fill: chartTheme.tick } }), _jsx(YAxis, { type: "category", dataKey: "label", width: 56, tick: { fontSize: 11, fill: chartTheme.tickStrong, fontWeight: 700 } }), _jsx(Tooltip, { contentStyle: { fontSize: 12, borderRadius: 8, border: `1px solid ${chartTheme.tooltipBorder}`, backgroundColor: chartTheme.tooltipBg, color: chartTheme.tooltipText }, formatter: (v, _name, props) => [`${v} hiệp · ${props.payload.pct}%`, 'Số hiệp'] }), _jsx(Bar, { dataKey: "sets", radius: [0, 4, 4, 0], barSize: 16, children: chartData.map((row) => (_jsx(Cell, { fill: row.color }, row.group))) })] }) }), weakest && (_jsxs("p", { className: "text-xs text-text-secondary mt-2", children: ["\uD83C\uDFAF \u00CDt \u0111\u01B0\u1EE3c t\u1EADp nh\u1EA5t trong k\u1EF3: ", _jsx("span", { className: "font-bold text-text-main", children: weakest.label }), " (", weakest.sets, " hi\u1EC7p \u00B7 ", weakest.pct, "%)"] }))] }))] }));
}
