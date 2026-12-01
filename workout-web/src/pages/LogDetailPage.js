import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, Clock, Pencil, Trash2, Share2 } from 'lucide-react';
import { useWorkoutStore } from '../stores/workoutStore';
import { getLogById, softDeleteLog, restoreLog } from '../services/workoutService';
import { formatTimeOfDay } from '../lib/date';
import { formatAmount } from '../lib/format';
import { buildLogShareText } from '../lib/shareText';
function formatDateVi(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' });
}
export default function LogDetailPage() {
    const { logId } = useParams();
    const navigate = useNavigate();
    const { setDraftFromLog, startEditLog } = useWorkoutStore();
    const [log, setLog] = useState(null);
    const [loading, setLoading] = useState(true);
    const [deletedToast, setDeletedToast] = useState(false);
    const [toast, setToast] = useState('');
    // Holds the pending "navigate away after undo window" timer so the Hoàn
    // tác button can cancel it, and so it gets cleared on unmount.
    const undoTimerRef = useRef();
    const toastTimerRef = useRef();
    useEffect(() => {
        if (!logId)
            return;
        setLoading(true);
        getLogById(logId)
            .then(setLog)
            .catch(() => setLog(null))
            .finally(() => setLoading(false));
    }, [logId]);
    useEffect(() => () => {
        if (undoTimerRef.current)
            clearTimeout(undoTimerRef.current);
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
    }, []);
    const handleRepeat = () => {
        if (!log)
            return;
        setDraftFromLog(log);
        navigate('/');
    };
    const handleEdit = () => {
        if (!log)
            return;
        startEditLog(log);
        navigate('/');
    };
    const handleDelete = () => {
        if (!log || !logId)
            return;
        if (!confirm('Xoá buổi tập này? Bạn có vài giây để hoàn tác.'))
            return;
        softDeleteLog(logId).catch(() => { });
        setDeletedToast(true);
        if (undoTimerRef.current)
            clearTimeout(undoTimerRef.current);
        undoTimerRef.current = setTimeout(() => navigate('/history'), 4000);
    };
    const handleUndoDelete = () => {
        if (!logId)
            return;
        if (undoTimerRef.current)
            clearTimeout(undoTimerRef.current);
        setDeletedToast(false);
        restoreLog(logId).catch(() => { });
    };
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2000);
    };
    const handleShare = async () => {
        if (!log)
            return;
        const text = buildLogShareText(log, formatDateVi(log.date));
        // navigator.share isn't available on desktop Chrome/Firefox and requires
        // a secure context — clipboard copy is the universal fallback so the
        // button always does something useful.
        if (navigator.share) {
            try {
                await navigator.share({ text, title: 'Buổi tập của tôi' });
            }
            catch {
                // User cancelled the native share sheet — not an error, do nothing.
            }
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            showToast('📋 Đã copy tóm tắt buổi tập');
        }
        catch {
            showToast('Không thể chia sẻ trên trình duyệt này');
        }
    };
    if (loading) {
        return (_jsx("div", { className: "flex items-center justify-center h-64", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) }));
    }
    if (!log) {
        return (_jsxs("div", { className: "px-4 pt-6", children: [_jsxs("button", { onClick: () => navigate('/history'), className: "flex items-center gap-2 text-text-secondary mb-4", children: [_jsx(ArrowLeft, { size: 18 }), " Quay l\u1EA1i"] }), _jsx("p", { className: "text-center text-text-secondary py-10", children: "Kh\u00F4ng t\u00ECm th\u1EA5y bu\u1ED5i t\u1EADp" })] }));
    }
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [deletedToast && (_jsxs("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-text-main text-background text-sm font-semibold py-3 px-4 rounded-xl z-50 flex items-center justify-between gap-3", children: [_jsx("span", { children: "\u0110\u00E3 xo\u00E1 bu\u1ED5i t\u1EADp" }), _jsx("button", { onClick: handleUndoDelete, className: "font-black text-primary flex-shrink-0", children: "Ho\u00E0n t\u00E1c" })] })), toast && (_jsx("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50", children: toast })), _jsxs("div", { className: "flex items-center justify-between mb-5 gap-2", children: [_jsxs("button", { onClick: () => navigate('/history'), className: "flex items-center gap-1.5 text-text-secondary hover:text-text-main transition-colors flex-shrink-0", children: [_jsx(ArrowLeft, { size: 18 }), _jsx("span", { className: "text-sm font-semibold", children: "L\u1ECBch s\u1EED" })] }), _jsxs("div", { className: "flex items-center gap-2 flex-shrink-0", children: [_jsx("button", { onClick: handleEdit, "aria-label": "S\u1EEDa bu\u1ED5i t\u1EADp", className: "p-2 rounded-xl border border-border text-text-secondary hover:text-text-main hover:bg-card-2 transition-colors", children: _jsx(Pencil, { size: 15 }) }), _jsx("button", { onClick: handleDelete, "aria-label": "Xo\u00E1 bu\u1ED5i t\u1EADp", className: "p-2 rounded-xl border border-danger-light text-danger hover:bg-danger-light transition-colors", children: _jsx(Trash2, { size: 15 }) }), _jsx("button", { onClick: handleShare, "aria-label": "Chia s\u1EBB bu\u1ED5i t\u1EADp", className: "flex items-center justify-center w-9 h-9 border border-border rounded-xl text-text-secondary hover:text-text-main transition-colors", children: _jsx(Share2, { size: 16 }) }), _jsxs("button", { onClick: handleRepeat, className: "flex items-center gap-1.5 bg-primary text-white text-sm font-bold px-4 py-2 rounded-xl", children: [_jsx(RotateCcw, { size: 14 }), "T\u1EADp l\u1EA1i"] })] })] }), _jsxs("div", { className: "mb-5", children: [_jsx("h1", { className: "text-xl font-black text-text-main", children: formatDateVi(log.date) }), formatTimeOfDay(log.startedAt) && (_jsxs("div", { className: "flex items-center gap-1.5 mt-1", children: [_jsx(Clock, { size: 13, className: "text-text-secondary" }), _jsxs("span", { className: "text-sm text-text-secondary", children: ["B\u1EAFt \u0111\u1EA7u l\u00FAc ", formatTimeOfDay(log.startedAt)] })] }))] }), _jsxs("div", { className: "grid grid-cols-2 gap-3 mb-5", children: [_jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-primary", children: log.totalDurationMinutes }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "ph\u00FAt" })] }), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 text-center", children: [_jsx("p", { className: "text-xl font-black text-text-main", children: log.caloriesEstimate }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "kcal" })] })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border overflow-hidden mb-5", children: [_jsx("div", { className: "px-4 py-3 border-b border-border", children: _jsxs("p", { className: "text-sm font-bold text-text-main", children: ["B\u00E0i t\u1EADp (", log.exercises.length, ")"] }) }), _jsx("div", { className: "divide-y divide-border", children: log.exercises.map((ex, i) => (_jsxs("div", { className: "flex items-center justify-between px-4 py-3", children: [_jsx("p", { className: "font-semibold text-text-main text-sm", children: ex.name }), _jsx("p", { className: "text-sm text-text-secondary", children: formatAmount(ex) })] }, i))) })] }), log.location && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-1", children: "\uD83D\uDCCD \u0110\u1ECAA \u0110I\u1EC2M" }), _jsx("p", { className: "text-sm text-text-main", children: log.location })] })), log.notes && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-1", children: "GHI CH\u00DA" }), _jsx("p", { className: "text-sm text-text-main", children: log.notes })] }))] }));
}
