import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { ArrowLeft, Plus, X } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useBodyStore } from '../stores/bodyStore';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, Tooltip } from 'recharts';
import { buildMetricSeries } from '../lib/bodyMetrics';
import { estimateBodyFatNavy } from '../lib/bodyFat';
import { bodyFatStandard, scaleMarkerPercent } from '../lib/standards';
import { computeWeightGoalProgress } from '../lib/weightGoal';
function formatDateShort(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return `${d.getDate()}/${d.getMonth() + 1}`;
}
function formatDateVi(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
function AddMetricForm({ onSave, onClose }) {
    const [weight, setWeight] = useState('');
    const [chest, setChest] = useState('');
    const [hip, setHip] = useState('');
    const [arm, setArm] = useState('');
    const [waist, setWaist] = useState('');
    const [neck, setNeck] = useState('');
    const [saving, setSaving] = useState(false);
    const [error, setError] = useState('');
    const handleSave = async () => {
        const data = {};
        if (weight)
            data.weight = parseFloat(weight);
        if (chest)
            data.chestCm = parseFloat(chest);
        if (hip)
            data.hipCm = parseFloat(hip);
        if (arm)
            data.armCm = parseFloat(arm);
        if (waist)
            data.waistCm = parseFloat(waist);
        if (neck)
            data.neckCm = parseFloat(neck);
        if (!weight && !chest && !hip && !arm && !waist && !neck) {
            setError('Nhập ít nhất một chỉ số');
            return;
        }
        setSaving(true);
        try {
            await onSave(data);
            onClose();
        }
        catch {
            setError('Lỗi lưu chỉ số');
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsx("div", { className: "fixed inset-0 z-50 flex items-end md:items-center justify-center bg-black/50", children: _jsxs("div", { className: "w-full md:max-w-md bg-background rounded-t-3xl md:rounded-3xl p-5 pb-8 shadow-2xl", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsx("h3", { className: "text-lg font-black text-text-main", children: "Th\u00EAm ch\u1EC9 s\u1ED1 c\u01A1 th\u1EC3" }), _jsx("button", { onClick: onClose, className: "p-2 rounded-full hover:bg-card-2 transition-colors", children: _jsx(X, { size: 18, className: "text-text-secondary" }) })] }), _jsx("div", { className: "space-y-3", children: [
                        { label: 'Cân nặng (kg)', value: weight, set: setWeight, placeholder: 'VD: 65.5' },
                        { label: 'Ngực (cm)', value: chest, set: setChest, placeholder: 'VD: 90' },
                        { label: 'Hông (cm)', value: hip, set: setHip, placeholder: 'VD: 95' },
                        { label: 'Tay (cm)', value: arm, set: setArm, placeholder: 'VD: 30' },
                        { label: 'Eo (cm)', value: waist, set: setWaist, placeholder: 'VD: 80' },
                        { label: 'Cổ (cm)', value: neck, set: setNeck, placeholder: 'VD: 37' },
                    ].map(({ label, value, set, placeholder }) => (_jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1 block", children: label }), _jsx("input", { type: "number", step: "0.1", className: "w-full bg-card border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors", placeholder: placeholder, value: value, onChange: (e) => set(e.target.value) })] }, label))) }), error && _jsx("p", { className: "text-danger text-sm mt-2", children: error }), _jsx("button", { onClick: handleSave, disabled: saving, className: "w-full mt-5 py-4 bg-primary text-white font-black rounded-2xl disabled:opacity-50 shadow-lg shadow-primary/30", children: saving ? 'Đang lưu...' : 'Lưu chỉ số' })] }) }));
}
function MetricChart({ title, data, unit, color }) {
    const chartData = data.map((p) => ({ date: formatDateShort(p.date), value: p.value }));
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsxs("p", { className: "text-sm font-bold text-text-main mb-3", children: [title, " (", data.length, " l\u1EA7n g\u1EA7n nh\u1EA5t)"] }), _jsx(ResponsiveContainer, { width: "100%", height: 160, children: _jsxs(LineChart, { data: chartData, margin: { top: 5, right: 5, bottom: 0, left: -20 }, children: [_jsx(XAxis, { dataKey: "date", tick: { fontSize: 10, fill: '#8A8A8A' } }), _jsx(YAxis, { tick: { fontSize: 10, fill: '#8A8A8A' }, domain: ['auto', 'auto'] }), _jsx(Tooltip, { contentStyle: { fontSize: 12, borderRadius: 8, border: '1px solid #E8E7E2' }, formatter: (v) => [`${v} ${unit}`, title] }), _jsx(Line, { type: "monotone", dataKey: "value", stroke: color, strokeWidth: 2.5, dot: { r: 3, fill: color } })] }) })] }));
}
const MEASUREMENT_CHARTS = [
    { key: 'chestCm', title: 'Ngực', unit: 'cm', color: '#2F86EB' },
    { key: 'hipCm', title: 'Hông', unit: 'cm', color: '#9B5DE5' },
    { key: 'armCm', title: 'Tay', unit: 'cm', color: '#00BBA7' },
    { key: 'waistCm', title: 'Eo', unit: 'cm', color: '#F59E0B' },
    { key: 'neckCm', title: 'Cổ', unit: 'cm', color: '#EC4899' },
];
export default function BodyPage() {
    const navigate = useNavigate();
    const { firebaseUser, profile } = useUserStore();
    const { metrics, latestMetric, loading, loadMetrics, addMetric } = useBodyStore();
    const [showForm, setShowForm] = useState(false);
    const uid = firebaseUser?.uid;
    useEffect(() => {
        if (uid)
            loadMetrics(uid);
    }, [uid]);
    const weightSeries = buildMetricSeries(metrics, 'weight');
    const prevMetric = metrics.length > 1 ? metrics[1] : null;
    const weightDelta = latestMetric?.weight && prevMetric?.weight
        ? (latestMetric.weight - prevMetric.weight).toFixed(1)
        : null;
    // Earliest weigh-in still in the loaded window (metrics is newest-first,
    // capped at 30 — see bodyStore.ts) — used as the goal-progress baseline.
    const weightHistory = metrics.filter((m) => m.weight !== undefined);
    const startWeight = weightHistory.length > 0 ? weightHistory[weightHistory.length - 1].weight : undefined;
    const goalProgress = profile?.goalWeightKg && latestMetric?.weight !== undefined && startWeight !== undefined
        ? computeWeightGoalProgress(startWeight, latestMetric.weight, profile.goalWeightKg)
        : null;
    const handleAddMetric = async (data) => {
        if (!uid)
            throw new Error('Not logged in');
        await addMetric(uid, data);
    };
    const bodyFatPercent = profile?.sex && profile?.heightCm && latestMetric?.waistCm && latestMetric?.neckCm
        ? estimateBodyFatNavy({
            sex: profile.sex,
            heightCm: profile.heightCm,
            waistCm: latestMetric.waistCm,
            neckCm: latestMetric.neckCm,
            hipCm: latestMetric.hipCm,
        })
        : null;
    const bodyFatResult = bodyFatPercent !== null && profile?.sex ? bodyFatStandard(bodyFatPercent, profile.sex) : null;
    const missingProfileForBodyFat = !profile?.sex || !profile?.heightCm;
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [_jsxs("div", { className: "flex items-center justify-between mb-5", children: [_jsxs("div", { className: "flex items-center gap-3", children: [_jsx("button", { onClick: () => navigate('/settings'), className: "p-2 rounded-xl hover:bg-card-2 transition-colors", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsx("h1", { className: "text-2xl font-black text-text-main", children: "C\u01A1 th\u1EC3" })] }), _jsxs("button", { onClick: () => setShowForm(true), className: "flex items-center gap-1.5 bg-primary text-white text-sm font-bold px-4 py-2 rounded-xl", children: [_jsx(Plus, { size: 16 }), "Th\u00EAm"] })] }), showForm && (_jsx(AddMetricForm, { onSave: handleAddMetric, onClose: () => setShowForm(false) })), latestMetric ? (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsx("p", { className: "text-xs font-semibold text-text-secondary mb-3", children: "CH\u1EC8 S\u1ED0 M\u1EDAI NH\u1EA4T" }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-3", children: [latestMetric.weight !== undefined && (_jsxs("div", { className: "bg-primary-light rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "C\u00E2n n\u1EB7ng" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-primary", children: latestMetric.weight }), _jsx("p", { className: "text-sm text-primary mb-0.5", children: "kg" })] }), weightDelta !== null && (_jsxs("p", { className: `text-xs font-semibold mt-0.5 ${parseFloat(weightDelta) > 0 ? 'text-danger' : 'text-success'}`, children: [parseFloat(weightDelta) > 0 ? '+' : '', weightDelta, " kg"] }))] })), latestMetric.chestCm !== undefined && (_jsxs("div", { className: "bg-card-2 rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "Ng\u1EF1c" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: latestMetric.chestCm }), _jsx("p", { className: "text-sm text-text-secondary mb-0.5", children: "cm" })] })] })), latestMetric.hipCm !== undefined && (_jsxs("div", { className: "bg-card-2 rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "H\u00F4ng" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: latestMetric.hipCm }), _jsx("p", { className: "text-sm text-text-secondary mb-0.5", children: "cm" })] })] })), latestMetric.armCm !== undefined && (_jsxs("div", { className: "bg-card-2 rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "Tay" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: latestMetric.armCm }), _jsx("p", { className: "text-sm text-text-secondary mb-0.5", children: "cm" })] })] })), latestMetric.waistCm !== undefined && (_jsxs("div", { className: "bg-card-2 rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "Eo" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: latestMetric.waistCm }), _jsx("p", { className: "text-sm text-text-secondary mb-0.5", children: "cm" })] })] })), latestMetric.neckCm !== undefined && (_jsxs("div", { className: "bg-card-2 rounded-xl p-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1", children: "C\u1ED5" }), _jsxs("div", { className: "flex items-end gap-1", children: [_jsx("p", { className: "text-2xl font-black text-text-main", children: latestMetric.neckCm }), _jsx("p", { className: "text-sm text-text-secondary mb-0.5", children: "cm" })] })] }))] })] })) : !loading ? (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-6 mb-5 text-center", children: [_jsx("p", { className: "text-3xl mb-2", children: "\uD83D\uDCCF" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Ch\u01B0a c\u00F3 ch\u1EC9 s\u1ED1 n\u00E0o" }), _jsx("button", { onClick: () => setShowForm(true), className: "mt-3 text-primary text-sm font-semibold", children: "Th\u00EAm ch\u1EC9 s\u1ED1 \u0111\u1EA7u ti\u00EAn \u2192" })] })) : null, latestMetric?.waistCm !== undefined && latestMetric?.neckCm !== undefined && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-1", children: "\u01AF\u1EDBc t\u00EDnh % m\u1EE1 c\u01A1 th\u1EC3 (Navy)" }), bodyFatResult ? (_jsxs(_Fragment, { children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap mb-2", children: [_jsxs("p", { className: "text-2xl font-black text-primary", children: [bodyFatResult.value, "%"] }), _jsx("span", { className: "text-[11px] font-bold text-primary bg-primary-light border border-primary/20 rounded-full px-2 py-0.5", children: bodyFatResult.bands[bodyFatResult.tierIndex].label })] }), _jsxs("div", { className: "pt-1", children: [_jsxs("div", { className: "relative h-2 rounded-full bg-border overflow-hidden flex", children: [bodyFatResult.bands.map((_, i) => (_jsx("div", { className: "h-full flex-1 bg-primary/20", style: { opacity: 0.25 + (i / Math.max(1, bodyFatResult.bands.length - 1)) * 0.55 } }, i))), _jsx("div", { className: "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary border-2 border-card shadow", style: { left: `${Math.min(96, Math.max(4, scaleMarkerPercent(bodyFatResult.bands, bodyFatResult.value)))}%` } })] }), _jsx("div", { className: "flex mt-0.5", children: bodyFatResult.bands.map((b, i) => (_jsx("span", { className: "text-[9px] text-text-secondary leading-none text-center", style: { width: `${100 / bodyFatResult.bands.length}%` }, children: b.label }, i))) })] }), _jsx("p", { className: "text-[10px] text-text-muted mt-2", children: bodyFatResult.source })] })) : missingProfileForBodyFat ? (_jsx(Link, { to: "/settings", className: "block text-xs font-bold text-primary bg-primary-light border border-primary/20 rounded-2xl px-3 py-2", children: "Nh\u1EADp gi\u1EDBi t\u00EDnh + chi\u1EC1u cao \u1EDF C\u00E0i \u0111\u1EB7t \u0111\u1EC3 t\u00EDnh % m\u1EE1 c\u01A1 th\u1EC3 \u2192" })) : (_jsx("p", { className: "text-xs text-text-secondary", children: "Nh\u1EADp th\u00EAm v\u00F2ng h\u00F4ng (N\u1EEF c\u1EA7n c\u1EA3 3 s\u1ED1 \u0111o) \u0111\u1EC3 t\u00EDnh \u0111\u01B0\u1EE3c." }))] })), goalProgress && (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-5", children: [_jsxs("div", { className: "flex items-center justify-between mb-2", children: [_jsx("p", { className: "text-sm font-bold text-text-main", children: "\uD83C\uDFAF M\u1EE5c ti\u00EAu c\u00E2n n\u1EB7ng" }), _jsxs("span", { className: "text-xs text-text-secondary", children: [goalProgress.goal, " kg"] })] }), _jsxs("div", { className: "flex items-center gap-2 mb-1", children: [_jsx("div", { className: "flex-1 h-2 bg-border rounded-full overflow-hidden", children: _jsx("div", { className: `h-full rounded-full transition-all ${goalProgress.reached ? 'bg-success' : 'bg-primary'}`, style: { width: `${goalProgress.progressPct}%` } }) }), _jsxs("span", { className: "text-xs font-bold text-text-secondary w-10 text-right flex-shrink-0", children: [goalProgress.progressPct, "%"] })] }), _jsx("p", { className: "text-xs text-text-secondary mt-2", children: goalProgress.reached
                            ? 'Đã đạt mục tiêu! 🎉'
                            : `Còn ${goalProgress.remainingKg} kg nữa để ${goalProgress.direction === 'lose' ? 'giảm' : 'tăng'} tới mục tiêu` })] })), weightSeries.length > 1 && (_jsx(MetricChart, { title: "C\u00E2n n\u1EB7ng", data: weightSeries, unit: "kg", color: "#FF5400" })), MEASUREMENT_CHARTS.map(({ key, title, unit, color }) => {
                const series = buildMetricSeries(metrics, key);
                return series.length > 1 ? (_jsx(MetricChart, { title: title, data: series, unit: unit, color: color }, key)) : null;
            }), loading ? (_jsx("div", { className: "flex justify-center py-8", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) })) : metrics.length > 0 ? (_jsxs("div", { className: "bg-card rounded-2xl border border-border overflow-hidden", children: [_jsx("div", { className: "px-4 py-3 border-b border-border", children: _jsx("p", { className: "text-sm font-bold text-text-main", children: "L\u1ECBch s\u1EED ch\u1EC9 s\u1ED1" }) }), _jsx("div", { className: "divide-y divide-border", children: metrics.map((m) => (_jsxs("div", { className: "px-4 py-3", children: [_jsx("p", { className: "text-xs text-text-secondary mb-1.5", children: formatDateVi(m.date) }), _jsxs("div", { className: "flex flex-wrap gap-x-4 gap-y-1", children: [m.weight !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: [_jsx("span", { className: "font-bold", children: m.weight }), " kg"] })), m.chestCm !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: ["Ng\u1EF1c ", _jsx("span", { className: "font-bold", children: m.chestCm }), " cm"] })), m.hipCm !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: ["H\u00F4ng ", _jsx("span", { className: "font-bold", children: m.hipCm }), " cm"] })), m.armCm !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: ["Tay ", _jsx("span", { className: "font-bold", children: m.armCm }), " cm"] })), m.waistCm !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: ["Eo ", _jsx("span", { className: "font-bold", children: m.waistCm }), " cm"] })), m.neckCm !== undefined && (_jsxs("span", { className: "text-sm text-text-main", children: ["C\u1ED5 ", _jsx("span", { className: "font-bold", children: m.neckCm }), " cm"] }))] })] }, m.id))) })] })) : null] }));
}
