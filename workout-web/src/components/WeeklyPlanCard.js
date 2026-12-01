import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { computeWeeklyPlan, mondayOf } from '../lib/weeklyPlan';
import { todayString, daysAgoString } from '../lib/date';
// Same display convention as GoalsStrip's formatGoalLabel: reps show as
// "x/y cái", durations show minutes once the target reaches a minute —
// never raw seconds.
function formatItemProgress(it) {
    if (!it.isDuration)
        return `${it.done}/${it.target} cái`;
    if (it.target >= 60)
        return `${Math.round(it.done / 60)}/${Math.round(it.target / 60)} phút`;
    return `${it.done}/${it.target}s`;
}
// Tips always carry the concrete numbers, not just a percentage — "hụt 30%"
// alone was unreadable per owner feedback.
function buildTip(thisWeek, lastWeek) {
    if (thisWeek.score >= 100)
        return '💡 Tuyệt vời! Đạt 100% kế hoạch tuần 🎉';
    if (lastWeek && lastWeek.items.length > 0) {
        const worst = lastWeek.items.reduce((min, it) => (it.pct < min.pct ? it : min), lastWeek.items[0]);
        if (worst.pct < 70) {
            return `💡 Tuần trước hụt ${worst.name}: chỉ đạt ${formatItemProgress(worst)} (${worst.pct}%) — ưu tiên bài này tuần này`;
        }
    }
    // Point at this week's weakest goal with the exact remaining amount.
    if (thisWeek.items.length > 0) {
        const worstNow = thisWeek.items.reduce((min, it) => (it.pct < min.pct ? it : min), thisWeek.items[0]);
        if (worstNow.pct < 100) {
            const remain = Math.max(0, worstNow.target - worstNow.done);
            const remainLabel = worstNow.isDuration
                ? (worstNow.target >= 60 ? `${Math.round(remain / 60)} phút` : `${remain}s`)
                : `${remain} cái`;
            return `💡 ${worstNow.name} đang ${formatItemProgress(worstNow)} (${worstNow.pct}%) — còn thiếu ${remainLabel} nữa`;
        }
    }
    if (lastWeek) {
        const delta = thisWeek.score - lastWeek.score;
        if (delta > 0)
            return `💡 Duy trì phong độ — hơn tuần trước ${delta}%!`;
    }
    return '💡 Duy trì phong độ tập luyện!';
}
export default function WeeklyPlanCard({ logs, profile }) {
    const [expanded, setExpanded] = useState(false);
    const { thisWeek, lastWeek } = useMemo(() => {
        const thisWeekStart = mondayOf(todayString());
        const lastWeekStart = mondayOf(daysAgoString(7));
        return {
            thisWeek: computeWeeklyPlan(logs, profile, thisWeekStart),
            lastWeek: computeWeeklyPlan(logs, profile, lastWeekStart),
        };
    }, [logs, profile]);
    if (!thisWeek && !lastWeek)
        return null;
    // If only last week had scoreable goals/minutes (e.g. user just disabled
    // all goals and removed weeklyGoalMinutes), there's nothing meaningful to
    // show for "this week" — hide rather than render a broken 0-only card.
    if (!thisWeek)
        return null;
    const delta = lastWeek ? thisWeek.score - lastWeek.score : null;
    const tip = buildTip(thisWeek, lastWeek);
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("p", { className: "text-xs font-bold text-text-secondary mb-2", children: ["\uD83D\uDCCB K\u1EBF ho\u1EA1ch tu\u1EA7n ", _jsx("span", { className: "font-normal text-text-muted", children: "(lu\u00F4n theo tu\u1EA7n th\u1EF1c t\u1EBF)" })] }), _jsxs("div", { className: "flex items-end gap-2 mb-3", children: [_jsxs("span", { className: "text-3xl font-black text-primary", children: [thisWeek.score, "%"] }), delta !== null && delta !== 0 && (_jsxs("span", { className: `text-xs font-bold mb-1 ${delta > 0 ? 'text-success' : 'text-danger'}`, children: [delta > 0 ? '▲' : '▼', " ", Math.abs(delta), "%"] }))] }), _jsxs("div", { className: "space-y-2 mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-text-muted w-16 flex-shrink-0", children: "Tu\u1EA7n n\u00E0y" }), _jsx("div", { className: "flex-1 h-2 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full transition-all", style: { width: `${thisWeek.score}%` } }) }), _jsxs("span", { className: "text-xs text-text-secondary w-10 text-right flex-shrink-0", children: [thisWeek.score, "%"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-text-muted w-16 flex-shrink-0", children: "Tu\u1EA7n tr\u01B0\u1EDBc" }), _jsx("div", { className: "flex-1 h-2 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-text-secondary rounded-full transition-all", style: { width: `${lastWeek ? lastWeek.score : 0}%` } }) }), _jsx("span", { className: "text-xs text-text-secondary w-10 text-right flex-shrink-0", children: lastWeek ? `${lastWeek.score}%` : '—' })] })] }), _jsxs("button", { onClick: () => setExpanded((e) => !e), className: "w-full flex items-center justify-center gap-1 text-xs font-semibold text-text-secondary py-1 border-t border-border", children: [expanded ? 'Thu gọn' : 'Xem chi tiết', expanded ? _jsx(ChevronUp, { size: 14 }) : _jsx(ChevronDown, { size: 14 })] }), expanded && (_jsx("div", { className: "mt-2 space-y-3", children: thisWeek.items.map((it) => {
                    const prev = lastWeek?.items.find((p) => p.presetId === it.presetId) ?? null;
                    return (_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-text-main truncate mb-1", children: it.name }), _jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("span", { className: "text-[10px] text-text-muted w-14 flex-shrink-0", children: "Tu\u1EA7n n\u00E0y" }), _jsx("div", { className: "flex-1 h-1.5 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: `h-full rounded-full transition-all ${it.pct >= 100 ? 'bg-success' : 'bg-primary'}`, style: { width: `${it.pct}%` } }) }), _jsxs("span", { className: "text-[11px] text-text-secondary w-24 text-right flex-shrink-0", children: [formatItemProgress(it), " (", it.pct, "%)"] })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-[10px] text-text-muted w-14 flex-shrink-0", children: "Tu\u1EA7n tr\u01B0\u1EDBc" }), _jsx("div", { className: "flex-1 h-1.5 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: "h-full rounded-full bg-text-secondary transition-all", style: { width: `${prev ? prev.pct : 0}%` } }) }), _jsx("span", { className: "text-[11px] text-text-muted w-24 text-right flex-shrink-0", children: prev ? `${formatItemProgress(prev)} (${prev.pct}%)` : 'chưa có dữ liệu' })] })] }, it.presetId));
                }) })), _jsx("p", { className: "text-xs text-text-secondary mt-3 pt-2 border-t border-border", children: tip })] }));
}
