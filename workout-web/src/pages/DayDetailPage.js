import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { getLogsForDate } from '../services/workoutService';
import { buildDayTimeline, aggregateExercises } from '../lib/dayTimeline';
import { formatAmount } from '../lib/format';
function formatDateViLong(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    const weekday = d.toLocaleDateString('vi-VN', { weekday: 'long' });
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${weekday}, ${day}/${month}/${year}`;
}
export default function DayDetailPage() {
    const { date } = useParams();
    const navigate = useNavigate();
    const { firebaseUser } = useUserStore();
    const { setDraftFromLog } = useWorkoutStore();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const uid = firebaseUser?.uid;
    useEffect(() => {
        if (!uid || !date)
            return;
        setLoading(true);
        getLogsForDate(uid, date)
            .then(setLogs)
            .catch(() => setLogs([]))
            .finally(() => setLoading(false));
    }, [uid, date]);
    const timeline = buildDayTimeline(logs);
    const totalMinutes = logs.reduce((s, l) => s + l.totalDurationMinutes, 0);
    const totalKcal = logs.reduce((s, l) => s + l.caloriesEstimate, 0);
    const handleRepeatDay = () => {
        if (logs.length === 0)
            return;
        const aggregated = aggregateExercises(logs);
        setDraftFromLog({ ...logs[0], exercises: aggregated });
        navigate('/');
    };
    if (loading) {
        return (_jsx("div", { className: "flex items-center justify-center h-64", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) }));
    }
    if (!date) {
        return (_jsxs("div", { className: "px-4 pt-6", children: [_jsxs("button", { onClick: () => navigate('/history'), className: "flex items-center gap-2 text-text-secondary mb-4", children: [_jsx(ArrowLeft, { size: 18 }), " Quay l\u1EA1i"] }), _jsx("p", { className: "text-center text-text-secondary py-10", children: "Kh\u00F4ng t\u00ECm th\u1EA5y ng\u00E0y" })] }));
    }
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("button", { onClick: () => navigate('/history'), className: "flex items-center gap-1.5 text-text-secondary hover:text-text-main transition-colors", children: [_jsx(ArrowLeft, { size: 18 }), _jsx("span", { className: "text-sm font-semibold", children: "L\u1ECBch s\u1EED" })] }), logs.length > 0 && (_jsxs("button", { onClick: handleRepeatDay, className: "flex items-center gap-1.5 bg-primary text-white text-sm font-bold px-4 py-2 rounded-xl", children: [_jsx(RotateCcw, { size: 14 }), "T\u1EADp l\u1EA1i"] }))] }), _jsx("div", { className: "mb-5", children: _jsx("h1", { className: "text-xl font-black text-text-main", children: formatDateViLong(date) }) }), logs.length > 0 && (_jsxs("div", { className: "grid grid-cols-2 gap-3 mb-5", children: [_jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-primary", children: totalMinutes }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "ph\u00FAt" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-text-main", children: totalKcal }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "kcal" })] })] })), logs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("p", { className: "text-4xl mb-3", children: "\uD83D\uDCCB" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Kh\u00F4ng c\u00F3 bu\u1ED5i t\u1EADp n\u00E0o ng\u00E0y n\u00E0y" })] })) : (_jsxs("div", { className: "bg-card rounded-2xl border border-border overflow-hidden", children: [_jsx("div", { className: "px-4 py-3 border-b border-border", children: _jsxs("p", { className: "text-sm font-bold text-text-main", children: ["Chi ti\u1EBFt ng\u00E0y (", timeline.length, " b\u00E0i)"] }) }), _jsx("div", { className: "divide-y divide-border", children: timeline.map((item, idx) => (_jsxs("div", { className: "flex items-center gap-3 px-4 py-3", children: [item.time && (_jsx("span", { className: "text-xs font-bold text-primary flex-shrink-0 w-12", children: item.time })), _jsx("span", { className: "font-semibold text-text-main text-sm flex-1", children: item.name }), _jsx("span", { className: "text-sm text-text-secondary", children: formatAmount(item.ex) })] }, idx))) })] }))] }));
}
