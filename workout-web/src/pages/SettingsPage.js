import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogOut, ChevronRight, Plus, X, Target } from 'lucide-react';
import { signOut } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useUserStore } from '../stores/userStore';
import { SYSTEM_PRESETS } from '../constants/exercises';
import { APP_VERSION } from '../constants/version';
import { getBodyMetrics } from '../services/bodyService';
import { getAllLogs } from '../services/workoutService';
import ExerciseIcon from '../components/ExerciseIcon';
import { logsToCSV, buildBackupPayload, downloadTextFile } from '../lib/exportData';
import { todayString } from '../lib/date';
import { useThemeStore } from '../stores/themeStore';
export default function SettingsPage() {
    const navigate = useNavigate();
    const { profile, firebaseUser, updateProfile } = useUserStore();
    const [weeklyGoal, setWeeklyGoal] = useState(String(profile?.weeklyGoalMinutes || 150));
    const [sheetsId, setSheetsId] = useState(profile?.sheetsId || '');
    const [saving, setSaving] = useState(false);
    const [toast, setToast] = useState('');
    // Appearance (dark mode) — global, not per-user profile: stored locally
    // via themeStore/lib/theme.ts (localStorage), applied instantly.
    const { theme, setTheme } = useThemeStore();
    // Physical-profile fields (sex/birthYear/heightCm) — used by the
    // fitness-assessment feature (lib/energy.ts + lib/standards.ts) for
    // MET-based calories and sex/age-band norm tables. Optional; lets users
    // who onboarded before these fields existed fill them in later.
    const [sex, setSex] = useState(profile?.sex);
    const [birthYear, setBirthYear] = useState(profile?.birthYear ? String(profile.birthYear) : '');
    const [heightCm, setHeightCm] = useState(profile?.heightCm ? String(profile.heightCm) : '');
    const [goalWeightKg, setGoalWeightKg] = useState(profile?.goalWeightKg ? String(profile.goalWeightKg) : '');
    const [savingPhysical, setSavingPhysical] = useState(false);
    // Exercise goals state
    const [goals, setGoals] = useState(profile?.exerciseGoals || []);
    const [showAddGoal, setShowAddGoal] = useState(false);
    const [goalSearch, setGoalSearch] = useState('');
    const [newGoalPresetId, setNewGoalPresetId] = useState('');
    const [newGoalValue, setNewGoalValue] = useState('');
    // AuthGuard only gates on auth resolution, not on userStore.loadProfile()'s
    // Firestore fetch — profile is frequently still null on mount and populates
    // moments later. Re-sync the local form state once it arrives so a page
    // load/refresh on this route doesn't show the user's goals as empty.
    const profileSyncedRef = useRef(false);
    useEffect(() => {
        if (profile && !profileSyncedRef.current) {
            profileSyncedRef.current = true;
            setWeeklyGoal(String(profile.weeklyGoalMinutes || 150));
            setSheetsId(profile.sheetsId || '');
            setGoals(profile.exerciseGoals || []);
            setSex(profile.sex);
            setBirthYear(profile.birthYear ? String(profile.birthYear) : '');
            setHeightCm(profile.heightCm ? String(profile.heightCm) : '');
            setGoalWeightKg(profile.goalWeightKg ? String(profile.goalWeightKg) : '');
        }
    }, [profile]);
    const uid = firebaseUser?.uid;
    const streak = profile?.streak?.current || 0;
    // Latest weight preview for the "Cơ thể" card — fetch just the 2 most
    // recent body-metric records (not the full history) so this settings page
    // stays light; getBodyMetrics already sorts newest-first.
    const [bodyMetrics, setBodyMetrics] = useState([]);
    useEffect(() => {
        if (!uid)
            return;
        getBodyMetrics(uid, 2).then(setBodyMetrics).catch(() => setBodyMetrics([]));
    }, [uid]);
    const latestWeight = bodyMetrics[0]?.weight;
    const weightDelta = useMemo(() => {
        const latest = bodyMetrics[0]?.weight;
        const prev = bodyMetrics[1]?.weight;
        if (latest === undefined || prev === undefined)
            return null;
        return Math.round((latest - prev) * 10) / 10;
    }, [bodyMetrics]);
    // Ref (not state) holds the pending timer so a fast second toast can clear
    // the first toast's timeout before it fires and clears the newer message.
    const toastTimerRef = useRef();
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2000);
    };
    const handleSaveGoal = async () => {
        if (!uid)
            return;
        const mins = parseInt(weeklyGoal, 10);
        if (isNaN(mins) || mins < 10) {
            showToast('Nhập số phút hợp lệ (tối thiểu 10)');
            return;
        }
        setSaving(true);
        try {
            await updateProfile(uid, { weeklyGoalMinutes: mins });
            showToast('Đã lưu mục tiêu! ✅');
        }
        catch {
            showToast('Lỗi lưu');
        }
        finally {
            setSaving(false);
        }
    };
    const handleSavePhysical = async () => {
        if (!uid)
            return;
        setSavingPhysical(true);
        try {
            const update = {};
            if (sex)
                update.sex = sex;
            const by = parseInt(birthYear, 10);
            if (!isNaN(by) && by > 1900)
                update.birthYear = by;
            const h = parseFloat(heightCm);
            if (!isNaN(h) && h > 0)
                update.heightCm = h;
            const gw = parseFloat(goalWeightKg);
            if (!isNaN(gw) && gw > 0)
                update.goalWeightKg = gw;
            await updateProfile(uid, update);
            showToast('Đã lưu hồ sơ thể chất! ✅');
        }
        catch {
            showToast('Lỗi lưu');
        }
        finally {
            setSavingPhysical(false);
        }
    };
    const handleSaveSheets = async () => {
        if (!uid)
            return;
        setSaving(true);
        try {
            await updateProfile(uid, { sheetsId: sheetsId.trim() });
            showToast('Đã lưu Google Sheets ID! ✅');
        }
        catch {
            showToast('Lỗi lưu');
        }
        finally {
            setSaving(false);
        }
    };
    const saveGoals = async (newGoals) => {
        if (!uid)
            return;
        setGoals(newGoals);
        try {
            await updateProfile(uid, { exerciseGoals: newGoals });
        }
        catch {
            showToast('Lỗi lưu mục tiêu');
        }
    };
    const handleToggleGoal = (presetId) => {
        saveGoals(goals.map(g => g.presetId === presetId ? { ...g, enabled: !g.enabled } : g));
    };
    const handleRemoveGoal = (presetId) => {
        saveGoals(goals.filter(g => g.presetId !== presetId));
    };
    const handleAddGoal = () => {
        const preset = SYSTEM_PRESETS.find(p => p.id === newGoalPresetId);
        if (!preset)
            return;
        const val = parseInt(newGoalValue) || preset.defaultValue;
        const newGoal = {
            presetId: preset.id,
            name: preset.nameVi,
            targetSets: 1,
            enabled: true,
            ...(preset.unit === 'reps' ? { targetReps: val } : { targetDurationSeconds: preset.unit === 'minutes' ? val * 60 : val }),
        };
        const updated = goals.find(g => g.presetId === preset.id)
            ? goals.map(g => g.presetId === preset.id ? newGoal : g)
            : [...goals, newGoal];
        saveGoals(updated);
        setShowAddGoal(false);
        setNewGoalPresetId('');
        setGoalSearch('');
        setNewGoalValue('');
        showToast('Đã thêm mục tiêu! 🎯');
    };
    const [exportingCsv, setExportingCsv] = useState(false);
    const [exportingJson, setExportingJson] = useState(false);
    const handleExportCSV = async () => {
        if (!uid)
            return;
        setExportingCsv(true);
        try {
            const logs = await getAllLogs(uid);
            if (logs.length === 0) {
                showToast('Chưa có buổi tập nào để xuất');
                return;
            }
            downloadTextFile(`workout-logs-${todayString()}.csv`, logsToCSV(logs), 'text/csv;charset=utf-8');
            showToast('Đã xuất CSV! 📄');
        }
        catch {
            showToast('Lỗi xuất dữ liệu');
        }
        finally {
            setExportingCsv(false);
        }
    };
    const handleExportJSON = async () => {
        if (!uid)
            return;
        setExportingJson(true);
        try {
            const [logs, bodyHistory] = await Promise.all([getAllLogs(uid), getBodyMetrics(uid, Number.MAX_SAFE_INTEGER)]);
            if (logs.length === 0 && bodyHistory.length === 0) {
                showToast('Chưa có dữ liệu để xuất');
                return;
            }
            const payload = buildBackupPayload(logs, bodyHistory);
            downloadTextFile(`workout-backup-${todayString()}.json`, JSON.stringify(payload, null, 2), 'application/json');
            showToast('Đã xuất bản sao lưu! 💾');
        }
        catch {
            showToast('Lỗi xuất dữ liệu');
        }
        finally {
            setExportingJson(false);
        }
    };
    const handleSignOut = async () => {
        if (!confirm('Đăng xuất?'))
            return;
        await signOut(auth);
        navigate('/login');
    };
    // Sport presets (bóng đá/bơi/golf/...) are tracked as frequency stats only
    // (StatsPage), not as weekly goals/targets — excluded from this picker so
    // they can't be added as a goal at all.
    const goalablePresets = SYSTEM_PRESETS.filter(p => p.category !== 'sport');
    const filteredPresets = goalSearch.trim()
        ? goalablePresets.filter(p => p.nameVi.toLowerCase().includes(goalSearch.toLowerCase()) ||
            p.name.toLowerCase().includes(goalSearch.toLowerCase()))
        : goalablePresets.slice(0, 8);
    const selectedPreset = SYSTEM_PRESETS.find(p => p.id === newGoalPresetId);
    const formatGoalTarget = (g) => {
        if (g.targetReps)
            return `${g.targetReps} cái`;
        if (g.targetDurationSeconds) {
            const s = g.targetDurationSeconds;
            return s >= 60 ? `${Math.round(s / 60)} phút` : `${s}s`;
        }
        return `${g.targetSets} hiệp`;
    };
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [toast && (_jsx("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50", children: toast })), _jsx("h1", { className: "text-2xl font-black text-text-main mb-5", children: "C\u00E0i \u0111\u1EB7t" }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4 flex items-center gap-4", children: [_jsx("div", { className: "w-14 h-14 rounded-full bg-primary-light flex items-center justify-center text-2xl flex-shrink-0", children: "\uD83D\uDC64" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "font-bold text-text-main truncate", children: profile?.displayName || 'User' }), _jsx("p", { className: "text-xs text-text-secondary truncate", children: profile?.email }), streak > 0 && (_jsxs("p", { className: "text-xs text-primary font-semibold mt-0.5", children: ["\uD83D\uDD25 ", streak, " ng\u00E0y li\u00EAn ti\u1EBFp"] }))] })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "GIAO DI\u1EC6N" }), _jsx("div", { className: "flex gap-1 p-1 bg-card-2 rounded-xl", children: [
                            { key: 'light', label: '☀️ Sáng' },
                            { key: 'dark', label: '🌙 Tối' },
                            { key: 'system', label: '💻 Hệ thống' },
                        ].map((opt) => (_jsx("button", { type: "button", onClick: () => setTheme(opt.key), className: `flex-1 py-2 rounded-lg text-xs font-bold transition-all ${theme === opt.key ? 'bg-card shadow-sm text-primary' : 'text-text-secondary'}`, children: opt.label }, opt.key))) })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "M\u1EE4C TI\u00CAU H\u00C0NG TU\u1EA6N" }), _jsxs("div", { className: "flex gap-2 items-center", children: [_jsx("input", { type: "number", className: "flex-1 bg-card-2 border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors", placeholder: "150", value: weeklyGoal, onChange: (e) => setWeeklyGoal(e.target.value) }), _jsx("span", { className: "text-sm text-text-secondary flex-shrink-0", children: "ph\u00FAt/tu\u1EA7n" }), _jsx("button", { onClick: handleSaveGoal, disabled: saving, className: "px-4 py-3 bg-primary text-white text-sm font-bold rounded-xl disabled:opacity-50 flex-shrink-0", children: "L\u01B0u" })] }), _jsxs("p", { className: "text-xs text-text-secondary mt-2", children: ["Hi\u1EC7n t\u1EA1i: ", profile?.weeklyGoalMinutes || 150, " ph\u00FAt \u00B7 ~", Math.round((profile?.weeklyGoalMinutes || 150) / 30), " ph\u00FAt/bu\u1ED5i"] })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsxs("div", { className: "flex items-center justify-between mb-3", children: [_jsxs("div", { className: "flex items-center gap-2", children: [_jsx(Target, { size: 14, className: "text-primary" }), _jsx("p", { className: "text-xs font-semibold text-text-secondary", children: "M\u1EE4C TI\u00CAU B\u00C0I T\u1EACP" })] }), _jsxs("button", { onClick: () => setShowAddGoal(true), className: "flex items-center gap-1 text-xs font-bold text-primary hover:bg-primary-light px-2 py-1 rounded-lg transition-colors", children: [_jsx(Plus, { size: 12 }), " Th\u00EAm"] })] }), goals.length === 0 ? (_jsx("p", { className: "text-sm text-text-secondary text-center py-4", children: "Ch\u01B0a c\u00F3 m\u1EE5c ti\u00EAu. Nh\u1EA5n \"Th\u00EAm\" \u0111\u1EC3 \u0111\u1EB7t m\u1EE5c ti\u00EAu t\u1EEBng b\u00E0i t\u1EADp." })) : (_jsx("div", { className: "space-y-2", children: goals.map((g) => (_jsxs("div", { className: "flex items-center justify-between py-2 border-b border-border last:border-0", children: [_jsxs("div", { className: "flex items-center gap-3 flex-1 min-w-0", children: [_jsx("button", { onClick: () => handleToggleGoal(g.presetId), className: `w-9 h-5 rounded-full transition-colors flex-shrink-0 relative ${g.enabled ? 'bg-primary' : 'bg-border'}`, children: _jsx("div", { className: `absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-all ${g.enabled ? 'left-4' : 'left-0.5'}` }) }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: `text-sm font-semibold truncate ${g.enabled ? 'text-text-main' : 'text-text-secondary'}`, children: g.name }), _jsx("p", { className: "text-xs text-text-secondary", children: formatGoalTarget(g) })] })] }), _jsx("button", { onClick: () => handleRemoveGoal(g.presetId), className: "p-1.5 rounded-full hover:bg-danger-light hover:text-danger text-text-muted transition-colors ml-2 flex-shrink-0", children: _jsx(X, { size: 14 }) })] }, g.presetId))) })), showAddGoal && (_jsxs("div", { className: "mt-4 pt-4 border-t border-border", children: [_jsx("input", { className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-sm text-text-main focus:border-primary outline-none transition-colors mb-2", placeholder: "T\u00ECm b\u00E0i t\u1EADp...", value: goalSearch, onChange: (e) => { setGoalSearch(e.target.value); setNewGoalPresetId(''); } }), _jsx("div", { className: "flex flex-wrap gap-1.5 mb-3 max-h-32 overflow-y-auto", children: filteredPresets.map(p => (_jsxs("button", { onClick: () => { setNewGoalPresetId(p.id); setNewGoalValue(String(p.defaultValue)); }, className: `flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-xl border transition-all ${newGoalPresetId === p.id ? 'bg-primary text-white border-primary' : 'bg-card-2 text-text-secondary border-border'}`, children: [_jsx(ExerciseIcon, { presetId: p.id, category: p.category, size: 14 }), p.nameVi] }, p.id))) }), selectedPreset && (_jsxs("div", { className: "mb-3", children: [_jsx("label", { className: "text-xs text-text-secondary mb-1 block", children: selectedPreset.unit === 'reps' ? 'Số lượng (cái)' : selectedPreset.unit === 'minutes' ? 'Thời gian (phút)' : 'Thời gian (giây)' }), _jsx("input", { type: "number", min: 1, value: newGoalValue, onChange: e => setNewGoalValue(e.target.value), className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2 text-sm text-text-main focus:border-primary outline-none" })] })), _jsxs("div", { className: "flex gap-2", children: [_jsx("button", { onClick: handleAddGoal, disabled: !newGoalPresetId, className: "flex-1 py-2.5 bg-primary text-white text-sm font-bold rounded-xl disabled:opacity-40", children: "Th\u00EAm m\u1EE5c ti\u00EAu" }), _jsx("button", { onClick: () => { setShowAddGoal(false); setNewGoalPresetId(''); setGoalSearch(''); }, className: "px-4 py-2.5 border border-border text-sm text-text-secondary rounded-xl", children: "H\u1EE7y" })] })] }))] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-1", children: "GOOGLE SHEETS ID" }), _jsx("p", { className: "text-xs text-text-secondary mb-3", children: "T\u1EF1 \u0111\u1ED9ng \u0111\u1ED3ng b\u1ED9 bu\u1ED5i t\u1EADp l\u00EAn Google Sheets" }), _jsxs("div", { className: "flex gap-2", children: [_jsx("input", { className: "flex-1 bg-card-2 border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors", placeholder: "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgVE2upms", value: sheetsId, onChange: (e) => setSheetsId(e.target.value) }), _jsx("button", { onClick: handleSaveSheets, disabled: saving, className: "px-4 py-3 bg-primary text-white text-sm font-bold rounded-xl disabled:opacity-50 flex-shrink-0", children: "L\u01B0u" })] })] }), _jsxs(Link, { to: "/programs", className: "flex items-center justify-between bg-card rounded-2xl border border-border p-4 mb-4 hover:border-primary/40 transition-colors", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold text-text-main text-sm", children: "Ch\u01B0\u01A1ng tr\u00ECnh t\u1EADp" }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "Qu\u1EA3n l\u00FD ch\u01B0\u01A1ng tr\u00ECnh luy\u1EC7n t\u1EADp" })] }), _jsx(ChevronRight, { size: 18, className: "text-text-secondary" })] }), _jsxs(Link, { to: "/settings/criteria", className: "flex items-center justify-between bg-card rounded-2xl border border-border p-4 mb-4 hover:border-primary/40 transition-colors", children: [_jsxs("div", { children: [_jsx("p", { className: "font-semibold text-text-main text-sm", children: "Ti\u00EAu ch\u00ED \u0111\u00E1nh gi\u00E1 th\u1EC3 l\u1EF1c" }), _jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "Chu\u1EA9n & ngu\u1ED3n tham kh\u1EA3o (ExRx/ACSM, WHO, BMI ch\u00E2u \u00C1)" })] }), _jsx(ChevronRight, { size: 18, className: "text-text-secondary" })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "H\u1ED2 S\u01A0 TH\u1EC2 CH\u1EA4T" }), _jsxs("div", { className: "space-y-3", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs text-text-secondary mb-1.5 block", children: "Gi\u1EDBi t\u00EDnh" }), _jsx("div", { className: "flex gap-2", children: ['male', 'female'].map(s => (_jsx("button", { onClick: () => setSex(s), className: `flex-1 py-2.5 rounded-xl border-2 font-bold text-sm transition-all ${sex === s ? 'border-primary bg-primary-light text-primary' : 'border-border bg-card-2 text-text-main'}`, children: s === 'male' ? 'Nam' : 'Nữ' }, s))) })] }), _jsxs("div", { className: "grid grid-cols-2 gap-3", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs text-text-secondary mb-1.5 block", children: "N\u0103m sinh" }), _jsx("input", { type: "number", placeholder: "VD: 1990", value: birthYear, onChange: (e) => setBirthYear(e.target.value), className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-text-main text-sm focus:border-primary outline-none transition-colors" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs text-text-secondary mb-1.5 block", children: "Chi\u1EC1u cao (cm)" }), _jsx("input", { type: "number", placeholder: "VD: 170", value: heightCm, onChange: (e) => setHeightCm(e.target.value), className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-text-main text-sm focus:border-primary outline-none transition-colors" })] })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs text-text-secondary mb-1.5 block", children: "C\u00E2n n\u1EB7ng m\u1EE5c ti\u00EAu (kg)" }), _jsx("input", { type: "number", step: "0.1", placeholder: "VD: 65", value: goalWeightKg, onChange: (e) => setGoalWeightKg(e.target.value), className: "w-full bg-card-2 border border-border rounded-xl px-3 py-2.5 text-text-main text-sm focus:border-primary outline-none transition-colors" }), _jsx("p", { className: "text-xs text-text-secondary mt-1.5", children: "Hi\u1EC7n thanh ti\u1EBFn \u0111\u1ED9 \u1EDF trang C\u01A1 th\u1EC3 khi \u0111\u00E3 c\u00F3 \u00EDt nh\u1EA5t 1 l\u1EA7n c\u00E2n" })] }), _jsx("button", { onClick: handleSavePhysical, disabled: savingPhysical, className: "w-full py-3 bg-primary text-white text-sm font-bold rounded-xl disabled:opacity-50", children: savingPhysical ? 'Đang lưu...' : 'Lưu hồ sơ thể chất' })] })] }), _jsxs("div", { role: "button", tabIndex: 0, onClick: () => navigate('/settings/body'), onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    navigate('/settings/body');
                } }, className: "flex items-center justify-between bg-card rounded-2xl border border-border p-4 mb-4 hover:border-primary/40 transition-colors cursor-pointer", children: [_jsxs("div", { className: "flex items-center gap-3 min-w-0", children: [_jsx("div", { className: "w-10 h-10 rounded-xl bg-primary-light flex items-center justify-center text-lg flex-shrink-0", children: "\uD83D\uDCCF" }), _jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "font-semibold text-text-main text-sm", children: "C\u01A1 th\u1EC3" }), latestWeight !== undefined ? (_jsxs("p", { className: "text-xs text-text-secondary mt-0.5", children: [latestWeight, " kg", weightDelta !== null && weightDelta !== 0 && (_jsxs("span", { className: `ml-1.5 font-semibold ${weightDelta > 0 ? 'text-danger' : 'text-success'}`, children: [weightDelta > 0 ? '+' : '', weightDelta, " kg"] }))] })) : (_jsx("p", { className: "text-xs text-text-secondary mt-0.5", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u" }))] })] }), _jsx(ChevronRight, { size: 18, className: "text-text-secondary flex-shrink-0" })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-2", children: "TH\u00D4NG TIN" }), _jsxs("div", { className: "space-y-2", children: [_jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-text-secondary", children: "M\u00FAi gi\u1EDD" }), _jsx("span", { className: "text-text-main font-medium", children: profile?.timezone || 'Asia/Ho_Chi_Minh' })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-text-secondary", children: "Tham gia" }), _jsx("span", { className: "text-text-main font-medium", children: profile?.createdAt ? new Date(profile.createdAt.seconds * 1000).toLocaleDateString('vi-VN') : '--' })] }), _jsxs("div", { className: "flex justify-between text-sm", children: [_jsx("span", { className: "text-text-secondary", children: "Phi\u00EAn b\u1EA3n" }), _jsxs("span", { className: "text-text-main font-medium", children: ["v", APP_VERSION] })] }), _jsxs("div", { className: "flex justify-between text-sm gap-3", children: [_jsx("span", { className: "text-text-secondary flex-shrink-0", children: "T\u00E0i kho\u1EA3n" }), _jsx("span", { className: "text-text-main font-medium break-all text-right", children: firebaseUser?.email || '(không có email)' })] }), _jsxs("div", { className: "flex justify-between text-sm gap-3", children: [_jsx("span", { className: "text-text-secondary flex-shrink-0", children: "M\u00E3 ng\u01B0\u1EDDi d\u00F9ng" }), _jsx("span", { className: "text-text-main font-mono text-xs break-all text-right", children: firebaseUser?.uid || '--' })] })] })] }), _jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-1", children: "XU\u1EA4T D\u1EEE LI\u1EC6U" }), _jsx("p", { className: "text-xs text-text-secondary mb-3", children: "T\u1EA3i d\u1EEF li\u1EC7u t\u1EADp luy\u1EC7n & c\u01A1 th\u1EC3 v\u1EC1 m\u00E1y \u0111\u1EC3 sao l\u01B0u ho\u1EB7c xem tr\u00EAn Excel/Sheets" }), _jsxs("div", { className: "grid grid-cols-2 gap-2", children: [_jsx("button", { onClick: handleExportCSV, disabled: exportingCsv, className: "py-3 border border-border text-text-main text-sm font-bold rounded-xl disabled:opacity-50", children: exportingCsv ? 'Đang xuất...' : 'Xuất CSV' }), _jsx("button", { onClick: handleExportJSON, disabled: exportingJson, className: "py-3 border border-border text-text-main text-sm font-bold rounded-xl disabled:opacity-50", children: exportingJson ? 'Đang xuất...' : 'Sao lưu JSON' })] })] }), _jsxs("button", { onClick: handleSignOut, className: "w-full flex items-center justify-center gap-2 py-4 border border-danger-light text-danger bg-danger-light rounded-2xl font-bold text-sm hover:bg-danger hover:text-white transition-colors", children: [_jsx(LogOut, { size: 16 }), "\u0110\u0103ng xu\u1EA5t"] })] }));
}
