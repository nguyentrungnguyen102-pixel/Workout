import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { estimateLogMinutes } from '../lib/weeklyPlan';
import { logMinutes } from '../lib/energy';
import { todayString, formatDateVi } from '../lib/date';
// Shared 5-level orange scale (same ramp both originals used); index 0 (no
// activity) renders with bg-card-2 instead, so this only needs the 4
// "has activity" hex steps.
const LEVEL_HEX = ['', '#FFE4D6', '#FFB894', '#FF8A50', '#FF5400'];
function levelOf(v, max) {
    if (v <= 0 || max <= 0)
        return 0;
    return Math.min(4, Math.max(1, Math.ceil((v / max) * 4)));
}
function HeatLegend() {
    return (_jsxs("div", { className: "flex items-center gap-1.5 mt-3", children: [_jsx("span", { className: "text-[10px] text-text-muted", children: "\u00CDt" }), [0, 1, 2, 3, 4].map((lvl) => (_jsx("div", { className: `w-3 h-3 rounded-sm ${lvl === 0 ? 'bg-card-2' : ''}`, style: lvl > 0 ? { backgroundColor: LEVEL_HEX[lvl] } : undefined }, lvl))), _jsx("span", { className: "text-[10px] text-text-muted", children: "Nhi\u1EC1u" })] }));
}
// --- Theo ngày (calendar day × week, last 12 weeks) — from ActivityCalendar ---
const WEEKS_COUNT = 12;
const DOW_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
function mondayOfDate(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const dow = (d.getDay() + 6) % 7; // 0=Mon..6=Sun
    const mon = new Date(d);
    mon.setDate(d.getDate() - dow);
    return mon;
}
function DayView({ logs }) {
    const { grid, windowStart, max } = useMemo(() => {
        const todayMonday = mondayOfDate(todayString());
        const windowStart = new Date(todayMonday);
        windowStart.setDate(todayMonday.getDate() - (WEEKS_COUNT - 1) * 7);
        const windowStartStr = toDateStr(windowStart);
        // grid[dowIdx][weekIdx] — weekIdx 0 = oldest week, WEEKS_COUNT-1 = current week.
        const g = Array.from({ length: 7 }, () => new Array(WEEKS_COUNT).fill(0));
        for (const log of logs) {
            if (!log.date || log.date < windowStartStr)
                continue;
            const d = new Date(log.date + 'T00:00:00');
            if (Number.isNaN(d.getTime()))
                continue;
            const diffDays = Math.round((d.getTime() - windowStart.getTime()) / 86400000);
            if (diffDays < 0)
                continue;
            const weekIdx = Math.floor(diffDays / 7);
            if (weekIdx >= WEEKS_COUNT)
                continue;
            const dowIdx = (d.getDay() + 6) % 7;
            g[dowIdx][weekIdx] += logMinutes(log);
        }
        let max = 0;
        for (const row of g)
            for (const v of row)
                if (v > max)
                    max = v;
        return { grid: g, windowStart, max };
    }, [logs]);
    const dateAt = (weekIdx, dowIdx) => {
        const d = new Date(windowStart);
        d.setDate(windowStart.getDate() + weekIdx * 7 + dowIdx);
        return toDateStr(d);
    };
    const today = todayString();
    return (_jsxs(_Fragment, { children: [_jsxs("p", { className: "text-xs text-text-secondary mb-3", children: ["M\u1ED7i \u00F4 l\u00E0 1 ng\u00E0y, c\u00E0ng \u0111\u1EADm c\u00E0ng t\u1EADp nhi\u1EC1u ph\u00FAt \u2014 ", WEEKS_COUNT, " tu\u1EA7n g\u1EA7n nh\u1EA5t"] }), max === 0 ? (_jsx("p", { className: "text-xs text-text-secondary text-center py-10", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u ho\u1EA1t \u0111\u1ED9ng" })) : (_jsx("div", { className: "space-y-0.5", children: DOW_LABELS.map((label, dowIdx) => (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: `auto repeat(${WEEKS_COUNT}, minmax(0,1fr))`, gap: '3px' }, className: "items-center", children: [_jsx("div", { className: "w-6 flex-shrink-0 text-[9px] font-semibold text-text-muted", children: label }), Array.from({ length: WEEKS_COUNT }, (_, weekIdx) => {
                            const v = grid[dowIdx][weekIdx];
                            const level = levelOf(v, max);
                            const ds = dateAt(weekIdx, dowIdx);
                            const isToday = ds === today;
                            return (_jsx("div", { title: `${formatDateVi(ds)} — ${Math.round(v)} phút`, className: `aspect-square rounded-sm ${level === 0 ? 'bg-card-2' : ''} ${isToday ? 'ring-1 ring-primary' : ''}`, style: level > 0 ? { backgroundColor: LEVEL_HEX[level] } : undefined }, weekIdx));
                        })] }, label))) })), _jsx(HeatLegend, {})] }));
}
// --- Theo khung giờ (hour-of-day × weekday) — from HourHeatmap ---
const HOURS = Array.from({ length: 18 }, (_, i) => i + 5); // 5h..22h
const HOUR_LABEL_SET = new Set([5, 8, 11, 14, 17, 20, 22]);
function HourView({ logs }) {
    const { grid, max } = useMemo(() => {
        const g = Array.from({ length: 7 }, () => new Array(HOURS.length).fill(0));
        for (const log of logs) {
            // startedAt is the user-editable "when I actually worked out" time
            // (the "🕐 Thời gian tập" field, back-datable in WorkoutSummaryModal);
            // createdAt is just the Firestore save timestamp — falls back to it
            // only for legacy logs that predate startedAt. Logs missing both have
            // no reliable time-of-day — skip rather than guess a bucket.
            const timeSource = log.startedAt ?? log.createdAt;
            if (!timeSource)
                continue;
            if (!log.date)
                continue;
            let hour;
            try {
                hour = timeSource.toDate().getHours();
            }
            catch {
                continue;
            }
            const colIdx = HOURS.indexOf(hour);
            if (colIdx === -1)
                continue; // outside the 5h-22h window shown
            const d = new Date(log.date + 'T00:00:00');
            if (isNaN(d.getTime()))
                continue;
            const dowIdx = (d.getDay() + 6) % 7; // 0=Mon..6=Sun
            g[dowIdx][colIdx] += estimateLogMinutes(log);
        }
        let m = 0;
        for (const row of g)
            for (const v of row)
                if (v > m)
                    m = v;
        return { grid: g, max: m };
    }, [logs]);
    return (_jsxs(_Fragment, { children: [_jsx("p", { className: "text-xs text-text-secondary mb-3", children: "C\u00E0ng \u0111\u1EADm c\u00E0ng hay t\u1EADp v\u00E0o khung gi\u1EDD \u0111\u00F3 trong ng\u00E0y" }), _jsxs("div", { children: [_jsxs("div", { className: "mb-1", style: { display: 'grid', gridTemplateColumns: 'auto repeat(18, minmax(0,1fr))', gap: '2px' }, children: [_jsx("div", { className: "w-6" }), HOURS.map((h) => (_jsx("div", { className: "text-center", children: _jsx("span", { className: "text-[8px] text-text-muted", children: HOUR_LABEL_SET.has(h) ? h : '' }) }, h)))] }), _jsx("div", { className: "space-y-0.5", children: DOW_LABELS.map((label, dowIdx) => (_jsxs("div", { style: { display: 'grid', gridTemplateColumns: 'auto repeat(18, minmax(0,1fr))', gap: '2px' }, className: "items-center", children: [_jsx("div", { className: "w-6 flex-shrink-0 text-[9px] font-semibold text-text-muted", children: label }), HOURS.map((h, colIdx) => {
                                    const v = grid[dowIdx][colIdx];
                                    const level = levelOf(v, max);
                                    const isMax = max > 0 && v === max;
                                    return (_jsx("div", { title: `${label} ${h}h — ${Math.round(v)} phút`, className: `w-full aspect-square rounded-sm ${level === 0 ? 'bg-card-2' : ''} ${isMax ? 'ring-1 ring-primary' : ''}`, style: level > 0 ? { backgroundColor: LEVEL_HEX[level] } : undefined }, h));
                                })] }, label))) })] }), _jsx(HeatLegend, {}), max === 0 && (_jsx("p", { className: "text-xs text-text-secondary mt-2 text-center", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u gi\u1EDD t\u1EADp trong k\u1EF3 n\u00E0y" }))] }));
}
export default function ActivityHeatmap({ allLogs, periodLogs }) {
    const [view, setView] = useState('day');
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("div", { className: "flex items-center justify-between gap-2 mb-1", children: [_jsx("p", { className: "text-sm font-bold text-text-main", children: "\uD83D\uDD25 Nhi\u1EC7t ho\u1EA1t \u0111\u1ED9ng" }), _jsx("div", { className: "flex gap-1 p-0.5 bg-card-2 rounded-lg flex-shrink-0", children: [
                            { key: 'day', label: 'Theo ngày' },
                            { key: 'hour', label: 'Theo khung giờ' },
                        ].map((opt) => (_jsx("button", { onClick: () => setView(opt.key), className: `px-2.5 py-1 rounded-md text-[11px] font-bold transition-all ${view === opt.key ? 'bg-card shadow-sm text-primary' : 'text-text-secondary'}`, children: opt.label }, opt.key))) })] }), view === 'day' ? _jsx(DayView, { logs: allLogs }) : _jsx(HourView, { logs: periodLogs })] }));
}
