import { jsxs as _jsxs, jsx as _jsx, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Flame, Trophy, ChevronLeft, ChevronRight, ChevronDown, ChevronUp, Search } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { getRecentLogs, getLogsForHeatmap } from '../services/workoutService';
import { computePRs, getPRLabel, sortPRsByRecency } from '../services/prService';
import { getWeekLabel, formatTimeOfDay, formatDayOfWeekVi, daysBetween, addDaysString } from '../lib/date';
import { exerciseMinutes } from '../lib/energy';
import { SYSTEM_PRESETS, CATEGORY_COLORS_STATS } from '../constants/exercises';
import MonthCalendar from '../components/MonthCalendar';
import ActivityHeatmap from '../components/ActivityHeatmap';
import WeeklyPlanCard from '../components/WeeklyPlanCard';
import ExercisePeriodTable from '../components/ExercisePeriodTable';
import CoachInsights from '../components/CoachInsights';
import DailyExerciseChart from '../components/charts/DailyExerciseChart';
import WeeklyVolumeChart from '../components/charts/WeeklyVolumeChart';
import MuscleBalanceChart from '../components/charts/MuscleBalanceChart';
import AchievementsCard from '../components/AchievementsCard';
function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
// Monday (local) of the week containing `d`. Re-implemented here (not
// imported from lib/weeklyPlan.ts, which is being edited concurrently by
// someone else) using the same (getDay()+6)%7 convention used across the
// codebase (dayTimeline.ts's weekStartStr, weeklyPlan.ts's mondayOf).
function mondayOfLocal(d) {
    const dow = (d.getDay() + 6) % 7; // 0=Mon..6=Sun
    const mon = new Date(d);
    mon.setDate(d.getDate() - dow);
    return mon;
}
function lastDayOfMonth(year, month0) {
    return new Date(year, month0 + 1, 0);
}
// getPeriodRange: `offset` shifts the period backward (negative) or forward
// (positive, capped at 0 by the UI) relative to the current period.
// offset 0 always means "period-to-date" (ends today); non-zero offsets are
// whole/closed periods (end = last day of that period).
function getPeriodRange(p, offset) {
    const now = new Date();
    const today = toDateStr(now);
    if (p === 'week') {
        const curMonday = mondayOfLocal(now);
        const mon = new Date(curMonday);
        mon.setDate(curMonday.getDate() + offset * 7);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        return { start: toDateStr(mon), end: offset === 0 ? today : toDateStr(sun) };
    }
    if (p === 'month') {
        const ymIndex = now.getFullYear() * 12 + now.getMonth() + offset;
        const year = Math.floor(ymIndex / 12);
        const month0 = ymIndex % 12;
        const start = `${year}-${String(month0 + 1).padStart(2, '0')}-01`;
        if (offset === 0)
            return { start, end: today };
        return { start, end: toDateStr(lastDayOfMonth(year, month0)) };
    }
    // quarter (3 months): window = 3 calendar months ending at the anchor
    // month (currentMonth + offset*3), e.g. offset 0 today=Jul -> May..Jul.
    const anchorYmIndex = now.getFullYear() * 12 + now.getMonth() + offset * 3;
    const startYmIndex = anchorYmIndex - 2;
    const startYear = Math.floor(startYmIndex / 12);
    const startMonth0 = startYmIndex % 12;
    const start = `${startYear}-${String(startMonth0 + 1).padStart(2, '0')}-01`;
    if (offset === 0)
        return { start, end: today };
    const endYear = Math.floor(anchorYmIndex / 12);
    const endMonth0 = anchorYmIndex % 12;
    return { start, end: toDateStr(lastDayOfMonth(endYear, endMonth0)) };
}
const MONTH_ABBR_VI = ['Th1', 'Th2', 'Th3', 'Th4', 'Th5', 'Th6', 'Th7', 'Th8', 'Th9', 'Th10', 'Th11', 'Th12'];
function getPeriodLabel(p, offset) {
    const now = new Date();
    if (p === 'week') {
        const curMonday = mondayOfLocal(now);
        const mon = new Date(curMonday);
        mon.setDate(curMonday.getDate() + offset * 7);
        const sun = new Date(mon);
        sun.setDate(mon.getDate() + 6);
        const dd = (d) => String(d.getDate()).padStart(2, '0');
        const mm = (d) => String(d.getMonth() + 1).padStart(2, '0');
        if (mon.getMonth() === sun.getMonth())
            return `${dd(mon)}–${dd(sun)}/${mm(sun)}`;
        return `${dd(mon)}/${mm(mon)}–${dd(sun)}/${mm(sun)}`;
    }
    if (p === 'month') {
        const ymIndex = now.getFullYear() * 12 + now.getMonth() + offset;
        const year = Math.floor(ymIndex / 12);
        const month0 = ymIndex % 12;
        return `Tháng ${month0 + 1}/${year}`;
    }
    // quarter
    const anchorYmIndex = now.getFullYear() * 12 + now.getMonth() + offset * 3;
    const startYmIndex = anchorYmIndex - 2;
    const startMonth0 = startYmIndex % 12;
    const endYear = Math.floor(anchorYmIndex / 12);
    const endMonth0 = anchorYmIndex % 12;
    return `${MONTH_ABBR_VI[startMonth0]}–${MONTH_ABBR_VI[endMonth0]}/${endYear}`;
}
const CATEGORY_LABELS = {
    strength: 'Sức mạnh', core: 'Bụng & Core', cardio: 'Cardio', mobility: 'Linh hoạt', recovery: 'Phục hồi', dumbbell: 'Tạ đơn',
};
function getTopExercise(logs) {
    const map = new Map();
    for (const log of logs) {
        for (const ex of log.exercises || []) {
            map.set(ex.name, (map.get(ex.name) || 0) + 1);
        }
    }
    if (map.size === 0)
        return null;
    return [...map.entries()].sort((a, b) => b[1] - a[1])[0][0];
}
// Tonnage (sets × reps × weight, in kg) — matches workout-tracker's mobile
// Progressive Overload volume card. Only counts exercises with a recorded
// weight (dumbbell/strength); bodyweight reps have no tonnage to compare.
function getVolumeProgress(logs) {
    const now = new Date();
    const weekAgo = new Date(now);
    weekAgo.setDate(now.getDate() - 7);
    const twoWeeksAgo = new Date(now);
    twoWeeksAgo.setDate(now.getDate() - 14);
    const toStr = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const weekAgoStr = toStr(weekAgo);
    const twoWeeksAgoStr = toStr(twoWeeksAgo);
    const todayStr = toStr(now);
    const thisWeekLogs = logs.filter((l) => l.date > weekAgoStr && l.date <= todayStr);
    const lastWeekLogs = logs.filter((l) => l.date > twoWeeksAgoStr && l.date <= weekAgoStr);
    const volumes = new Map();
    const accumulate = (targetLogs, key) => {
        for (const log of targetLogs) {
            for (const ex of log.exercises || []) {
                if (!ex.weight || !ex.reps)
                    continue;
                const vol = ex.sets * ex.reps * ex.weight;
                const entry = volumes.get(ex.name) || { thisWeek: 0, lastWeek: 0 };
                entry[key] += vol;
                volumes.set(ex.name, entry);
            }
        }
    };
    accumulate(thisWeekLogs, 'thisWeek');
    accumulate(lastWeekLogs, 'lastWeek');
    return Array.from(volumes.entries())
        .map(([name, v]) => ({
        name,
        thisWeek: Math.round(v.thisWeek),
        lastWeek: Math.round(v.lastWeek),
        delta: v.lastWeek > 0 ? Math.round(((v.thisWeek - v.lastWeek) / v.lastWeek) * 100) : 0,
    }))
        .filter((e) => e.thisWeek > 0 || e.lastWeek > 0)
        .sort((a, b) => b.thisWeek - a.thisWeek)
        .slice(0, 5);
}
// Diacritics-insensitive match for the location search box — mirrors the
// normalize() helper in QuickAddPage.tsx used for its exercise-name search.
function normalizeSearch(s) {
    return s
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();
}
function groupByWeek(logs) {
    const map = new Map();
    for (const log of logs) {
        if (!log.date)
            continue; // defensive: can't place an undated log in a week bucket
        const label = getWeekLabel(log.date);
        if (!map.has(label))
            map.set(label, []);
        map.get(label).push(log);
    }
    return Array.from(map.entries()).map(([label, logs]) => ({ label, logs }));
}
// Short "d/m" date, no year — keeps the datasheet row on one line (same
// trimmed format DailyExerciseChart uses for its X axis). formatDateVi's
// dd/mm/yyyy is too wide for a compact single-line log row.
function formatDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    if (Number.isNaN(d.getTime()))
        return dateStr;
    return `${d.getDate()}/${d.getMonth() + 1}`;
}
// First ~2 exercise names + "…" when there are more — e.g. "4 bài: Hít đất, Plank…"
function summarizeExercises(log) {
    const exs = log.exercises || [];
    if (exs.length === 0)
        return 'Chưa có bài tập';
    const names = exs.slice(0, 2).map((e) => e.name).join(', ');
    return `${exs.length} bài: ${names}${exs.length > 2 ? '…' : ''}`;
}
// Compact datasheet-style row (v2.14.0) — replaces the old multi-line
// SessionCard so the history list scans like a table: one row per log.
function LogRow({ log, onClick }) {
    const timeStr = formatTimeOfDay(log.startedAt ?? log.createdAt);
    return (_jsxs("button", { onClick: onClick, className: "w-full flex items-center justify-between gap-2 py-2 px-1 border-b border-border text-sm text-left hover:bg-card-2 active:scale-[0.99] transition-all", children: [_jsxs("span", { className: "flex-shrink-0 text-xs font-bold text-text-secondary whitespace-nowrap", children: [log.date ? `${formatDayOfWeekVi(log.date)} ${formatDateShort(log.date)}` : '—', timeStr ? ` · ${timeStr}` : ''] }), _jsxs("span", { className: "flex-1 min-w-0 truncate text-text-main", children: [summarizeExercises(log), log.location ? ` · 📍 ${log.location}` : ''] }), _jsxs("span", { className: "flex-shrink-0 text-xs text-text-secondary whitespace-nowrap", children: [log.totalDurationMinutes ?? 0, "\u2032 \u00B7 ", log.caloriesEstimate ?? 0, " kcal"] })] }));
}
function SectionHeader({ title, action }) {
    return (_jsxs("div", { className: "flex items-center justify-between mt-6 mb-2 px-1", children: [_jsx("h2", { className: "text-base font-black text-text-main", children: title }), action && (_jsx("button", { onClick: action.onClick, className: "text-xs font-semibold text-primary hover:underline", children: action.label }))] }));
}
export default function StatsPage() {
    const navigate = useNavigate();
    const { profile, firebaseUser } = useUserStore();
    const [heatmapLogs, setHeatmapLogs] = useState([]);
    const [recentLogs, setRecentLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [period, setPeriod] = useState('week');
    const [periodOffset, setPeriodOffset] = useState(0);
    const [chartsOpen, setChartsOpen] = useState(true);
    const [historySearch, setHistorySearch] = useState('');
    const uid = firebaseUser?.uid;
    useEffect(() => {
        if (!uid)
            return;
        setLoading(true);
        // allSettled: one failed query must not blank the whole page
        Promise.allSettled([
            getLogsForHeatmap(uid, '2000-01-01'),
            getRecentLogs(uid, 50),
        ]).then(([hm, recent]) => {
            if (hm.status === 'fulfilled')
                setHeatmapLogs(hm.value);
            if (recent.status === 'fulfilled')
                setRecentLogs(recent.value);
        }).finally(() => setLoading(false));
    }, [uid]);
    // heatmapLogs is the full-history source (like HistoryPage used it) — it
    // drives everything that needs "all logs", while recentLogs (last 50)
    // drives the week-grouped session list below.
    const logs = heatmapLogs;
    const streak = profile?.streak?.current || 0;
    const weeklyGoal = profile?.weeklyGoalMinutes || 150;
    const weeklyDone = profile?.weeklyStats?.totalMinutes || 0;
    const weeklyPct = Math.min(100, Math.round((weeklyDone / weeklyGoal) * 100));
    const now = new Date();
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const monthLogs = logs.filter((l) => (l.date || '') >= monthStart);
    const totalKcal = logs.reduce((s, l) => s + (l.caloriesEstimate || 0), 0);
    const totalTime = logs.reduce((s, l) => s + (l.totalDurationMinutes || 0), 0);
    const topExercise = getTopExercise(logs);
    const allPRs = sortPRsByRecency(computePRs(logs));
    const prs = allPRs.slice(0, 6);
    const volumeProgress = getVolumeProgress(logs);
    const { start: periodStart, end: periodEnd } = getPeriodRange(period, periodOffset);
    const periodLogs = logs.filter(l => (l.date || '') >= periodStart && (l.date || '') <= periodEnd);
    const { start: prevPeriodStart, end: prevPeriodEnd } = getPeriodRange(period, periodOffset - 1);
    const prevPeriodLogs = logs.filter(l => (l.date || '') >= prevPeriodStart && (l.date || '') <= prevPeriodEnd);
    const periodLabel = getPeriodLabel(period, periodOffset);
    // Elapsed days in the period being viewed, and the previous period's day
    // count to compare it against. Only the current (offset 0) period is
    // "to date" (partial); anything else is already a closed/full period, so
    // there prevPeriodDays is pinned to periodDays — a no-op proration ratio,
    // since a day-count mismatch between two closed periods (31-day Jan vs
    // 28-day Feb) is calendar noise, not a real pace signal.
    const periodDays = daysBetween(periodStart, periodEnd) + 1;
    const prevPeriodDays = periodOffset === 0 ? daysBetween(prevPeriodStart, prevPeriodEnd) + 1 : periodDays;
    // Coach's own previous-period window, truncated to the SAME elapsed-day
    // count as the current period (unlike prevPeriodLogs/prevPeriodDays above,
    // which ExercisePeriodTable prorates against the full previous period).
    // Sessions aren't spread evenly (e.g. only Mon/Wed/Fri), so a partial
    // current period compared against a full previous period would show a
    // misleadingly large negative delta early in the period.
    const coachPrevPeriodEnd = addDaysString(prevPeriodStart, periodDays - 1);
    const coachPrevPeriodLogs = logs.filter(l => (l.date || '') >= prevPeriodStart && (l.date || '') <= coachPrevPeriodEnd);
    const periodMinutes = periodLogs.reduce((s, l) => s + (l.totalDurationMinutes || 0), 0);
    const periodKcal = periodLogs.reduce((s, l) => s + (l.caloriesEstimate || 0), 0);
    const periodSessions = periodLogs.length;
    const categoryStats = new Map();
    for (const log of periodLogs) {
        for (const ex of log.exercises || []) {
            const mins = exerciseMinutes(ex);
            const e = categoryStats.get(ex.category) || { minutes: 0, count: 0 };
            categoryStats.set(ex.category, { minutes: e.minutes + mins, count: e.count + 1 });
        }
    }
    const maxCatMinutes = Math.max(...Array.from(categoryStats.values()).map(v => v.minutes), 1);
    // Sport frequency — pure counts (how many times played in the period),
    // no % / target math. Sport is deliberately NOT part of the goal/weekly-
    // plan scoring system (see weeklyPlan.ts's isSportGoal), just tracked as
    // a lightweight stat here.
    const sportStats = new Map();
    for (const log of periodLogs) {
        for (const ex of log.exercises || []) {
            if (ex.category !== 'sport')
                continue;
            const e = sportStats.get(ex.presetId) || { name: ex.name, count: 0 };
            sportStats.set(ex.presetId, { name: e.name, count: e.count + 1 });
        }
    }
    const historyLogs = historySearch.trim()
        ? recentLogs.filter((l) => l.location && normalizeSearch(l.location).includes(normalizeSearch(historySearch)))
        : recentLogs;
    const weekGroups = groupByWeek(historyLogs);
    if (loading) {
        return (_jsx("div", { className: "flex justify-center items-center h-64", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) }));
    }
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [_jsx("h1", { className: "text-2xl font-black text-text-main mb-4", children: "Th\u1ED1ng k\u00EA" }), _jsxs("div", { className: "sticky top-0 z-40 bg-background pt-1 pb-3 -mx-4 px-4 md:-mx-8 md:px-8", children: [_jsx("div", { className: "flex gap-1 p-1 bg-card-2 rounded-xl mb-3", children: ['week', 'month', 'quarter'].map(p => (_jsx("button", { onClick: () => { setPeriod(p); setPeriodOffset(0); }, className: `flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${period === p ? 'bg-card shadow-sm text-primary' : 'text-text-secondary'}`, children: p === 'week' ? 'Tuần' : p === 'month' ? 'Tháng' : '3 tháng' }, p))) }), _jsxs("div", { className: "flex items-center justify-between", children: [_jsx("button", { onClick: () => setPeriodOffset(o => o - 1), "aria-label": "K\u1EF3 tr\u01B0\u1EDBc", className: "w-8 h-8 flex items-center justify-center rounded-lg bg-card-2 text-text-secondary hover:text-primary active:scale-95 transition-all flex-shrink-0", children: _jsx(ChevronLeft, { size: 16 }) }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-sm font-black text-text-main", children: periodLabel }), periodOffset !== 0 && (_jsx("button", { onClick: () => setPeriodOffset(0), className: "text-xs font-bold text-primary underline underline-offset-2", children: "H\u00F4m nay" }))] }), _jsx("button", { onClick: () => setPeriodOffset(o => Math.min(0, o + 1)), disabled: periodOffset === 0, "aria-label": "K\u1EF3 sau", className: "w-8 h-8 flex items-center justify-center rounded-lg bg-card-2 text-text-secondary hover:text-primary active:scale-95 transition-all disabled:opacity-30 disabled:pointer-events-none flex-shrink-0", children: _jsx(ChevronRight, { size: 16 }) })] })] }), _jsx(CoachInsights, { allLogs: logs, periodLogs: periodLogs, prevPeriodLogs: coachPrevPeriodLogs, profile: profile, periodLabel: periodLabel, periodDays: periodDays, prevPeriodDays: periodDays, periodStart: periodStart, periodEnd: periodEnd, prevPeriodStart: prevPeriodStart, prevPeriodEnd: coachPrevPeriodEnd }), _jsx(SectionHeader, { title: "T\u1ED5ng quan" }), _jsxs("button", { onClick: () => navigate('/stats/monthly'), "data-testid": "open-monthly-report", className: "w-full flex items-center justify-between gap-3 bg-card border border-border rounded-2xl p-4 mb-4 hover:border-primary/40 transition-colors text-left", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-bold text-text-main text-sm", children: "\uD83D\uDCC5 B\u00E1o c\u00E1o th\u00E1ng" }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5 truncate", children: "T\u1ED5ng k\u1EBFt bu\u1ED5i t\u1EADp, k\u1EF7 l\u1EE5c m\u1EDBi, nh\u00F3m c\u01A1 \u2014 so v\u1EDBi th\u00E1ng tr\u01B0\u1EDBc" })] }), _jsx(ChevronRight, { size: 18, className: "text-text-secondary flex-shrink-0" })] }), _jsxs("div", { className: "grid grid-cols-3 gap-2 mb-4", children: [_jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-primary", children: periodSessions }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "bu\u1ED5i t\u1EADp" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-text-main", children: periodMinutes }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "ph\u00FAt" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-text-main", children: periodKcal.toLocaleString() }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "kcal" })] })] }), _jsxs("div", { className: "bg-primary rounded-2xl p-5 mb-4 text-white", children: [_jsxs("div", { className: "flex items-center gap-2 mb-3", children: [_jsx(Flame, { size: 24, className: "text-white" }), _jsxs("div", { children: [_jsx("p", { className: "text-4xl font-black", children: streak }), _jsx("p", { className: "text-sm opacity-80", children: "ng\u00E0y li\u00EAn ti\u1EBFp" })] })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3 mt-3", children: [_jsxs("div", { className: "bg-white/20 rounded-xl p-3", children: [_jsx("p", { className: "text-xl font-black", children: monthLogs.length }), _jsx("p", { className: "text-xs opacity-80", children: "bu\u1ED5i th\u00E1ng n\u00E0y" })] }), _jsxs("div", { className: "bg-white/20 rounded-xl p-3", children: [_jsx("p", { className: "text-xl font-black", children: totalKcal.toLocaleString() }), _jsx("p", { className: "text-xs opacity-80", children: "kcal t\u1ED5ng" })] })] })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("div", { className: "flex justify-between items-center mb-2", children: [_jsx("span", { className: "text-sm font-semibold text-text-main", children: "M\u1EE5c ti\u00EAu tu\u1EA7n" }), _jsxs("span", { className: "text-sm font-bold text-primary", children: [weeklyDone, "/", weeklyGoal, " ph\u00FAt"] })] }), _jsx("div", { className: "h-2.5 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full transition-all", style: { width: `${weeklyPct}%` } }) }), _jsxs("p", { className: "text-xs text-text-secondary mt-1", children: [weeklyPct, "% ho\u00E0n th\u00E0nh"] })] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3 mb-4", children: [_jsxs("div", { className: "bg-card border border-border rounded-2xl p-4", children: [_jsx("p", { className: "text-2xl font-black text-primary", children: totalTime }), _jsx("p", { className: "text-xs text-text-secondary mt-1", children: "t\u1ED5ng ph\u00FAt t\u1EADp" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-4", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: totalKcal.toLocaleString() }), _jsx("p", { className: "text-xs text-text-secondary mt-1", children: "t\u1ED5ng kcal" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-4", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: logs.length }), _jsx("p", { className: "text-xs text-text-secondary mt-1", children: "t\u1ED5ng bu\u1ED5i t\u1EADp" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-4", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: profile?.streak?.longest || 0 }), _jsx("p", { className: "text-xs text-text-secondary mt-1", children: "chu\u1ED7i d\u00E0i nh\u1EA5t (to\u00E0n th\u1EDDi gian)" })] })] }), _jsx(WeeklyPlanCard, { logs: logs, profile: profile }), _jsx(SectionHeader, { title: "Bi\u1EC3u \u0111\u1ED3" }), _jsxs("div", { className: "mb-1", children: [_jsxs("button", { onClick: () => setChartsOpen((o) => !o), className: "w-full flex items-center justify-between px-1 py-2 mb-1", children: [_jsx("span", { className: "text-sm font-black text-text-main", children: "\uD83D\uDCC8 Xu h\u01B0\u1EDBng & ph\u00E2n b\u1ED5" }), chartsOpen ? _jsx(ChevronUp, { size: 16, className: "text-text-secondary" }) : _jsx(ChevronDown, { size: 16, className: "text-text-secondary" })] }), chartsOpen && (_jsxs(_Fragment, { children: [_jsx(DailyExerciseChart, { periodLogs: periodLogs }), _jsx(WeeklyVolumeChart, { logs: logs }), _jsx(MuscleBalanceChart, { periodLogs: periodLogs })] }))] }), _jsx(ActivityHeatmap, { allLogs: heatmapLogs, periodLogs: periodLogs }), _jsx(MonthCalendar, { logs: heatmapLogs, onDayClick: (dateStr) => navigate(`/history/day/${dateStr}`) }), _jsx(SectionHeader, { title: "Chi ti\u1EBFt b\u00E0i t\u1EADp" }), _jsx(ExercisePeriodTable, { periodLogs: periodLogs, prevPeriodLogs: prevPeriodLogs, presets: SYSTEM_PRESETS, periodDays: periodDays, prevPeriodDays: prevPeriodDays }), categoryStats.size > 0 && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "Theo lo\u1EA1i b\u00E0i t\u1EADp" }), _jsx("div", { className: "space-y-2.5", children: Array.from(categoryStats.entries())
                            .sort((a, b) => b[1].minutes - a[1].minutes)
                            .map(([cat, { minutes, count }]) => (_jsxs("div", { children: [_jsxs("div", { className: "flex justify-between text-xs mb-1", children: [_jsx("span", { className: "font-semibold", style: { color: CATEGORY_COLORS_STATS[cat] || '#8A8A8A' }, children: CATEGORY_LABELS[cat] || cat }), _jsxs("span", { className: "text-text-muted", children: [Math.round(minutes), " ph\u00FAt \u00B7 ", count, " b\u00E0i"] })] }), _jsx("div", { className: "h-1.5 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full rounded-full transition-all", style: { width: `${(minutes / maxCatMinutes) * 100}%`, backgroundColor: CATEGORY_COLORS_STATS[cat] || '#8A8A8A' } }) })] }, cat))) })] })), sportStats.size > 0 && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "T\u1EA7n su\u1EA5t th\u1EC3 thao" }), _jsx("div", { className: "space-y-2", children: Array.from(sportStats.values())
                            .sort((a, b) => b.count - a.count)
                            .map((s) => (_jsxs("div", { className: "flex items-center justify-between text-sm", children: [_jsx("span", { className: "text-text-main", children: s.name }), _jsxs("span", { className: "text-text-secondary font-semibold", children: [s.count, " l\u1EA7n"] })] }, s.name))) })] })), volumeProgress.length > 0 && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "Kh\u1ED1i l\u01B0\u1EE3ng t\u1EA1 tu\u1EA7n n\u00E0y vs tu\u1EA7n tr\u01B0\u1EDBc (kg)" }), _jsx("div", { className: "space-y-3", children: volumeProgress.map((v) => {
                            const max = Math.max(v.thisWeek, v.lastWeek, 1);
                            const neutral = v.delta === 0 || v.lastWeek === 0;
                            const positive = v.delta > 0;
                            return (_jsxs("div", { children: [_jsxs("div", { className: "flex justify-between text-xs mb-1", children: [_jsx("span", { className: "truncate max-w-[120px] text-text-secondary", children: v.name }), !neutral && (_jsxs("span", { className: `font-bold ${positive ? 'text-success' : 'text-danger'}`, children: [positive ? '▲' : '▼', " ", Math.abs(v.delta), "%"] }))] }), _jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("span", { className: "text-xs text-text-muted w-16 flex-shrink-0", children: "Tu\u1EA7n n\u00E0y" }), _jsx("div", { className: "flex-1 h-2 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full transition-all", style: { width: `${(v.thisWeek / max) * 100}%` } }) }), _jsxs("span", { className: "text-xs text-text-secondary w-14 text-right flex-shrink-0", children: [v.thisWeek, " kg"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-text-muted w-16 flex-shrink-0", children: "Tu\u1EA7n tr\u01B0\u1EDBc" }), _jsx("div", { className: "flex-1 h-2 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-text-secondary rounded-full transition-all", style: { width: `${(v.lastWeek / max) * 100}%` } }) }), _jsxs("span", { className: "text-xs text-text-secondary w-14 text-right flex-shrink-0", children: [v.lastWeek, " kg"] })] })] }, v.name));
                        }) })] })), topExercise && (_jsxs("div", { className: "bg-primary-light border border-primary/20 rounded-2xl p-4 mb-4 flex items-center gap-3", children: [_jsx(Trophy, { size: 20, className: "text-primary flex-shrink-0" }), _jsxs("div", { children: [_jsx("p", { className: "text-xs text-text-secondary", children: "B\u00E0i t\u1EADp t\u1EADp nhi\u1EC1u nh\u1EA5t (to\u00E0n th\u1EDDi gian)" }), _jsx("p", { className: "font-bold text-text-main text-sm", children: topExercise })] })] })), _jsx(SectionHeader, { title: "K\u1EF7 l\u1EE5c & Th\u00E0nh t\u1EF1u", action: allPRs.length > 6 ? { label: 'Xem tất cả', onClick: () => navigate('/stats/records') } : undefined }), prs.length > 0 && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("p", { className: "text-sm font-bold text-text-main mb-3", children: ["K\u1EF7 l\u1EE5c c\u00E1 nh\u00E2n \uD83C\uDFC6 ", _jsx("span", { className: "font-normal text-text-muted text-xs", children: "(to\u00E0n th\u1EDDi gian)" })] }), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-3 gap-2", children: prs.map((pr) => (_jsxs("button", { onClick: () => navigate(`/stats/exercise/${pr.presetId}`), className: "bg-card-2 rounded-xl p-3 text-left hover:bg-primary-light transition-colors", children: [_jsx("p", { className: "text-xs text-text-secondary mb-0.5 truncate", children: pr.name }), _jsx("p", { className: "font-black text-text-main text-sm", children: getPRLabel(pr) }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: pr.achievedDate })] }, pr.presetId))) })] })), _jsx(AchievementsCard, { logs: logs, profile: profile }), _jsx(SectionHeader, { title: "L\u1ECBch s\u1EED" }), recentLogs.length > 0 && (_jsxs("div", { className: "relative mb-3", children: [_jsx(Search, { size: 16, className: "absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" }), _jsx("input", { type: "text", value: historySearch, onChange: (e) => setHistorySearch(e.target.value), placeholder: "T\u00ECm theo \u0111\u1ECBa \u0111i\u1EC3m...", className: "w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-text-main focus:border-primary outline-none transition-colors" })] })), recentLogs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("p", { className: "text-4xl mb-3", children: "\uD83D\uDCCB" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Ch\u01B0a c\u00F3 bu\u1ED5i t\u1EADp n\u00E0o \u0111\u01B0\u1EE3c ghi l\u1EA1i" })] })) : historyLogs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("p", { className: "text-4xl mb-3", children: "\uD83D\uDD0D" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Kh\u00F4ng t\u00ECm th\u1EA5y bu\u1ED5i t\u1EADp n\u00E0o \u1EDF \u0111\u1ECBa \u0111i\u1EC3m n\u00E0y" })] })) : (_jsx("div", { className: "bg-card rounded-2xl border border-border px-3 pt-1 mb-4", children: weekGroups.map(({ label, logs: wLogs }) => (_jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-3 pt-3 pb-1", children: [_jsx("p", { className: "text-xs font-black text-text-secondary tracking-wide uppercase", children: label }), _jsx("div", { className: "flex-1 h-px bg-border" }), _jsxs("p", { className: "text-xs text-text-muted", children: [wLogs.length, " bu\u1ED5i"] })] }), _jsx("div", { children: wLogs.map((log) => (_jsx(LogRow, { log: log, onClick: () => navigate(`/history/day/${log.date}`) }, log.id))) })] }, label))) })), _jsx("button", { onClick: () => navigate('/programs'), className: "w-full py-4 border border-border rounded-2xl text-sm font-semibold text-text-secondary hover:border-primary hover:text-primary transition-colors", children: "Xem ch\u01B0\u01A1ng tr\u00ECnh t\u1EADp \u2192" })] }));
}
