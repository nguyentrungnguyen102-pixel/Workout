import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { computeAchievements } from '../lib/achievements';
const GROUP_ORDER = ['streak', 'sessions', 'minutes', 'pr', 'consistency', 'variety', 'dumbbell_sessions'];
function AchievementBadge({ a }) {
    if (a.unlocked) {
        return (_jsxs("div", { className: "bg-primary-light border border-primary/20 rounded-xl p-3 flex flex-col items-center text-center gap-1", children: [_jsx("span", { className: "text-2xl leading-none", children: a.icon }), _jsx("p", { className: "text-[11px] font-bold text-primary leading-tight", children: a.title })] }));
    }
    const pct = Math.max(0, Math.min(100, Math.round((a.current / a.target) * 100)));
    const remain = Math.max(0, a.target - a.current);
    return (_jsxs("div", { className: "bg-card-2 rounded-xl p-3 flex flex-col items-center text-center gap-1 opacity-50", children: [_jsx("span", { className: "text-2xl leading-none", children: a.icon }), _jsx("p", { className: "text-[11px] font-bold text-text-muted leading-tight", children: a.title }), _jsx("div", { className: "w-full h-1.5 bg-border rounded-full overflow-hidden mt-1", children: _jsx("div", { className: "h-full bg-text-muted rounded-full", style: { width: `${pct}%` } }) }), _jsxs("p", { className: "text-[10px] text-text-muted", children: ["c\u00F2n ", remain] })] }));
}
export default function AchievementsCard({ logs, profile }) {
    const [expanded, setExpanded] = useState(false);
    if (!logs || logs.length === 0)
        return null;
    const achievements = computeAchievements(logs, profile);
    const unlockedCount = achievements.filter((a) => a.unlocked).length;
    const total = achievements.length;
    // Compact view: per group, show the highest-tier unlocked badge (the
    // trophy already earned) plus the next locked milestone (what's coming).
    const summary = [];
    for (const group of GROUP_ORDER) {
        const groupAchievements = achievements.filter((a) => a.group === group);
        const unlocked = groupAchievements.filter((a) => a.unlocked);
        const locked = groupAchievements.filter((a) => !a.unlocked);
        if (unlocked.length > 0)
            summary.push(unlocked[unlocked.length - 1]);
        if (locked.length > 0)
            summary.push(locked[0]);
    }
    const displayList = expanded ? achievements : summary;
    const canExpand = achievements.length > summary.length;
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsxs("p", { className: "text-sm font-bold text-text-main", children: ["\uD83C\uDFC5 Th\u00E0nh t\u1EF1u ", _jsx("span", { className: "font-normal text-text-muted text-xs", children: "(to\u00E0n th\u1EDDi gian)" })] }), _jsxs("p", { className: "text-sm font-black text-primary", children: [unlockedCount, "/", total, " huy hi\u1EC7u"] })] }), _jsx("div", { className: "grid grid-cols-3 md:grid-cols-4 gap-2", children: displayList.map((a) => (_jsx(AchievementBadge, { a: a }, a.id))) }), canExpand && (_jsx("button", { type: "button", onClick: () => setExpanded((e) => !e), className: "w-full text-center text-xs font-semibold text-primary mt-3 py-1.5 hover:underline", children: expanded ? 'Thu gọn ↑' : 'Xem tất cả →' }))] }));
}
