import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Plus, Trash2, X, Search } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { SYSTEM_PRESETS } from '../constants/exercises';
import { DIFFICULTY_LABELS } from '../constants/programTemplates';
import { getCustomPresets } from '../services/customExerciseService';
import { createEmptyCustomProgram, createEmptyCustomDay, findProgramById, upsertCustomProgram, validateCustomProgram, finalizeCustomProgram, } from '../lib/customProgram';
const EMOJI_OPTIONS = ['🏋️', '💪', '🔥', '⚡', '🧘', '🦵', '🏃', '🔰', '🤸', '🎯'];
const DIFFICULTIES = ['beginner', 'intermediate', 'advanced'];
function presetToExercise(preset) {
    const unit = preset.unit === 'km' ? 'reps' : preset.unit;
    const base = {
        presetId: preset.id,
        nameVi: preset.nameVi,
        sets: preset.defaultSets && preset.defaultSets > 0 ? preset.defaultSets : 3,
        unit,
    };
    if (unit === 'reps')
        base.reps = preset.defaultValue || 12;
    else
        base.durationSeconds = preset.defaultValue || 30;
    return base;
}
export default function ProgramBuilderPage() {
    const { id } = useParams();
    const navigate = useNavigate();
    const { firebaseUser, profile, updateProfile } = useUserStore();
    const uid = firebaseUser?.uid;
    const customPrograms = useMemo(() => profile?.customPrograms ?? [], [profile]);
    const isEditing = !!id;
    const [program, setProgram] = useState(() => {
        const existing = id ? findProgramById(id, [], customPrograms) : null;
        return existing ? existing : createEmptyCustomProgram();
    });
    const [pickerForDay, setPickerForDay] = useState(null);
    const [search, setSearch] = useState('');
    const [customPresets, setCustomPresets] = useState([]);
    const [errors, setErrors] = useState([]);
    const [saving, setSaving] = useState(false);
    const [notFound, setNotFound] = useState(false);
    // Loads once profile.customPrograms is available (page can be entered
    // directly via URL before ProgramsPage has triggered a profile load).
    useEffect(() => {
        if (!isEditing)
            return;
        const existing = findProgramById(id, [], customPrograms);
        if (existing)
            setProgram(existing);
        else if (profile)
            setNotFound(true); // profile loaded, still not found
    }, [id, isEditing, customPrograms, profile]);
    useEffect(() => {
        if (!uid)
            return;
        getCustomPresets(uid).then(setCustomPresets).catch(() => { });
    }, [uid]);
    const allPresets = useMemo(() => [...SYSTEM_PRESETS, ...customPresets].filter((p) => p.unit !== 'km'), [customPresets]);
    const filteredPresets = useMemo(() => {
        const q = search.trim().toLowerCase();
        const list = q
            ? allPresets.filter((p) => p.nameVi.toLowerCase().includes(q) || p.name.toLowerCase().includes(q))
            : allPresets;
        return list.slice(0, 30);
    }, [allPresets, search]);
    const updateDay = (dayId, patch) => {
        setProgram((p) => ({ ...p, days: p.days.map((d) => (d.id === dayId ? { ...d, ...patch } : d)) }));
    };
    const addDay = () => {
        setProgram((p) => ({ ...p, days: [...p.days, createEmptyCustomDay(p.days.length + 1)] }));
    };
    const removeDay = (dayId) => {
        setProgram((p) => ({ ...p, days: p.days.filter((d) => d.id !== dayId) }));
    };
    const addExercise = (dayId, preset) => {
        const exercise = presetToExercise(preset);
        setProgram((p) => ({
            ...p,
            days: p.days.map((d) => (d.id === dayId ? { ...d, exercises: [...d.exercises, exercise] } : d)),
        }));
        setPickerForDay(null);
        setSearch('');
    };
    const updateExercise = (dayId, index, patch) => {
        setProgram((p) => ({
            ...p,
            days: p.days.map((d) => d.id === dayId
                ? { ...d, exercises: d.exercises.map((ex, i) => (i === index ? { ...ex, ...patch } : ex)) }
                : d),
        }));
    };
    const removeExercise = (dayId, index) => {
        setProgram((p) => ({
            ...p,
            days: p.days.map((d) => (d.id === dayId ? { ...d, exercises: d.exercises.filter((_, i) => i !== index) } : d)),
        }));
    };
    const handleSave = async () => {
        if (!uid)
            return;
        const finalProgram = finalizeCustomProgram(program);
        const validationErrors = validateCustomProgram(finalProgram);
        setErrors(validationErrors);
        if (validationErrors.length > 0)
            return;
        setSaving(true);
        try {
            const next = upsertCustomProgram(customPrograms, finalProgram);
            await updateProfile(uid, { customPrograms: next });
            navigate(`/programs/${finalProgram.id}`);
        }
        catch {
            setErrors(['Lưu thất bại — kiểm tra kết nối mạng và thử lại.']);
        }
        finally {
            setSaving(false);
        }
    };
    if (notFound) {
        return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8", children: [_jsxs("button", { onClick: () => navigate('/programs'), className: "flex items-center gap-2 text-text-secondary mb-4", children: [_jsx(ArrowLeft, { size: 18 }), " Quay l\u1EA1i"] }), _jsx("p", { className: "text-center text-text-secondary py-10", children: "Kh\u00F4ng t\u00ECm th\u1EA5y ch\u01B0\u01A1ng tr\u00ECnh" })] }));
    }
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-28", children: [_jsxs("div", { className: "flex items-center gap-3 mb-5", children: [_jsx("button", { onClick: () => navigate(-1), className: "p-2 rounded-xl hover:bg-card-2 transition-colors", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsx("h1", { className: "text-xl font-black text-text-main flex-1 truncate", children: isEditing ? 'Sửa chương trình' : 'Chương trình mới' })] }), errors.length > 0 && (_jsx("div", { className: "bg-danger-light border border-danger/20 rounded-2xl p-3 mb-4", children: errors.map((err) => (_jsxs("p", { className: "text-xs text-danger font-semibold", children: ["\u2022 ", err] }, err))) })), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4 space-y-3", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1 block", children: "T\u00EAn ch\u01B0\u01A1ng tr\u00ECnh" }), _jsx("input", { value: program.nameVi, onChange: (e) => setProgram((p) => ({ ...p, nameVi: e.target.value })), placeholder: "VD: T\u1EA1 \u0111\u01A1n 3 bu\u1ED5i c\u1EE7a t\u00F4i", className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-sm text-text-main" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1 block", children: "M\u00F4 t\u1EA3 (kh\u00F4ng b\u1EAFt bu\u1ED9c)" }), _jsx("input", { value: program.descriptionVi, onChange: (e) => setProgram((p) => ({ ...p, descriptionVi: e.target.value })), placeholder: "VD: To\u00E0n th\u00E2n, t\u0103ng d\u1EA7n \u0111\u1ED9 kh\u00F3", className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-sm text-text-main" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "Bi\u1EC3u t\u01B0\u1EE3ng" }), _jsx("div", { className: "flex flex-wrap gap-2", children: EMOJI_OPTIONS.map((emoji) => (_jsx("button", { onClick: () => setProgram((p) => ({ ...p, emoji })), className: `w-9 h-9 rounded-xl border-2 flex items-center justify-center text-lg transition-colors ${program.emoji === emoji ? 'border-primary bg-primary-light' : 'border-border'}`, children: emoji }, emoji))) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "\u0110\u1ED9 kh\u00F3" }), _jsx("div", { className: "flex gap-2", children: DIFFICULTIES.map((d) => (_jsx("button", { onClick: () => setProgram((p) => ({ ...p, difficulty: d })), className: `flex-1 py-2 rounded-xl text-xs font-bold border-2 transition-colors ${program.difficulty === d ? 'border-primary bg-primary-light text-primary' : 'border-border text-text-secondary'}`, children: DIFFICULTY_LABELS[d] }, d))) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1 block", children: "Th\u1EDDi gian \u01B0\u1EDBc t\u00EDnh m\u1ED7i bu\u1ED5i (ph\u00FAt)" }), _jsx("input", { type: "number", min: 5, max: 180, value: program.estimatedMinutes, onChange: (e) => setProgram((p) => ({ ...p, estimatedMinutes: Math.max(5, Number(e.target.value) || 0) })), className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-sm text-text-main" })] })] }), _jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "C\u00C1C BU\u1ED4I T\u1EACP" }), _jsx("div", { className: "space-y-3 mb-4", children: program.days.map((day, dayIdx) => (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4", children: [_jsxs("div", { className: "flex items-center gap-2 mb-3", children: [_jsx("span", { className: "w-7 h-7 rounded-full bg-card-2 text-text-secondary text-xs font-black flex items-center justify-center flex-shrink-0", children: dayIdx + 1 }), _jsx("input", { value: day.nameVi, onChange: (e) => updateDay(day.id, { nameVi: e.target.value }), placeholder: "T\u00EAn bu\u1ED5i (VD: Ng\u1EF1c \u00B7 Vai)", className: "flex-1 bg-card-2 border border-border rounded-xl px-3 py-2 text-sm font-bold text-text-main" }), _jsx("button", { onClick: () => removeDay(day.id), className: "p-2 text-text-secondary hover:text-danger transition-colors flex-shrink-0", "aria-label": "Xo\u00E1 bu\u1ED5i t\u1EADp", children: _jsx(Trash2, { size: 16 }) })] }), _jsx("input", { value: day.focusVi, onChange: (e) => updateDay(day.id, { focusVi: e.target.value }), placeholder: "Nh\u00F3m c\u01A1 t\u1EADp trung (kh\u00F4ng b\u1EAFt bu\u1ED9c)", className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2 text-xs text-text-main mb-3" }), _jsx("div", { className: "divide-y divide-border mb-2", children: day.exercises.map((ex, exIdx) => (_jsxs("div", { className: "flex items-center gap-2 py-2", children: [_jsx("p", { className: "text-sm text-text-main flex-1 truncate", children: ex.nameVi }), _jsx("input", { type: "number", min: 1, value: ex.sets, onChange: (e) => updateExercise(day.id, exIdx, { sets: Math.max(1, Number(e.target.value) || 1) }), className: "w-12 bg-card-2 border border-border rounded-lg px-1.5 py-1 text-xs text-center" }), _jsx("span", { className: "text-xs text-text-secondary", children: "\u00D7" }), ex.unit === 'reps' ? (_jsx("input", { type: "number", min: 1, value: ex.reps ?? '', onChange: (e) => updateExercise(day.id, exIdx, { reps: Math.max(1, Number(e.target.value) || 1) }), className: "w-14 bg-card-2 border border-border rounded-lg px-1.5 py-1 text-xs text-center" })) : (_jsx("input", { type: "number", min: 1, value: ex.durationSeconds ?? '', onChange: (e) => updateExercise(day.id, exIdx, { durationSeconds: Math.max(1, Number(e.target.value) || 1) }), className: "w-14 bg-card-2 border border-border rounded-lg px-1.5 py-1 text-xs text-center" })), _jsx("span", { className: "text-xs text-text-secondary w-8", children: ex.unit === 'reps' ? 'reps' : ex.unit === 'minutes' ? 'phút' : 'giây' }), _jsx("button", { onClick: () => removeExercise(day.id, exIdx), className: "p-1 text-text-secondary hover:text-danger transition-colors", children: _jsx(X, { size: 14 }) })] }, `${ex.presetId}_${exIdx}`))) }), pickerForDay === day.id ? (_jsxs("div", { className: "border border-border rounded-xl p-2 mt-2", children: [_jsxs("div", { className: "flex items-center gap-2 mb-2 px-1", children: [_jsx(Search, { size: 14, className: "text-text-secondary flex-shrink-0" }), _jsx("input", { autoFocus: true, value: search, onChange: (e) => setSearch(e.target.value), placeholder: "T\u00ECm b\u00E0i t\u1EADp...", className: "flex-1 bg-transparent text-sm text-text-main outline-none" }), _jsx("button", { onClick: () => { setPickerForDay(null); setSearch(''); }, className: "text-text-secondary flex-shrink-0", children: _jsx(X, { size: 16 }) })] }), _jsxs("div", { className: "max-h-56 overflow-y-auto space-y-0.5", children: [filteredPresets.map((preset) => (_jsxs("button", { onClick: () => addExercise(day.id, preset), className: "w-full flex items-center gap-2 px-2 py-2 rounded-lg hover:bg-card-2 text-left transition-colors", children: [_jsx("span", { className: "text-base", children: preset.icon }), _jsx("span", { className: "text-sm text-text-main flex-1 truncate", children: preset.nameVi })] }, preset.id))), filteredPresets.length === 0 && (_jsx("p", { className: "text-xs text-text-secondary text-center py-3", children: "Kh\u00F4ng t\u00ECm th\u1EA5y b\u00E0i t\u1EADp" }))] })] })) : (_jsxs("button", { onClick: () => { setPickerForDay(day.id); setSearch(''); }, className: "w-full flex items-center justify-center gap-1.5 py-2 border border-dashed border-border rounded-xl text-xs font-bold text-text-secondary hover:border-primary hover:text-primary transition-colors", children: [_jsx(Plus, { size: 14 }), " Th\u00EAm b\u00E0i t\u1EADp"] }))] }, day.id))) }), _jsxs("button", { onClick: addDay, className: "w-full flex items-center justify-center gap-1.5 py-3 border-2 border-dashed border-border rounded-2xl text-sm font-bold text-text-secondary hover:border-primary hover:text-primary transition-colors mb-6", children: [_jsx(Plus, { size: 16 }), " Th\u00EAm bu\u1ED5i t\u1EADp"] }), _jsx("div", { className: "fixed bottom-20 md:bottom-6 left-0 right-0 md:left-56 lg:left-60 max-w-md md:max-w-3xl lg:max-w-5xl mx-auto px-4 z-40", children: _jsx("button", { onClick: handleSave, disabled: saving, className: "w-full py-4 bg-primary text-white font-black text-base rounded-2xl shadow-lg shadow-primary/30 disabled:opacity-50", children: saving ? 'Đang lưu...' : isEditing ? 'Lưu thay đổi' : 'Lưu chương trình' }) })] }));
}
