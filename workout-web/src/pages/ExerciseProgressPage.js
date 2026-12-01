import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState, useMemo } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { getLogsForExercise } from '../services/workoutService';
import { computePRs, getPRLabel } from '../services/prService';
import { getCustomPresets } from '../services/customExerciseService';
import { SYSTEM_PRESETS } from '../constants/exercises';
import { bestOneRepMax } from '../lib/oneRepMax';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import ExerciseIcon from '../components/ExerciseIcon';
function formatDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}`;
}
function formatDateVi(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function formatExerciseEntry(ex) {
    if (ex.unit === 'reps') {
        let v = `${ex.sets}×${ex.reps ?? '-'} reps`;
        if (ex.weight)
            v += ` · ${ex.weight}kg`;
        return v;
    }
    if (ex.unit === 'seconds')
        return `${ex.sets}×${ex.durationSeconds ?? '-'}s`;
    if (ex.unit === 'minutes')
        return `${Math.round((ex.durationSeconds || 0) / 60)} phút`;
    return `${ex.sets} hiệp`;
}
export default function ExerciseProgressPage() {
    const { presetId } = useParams();
    const navigate = useNavigate();
    const { firebaseUser } = useUserStore();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [customPresets, setCustomPresets] = useState([]);
    const uid = firebaseUser?.uid;
    const preset = useMemo(() => [...customPresets, ...SYSTEM_PRESETS].find((p) => p.id === presetId), [customPresets, presetId]);
    useEffect(() => {
        if (!uid || !presetId)
            return;
        setLoading(true);
        getLogsForExercise(uid, presetId)
            .then(setLogs)
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [uid, presetId]);
    useEffect(() => {
        if (!uid)
            return;
        getCustomPresets(uid).then(setCustomPresets).catch(() => { });
    }, [uid]);
    const prs = computePRs(logs);
    const pr = prs.find((p) => p.presetId === presetId);
    const hasWeight = logs.some((log) => log.exercises.find((e) => e.presetId === presetId)?.weight);
    const oneRepMax = hasWeight
        ? bestOneRepMax(logs.map((log) => {
            const ex = log.exercises.find((e) => e.presetId === presetId);
            return { date: log.date, weight: ex?.weight, reps: ex?.reps };
        }))
        : null;
    const chartData = [...logs]
        .reverse()
        .slice(-20)
        .map((log) => {
        const ex = log.exercises.find((e) => e.presetId === presetId);
        if (!ex)
            return null;
        // Chart is single-unit: once any session has weight, it becomes a kg
        // chart — sessions without weight are dropped rather than mixing reps
        // values onto the kg axis.
        if (hasWeight && !ex.weight)
            return null;
        const value = hasWeight && ex.weight
            ? ex.weight
            : ex.unit === 'reps' ? (ex.reps || 0) : Math.round((ex.durationSeconds || 0) / 60);
        return {
            date: formatDateShort(log.date),
            value,
            sets: ex.sets,
        };
    })
        .filter(Boolean);
    const chartLabel = hasWeight ? 'Tiến độ tạ (kg)' : preset?.unit === 'reps' ? 'Số reps' : 'Thời gian (phút)';
    const chartUnit = hasWeight ? 'kg' : preset?.unit === 'reps' ? 'reps' : 'phút';
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [_jsxs("div", { className: "flex items-center gap-3 mb-5", children: [_jsx("button", { onClick: () => navigate(-1), className: "p-2 rounded-xl hover:bg-card-2 transition-colors", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsxs("div", { children: [_jsxs("h1", { className: "text-xl font-black text-text-main flex items-center gap-2", children: [_jsx(ExerciseIcon, { presetId: presetId || '', category: preset?.category, size: 22, className: "text-primary" }), preset?.nameVi || presetId] }), _jsxs("p", { className: "text-xs text-text-secondary", children: [logs.length, " bu\u1ED5i \u0111\u00E3 ghi nh\u1EADn"] })] })] }), pr && (_jsxs("div", { className: "bg-primary-light border border-primary/20 rounded-2xl p-4 mb-4 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-primary font-semibold", children: "K\u1EF6 L\u1EE4C C\u00C1 NH\u00C2N \uD83C\uDFC6" }), _jsx("p", { className: "text-2xl font-black text-primary mt-0.5", children: getPRLabel(pr) })] }), _jsx("p", { className: "text-xs text-text-secondary", children: pr.achievedDate })] })), oneRepMax && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4 flex items-center justify-between", children: [_jsxs("div", { children: [_jsx("p", { className: "text-xs text-text-secondary font-semibold", children: "\u01AF\u1EDAC T\u00CDNH 1RM (EPLEY)" }), _jsxs("p", { className: "text-2xl font-black text-text-main mt-0.5", children: [oneRepMax.oneRepMax, " kg"] }), _jsxs("p", { className: "text-xs text-text-secondary mt-0.5", children: ["T\u1EEB ", oneRepMax.weight, "kg \u00D7 ", oneRepMax.reps, " reps"] })] }), _jsx("p", { className: "text-xs text-text-secondary", children: oneRepMax.date })] })), loading ? (_jsx("div", { className: "flex justify-center py-8", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) })) : logs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("div", { className: "flex justify-center mb-3", children: _jsx(ExerciseIcon, { presetId: presetId || '', category: preset?.category, size: 32, className: "text-text-muted" }) }), _jsx("p", { className: "text-text-secondary text-sm", children: "Ch\u01B0a c\u00F3 d\u1EEF li\u1EC7u cho b\u00E0i n\u00E0y" })] })) : (_jsxs(_Fragment, { children: [chartData.length > 1 && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: chartLabel }), _jsx(ResponsiveContainer, { width: "100%", height: 140, children: _jsxs(LineChart, { data: chartData, margin: { top: 5, right: 5, bottom: 0, left: -20 }, children: [_jsx(XAxis, { dataKey: "date", tick: { fontSize: 10, fill: '#8A8A8A' } }), _jsx(YAxis, { tick: { fontSize: 10, fill: '#8A8A8A' }, domain: ['auto', 'auto'] }), _jsx(Tooltip, { contentStyle: { fontSize: 12, borderRadius: 8, border: '1px solid #E8E7E2' }, formatter: (v) => [v, chartUnit] }), _jsx(Line, { type: "monotone", dataKey: "value", stroke: "#FF5400", strokeWidth: 2.5, dot: { r: 3, fill: '#FF5400' } })] }) })] })), _jsxs("div", { className: "bg-card rounded-2xl border border-border overflow-hidden", children: [_jsx("div", { className: "px-4 py-3 border-b border-border", children: _jsx("p", { className: "text-sm font-bold text-text-main", children: "L\u1ECBch s\u1EED" }) }), _jsx("div", { className: "divide-y divide-border", children: logs.map((log) => {
                                    const ex = log.exercises.find((e) => e.presetId === presetId);
                                    if (!ex)
                                        return null;
                                    return (_jsxs("button", { onClick: () => navigate(`/history/${log.id}`), className: "w-full flex items-center justify-between px-4 py-3 hover:bg-card-2 transition-colors text-left", children: [_jsx("span", { className: "text-sm text-text-secondary", children: formatDateVi(log.date) }), _jsx("span", { className: "text-sm font-semibold text-text-main", children: formatExerciseEntry(ex) })] }, log.id));
                                }) })] })] }))] }));
}
