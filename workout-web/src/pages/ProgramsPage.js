import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { CheckCircle, Play, StopCircle, Plus, Pencil } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useProgramStore } from '../stores/programStore';
import { PROGRAM_TEMPLATES, DIFFICULTY_LABELS } from '../constants/programTemplates';
import { findProgramById } from '../lib/customProgram';
const DIFFICULTY_COLORS = {
    beginner: { text: '#059669', bg: '#ECFDF5' },
    intermediate: { text: '#D97706', bg: '#FEF3C7' },
    advanced: { text: '#DC2626', bg: '#FEF2F2' },
};
export default function ProgramsPage() {
    const navigate = useNavigate();
    const { firebaseUser, profile } = useUserStore();
    const { activeState, loading, loadActiveProgram, activate, deactivate } = useProgramStore();
    const [activating, setActivating] = useState(null);
    const [toast, setToast] = useState('');
    const uid = firebaseUser?.uid;
    const customPrograms = profile?.customPrograms ?? [];
    useEffect(() => {
        if (uid)
            loadActiveProgram(uid);
    }, [uid]);
    // Ref (not state) holds the pending timer so a fast second toast can clear
    // the first toast's timeout before it fires and clears the newer message.
    const toastTimerRef = useRef();
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2500);
    };
    const handleActivate = async (programId) => {
        if (!uid)
            return;
        if (activeState && activeState.programId !== programId) {
            if (!confirm('Bạn đang có chương trình đang chạy. Chuyển sang chương trình mới?'))
                return;
        }
        setActivating(programId);
        try {
            await activate(uid, programId);
            showToast('Đã bắt đầu chương trình! 🚀');
        }
        catch {
            showToast('Lỗi kích hoạt chương trình');
        }
        finally {
            setActivating(null);
        }
    };
    const handleDeactivate = async () => {
        if (!uid)
            return;
        if (!confirm('Dừng chương trình hiện tại?'))
            return;
        try {
            await deactivate(uid);
            showToast('Đã dừng chương trình');
        }
        catch {
            showToast('Lỗi');
        }
    };
    const activeProgram = findProgramById(activeState?.programId, PROGRAM_TEMPLATES, customPrograms);
    const todayDay = activeProgram && activeState ? activeProgram.days[activeState.currentDayIndex] ?? null : null;
    const renderProgramCard = (prog) => {
        const isActive = activeState?.programId === prog.id;
        const dc = DIFFICULTY_COLORS[prog.difficulty] || DIFFICULTY_COLORS.beginner;
        return (_jsxs("div", { className: `bg-card rounded-2xl border-2 p-4 transition-all ${isActive ? 'border-primary' : 'border-border'}`, children: [_jsxs("div", { className: "flex items-start justify-between mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-2xl", children: prog.emoji }), _jsxs("div", { children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx("p", { className: "font-black text-text-main text-sm", children: prog.nameVi }), isActive && _jsx(CheckCircle, { size: 14, className: "text-primary flex-shrink-0" })] }), _jsxs("div", { className: "flex items-center gap-2 mt-0.5", children: [_jsx("span", { className: "text-xs font-semibold px-2 py-0.5 rounded-full", style: { color: dc.text, backgroundColor: dc.bg }, children: DIFFICULTY_LABELS[prog.difficulty] }), isActive && (_jsx("span", { className: "text-xs font-semibold text-primary bg-primary-light px-2 py-0.5 rounded-full", children: "\u0110ang ch\u1EA1y" }))] })] })] }), prog.isCustom && (_jsx(Link, { to: `/programs/builder/${prog.id}`, className: "p-1.5 rounded-lg text-text-secondary hover:text-primary hover:bg-primary-light transition-colors flex-shrink-0", "aria-label": "S\u1EEDa ch\u01B0\u01A1ng tr\u00ECnh", children: _jsx(Pencil, { size: 15 }) }))] }), _jsx("p", { className: "text-xs text-text-secondary mb-3 leading-relaxed", children: prog.descriptionVi || '—' }), _jsxs("div", { className: "flex gap-4 mb-3 text-xs text-text-secondary", children: [_jsxs("span", { children: ["\uD83D\uDCC5 ", prog.daysPerWeek, " ng\u00E0y/tu\u1EA7n"] }), _jsxs("span", { children: ["\u23F1 ~", prog.estimatedMinutes, " ph\u00FAt"] }), _jsxs("span", { children: ["\uD83D\uDCCB ", prog.days.length, " bu\u1ED5i"] })] }), _jsxs("div", { className: "flex gap-2", children: [_jsx(Link, { to: `/programs/${prog.id}`, className: "flex-1 py-2.5 border border-border rounded-xl text-xs font-bold text-text-secondary hover:border-primary hover:text-primary transition-colors text-center", children: "Xem chi ti\u1EBFt" }), isActive ? (_jsxs("button", { onClick: handleDeactivate, className: "flex-1 flex items-center justify-center gap-1 py-2.5 border border-danger-light bg-danger-light rounded-xl text-xs font-bold text-danger hover:bg-danger hover:text-white transition-colors", children: [_jsx(StopCircle, { size: 13 }), "D\u1EEBng l\u1EA1i"] })) : (_jsxs("button", { onClick: () => handleActivate(prog.id), disabled: activating === prog.id, className: "flex-1 flex items-center justify-center gap-1 py-2.5 bg-primary rounded-xl text-xs font-bold text-white disabled:opacity-50 hover:bg-primary-dark transition-colors", children: [_jsx(Play, { size: 13 }), activating === prog.id ? 'Đang bắt đầu...' : 'Bắt đầu'] }))] })] }, prog.id));
    };
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [toast && (_jsx("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50", children: toast })), _jsx("h1", { className: "text-2xl font-black text-text-main mb-2", children: "Ch\u01B0\u01A1ng tr\u00ECnh" }), _jsx("p", { className: "text-sm text-text-secondary mb-5", children: "Ch\u1ECDn ch\u01B0\u01A1ng tr\u00ECnh ph\u00F9 h\u1EE3p v\u1EDBi m\u1EE5c ti\u00EAu c\u1EE7a b\u1EA1n" }), activeProgram && todayDay && (_jsxs("div", { className: "bg-primary text-white rounded-2xl p-4 mb-5", children: [_jsx("p", { className: "text-xs font-semibold opacity-80 mb-1", children: "\u0110ANG CH\u1EA0Y" }), _jsxs("div", { className: "flex items-center gap-2 mb-3", children: [_jsx("span", { className: "text-2xl", children: activeProgram.emoji }), _jsxs("div", { children: [_jsx("p", { className: "font-black text-base", children: activeProgram.nameVi }), _jsxs("p", { className: "text-xs opacity-80", children: ["Ng\u00E0y ", (activeState?.currentDayIndex || 0) + 1, "/", activeProgram.days.length] })] })] }), _jsxs("div", { className: "bg-white/20 rounded-xl p-3", children: [_jsx("p", { className: "text-xs opacity-80 mb-1", children: "H\u00D4M NAY" }), _jsxs("p", { className: "font-bold", children: [todayDay.emoji, " ", todayDay.nameVi] }), _jsx("p", { className: "text-xs opacity-80 mt-0.5", children: todayDay.focusVi })] })] })), loading ? (_jsx("div", { className: "flex justify-center py-8", children: _jsx("div", { className: "w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin" }) })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary", children: "CH\u01AF\u01A0NG TR\u00CCNH C\u1EE6A B\u1EA0N" }), _jsxs(Link, { to: "/programs/builder", className: "flex items-center gap-1 text-xs font-bold text-primary hover:underline", children: [_jsx(Plus, { size: 14 }), "T\u1EA1o ch\u01B0\u01A1ng tr\u00ECnh"] })] }), customPrograms.length === 0 ? (_jsx("div", { className: "bg-card rounded-2xl border border-dashed border-border p-4 mb-6 text-center", children: _jsx("p", { className: "text-sm text-text-secondary", children: "Ch\u01B0a c\u00F3 ch\u01B0\u01A1ng tr\u00ECnh t\u1EF1 t\u1EA1o. B\u1EA5m \"T\u1EA1o ch\u01B0\u01A1ng tr\u00ECnh\" \u0111\u1EC3 t\u1EF1 so\u1EA1n bu\u1ED5i t\u1EADp theo \u00FD b\u1EA1n." }) })) : (_jsx("div", { className: "space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0 mb-6", children: customPrograms.map(renderProgramCard) })), _jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "CH\u01AF\u01A0NG TR\u00CCNH C\u00D3 S\u1EB4N" }), _jsx("div", { className: "space-y-4 md:grid md:grid-cols-2 md:gap-4 md:space-y-0", children: PROGRAM_TEMPLATES.map(renderProgramCard) })] }))] }));
}
