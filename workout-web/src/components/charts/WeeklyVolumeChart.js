import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { exerciseMinutes } from '../../lib/energy';
import { getWeekLabel, todayString } from '../../lib/date';
import { CATEGORY_LABELS } from '../../constants/exercises';
import { CATEGORY_CHART_COLORS } from '../../constants/chartColors';
import { useChartTheme } from '../../lib/chartTheme';
// Trend window — last N weeks, computed from the full log history (not the
// Tuần/Tháng/Quý period filter) so the weekly trend stays visible even when
// the user is looking at a single week.
const WEEKS_COUNT = 10;
const CATEGORY_KEYS = Object.keys(CATEGORY_LABELS);
function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Monday (local) of the week containing `dateStr` — same (getDay()+6)%7
// convention used throughout the codebase (lib/date.ts, StatsPage.tsx).
function mondayOfDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const dow = (d.getDay() + 6) % 7;
    const mon = new Date(d);
    mon.setDate(d.getDate() - dow);
    return mon;
}
export default function WeeklyVolumeChart({ logs }) {
    const chartTheme = useChartTheme();
    const chartData = useMemo(() => {
        const curMonday = mondayOfDate(todayString());
        const weeks = [];
        for (let i = WEEKS_COUNT - 1; i >= 0; i--) {
            const mon = new Date(curMonday);
            mon.setDate(curMonday.getDate() - i * 7);
            const sun = new Date(mon);
            sun.setDate(mon.getDate() + 6);
            weeks.push({ start: toDateStr(mon), end: toDateStr(sun), label: getWeekLabel(toDateStr(mon)) });
        }
        return weeks.map((w) => {
            const row = { label: w.label };
            for (const cat of CATEGORY_KEYS)
                row[cat] = 0;
            for (const log of logs) {
                if (!log.date || log.date < w.start || log.date > w.end)
                    continue;
                for (const ex of log.exercises || []) {
                    if (!(ex.category in row))
                        continue; // ignore unknown/legacy categories
                    row[ex.category] = row[ex.category] + exerciseMinutes(ex);
                }
            }
            for (const cat of CATEGORY_KEYS)
                row[cat] = Math.round(row[cat]);
            return row;
        });
    }, [logs]);
    const hasData = chartData.some((row) => CATEGORY_KEYS.some((c) => row[c] > 0));
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-1", children: "Kh\u1ED1i l\u01B0\u1EE3ng theo tu\u1EA7n (nh\u00F3m c\u01A1)" }), _jsxs("p", { className: "text-xs text-text-secondary mb-3", children: [WEEKS_COUNT, " tu\u1EA7n g\u1EA7n nh\u1EA5t"] }), !hasData ? (_jsx("p", { className: "text-xs text-text-secondary text-center py-10", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u" })) : (_jsx(ResponsiveContainer, { width: "100%", height: 240, children: _jsxs(BarChart, { data: chartData, margin: { top: 5, right: 5, bottom: 0, left: -20 }, children: [_jsx(CartesianGrid, { strokeDasharray: "3 3", stroke: chartTheme.grid, vertical: false }), _jsx(XAxis, { dataKey: "label", tick: { fontSize: 9, fill: chartTheme.tick }, interval: 0 }), _jsx(YAxis, { tick: { fontSize: 10, fill: chartTheme.tick }, label: { value: 'phút', angle: -90, position: 'insideLeft', fontSize: 10, fill: chartTheme.tick } }), _jsx(Tooltip, { contentStyle: { fontSize: 12, borderRadius: 8, border: `1px solid ${chartTheme.tooltipBorder}`, backgroundColor: chartTheme.tooltipBg, color: chartTheme.tooltipText } }), _jsx(Legend, { wrapperStyle: { fontSize: 11, color: chartTheme.tickStrong } }), CATEGORY_KEYS.map((cat) => (_jsx(Bar, { dataKey: cat, stackId: "v", name: CATEGORY_LABELS[cat] || cat, fill: CATEGORY_CHART_COLORS[cat] || chartTheme.tick }, cat)))] }) }))] }));
}
