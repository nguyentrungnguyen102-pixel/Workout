import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Play, CheckCircle, ChevronDown, ChevronUp, Pencil, Trash2 } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useProgramStore } from '../stores/programStore';
import { PROGRAM_TEMPLATES, DIFFICULTY_LABELS } from '../constants/programTemplates';
import { findProgramById, removeCustomProgram } from '../lib/customProgram';
const DIFFICULTY_COLORS = {
    beginner: { text: '#059669', bg: '#ECFDF5' },
    intermediate: { text: '#D97706', bg: '#FEF3C7' },
    advanced: { text: '#DC2626', bg: '#FEF2F2' },
};
function formatExerciseValue(ex) {
    if (ex.unit === 'reps')
        return `${ex.sets}×${ex.reps ?? '-'} reps`;
    if (ex.unit === 'seconds')
        return `${ex.sets}×${ex.durationSeconds ?? '-'}s`;
    if (ex.unit === 'minutes')
        return `${Math.round((ex.durationSeconds || 0) / 60)} phút`;
    return `${ex.sets} hiệp`;
}
export default function ProgramDetailPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { firebaseUser, profile, updateProfile } = useUserStore();
    const { activeState, loading, loadActiveProgram, activate, advanceDay, deactivate } = useProgramStore();
    const [expandedDay, setExpandedDay] = useState(null);
    const [activating, setActivating] = useState(false);
    const [advancing, setAdvancing] = useState(false);
    const [deleting, setDeleting] = useState(false);
    const [toast, setToast] = useState('');
    // Ref (not state) holds the pending timer so a fast second toast can clear
    // the first toast's timeout before it fires and clears the newer message.
    const toastTimerRef = useRef();
    const uid = firebaseUser?.uid;
    const customPrograms = profile?.customPrograms ?? [];
    const program = findProgramById(id, PROGRAM_TEMPLATES, customPrograms);
    const isActive = activeState?.programId === id;
    const currentDayIndex = activeState?.currentDayIndex || 0;
    useEffect(() => {
        if (uid)
            loadActiveProgram(uid);
    }, [uid]);
    if (!program) {
        return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8", children: [_jsxs("button", { onClick: () => navigate('/programs'), className: "flex items-center gap-2 text-text-secondary mb-4", children: [_jsx(ArrowLeft, { size: 18 }), " Quay l\u1EA1i"] }), _jsx("p", { className: "text-center text-text-secondary py-10", children: "Kh\u00F4ng t\u00ECm th\u1EA5y ch\u01B0\u01A1ng tr\u00ECnh" })] }));
    }
    const dc = DIFFICULTY_COLORS[program.difficulty] || DIFFICULTY_COLORS.beginner;
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2500);
    };
    const handleActivate = async () => {
        if (!uid)
            return;
        if (activeState && activeState.programId !== id) {
            if (!confirm('Bạn đang có chương trình đang chạy. Chuyển sang chương trình này?'))
                return;
        }
        setActivating(true);
        try {
            await activate(uid, id);
            showToast('Đã bắt đầu chương trình! 🚀');
        }
        catch {
            showToast('Lỗi kích hoạt');
        }
        finally {
            setActivating(false);
        }
    };
    const handleAdvanceDay = async () => {
        if (!uid)
            return;
        setAdvancing(true);
        try {
            await advanceDay(uid, customPrograms);
            showToast('Hoàn thành buổi tập! 🎉');
        }
        catch {
            showToast('Lỗi');
        }
        finally {
            setAdvancing(false);
        }
    };
    const handleDeactivate = async () => {
        if (!uid)
            return;
        if (!confirm('Dừng chương trình này?'))
            return;
        try {
            await deactivate(uid);
            showToast('Đã dừng chương trình');
        }
        catch {
            showToast('Lỗi');
        }
    };
    const handleDeleteCustom = async () => {
        if (!uid || !program)
            return;
        if (!confirm(`Xoá chương trình "${program.nameVi}"? Không thể hoàn tác.`))
            return;
        setDeleting(true);
        try {
            if (isActive)
                await deactivate(uid);
            await updateProfile(uid, { customPrograms: removeCustomProgram(customPrograms, program.id) });
            navigate('/programs');
        }
        catch {
            showToast('Lỗi xoá chương trình');
            setDeleting(false);
        }
    };
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-28", children: [toast && (_jsx("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50", children: toast })), _jsxs("div", { className: "flex items-center gap-3 mb-5", children: [_jsx("button", { onClick: () => navigate('/programs'), className: "p-2 rounded-xl hover:bg-card-2 transition-colors", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsx("h1", { className: "text-xl font-black text-text-main flex-1 truncate", children: program.nameVi }), program.isCustom && (_jsxs(_Fragment, { children: [_jsx(Link, { to: `/programs/builder/${program.id}`, className: "p-2 rounded-xl text-text-secondary hover:text-primary hover:bg-primary-light transition-colors", "aria-label": "S\u1EEDa ch\u01B0\u01A1ng tr\u00ECnh", children: _jsx(Pencil, { size: 18 }) }), _jsx("button", { onClick: handleDeleteCustom, disabled: deleting, className: "p-2 rounded-xl text-text-secondary hover:text-danger hover:bg-danger-light transition-colors disabled:opacity-50", "aria-label": "Xo\u00E1 ch\u01B0\u01A1ng tr\u00ECnh", children: _jsx(Trash2, { size: 18 }) })] }))] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("div", { className: "flex items-center gap-3 mb-3", children: [_jsx("span", { className: "text-3xl", children: program.emoji }), _jsx("div", { children: _jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsx("span", { className: "text-xs font-semibold px-2 py-0.5 rounded-full", style: { color: dc.text, backgroundColor: dc.bg }, children: DIFFICULTY_LABELS[program.difficulty] }), isActive && (_jsxs("span", { className: "text-xs font-semibold text-primary bg-primary-light px-2 py-0.5 rounded-full flex items-center gap-1", children: [_jsx(CheckCircle, { size: 11 }), " \u0110ang ch\u1EA1y"] }))] }) })] }), _jsx("p", { className: "text-sm text-text-secondary leading-relaxed mb-3", children: program.descriptionVi || '—' }), _jsxs("div", { className: "flex gap-4 text-xs text-text-secondary", children: [_jsxs("span", { children: ["\uD83D\uDCC5 ", program.daysPerWeek, " ng\u00E0y/tu\u1EA7n"] }), _jsxs("span", { children: ["\u23F1 ~", program.estimatedMinutes, " ph\u00FAt/bu\u1ED5i"] }), _jsxs("span", { children: ["\uD83D\uDCCB ", program.days.length, " bu\u1ED5i"] })] })] }), isActive && (_jsxs("div", { className: "bg-primary-light border border-primary/20 rounded-2xl p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-primary mb-1", children: "TI\u1EBEN \u0110\u1ED8" }), _jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsxs("p", { className: "font-bold text-text-main", children: ["Ng\u00E0y ", currentDayIndex + 1, "/", program.days.length] }), _jsxs("p", { className: "text-xs text-text-secondary", children: [activeState?.completedDates?.length || 0, " bu\u1ED5i \u0111\u00E3 ho\u00E0n th\u00E0nh"] })] }), _jsx("div", { className: "h-2 bg-card rounded-full overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full transition-all", style: { width: `${Math.round(((activeState?.completedDates?.length || 0) / program.days.length) * 100)}%` } }) })] })), _jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "C\u00C1C BU\u1ED4I T\u1EACP" }), _jsx("div", { className: "space-y-2 mb-6", children: program.days.map((day, idx) => {
                    const isCurrentDay = isActive && idx === currentDayIndex;
                    const isExpanded = expandedDay === day.id;
                    const isCompleted = isActive && (activeState?.completedDates?.length || 0) > idx;
                    return (_jsxs("div", { className: `bg-card rounded-2xl border-2 overflow-hidden transition-all ${isCurrentDay ? 'border-primary' : 'border-border'}`, children: [_jsxs("button", { onClick: () => setExpandedDay(isExpanded ? null : day.id), className: "w-full flex items-center justify-between p-4 text-left", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("div", { className: `w-7 h-7 rounded-full flex items-center justify-center text-xs font-black flex-shrink-0 ${isCurrentDay ? 'bg-primary text-white' : isCompleted ? 'bg-success text-white' : 'bg-card-2 text-text-secondary'}`, children: isCompleted ? '✓' : idx + 1 }), _jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("span", { children: day.emoji }), _jsx("p", { className: "font-bold text-text-main text-sm", children: day.nameVi }), isCurrentDay && _jsx("span", { className: "text-xs text-primary font-semibold", children: "\u00B7 H\u00F4m nay" })] }), _jsxs("p", { className: "text-xs text-text-secondary mt-0.5", children: [day.focusVi, " \u00B7 ", day.exercises.length, " b\u00E0i"] })] })] }), isExpanded ? _jsx(ChevronUp, { size: 16, className: "text-text-secondary flex-shrink-0" }) : _jsx(ChevronDown, { size: 16, className: "text-text-secondary flex-shrink-0" })] }), isExpanded && (_jsx("div", { className: "px-4 pb-4 border-t border-border", children: _jsx("div", { className: "divide-y divide-border mt-2", children: day.exercises.map((ex) => (_jsxs("div", { className: "flex items-center justify-between py-2.5", children: [_jsx("p", { className: "text-sm text-text-main", children: ex.nameVi }), _jsx("p", { className: "text-sm text-text-secondary", children: formatExerciseValue(ex) })] }, ex.presetId))) }) }))] }, day.id));
                }) }), _jsx("div", { className: "fixed bottom-20 md:bottom-6 left-0 right-0 md:left-56 lg:left-60 max-w-md md:max-w-3xl lg:max-w-5xl mx-auto px-4 z-40 space-y-2", children: isActive ? (_jsxs(_Fragment, { children: [_jsx("button", { onClick: handleAdvanceDay, disabled: advancing, className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl shadow-lg shadow-primary/30 disabled:opacity-50", children: advancing ? 'Đang lưu...' : `✅ Hoàn thành buổi ${currentDayIndex + 1} hôm nay` }), _jsx("button", { onClick: handleDeactivate, className: "w-full py-3 border border-danger-light bg-danger-light text-danger font-bold text-sm rounded-2xl hover:bg-danger hover:text-white transition-colors", children: "D\u1EEBng ch\u01B0\u01A1ng tr\u00ECnh" })] })) : (_jsxs("button", { onClick: handleActivate, disabled: activating || loading, className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl shadow-lg shadow-primary/30 disabled:opacity-50 flex items-center justify-center gap-2", children: [_jsx(Play, { size: 18 }), activating ? 'Đang bắt đầu...' : 'Bắt đầu chương trình'] })) })] }));
}
