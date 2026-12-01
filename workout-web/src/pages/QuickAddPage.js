import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { X, ChevronRight, Flame, Target, ChevronDown, ChevronUp, Plus, Trash2, Search, Info, Star } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { useProgramStore } from '../stores/programStore';
import { SYSTEM_PRESETS, CATEGORY_LABELS } from '../constants/exercises';
import { PROGRAM_TEMPLATES } from '../constants/programTemplates';
import { getGuide } from '../constants/exerciseGuides';
import { getCustomPresets, saveCustomPreset, deleteCustomPreset } from '../services/customExerciseService';
import { formatAmount, formatElapsedClock } from '../lib/format';
import { getPRLabel } from '../services/prService';
import { pickCheer, pickWeeklyCheer } from '../lib/cheers';
import { buildSuggestions, roundNice } from '../lib/suggestions';
import { toggleFavorite, sortWithFavoritesFirst } from '../lib/favorites';
import { sumThisWeek } from '../lib/dayTimeline';
import { todayString } from '../lib/date';
import { buildRecoveryInsight } from '../lib/recovery';
import { recapPromptYm, ymLabel } from '../lib/monthlyReport';
import WeeklyPlanCard from '../components/WeeklyPlanCard';
import QuoteBanner from '../components/QuoteBanner';
import ExerciseIcon from '../components/ExerciseIcon';
import MuscleRecoveryCard from '../components/MuscleRecoveryCard';
// Strips Vietnamese diacritics for accent-insensitive search matching
// (e.g. "gap bung" should still find "Gập bụng").
function normalize(s) {
    return s
        .normalize('NFD')
        .replace(/\p{Diacritic}/gu, '')
        .toLowerCase();
}
function toLocalInput(d) {
    const p = (n) => String(n).padStart(2, '0');
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T${p(d.getHours())}:${p(d.getMinutes())}`;
}
// Live "0:12:34" workout clock (Strong/Hevy-style) while a session is being
// built — ticks every second from draft.startedAt, resets to 0 once the
// draft is cleared (active=false) so it doesn't keep counting a stale time.
function useElapsedSeconds(startedAt, active) {
    const [elapsed, setElapsed] = useState(0);
    useEffect(() => {
        if (!active || !startedAt) {
            setElapsed(0);
            return;
        }
        const tick = () => setElapsed(Math.round((Date.now() - startedAt.getTime()) / 1000));
        tick();
        const id = setInterval(tick, 1000);
        return () => clearInterval(id);
    }, [active, startedAt]);
    return elapsed;
}
const CATEGORY_TABS = [
    { key: 'all', label: 'Tất cả ⚡' },
    { key: 'favorites', label: 'Yêu thích ⭐' },
    { key: 'strength', label: 'Sức mạnh 💪' },
    { key: 'core', label: 'Bụng 🔥' },
    { key: 'dumbbell', label: 'Tạ đơn 🏋️' },
    { key: 'cardio', label: 'Cardio 🏃' },
    { key: 'mobility', label: 'Linh hoạt 🧘' },
    { key: 'recovery', label: 'Phục hồi 🌿' },
    { key: 'sport', label: 'Thể thao ⚽' },
];
const CATEGORY_COLORS = {
    strength: { text: '#FF5400', bg: '#FFF0EC' },
    core: { text: '#BE185D', bg: '#FCE7F3' },
    cardio: { text: '#2563EB', bg: '#EFF6FF' },
    mobility: { text: '#059669', bg: '#ECFDF5' },
    recovery: { text: '#7C3AED', bg: '#F5F3FF' },
    dumbbell: { text: '#B45309', bg: '#FEF3C7' },
    sport: { text: '#CA8A04', bg: '#FEFCE8' },
};
const ICON_OPTIONS = ['🏋️', '💪', '🤸', '🏃', '🚴', '🧘', '🤼', '🥊', '⚽', '🏊', '🎯', '🔥', '⭐', '🌟', '💥'];
const CREATE_CATEGORIES = ['strength', 'core', 'dumbbell', 'cardio', 'mobility', 'recovery', 'sport'];
const UNIT_OPTIONS = [
    { label: 'Reps', value: 'reps' },
    { label: 'Giây', value: 'seconds' },
    { label: 'Phút', value: 'minutes' },
];
function CreateExerciseModal({ uid, onClose, onCreated }) {
    const [name, setName] = useState('');
    const [category, setCategory] = useState('strength');
    const [unit, setUnit] = useState('reps');
    const [defaultValue, setDefaultValue] = useState('10');
    const [defaultSets, setDefaultSets] = useState('3');
    const [icon, setIcon] = useState('🏋️');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const handleSave = async () => {
        if (!name.trim()) {
            setError('Nhập tên bài tập');
            return;
        }
        const val = parseFloat(defaultValue);
        if (!val || val <= 0) {
            setError('Nhập số lớn hơn 0');
            return;
        }
        const sets = parseInt(defaultSets, 10);
        if (unit === 'reps' && (!sets || sets <= 0)) {
            setError('Nhập số hiệp lớn hơn 0');
            return;
        }
        setError('');
        setSaving(true);
        try {
            const preset = await saveCustomPreset(uid, {
                nameVi: name.trim(),
                category,
                unit,
                defaultValue: val,
                defaultSets: unit === 'reps' ? sets : 3,
                icon,
            });
            onCreated(preset);
            onClose();
        }
        catch {
            setError('Không tạo được. Thử lại nhé!');
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsx("div", { className: "fixed inset-0 z-[60] flex flex-col md:items-center md:justify-center md:bg-black/40 md:p-6", children: _jsxs("div", { className: "flex flex-col bg-background w-full h-full md:h-auto md:max-h-[88vh] md:max-w-md md:rounded-3xl md:shadow-2xl md:overflow-hidden", children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-4 border-b border-border bg-card", children: [_jsx("h2", { className: "text-lg font-black text-text-main", children: "T\u1EA1o b\u00E0i t\u1EADp m\u1EDBi" }), _jsx("button", { onClick: onClose, className: "p-2 rounded-full hover:bg-card-2 transition-colors", children: _jsx(X, { size: 20, className: "text-text-secondary" }) })] }), _jsxs("div", { className: "flex-1 overflow-y-auto px-4 py-4 space-y-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "Icon" }), _jsx("div", { className: "flex gap-2 overflow-x-auto pb-1 scrollbar-hide", children: ICON_OPTIONS.map((ic) => (_jsx("button", { type: "button", onClick: () => setIcon(ic), className: `flex-shrink-0 w-11 h-11 rounded-xl border-2 flex items-center justify-center text-xl transition-colors ${icon === ic ? 'border-primary bg-primary-light' : 'border-border bg-card'}`, children: ic }, ic))) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "T\u00EAn b\u00E0i t\u1EADp" }), _jsx("input", { className: "w-full bg-card border border-border rounded-xl px-4 py-3 text-sm text-text-main focus:border-primary outline-none transition-colors", placeholder: "VD: H\u00EDt \u0111\u1EA5t ngh\u1ECBch", value: name, onChange: (e) => setName(e.target.value) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "Nh\u00F3m c\u01A1" }), _jsx("div", { className: "flex flex-wrap gap-2", children: CREATE_CATEGORIES.map((c) => (_jsx("button", { type: "button", onClick: () => setCategory(c), className: `text-xs font-semibold px-3 py-1.5 rounded-xl border transition-colors ${category === c ? 'bg-primary text-white border-primary' : 'bg-card text-text-secondary border-border'}`, children: CATEGORY_LABELS[c] }, c))) })] }), _jsxs("div", { children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "\u0110\u01A1n v\u1ECB \u0111o" }), _jsx("div", { className: "flex gap-2", children: UNIT_OPTIONS.map((u) => (_jsx("button", { type: "button", onClick: () => setUnit(u.value), className: `flex-1 text-xs font-semibold py-2 rounded-xl border transition-colors ${unit === u.value ? 'bg-primary text-white border-primary' : 'bg-card text-text-secondary border-border'}`, children: u.label }, u.value))) })] }), _jsxs("div", { className: "flex gap-3", children: [_jsxs("div", { className: "flex-1", children: [_jsxs("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: ["M\u1EB7c \u0111\u1ECBnh (", unit === 'reps' ? 'reps' : unit === 'seconds' ? 'giây' : 'phút', ")"] }), _jsx("input", { type: "number", min: 1, value: defaultValue, onChange: (e) => setDefaultValue(e.target.value), className: "w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-text-main focus:border-primary outline-none" })] }), unit === 'reps' && (_jsxs("div", { className: "flex-1", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "S\u1ED1 hi\u1EC7p" }), _jsx("input", { type: "number", min: 1, value: defaultSets, onChange: (e) => setDefaultSets(e.target.value), className: "w-full bg-card border border-border rounded-xl px-3 py-2.5 text-sm text-text-main focus:border-primary outline-none" })] }))] }), error && _jsx("p", { className: "text-xs text-danger font-semibold", children: error })] }), _jsx("div", { className: "px-4 py-4 border-t border-border bg-card", children: _jsx("button", { onClick: handleSave, disabled: saving, className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl disabled:opacity-50 shadow-lg shadow-primary/30 transition-opacity", children: saving ? 'Đang tạo...' : 'Tạo bài tập ✅' }) })] }) }));
}
// Lightweight "how to do it" modal shown from the info button on an exercise
// card. Text-only (no images/video) — keeps the GitHub Pages bundle light.
function ExerciseGuideModal({ preset, guide, onClose }) {
    return (_jsx("div", { className: "fixed inset-0 z-[70] flex items-end md:items-center justify-center bg-black/40", onClick: onClose, children: _jsxs("div", { onClick: (e) => e.stopPropagation(), className: "w-full md:max-w-md bg-background rounded-t-3xl md:rounded-3xl md:shadow-2xl max-h-[85vh] overflow-hidden flex flex-col", children: [_jsxs("div", { className: "flex items-center justify-between px-4 py-4 border-b border-border bg-card flex-shrink-0", children: [_jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [_jsx(ExerciseIcon, { presetId: preset.id, category: preset.category, size: 28, className: "text-primary flex-shrink-0" }), _jsx("h2", { className: "text-lg font-black text-text-main truncate", children: preset.nameVi })] }), _jsx("button", { onClick: onClose, className: "p-2 rounded-full hover:bg-card-2 transition-colors flex-shrink-0", children: _jsx(X, { size: 20, className: "text-text-secondary" }) })] }), _jsxs("div", { className: "flex-1 overflow-y-auto px-4 py-4 space-y-4", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs font-bold text-text-secondary mb-2 uppercase tracking-wide", children: "C\u00E1ch t\u1EADp" }), _jsx("ol", { className: "space-y-2", children: guide.steps.map((step, i) => (_jsxs("li", { className: "flex gap-2.5 text-sm text-text-main", children: [_jsx("span", { className: "flex-shrink-0 w-5 h-5 mt-0.5 rounded-full bg-primary-light text-primary text-xs font-black flex items-center justify-center", children: i + 1 }), _jsx("span", { children: step })] }, i))) })] }), guide.tips && guide.tips.length > 0 && (_jsxs("div", { children: [_jsx("p", { className: "text-xs font-bold text-text-secondary mb-2 uppercase tracking-wide", children: "L\u01B0u \u00FD" }), _jsx("ul", { className: "space-y-1.5", children: guide.tips.map((tip, i) => (_jsxs("li", { className: "flex gap-2 text-sm text-text-secondary", children: [_jsx("span", { className: "flex-shrink-0", children: "\u26A0\uFE0F" }), _jsx("span", { children: tip })] }, i))) })] }))] })] }) }));
}
function WorkoutSummaryModal({ onClose, uid }) {
    const navigate = useNavigate();
    const { draft, removeExercise, updateExercise, setNotes, setLocation, setStartedAt, logWorkout, isLogging, editingLogId, cancelEdit } = useWorkoutStore();
    const [toast, setToast] = useState('');
    // Ref (not state) holds the pending timer so a fast second toast can clear
    // the first toast's timeout before it fires and clears the newer message.
    const toastTimerRef = useRef();
    // Default the workout time to "now" when the modal opens with no time set.
    useEffect(() => {
        if (!draft.startedAt)
            setStartedAt(new Date());
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2500);
    };
    const handleClose = () => {
        if (editingLogId)
            cancelEdit();
        onClose();
    };
    const handleLog = async () => {
        if (draft.exercises.length === 0)
            return;
        // Captured before logWorkout() clears it from the store on success.
        const wasEditingLogId = editingLogId;
        try {
            await logWorkout(uid);
            if (wasEditingLogId) {
                showToast('Đã lưu thay đổi! ✅');
                setTimeout(() => navigate(`/history/${wasEditingLogId}`), 800);
            }
            else {
                showToast('Đã lưu buổi tập! 🎉');
                setTimeout(onClose, 800);
            }
        }
        catch {
            showToast(wasEditingLogId ? 'Lỗi lưu thay đổi' : 'Lỗi lưu buổi tập');
        }
    };
    // Small pill chips that let you tap to fill the number input instead of
    // typing — still fully editable by hand afterwards via the input itself.
    // Chip bases are frozen per exercise at first render so tapping a chip
    // doesn't shift the whole row to recompute around the new value.
    const chipBaseRef = useRef(new Map());
    const renderQuickChips = (ex) => {
        let chips = [];
        let weightChips = [];
        if (ex.category === 'dumbbell') {
            weightChips = [2.5, 5, 7.5, 10, 12.5, 15].map((v) => ({
                key: `weight-${v}`,
                label: `${v}kg`,
                active: (ex.weight ?? 0) === v,
                onClick: () => updateExercise(ex.presetId, { weight: v }),
            }));
        }
        if (ex.unit === 'reps') {
            if (!chipBaseRef.current.has(ex.presetId)) {
                chipBaseRef.current.set(ex.presetId, ex.reps && ex.reps > 0
                    ? ex.reps
                    : (SYSTEM_PRESETS.find((p) => p.id === ex.presetId)?.defaultValue ?? 10));
            }
            const base = chipBaseRef.current.get(ex.presetId);
            const values = Array.from(new Set([0.5, 0.75, 1, 1.25].map((m) => roundNice(base * m, 'reps'))));
            chips = values.map((v) => ({
                key: `reps-${v}`,
                label: `${v}`,
                active: (ex.reps ?? 0) === v,
                onClick: () => updateExercise(ex.presetId, { reps: v }),
            }));
        }
        else if (ex.unit === 'seconds') {
            chips = [20, 30, 45, 60, 90].map((v) => ({
                key: `sec-${v}`,
                label: `${v}s`,
                active: (ex.durationSeconds ?? 0) === v,
                onClick: () => updateExercise(ex.presetId, { durationSeconds: v }),
            }));
        }
        else if (ex.unit === 'minutes') {
            chips = [5, 10, 15, 20, 30].map((m) => ({
                key: `min-${m}`,
                label: `${m}p`,
                active: (ex.durationSeconds ?? 0) === m * 60,
                onClick: () => updateExercise(ex.presetId, { durationSeconds: m * 60 }),
            }));
        }
        else if (ex.unit === 'km') {
            chips = [1, 2, 3, 5].map((v) => ({
                key: `km-${v}`,
                label: `${v}km`,
                active: (ex.distance ?? 0) === v,
                onClick: () => updateExercise(ex.presetId, { distance: v }),
            }));
        }
        if (chips.length === 0 && weightChips.length === 0)
            return null;
        const renderRow = (row, key) => (_jsx("div", { className: "flex flex-wrap gap-1.5 mt-2", children: row.map((c) => (_jsx("button", { type: "button", onClick: c.onClick, className: `px-2.5 py-1 rounded-full border text-xs font-semibold transition-colors ${c.active
                    ? 'bg-primary text-white border-primary'
                    : 'bg-card-2 border-border text-text-secondary hover:border-primary hover:text-primary'}`, children: c.label }, c.key))) }, key));
        return (_jsxs(_Fragment, { children: [chips.length > 0 && renderRow(chips, 'value-chips'), weightChips.length > 0 && renderRow(weightChips, 'weight-chips')] }));
    };
    return (_jsx("div", { className: "fixed inset-0 z-[60] flex flex-col md:items-center md:justify-center md:bg-black/40 md:p-6", children: _jsxs("div", { className: "flex flex-col bg-background w-full h-full md:h-auto md:max-h-[88vh] md:max-w-lg md:rounded-3xl md:shadow-2xl md:overflow-hidden", children: [toast && (_jsx("div", { className: "absolute top-4 left-4 right-4 bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-10", children: toast })), _jsxs("div", { className: "flex items-center justify-between px-4 py-4 border-b border-border bg-card", children: [_jsx("h2", { className: "text-lg font-black text-text-main", children: editingLogId ? 'Sửa buổi tập' : 'Lưu buổi tập' }), _jsx("button", { onClick: handleClose, className: "p-2 rounded-full hover:bg-card-2 transition-colors", children: _jsx(X, { size: 20, className: "text-text-secondary" }) })] }), _jsxs("div", { className: "flex-1 overflow-y-auto px-4 py-4 space-y-3", children: [_jsxs("div", { className: "bg-card rounded-2xl p-3 border border-border", children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary block mb-1.5", children: "\uD83D\uDD50 Th\u1EDDi gian t\u1EADp" }), _jsx("input", { type: "datetime-local", value: draft.startedAt ? toLocalInput(draft.startedAt) : '', onChange: (e) => { if (e.target.value)
                                        setStartedAt(new Date(e.target.value)); }, className: "w-full bg-card-2 border border-border rounded-lg px-3 py-2 text-sm text-text-main focus:border-primary outline-none" }), _jsx("p", { className: "text-[10px] text-text-muted mt-1", children: "M\u1EB7c \u0111\u1ECBnh l\u00E0 b\u00E2y gi\u1EDD. S\u1EEDa n\u1EBFu b\u1EA1n qu\u00EAn ghi l\u00FAc t\u1EADp." })] }), draft.exercises.length === 0 ? (_jsx("p", { className: "text-text-secondary text-center py-8 text-sm", children: "Ch\u01B0a c\u00F3 b\u00E0i t\u1EADp n\u00E0o. Quay l\u1EA1i \u0111\u1EC3 th\u00EAm." })) : (draft.exercises.map((ex) => {
                            const cc = CATEGORY_COLORS[ex.category] || CATEGORY_COLORS.strength;
                            return (_jsxs("div", { className: "bg-card rounded-2xl p-4 border border-border", children: [_jsxs("div", { className: "flex items-center justify-between mb-3 gap-2", children: [_jsxs("div", { className: "flex items-center gap-2 min-w-0", children: [_jsx("p", { className: "font-bold text-text-main truncate", children: ex.name }), _jsx("span", { className: "text-xs font-semibold px-2 py-0.5 rounded-full flex-shrink-0", style: { color: cc.text, backgroundColor: cc.bg }, children: CATEGORY_LABELS[ex.category] || ex.category })] }), _jsx("button", { onClick: () => removeExercise(ex.presetId), className: "p-1.5 rounded-full hover:bg-danger-light text-text-secondary hover:text-danger transition-colors", children: _jsx(X, { size: 16 }) })] }), _jsxs("div", { className: "flex items-center gap-3 flex-wrap", children: [ex.unit === 'reps' && (_jsxs("div", { className: "flex items-center gap-2 flex-1", children: [_jsx("label", { className: "text-xs text-text-secondary", children: "S\u1ED1 l\u01B0\u1EE3ng:" }), _jsx("input", { type: "number", min: 1, className: "w-20 text-center font-bold text-text-main text-sm bg-card-2 border border-border rounded-lg px-2 py-1 focus:border-primary outline-none", value: ex.reps ?? 0, onChange: (e) => {
                                                            const v = parseInt(e.target.value) || 0;
                                                            updateExercise(ex.presetId, { reps: Math.max(1, v) });
                                                        } }), _jsx("span", { className: "text-xs text-text-secondary", children: "c\u00E1i" })] })), (ex.unit === 'seconds' || ex.unit === 'minutes') && (_jsxs("div", { className: "flex items-center gap-2 flex-1", children: [_jsx("label", { className: "text-xs text-text-secondary", children: ex.unit === 'minutes' ? 'Số phút:' : 'Số giây:' }), _jsx("input", { type: "number", min: 1, className: "w-20 text-center font-bold text-text-main text-sm bg-card-2 border border-border rounded-lg px-2 py-1 focus:border-primary outline-none", value: ex.unit === 'minutes'
                                                            ? Math.round((ex.durationSeconds || 0) / 60)
                                                            : (ex.durationSeconds || 0), onChange: (e) => {
                                                            const v = parseInt(e.target.value) || 0;
                                                            updateExercise(ex.presetId, {
                                                                durationSeconds: ex.unit === 'minutes' ? v * 60 : v,
                                                            });
                                                        } }), _jsx("span", { className: "text-xs text-text-secondary", children: ex.unit === 'minutes' ? 'phút' : 'giây' })] })), ex.category === 'dumbbell' && (_jsxs("div", { className: "flex items-center gap-2 flex-1", children: [_jsx("label", { className: "text-xs text-text-secondary", children: "T\u1EA1:" }), _jsx("input", { type: "number", step: 0.5, min: 0, className: "w-20 text-center font-bold text-text-main text-sm bg-card-2 border border-border rounded-lg px-2 py-1 focus:border-primary outline-none", value: ex.weight ?? '', onChange: (e) => {
                                                            const raw = e.target.value;
                                                            updateExercise(ex.presetId, {
                                                                weight: raw === '' ? undefined : Math.max(0, parseFloat(raw) || 0),
                                                            });
                                                        } }), _jsx("span", { className: "text-xs text-text-secondary", children: "kg" })] })), ex.unit === 'km' && (_jsxs("div", { className: "flex items-center gap-2 flex-1", children: [_jsx("label", { className: "text-xs text-text-secondary", children: "Qu\u00E3ng \u0111\u01B0\u1EDDng:" }), _jsx("input", { type: "number", min: 0, step: 0.1, className: "w-20 text-center font-bold text-text-main text-sm bg-card-2 border border-border rounded-lg px-2 py-1 focus:border-primary outline-none", value: ex.distance ?? 0, onChange: (e) => {
                                                            const v = parseFloat(e.target.value) || 0;
                                                            updateExercise(ex.presetId, { distance: Math.max(0, v) });
                                                        } }), _jsx("span", { className: "text-xs text-text-secondary", children: "km" })] }))] }), renderQuickChips(ex)] }, ex.presetId));
                        })), _jsxs("div", { className: "mt-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "\uD83D\uDCCD \u0110\u1ECBa \u0111i\u1EC3m" }), _jsx("input", { type: "text", className: "w-full bg-card border border-border rounded-xl px-3 py-3 text-sm text-text-main focus:border-primary outline-none transition-colors", placeholder: "S\u00E2n b\u00F3ng ABC, h\u1ED3 b\u01A1i XYZ...", value: draft.location, onChange: (e) => setLocation(e.target.value) })] }), _jsxs("div", { className: "mt-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "Ghi ch\u00FA" }), _jsx("textarea", { className: "w-full bg-card border border-border rounded-xl px-3 py-3 text-sm text-text-main resize-none focus:border-primary outline-none transition-colors", rows: 3, placeholder: "C\u1EA3m gi\u00E1c h\u00F4m nay, ch\u1EA5n th\u01B0\u01A1ng, m\u1EE5c ti\u00EAu...", value: draft.notes, onChange: (e) => setNotes(e.target.value) })] })] }), _jsx("div", { className: "px-4 py-4 border-t border-border bg-card", children: _jsx("button", { onClick: handleLog, disabled: isLogging || draft.exercises.length === 0, className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl disabled:opacity-50 shadow-lg shadow-primary/30 transition-opacity", children: isLogging
                            ? 'Đang lưu...'
                            : editingLogId
                                ? `Lưu thay đổi (${draft.exercises.length} bài) ✅`
                                : `Lưu buổi tập (${draft.exercises.length} bài) ✅` }) })] }) }));
}
function toDateStr(d) {
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}
const WEEKDAY_LABELS = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];
function WeeklyForecastCard({ recentLogs }) {
    const now = new Date();
    const today = todayString();
    const dow = (now.getDay() + 6) % 7; // 0=Mon
    const monDate = new Date(now);
    monDate.setDate(now.getDate() - dow);
    const weekStart = toDateStr(monDate);
    const weekDates = new Set(recentLogs.filter(l => l.date >= weekStart && l.date <= today).map(l => l.date));
    const thisWeekDays = weekDates.size;
    const monthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
    const monthDays = new Set(recentLogs.filter(l => l.date >= monthStart && l.date <= today).map(l => l.date)).size;
    return (_jsxs("div", { className: "rounded-2xl border border-border bg-card mb-3 p-3", children: [_jsx("p", { className: "text-xs font-bold text-text-secondary mb-2", children: "\uD83D\uDCC5 Ho\u1EA1t \u0111\u1ED9ng t\u1EADp luy\u1EC7n" }), _jsxs("div", { className: "mb-2.5", children: [_jsxs("div", { className: "flex items-center justify-between mb-1.5", children: [_jsx("span", { className: "text-xs text-text-secondary", children: "Tu\u1EA7n n\u00E0y" }), _jsxs("span", { className: "text-xs font-bold text-primary", children: [thisWeekDays, " ng\u00E0y \u0111\u00E3 t\u1EADp"] })] }), _jsx("div", { className: "flex gap-1", children: Array.from({ length: 7 }, (_, i) => {
                            const d = new Date(monDate);
                            d.setDate(monDate.getDate() + i);
                            const ds = toDateStr(d);
                            const trained = weekDates.has(ds);
                            const isToday = ds === today;
                            return (_jsxs("div", { className: "flex-1 flex flex-col items-center gap-0.5", children: [_jsx("div", { className: `w-full h-6 rounded-md flex items-center justify-center transition-all ${trained ? 'bg-primary text-white' : isToday ? 'bg-primary/15 ring-1 ring-primary/40' : ds > today ? 'bg-card-2' : 'bg-border/50'}`, children: trained && _jsx("span", { className: "text-[10px] font-black", children: "\u2713" }) }), _jsx("span", { className: `text-[9px] ${isToday ? 'text-primary font-bold' : 'text-text-muted'}`, children: WEEKDAY_LABELS[i] })] }, i));
                        }) })] }), _jsxs("div", { className: "flex items-center justify-between pt-1 border-t border-border", children: [_jsx("span", { className: "text-xs text-text-secondary", children: "Th\u00E1ng n\u00E0y" }), _jsxs("span", { className: "text-xs font-bold text-text-main", children: [monthDays, " ng\u00E0y \u0111\u00E3 t\u1EADp"] })] })] }));
}
function isGoalMet(goal, todayLog) {
    if (!todayLog)
        return false;
    const ex = todayLog.exercises.find(e => e.presetId === goal.presetId);
    if (!ex)
        return false;
    if (goal.targetReps)
        return (ex.reps || 0) >= goal.targetReps;
    if (goal.targetDurationSeconds)
        return (ex.durationSeconds || 0) >= goal.targetDurationSeconds;
    return false;
}
function getGoalCurrent(goal, todayLog) {
    if (!todayLog)
        return 0;
    const ex = todayLog.exercises.find(e => e.presetId === goal.presetId);
    if (!ex)
        return 0;
    if (goal.targetReps)
        return ex.reps ?? 0;
    if (goal.targetDurationSeconds)
        return ex.durationSeconds ?? 0;
    return 0;
}
function formatGoalLabel(current, target, goal) {
    if (goal.targetReps)
        return `${current}/${target} cái`;
    if (goal.targetDurationSeconds) {
        if (target >= 60) {
            return `${Math.round(current / 60)}/${Math.round(target / 60)} phút`;
        }
        return `${current}/${target}s`;
    }
    return `${current}/${target}`;
}
function getWeeklyGoal(goal, recentLogs, sessionsPerWeek) {
    const weekly = sumThisWeek(recentLogs, goal.presetId);
    const dailyTarget = goal.targetReps ?? goal.targetDurationSeconds ?? 1;
    const target = dailyTarget * Math.max(1, sessionsPerWeek);
    const current = goal.targetReps ? weekly.reps : weekly.seconds;
    return { current, target, met: current >= target };
}
function GoalsStrip({ goals, todayLog, todayDateStr, recentLogs, sessionsPerWeek, onAddExercise }) {
    const [collapsed, setCollapsed] = useState(false);
    const activeGoals = goals.filter(g => g.enabled);
    if (activeGoals.length === 0)
        return null;
    const metCount = activeGoals.filter(g => isGoalMet(g, todayLog)).length;
    const allMet = metCount === activeGoals.length;
    const weeklyMetCount = activeGoals.filter(g => getWeeklyGoal(g, recentLogs, sessionsPerWeek).met).length;
    const allWeeklyMet = weeklyMetCount === activeGoals.length;
    const isEvening = new Date().getHours() >= 17;
    const showReminder = isEvening && !allMet;
    return (_jsxs("div", { className: `rounded-2xl border mb-3 overflow-hidden ${showReminder ? 'bg-primary-light border-primary/30' : allMet ? 'bg-success-light border-success/30' : 'bg-card border-border'}`, children: [_jsxs("button", { onClick: () => setCollapsed(c => !c), className: "w-full flex items-center justify-between px-3 py-2.5", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Target, { size: 14, className: allMet ? 'text-success' : showReminder ? 'text-primary' : 'text-text-secondary' }), _jsx("span", { className: `text-xs font-bold ${allMet ? 'text-success' : showReminder ? 'text-primary' : 'text-text-secondary'}`, children: showReminder ? `🔔 Còn ${activeGoals.length - metCount} mục tiêu chưa đạt` :
                                    allMet ? '✅ Đã đạt tất cả mục tiêu hôm nay!' :
                                        `Mục tiêu hôm nay` })] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("span", { className: `text-xs font-black ${allMet ? 'text-success' : 'text-primary'}`, children: [metCount, "/", activeGoals.length] }), collapsed ? _jsx(ChevronDown, { size: 14, className: "text-text-secondary" }) : _jsx(ChevronUp, { size: 14, className: "text-text-secondary" })] })] }), !collapsed && (_jsxs("div", { className: "px-3 pb-3 space-y-2.5", children: [allWeeklyMet && (_jsx("div", { className: "bg-success/15 border border-success/30 rounded-xl px-3 py-2 text-center mb-1", children: _jsxs("p", { className: "text-sm font-black text-success", children: ["\uD83C\uDFC6 ", pickWeeklyCheer(todayDateStr)] }) })), allMet && !allWeeklyMet && (_jsx("div", { className: "bg-success/10 border border-success/20 rounded-xl px-3 py-2 text-center mb-1", children: _jsx("p", { className: "text-sm font-bold text-success", children: pickCheer(todayDateStr) }) })), activeGoals.map(g => {
                        const met = isGoalMet(g, todayLog);
                        const target = g.targetReps ?? g.targetDurationSeconds ?? 1;
                        const current = getGoalCurrent(g, todayLog);
                        const pct = Math.min(1, current / target);
                        const label = formatGoalLabel(current, target, g);
                        const wk = getWeeklyGoal(g, recentLogs, sessionsPerWeek);
                        const wkPct = Math.min(1, wk.current / wk.target);
                        const wkLabel = formatGoalLabel(wk.current, wk.target, g);
                        return (_jsxs("div", { className: "space-y-1", children: [_jsxs("div", { className: "flex items-center justify-between", children: [_jsxs("span", { className: `text-xs font-semibold ${met ? 'text-success' : 'text-text-secondary'}`, children: [met ? '✓ ' : '', g.name] }), _jsxs("div", { className: "flex items-center gap-2", children: [_jsx("span", { className: "text-xs text-text-muted", children: label }), !met && onAddExercise && (_jsx("button", { onClick: (e) => { e.stopPropagation(); onAddExercise(g.presetId); }, className: "text-[10px] font-bold text-primary px-2 py-0.5 rounded-md bg-primary-light border border-primary/20 hover:bg-primary hover:text-white transition-colors flex-shrink-0", children: "\u2795 T\u1EADp" }))] })] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("span", { className: "text-[9px] text-text-muted w-7 flex-shrink-0", children: "Ng\u00E0y" }), _jsx("div", { className: "flex-1 bg-border rounded-full h-1.5", children: _jsx("div", { className: `h-1.5 rounded-full transition-all ${met ? 'bg-success' : 'bg-primary'}`, style: { width: `${pct * 100}%` } }) })] }), _jsxs("div", { className: "flex items-center gap-1.5", children: [_jsx("span", { className: "text-[9px] text-text-muted w-7 flex-shrink-0", children: "Tu\u1EA7n" }), _jsx("div", { className: "flex-1 bg-border rounded-full h-1.5", children: _jsx("div", { className: `h-1.5 rounded-full transition-all ${wk.met ? 'bg-success' : 'bg-primary/60'}`, style: { width: `${wkPct * 100}%` } }) }), _jsx("span", { className: "text-[9px] text-text-muted flex-shrink-0", children: wkLabel })] })] }, g.presetId));
                    })] }))] }));
}
function SuggestionsCard({ recentLogs, excludeIds, presets, onAddWithValue }) {
    const [collapsed, setCollapsed] = useState(false);
    const suggestions = buildSuggestions(recentLogs, 5, excludeIds);
    if (suggestions.length === 0)
        return null;
    function formatSuggestionValue(value, unit) {
        if (unit === 'reps')
            return `${value} cái`;
        if (unit === 'seconds')
            return `${value}s`;
        if (unit === 'minutes')
            return `${Math.round(value / 60)} phút`;
        return `${value}`;
    }
    return (_jsxs("div", { className: "rounded-2xl border border-border bg-card mb-3 overflow-hidden", children: [_jsxs("button", { onClick: () => setCollapsed(c => !c), className: "w-full flex items-center justify-between px-3 py-2.5", children: [_jsx("span", { className: "text-xs font-bold text-text-secondary", children: "\uD83D\uDCA1 G\u1EE3i \u00FD t\u1EADp ti\u1EBFp" }), collapsed ? _jsx(ChevronDown, { size: 14, className: "text-text-secondary" }) : _jsx(ChevronUp, { size: 14, className: "text-text-secondary" })] }), !collapsed && (_jsx("div", { className: "px-3 pb-3 space-y-2", children: suggestions.map((s) => {
                    const preset = presets.find(p => p.id === s.presetId);
                    return (_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("span", { className: "text-xs font-semibold text-text-main flex-shrink-0 min-w-[80px] inline-flex items-center gap-1", children: [s.name, s.isNew && (_jsx("span", { className: "text-[10px] font-bold text-primary bg-primary-light px-1.5 py-0.5 rounded-full", children: "Th\u1EED m\u1EDBi \u2728" }))] }), _jsxs("div", { className: "flex gap-1.5 flex-wrap", children: [_jsxs("button", { onClick: () => preset && onAddWithValue(preset, s.light), className: "text-xs px-2 py-1 rounded-lg border border-border bg-card-2 text-text-secondary hover:border-primary hover:text-primary transition-colors", children: ["Nh\u1EB9 ", formatSuggestionValue(s.light, s.unit)] }), _jsxs("button", { onClick: () => preset && onAddWithValue(preset, s.moderate), className: "text-xs px-2 py-1 rounded-lg border border-primary bg-primary-light text-primary font-semibold hover:bg-primary hover:text-white transition-colors", children: ["V\u1EEBa ", formatSuggestionValue(s.moderate, s.unit)] }), _jsxs("button", { onClick: () => preset && onAddWithValue(preset, s.high), className: "text-xs px-2 py-1 rounded-lg border border-border bg-card-2 text-text-secondary hover:border-primary hover:text-primary transition-colors", children: ["Cao ", formatSuggestionValue(s.high, s.unit)] })] })] }, s.presetId));
                }) }))] }));
}
function formatShortDate(dateStr) {
    // Defensive: dateStr is expected as 'YYYY-MM-DD'; fall back gracefully if malformed.
    const d = new Date(`${dateStr}T00:00:00`);
    if (Number.isNaN(d.getTime()))
        return dateStr || '--';
    return `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`;
}
// recentLogs (from workoutStore.loadRecentLogs -> getLogsForHeatmap) is sorted
// ASCENDING by date (oldest first), so the most recent log is the LAST item,
// not recentLogs[0]. When several sessions share the most recent date, merge
// them (dedup by presetId) the same way the store merges yesterday's logs.
function getMostRecentLog(recentLogs, yesterdayLog) {
    if (!recentLogs || recentLogs.length === 0)
        return null;
    const maxDate = recentLogs.reduce((max, l) => (l?.date && l.date > max ? l.date : max), recentLogs[0]?.date ?? '');
    if (!maxDate)
        return null;
    if (yesterdayLog && yesterdayLog.date === maxDate)
        return yesterdayLog;
    const sameDate = recentLogs.filter((l) => l.date === maxDate);
    if (sameDate.length === 0)
        return null;
    if (sameDate.length === 1)
        return sameDate[0];
    const merged = [];
    const seen = new Set();
    sameDate.forEach((l) => {
        (l.exercises || []).forEach((e) => {
            if (e?.presetId && !seen.has(e.presetId)) {
                seen.add(e.presetId);
                merged.push(e);
            }
        });
    });
    return { ...sameDate[0], exercises: merged };
}
// "Last logged" value for a specific exercise — scans recentLogs (ascending
// by date) from the end backward so it finds the most recent session that
// actually included this exercise, not just literally-yesterday's session
// (yesterdayLog is null whenever the user skipped a day, which silently
// fell back to the exercise's static default instead of its real history).
function findLastExerciseEntry(recentLogs, presetId) {
    for (let i = recentLogs.length - 1; i >= 0; i--) {
        const e = recentLogs[i].exercises?.find((ex) => ex.presetId === presetId);
        if (e)
            return e;
    }
    return undefined;
}
function RecentSessionCard({ log, presets, onRepeat }) {
    const exercises = log.exercises || [];
    if (exercises.length === 0)
        return null;
    const shown = exercises.slice(0, 4);
    const extra = exercises.length - shown.length;
    return (_jsxs("div", { className: "rounded-2xl border border-border bg-card mb-3 p-3", children: [_jsxs("div", { className: "flex items-center justify-between mb-2.5", children: [_jsx("p", { className: "text-xs font-bold text-text-secondary", children: "\uD83D\uDD01 Bu\u1ED5i g\u1EA7n nh\u1EA5t" }), _jsx("span", { className: "text-xs text-text-muted", children: formatShortDate(log.date) })] }), _jsxs("div", { className: "flex flex-wrap gap-1.5 mb-3", children: [shown.map((ex) => {
                        const preset = presets.find((p) => p.id === ex.presetId);
                        return (_jsxs("span", { className: "inline-flex items-center gap-1 text-xs font-semibold text-text-main bg-card-2 border border-border rounded-full px-2.5 py-1", children: [_jsx(ExerciseIcon, { presetId: ex.presetId, category: preset?.category ?? ex.category, size: 14 }), ex.name || preset?.nameVi || 'Bài tập'] }, ex.presetId));
                    }), extra > 0 && (_jsxs("span", { className: "text-xs font-semibold text-text-secondary bg-card-2 border border-border rounded-full px-2.5 py-1", children: ["+", extra, " b\u00E0i"] }))] }), _jsx("button", { onClick: onRepeat, className: "w-full py-2.5 bg-primary text-white text-sm font-bold rounded-xl active:scale-[0.99] transition-transform", children: "T\u1EADp l\u1EA1i bu\u1ED5i n\u00E0y \u2192" })] }));
}
function RecoveryBanner({ recentLogs, todayDateStr }) {
    const insight = buildRecoveryInsight(recentLogs, todayDateStr);
    if (!insight)
        return null;
    const strong = insight.level === 'strong';
    return (_jsxs("div", { className: `flex items-start gap-2.5 rounded-2xl border mb-3 px-3 py-2.5 ${strong ? 'bg-danger-light border-danger/30' : 'bg-primary-light border-primary/30'}`, children: [_jsx("span", { className: "text-lg leading-none flex-shrink-0", children: "\uD83D\uDD0B" }), _jsx("p", { className: `text-xs font-bold leading-snug ${strong ? 'text-danger' : 'text-primary'}`, children: insight.message })] }));
}
function ProgramSuggestionCard({ templates }) {
    const navigate = useNavigate();
    if (templates.length === 0)
        return null;
    return (_jsxs("div", { className: "rounded-2xl border border-border bg-card mb-3 p-3", children: [_jsxs("div", { className: "flex items-center justify-between mb-2.5", children: [_jsx("p", { className: "text-xs font-bold text-text-secondary", children: "\uD83D\uDCC5 G\u1EE3i \u00FD ch\u01B0\u01A1ng tr\u00ECnh" }), _jsx("button", { onClick: () => navigate('/programs'), className: "text-xs font-semibold text-primary", children: "Xem t\u1EA5t c\u1EA3 \u2192" })] }), _jsx("div", { className: "space-y-2", children: templates.map((t) => (_jsxs("button", { onClick: () => navigate(`/programs/${t.id}`), className: "w-full flex items-center gap-3 bg-card-2 border border-border rounded-xl p-3 text-left hover:border-primary/40 transition-colors", children: [_jsx("span", { className: "text-2xl flex-shrink-0", children: t.emoji }), _jsxs("div", { className: "min-w-0 flex-1", children: [_jsx("p", { className: "font-bold text-text-main text-sm truncate", children: t.nameVi }), _jsx("p", { className: "text-xs text-text-secondary truncate", children: t.descriptionVi })] }), _jsx(ChevronRight, { size: 16, className: "text-text-secondary flex-shrink-0" })] }, t.id))) })] }));
}
export default function QuickAddPage() {
    const navigate = useNavigate();
    const { profile, firebaseUser, updateProfile } = useUserStore();
    const { draft, draftResumed, dismissDraftResumed, resetDraft, todayLog, yesterdayLog, recentLogs, addExercise, updateExercise, setDraftFromLog, loadRecentLogs, newPRs, clearNewPRs } = useWorkoutStore();
    const { activeState, loadActiveProgram, getTodayDay } = useProgramStore();
    const [activeCategory, setActiveCategory] = useState('all');
    const [q, setQ] = useState('');
    const [showModal, setShowModal] = useState(false);
    const [customPresets, setCustomPresets] = useState([]);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [prToast, setPrToast] = useState('');
    const [guidePresetId, setGuidePresetId] = useState(null);
    const uid = firebaseUser?.uid;
    const elapsedSeconds = useElapsedSeconds(draft.startedAt, draft.exercises.length > 0);
    // Fires once the summary modal has closed and handed off any PRs the save
    // beat — kept separate from the modal's own save-confirmation toast so it
    // survives past the modal's 800ms auto-close.
    useEffect(() => {
        if (newPRs.length === 0)
            return;
        const label = newPRs.length === 1
            ? `🏆 PR mới: ${newPRs[0].name} — ${getPRLabel(newPRs[0])}`
            : `🏆 ${newPRs.length} PR mới! ${newPRs.map((p) => p.name).join(', ')}`;
        setPrToast(label);
        clearNewPRs();
    }, [newPRs, clearNewPRs]);
    // Owns the auto-hide timer separately from the effect above — clearNewPRs()
    // changes `newPRs` in the same tick the timer above would've started,
    // which re-ran that effect and cancelled its own timeout before it ever
    // fired (toast stuck on screen forever). Keying on `prToast` itself avoids
    // that self-cancellation.
    useEffect(() => {
        if (!prToast)
            return;
        const t = setTimeout(() => setPrToast(''), 4000);
        return () => clearTimeout(t);
    }, [prToast]);
    useEffect(() => {
        if (!uid)
            return;
        loadRecentLogs(uid);
        loadActiveProgram(uid);
        getCustomPresets(uid).then(setCustomPresets).catch(() => { });
    }, [uid]);
    const todayDay = getTodayDay(profile?.customPrograms);
    const firstName = profile?.displayName?.split(' ').pop() || 'bạn';
    const streak = profile?.streak?.current || 0;
    const allPresets = useMemo(() => [...customPresets, ...SYSTEM_PRESETS], [customPresets]);
    // "Buổi gần nhất" — most recent past session, only relevant when today has
    // no log yet (otherwise the user is already looking at today's summary).
    const mostRecentLog = useMemo(() => (todayLog ? null : getMostRecentLog(recentLogs, yesterdayLog)), [todayLog, recentLogs, yesterdayLog]);
    // "Gợi ý chương trình" — only shown when no program is active. Score each
    // template by how many of the user's top-trained categories (from actual
    // logged exercises, not the coarse single-value template.focus field) it
    // covers, then keep the top 2 (ties preserve PROGRAM_TEMPLATES file order
    // via Array#sort's stable sort).
    const recommendedTemplates = useMemo(() => {
        if (activeState)
            return [];
        const categoryCounts = {};
        recentLogs.forEach((log) => {
            (log.exercises || []).forEach((ex) => {
                if (!ex?.category)
                    return;
                categoryCounts[ex.category] = (categoryCounts[ex.category] || 0) + 1;
            });
        });
        const topCategories = new Set(Object.entries(categoryCounts)
            .sort((a, b) => b[1] - a[1])
            .slice(0, 3)
            .map(([cat]) => cat));
        if (topCategories.size === 0)
            return PROGRAM_TEMPLATES.slice(0, 2);
        const scored = PROGRAM_TEMPLATES.map((t) => {
            const templateCategories = new Set();
            t.days.forEach((d) => {
                (d.exercises || []).forEach((ex) => {
                    const preset = SYSTEM_PRESETS.find((p) => p.id === ex.presetId);
                    if (preset)
                        templateCategories.add(preset.category);
                });
            });
            let score = 0;
            templateCategories.forEach((c) => { if (topCategories.has(c))
                score += 1; });
            return { template: t, score };
        });
        return scored.sort((a, b) => b.score - a.score).slice(0, 2).map((s) => s.template);
    }, [activeState, recentLogs]);
    const favoriteIds = profile?.favoriteExerciseIds;
    const favoriteIdSet = useMemo(() => new Set(favoriteIds || []), [favoriteIds]);
    const handleToggleFavorite = (presetId) => {
        if (!uid)
            return;
        updateProfile(uid, { favoriteExerciseIds: toggleFavorite(favoriteIds, presetId) }).catch(() => { });
    };
    // Searching ignores the active category tab (search across everything);
    // with no query, fall back to the current category-tab filtering. The
    // "favorites" tab isn't a real ExerciseCategory — it filters by the
    // user's pinned preset ids across all categories instead.
    const trimmedQ = q.trim();
    const isSearching = trimmedQ.length > 0;
    const categoryFiltered = isSearching
        ? allPresets.filter((p) => {
            const nq = normalize(trimmedQ);
            return normalize(p.nameVi).includes(nq) || normalize(p.name).includes(nq);
        })
        : activeCategory === 'all'
            ? allPresets
            : activeCategory === 'favorites'
                ? allPresets.filter((p) => favoriteIdSet.has(p.id))
                : allPresets.filter((p) => p.category === activeCategory);
    const filteredPresets = sortWithFavoritesFirst(categoryFiltered, favoriteIds);
    const draftIds = new Set(draft.exercises.map((e) => e.presetId));
    const handleCustomCreated = (preset) => {
        // The mount-time getCustomPresets() can resolve after creation and already
        // contain this preset — dedupe by id so the card doesn't render twice.
        setCustomPresets((prev) => [preset, ...prev.filter((p) => p.id !== preset.id)]);
    };
    const handleDeleteCustom = async (preset) => {
        if (!confirm(`Xoá "${preset.nameVi}"? Không thể hoàn tác.`))
            return;
        try {
            await deleteCustomPreset(preset.id);
            setCustomPresets((prev) => prev.filter((p) => p.id !== preset.id));
        }
        catch {
            // best-effort delete; leave preset in place on failure
        }
    };
    const handleAddExercise = (preset) => {
        if (draftIds.has(preset.id))
            return;
        const yesterday = findLastExerciseEntry(recentLogs, preset.id);
        const entry = {
            presetId: preset.id,
            name: preset.nameVi,
            category: preset.category,
            unit: preset.unit,
            sets: 1,
            reps: preset.unit === 'reps' ? (yesterday?.reps ?? preset.defaultValue) : undefined,
            durationSeconds: (preset.unit === 'seconds' || preset.unit === 'minutes')
                ? (yesterday?.durationSeconds ?? (preset.unit === 'seconds' ? preset.defaultValue : preset.defaultValue * 60))
                : undefined,
            weight: preset.unit === 'reps' ? yesterday?.weight : undefined,
        };
        addExercise(entry);
    };
    const handleAddWithValue = (preset, value) => {
        // Remove existing entry for this preset if it exists so we can re-add with new value
        const yesterday = findLastExerciseEntry(recentLogs, preset.id);
        const entry = {
            presetId: preset.id,
            name: preset.nameVi,
            category: preset.category,
            unit: preset.unit,
            sets: 1,
            reps: preset.unit === 'reps' ? value : undefined,
            durationSeconds: (preset.unit === 'seconds' || preset.unit === 'minutes') ? value : undefined,
            weight: preset.unit === 'reps' ? yesterday?.weight : undefined,
        };
        if (draftIds.has(preset.id)) {
            // Update existing. Only touch `weight` when yesterday actually has one
            // — omitting the key (rather than passing `weight: undefined`) avoids
            // clobbering a weight the user already set on this draft entry.
            updateExercise(preset.id, {
                reps: preset.unit === 'reps' ? value : undefined,
                durationSeconds: (preset.unit === 'seconds' || preset.unit === 'minutes') ? value : undefined,
                ...(preset.unit === 'reps' && yesterday?.weight !== undefined ? { weight: yesterday.weight } : {}),
            });
        }
        else {
            addExercise(entry);
        }
        setShowModal(true);
    };
    const getSuggestedValue = (preset) => {
        const y = findLastExerciseEntry(recentLogs, preset.id);
        if (preset.unit === 'reps') {
            const reps = y?.reps ?? preset.defaultValue;
            return formatAmount({ unit: 'reps', reps });
        }
        if (preset.unit === 'seconds') {
            const secs = y?.durationSeconds ?? preset.defaultValue;
            return formatAmount({ unit: 'seconds', durationSeconds: secs });
        }
        if (preset.unit === 'minutes') {
            const secs = y?.durationSeconds ?? preset.defaultValue * 60;
            return formatAmount({ unit: 'minutes', durationSeconds: secs });
        }
        return `${preset.defaultValue}`;
    };
    const todayDateStr = todayString();
    const recapYm = recapPromptYm(recentLogs, todayDateStr);
    return (_jsxs("div", { className: "px-4 md:px-8 pt-4 md:pt-6 pb-24", children: [_jsx(QuoteBanner, {}), prToast && (_jsx("div", { className: "fixed top-4 left-4 right-4 md:left-1/2 md:right-auto md:-translate-x-1/2 md:w-full md:max-w-md bg-primary text-white text-sm font-bold py-3 px-4 rounded-xl text-center z-[70] shadow-lg shadow-primary/30", children: prToast })), showModal && uid && (_jsx(WorkoutSummaryModal, { onClose: () => setShowModal(false), uid: uid })), showCreateModal && uid && (_jsx(CreateExerciseModal, { uid: uid, onClose: () => setShowCreateModal(false), onCreated: handleCustomCreated })), guidePresetId && (() => {
                const guidePreset = allPresets.find((p) => p.id === guidePresetId);
                const guide = guidePreset ? getGuide(guidePreset.id) : undefined;
                if (!guidePreset || !guide)
                    return null;
                return (_jsx(ExerciseGuideModal, { preset: guidePreset, guide: guide, onClose: () => setGuidePresetId(null) }));
            })(), draftResumed && draft.exercises.length > 0 && (_jsxs("div", { className: "mb-3 flex items-center justify-between gap-2 bg-primary-light text-primary text-xs font-bold px-3 py-2 rounded-xl", children: [_jsxs("span", { children: ["\u21A9\uFE0F \u0110\u00E3 kh\u00F4i ph\u1EE5c bu\u1ED5i t\u1EADp dang d\u1EDF (", draft.exercises.length, " b\u00E0i) t\u1EEB l\u1EA7n tr\u01B0\u1EDBc"] }), _jsxs("div", { className: "flex items-center gap-2 shrink-0", children: [_jsx("button", { onClick: () => { setShowModal(true); dismissDraftResumed(); }, className: "underline", children: "Xem l\u1EA1i" }), _jsx("button", { onClick: resetDraft, className: "underline", children: "B\u1ECF qua" }), _jsx("button", { onClick: dismissDraftResumed, "aria-label": "\u0110\u00F3ng", children: _jsx(X, { size: 14 }) })] })] })), _jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsxs("span", { className: "text-base font-black text-text-main", children: [firstName, " \uD83D\uDC4B"] }), todayLog && (_jsx("span", { className: "text-xs font-semibold text-success bg-success-light px-2 py-0.5 rounded-full", children: "\u2705 \u0110\u00E3 t\u1EADp" }))] }), _jsxs("div", { className: "flex items-center gap-2", children: [!todayLog && draft.exercises.length > 0 && (_jsx("button", { onClick: () => setShowModal(true), className: "flex items-center gap-1 bg-card-2 border border-border px-3 py-1.5 rounded-xl text-xs font-bold text-text-main", children: "\u23E9 Ti\u1EBFp t\u1EE5c" })), streak > 0 && (_jsxs("div", { className: "flex items-center gap-1 bg-primary-light px-2.5 py-1.5 rounded-xl", children: [_jsx(Flame, { size: 14, className: "text-primary" }), _jsx("span", { className: "font-black text-primary text-sm", children: streak })] }))] })] }), todayDay && (_jsxs("div", { className: "flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2 mb-3", children: [_jsx("span", { className: "text-lg", children: todayDay.emoji }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-bold text-text-main text-xs truncate", children: todayDay.nameVi }), _jsx("p", { className: "text-xs text-text-secondary truncate", children: todayDay.focusVi })] })] })), _jsx(RecoveryBanner, { recentLogs: recentLogs, todayDateStr: todayDateStr }), recapYm && (_jsxs("button", { onClick: () => navigate(`/stats/monthly?m=${recapYm}`), "data-testid": "monthly-recap-banner", className: "w-full flex items-center gap-3 bg-primary-light border border-primary/30 rounded-xl px-3 py-2.5 mb-3 text-left", children: [_jsx("span", { className: "text-xl", children: "\uD83D\uDCC5" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsxs("p", { className: "font-bold text-text-main text-sm truncate", children: ["B\u00E1o c\u00E1o ", ymLabel(recapYm).toLowerCase(), " \u0111\u00E3 s\u1EB5n s\u00E0ng"] }), _jsx("p", { className: "text-xs text-text-secondary truncate", children: "Xem l\u1EA1i s\u1ED1 bu\u1ED5i, k\u1EF7 l\u1EE5c m\u1EDBi v\u00E0 so v\u1EDBi th\u00E1ng tr\u01B0\u1EDBc" })] }), _jsx(ChevronRight, { size: 16, className: "text-primary flex-shrink-0" })] })), _jsx(WeeklyPlanCard, { logs: recentLogs, profile: profile }), _jsx(WeeklyForecastCard, { recentLogs: recentLogs }), _jsx(MuscleRecoveryCard, { recentLogs: recentLogs }), _jsx(GoalsStrip, { goals: profile?.exerciseGoals || [], todayLog: todayLog, todayDateStr: todayDateStr, recentLogs: recentLogs, sessionsPerWeek: profile?.weeklyGoalSessions || 5, onAddExercise: (presetId) => {
                    const preset = SYSTEM_PRESETS.find(p => p.id === presetId);
                    if (!preset)
                        return;
                    const yesterday = findLastExerciseEntry(recentLogs, presetId);
                    const value = preset.unit === 'reps'
                        ? (yesterday?.reps ?? preset.defaultValue)
                        : (yesterday?.durationSeconds ?? (preset.unit === 'seconds' ? preset.defaultValue : preset.defaultValue * 60));
                    handleAddWithValue(preset, value);
                } }), _jsx(SuggestionsCard, { recentLogs: recentLogs, excludeIds: new Set([
                    ...(profile?.exerciseGoals || []).filter(g => g.enabled).map(g => g.presetId),
                    ...(todayLog?.exercises || []).map(e => e.presetId),
                    ...draft.exercises.map(e => e.presetId),
                ]), presets: allPresets, onAddWithValue: handleAddWithValue }), _jsxs("div", { className: "relative mb-3", children: [_jsx(Search, { size: 16, className: "absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" }), _jsx("input", { type: "text", value: q, onChange: (e) => setQ(e.target.value), placeholder: "T\u00ECm b\u00E0i t\u1EADp\u2026", className: "w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-text-main focus:border-primary outline-none transition-colors" })] }), isSearching && (_jsxs("p", { className: "text-xs text-text-secondary mb-2", children: ["K\u1EBFt qu\u1EA3 cho \"", trimmedQ, "\" (", filteredPresets.length, ")"] })), !isSearching && activeCategory === 'favorites' && filteredPresets.length === 0 && (_jsx("p", { className: "text-xs text-text-secondary mb-2", children: "Ch\u01B0a c\u00F3 b\u00E0i y\u00EAu th\u00EDch \u2014 b\u1EA5m \u2B50 tr\u00EAn th\u1EBB b\u00E0i t\u1EADp \u0111\u1EC3 ghim." })), !isSearching && (_jsx("div", { className: "flex gap-2 overflow-x-auto pb-2 mb-4 scrollbar-hide -mx-1 px-1", children: CATEGORY_TABS.map(({ key, label }) => (_jsx("button", { onClick: () => setActiveCategory(key), className: `flex-shrink-0 px-3 py-2 rounded-xl text-xs font-semibold transition-all whitespace-nowrap ${activeCategory === key
                        ? 'bg-primary text-white'
                        : 'bg-card border border-border text-text-secondary'}`, children: label }, key))) })), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3", children: [!isSearching && (_jsxs("button", { onClick: () => setShowCreateModal(true), className: "bg-card rounded-2xl p-3 border-2 border-dashed border-border hover:border-primary/60 text-text-secondary hover:text-primary transition-all active:scale-95 flex flex-col items-center justify-center gap-1.5 min-h-[86px]", children: [_jsx(Plus, { size: 20 }), _jsx("span", { className: "text-xs font-bold", children: "T\u1EA1o b\u00E0i t\u1EADp" })] })), filteredPresets.map((preset) => {
                        const inDraft = draftIds.has(preset.id);
                        const cc = CATEGORY_COLORS[preset.category] || CATEGORY_COLORS.strength;
                        return (_jsxs("div", { role: "button", tabIndex: 0, onClick: () => handleAddExercise(preset), onKeyDown: (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                    e.preventDefault();
                                    handleAddExercise(preset);
                                }
                            }, className: `relative bg-card rounded-2xl p-3 border-2 text-left transition-all active:scale-95 cursor-pointer ${inDraft ? 'border-primary' : 'border-border hover:border-primary/40'}`, children: [preset.isCustom && (_jsx("button", { onClick: (e) => { e.stopPropagation(); handleDeleteCustom(preset); }, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ')
                                        e.stopPropagation(); }, className: "absolute top-2 right-2 p-1 rounded-full text-text-muted hover:bg-danger-light hover:text-danger transition-colors", "aria-label": `Xoá ${preset.nameVi}`, children: _jsx(Trash2, { size: 14 }) })), !preset.isCustom && getGuide(preset.id) && (_jsx("button", { onClick: (e) => { e.stopPropagation(); setGuidePresetId(preset.id); }, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ')
                                        e.stopPropagation(); }, className: "absolute top-2 right-2 p-1 rounded-full text-text-muted hover:bg-primary-light hover:text-primary transition-colors", "aria-label": `Cách tập ${preset.nameVi}`, children: _jsx(Info, { size: 14 }) })), _jsx("button", { onClick: (e) => { e.stopPropagation(); handleToggleFavorite(preset.id); }, onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ')
                                        e.stopPropagation(); }, className: `absolute top-2 left-2 p-1 rounded-full transition-colors ${favoriteIdSet.has(preset.id)
                                        ? 'text-amber-500 hover:bg-amber-50'
                                        : 'text-text-muted hover:bg-primary-light hover:text-primary'}`, "aria-label": favoriteIdSet.has(preset.id) ? `Bỏ yêu thích ${preset.nameVi}` : `Yêu thích ${preset.nameVi}`, children: _jsx(Star, { size: 14, fill: favoriteIdSet.has(preset.id) ? 'currentColor' : 'none' }) }), _jsxs("div", { className: "flex items-center gap-2 mb-1.5 pr-5 pl-5 min-w-0", children: [_jsx(ExerciseIcon, { presetId: preset.id, category: preset.category, size: 24, className: "text-primary flex-shrink-0" }), _jsx("p", { className: "font-bold text-text-main text-sm leading-tight line-clamp-2 min-w-0", children: preset.nameVi })] }), _jsx("p", { className: "text-xs text-text-secondary mb-1.5", children: getSuggestedValue(preset) }), _jsxs("div", { className: "flex items-center justify-between gap-1", children: [_jsx("span", { className: "text-xs font-semibold px-2 py-0.5 rounded-full", style: { color: cc.text, backgroundColor: cc.bg }, children: CATEGORY_LABELS[preset.category] }), preset.isCustom && (_jsx("span", { className: "text-[9px] font-bold text-primary bg-primary-light px-1.5 py-0.5 rounded-full flex-shrink-0", children: "T\u1EF1 t\u1EA1o" })), inDraft && _jsx("span", { className: "text-xs font-bold text-primary flex-shrink-0", children: "\u2713" })] })] }, preset.id));
                    })] }), mostRecentLog && (_jsx("div", { className: "mt-4", children: _jsx(RecentSessionCard, { log: mostRecentLog, presets: allPresets, onRepeat: () => { if (uid) {
                        setDraftFromLog(mostRecentLog);
                        setShowModal(true);
                    } } }) })), !activeState && recommendedTemplates.length > 0 && (_jsx(ProgramSuggestionCard, { templates: recommendedTemplates })), draft.exercises.length > 0 && (_jsx("div", { className: "fixed bottom-16 md:bottom-6 left-0 right-0 md:left-56 lg:left-60 max-w-md md:max-w-3xl lg:max-w-5xl mx-auto px-4 z-40", children: _jsxs("button", { onClick: () => setShowModal(true), className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl shadow-lg shadow-primary/40 flex items-center justify-center gap-3", children: [_jsxs("span", { className: "font-mono text-sm font-bold bg-white/15 px-2.5 py-1 rounded-lg tabular-nums", children: ["\u23F1 ", formatElapsedClock(elapsedSeconds)] }), _jsxs("span", { children: ["Log workout (", draft.exercises.length, " b\u00E0i)"] }), _jsx(ChevronRight, { size: 20 })] }) }))] }));
}
