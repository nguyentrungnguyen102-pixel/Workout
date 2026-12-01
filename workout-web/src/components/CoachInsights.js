import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { buildFitnessAssessment } from '../lib/coach';
import { scaleMarkerPercent } from '../lib/standards';
import { useBodyStore } from '../stores/bodyStore';
import { useUserStore } from '../stores/userStore';
export default function CoachInsights({ allLogs, periodLogs, prevPeriodLogs, profile, periodLabel, periodDays, prevPeriodDays, periodStart, periodEnd, prevPeriodStart, prevPeriodEnd, }) {
    const uid = useUserStore((s) => s.firebaseUser?.uid);
    const latestMetric = useBodyStore((s) => s.latestMetric);
    const metricsLoaded = useBodyStore((s) => s.metrics.length > 0 || s.latestMetric !== null);
    const loadMetrics = useBodyStore((s) => s.loadMetrics);
    // The body store isn't loaded on the Stats route by default, so BMI ("Vóc
    // dáng") would read no bodyweight even after the user entered it. Pull it in
    // here the first time this panel mounts without metrics.
    useEffect(() => {
        if (uid && !metricsLoaded)
            loadMetrics(uid);
    }, [uid, metricsLoaded, loadMetrics]);
    const assessment = buildFitnessAssessment(allLogs, profile, latestMetric?.weight, {
        logs: periodLogs,
        prevLogs: prevPeriodLogs,
        label: periodLabel,
        days: periodDays,
        prevDays: prevPeriodDays,
        start: periodStart,
        end: periodEnd,
        prevStart: prevPeriodStart,
        prevEnd: prevPeriodEnd,
    });
    if (!assessment)
        return null;
    const delta = assessment.prevScore === null ? null : assessment.score - assessment.prevScore;
    return (_jsxs("div", { className: "bg-card rounded-2xl border border-border p-4 mb-4 space-y-4", children: [_jsxs("div", { className: "space-y-2", children: [_jsx("p", { className: "text-sm font-black text-text-main", children: "\uD83D\uDCCA \u0110\u00E1nh gi\u00E1 th\u1EC3 l\u1EF1c" }), _jsxs("div", { className: "flex items-center gap-3 flex-wrap", children: [_jsx("span", { className: "text-3xl font-black text-text-main", children: assessment.score }), _jsxs("div", { className: "space-y-0.5", children: [_jsxs("div", { className: "flex items-center gap-2 flex-wrap", children: [_jsxs("span", { className: "text-sm font-black text-text-main", children: [assessment.emoji, " ", assessment.level] }), delta !== null ? (delta === 0 ? (_jsx("span", { className: "text-xs font-bold text-text-secondary", children: "b\u1EB1ng k\u1EF3 tr\u01B0\u1EDBc" })) : (_jsxs("span", { className: `text-xs font-bold ${delta > 0 ? 'text-success' : 'text-danger'}`, children: [delta > 0 ? '▲' : '▼', " ", Math.abs(delta), " so v\u1EDBi k\u1EF3 tr\u01B0\u1EDBc"] }))) : (_jsx("span", { className: "text-xs font-bold text-text-secondary", children: "k\u1EF3 tr\u01B0\u1EDBc ch\u01B0a t\u1EADp" }))] }), assessment.overall.nextText && (_jsx("p", { className: "text-xs text-text-secondary", children: assessment.overall.nextText }))] })] }), _jsx(ScaleBarSafe, { dim: assessment.overall })] }), assessment.needsProfile && (_jsx(Link, { to: "/settings", className: "block text-xs font-bold text-primary bg-primary-light border border-primary/20 rounded-2xl px-3 py-2", children: "Nh\u1EADp gi\u1EDBi t\u00EDnh, n\u0103m sinh, chi\u1EC1u cao \u0111\u1EC3 ch\u1EA5m theo chu\u1EA9n \u2192" })), _jsx("div", { className: "space-y-3", children: assessment.dimensions.map((dim) => (_jsxs("div", { className: "pt-3 border-t border-border first:border-t-0 first:pt-0 space-y-0.5 opacity-90", children: [_jsxs("div", { className: "flex items-center justify-between gap-2 flex-wrap", children: [_jsxs("span", { className: "text-[11px] font-bold text-text-main", children: [dim.label, " \u00B7 ", _jsx("span", { className: "font-normal text-text-secondary", children: dim.valueText })] }), _jsx("span", { className: "text-[10px] font-bold text-primary bg-primary-light border border-primary/20 rounded-full px-2 py-0.5", children: dim.tierLabel })] }), _jsx(ScaleBarSafe, { dim: dim }), dim.nextText && _jsx("p", { className: "text-[11px] text-text-secondary", children: dim.nextText })] }, dim.key))) }), _jsxs("div", { className: "pt-3 border-t border-border space-y-1", children: [_jsx("p", { className: "text-xs font-bold text-text-main", children: "Tu\u1EA7n n\u00E0y" }), _jsx("p", { className: "text-sm text-text-main", children: assessment.weekLine })] }), _jsxs("div", { className: "pt-3 border-t border-border space-y-1", children: [_jsx("p", { className: "text-xs font-bold text-text-main", children: "Ti\u00EAu \u0111i\u1EC3m" }), _jsx("p", { className: "text-sm font-bold text-text-main", children: assessment.focus })] }), _jsx(Link, { to: "/settings/criteria", className: "block pt-3 border-t border-border text-xs font-semibold text-primary hover:underline", children: "\uD83D\uDCDA Xem ti\u00EAu ch\u00ED & ngu\u1ED3n tham kh\u1EA3o \u2192" })] }));
}
// Wrapper so a dimension with no bands (needsProfile / not-enough-data rows)
// simply renders nothing instead of crashing on empty band math.
function ScaleBarSafe({ dim }) {
    if (dim.bands.length === 0)
        return null;
    return _jsx(ScaleBarInner, { dim: dim });
}
function ScaleBarInner({ dim }) {
    // scaleMarkerPercent positions the marker WITHIN its own equal-width band
    // segment (proportional to the value's position between that band's
    // threshold and the next), rather than linearly across the whole
    // low..high range — the bands below are rendered as equal-width flex-1
    // segments, so unevenly-spaced thresholds (BMI, WHO) need this to line up.
    const markerPct = scaleMarkerPercent(dim.bands, dim.value);
    // Separate DISPLAY-only clamp so the dot never sits flush against the
    // rounded ends of the bar; the returned markerPct itself stays 0-100.
    const displayPct = Math.min(96, Math.max(4, markerPct));
    return (_jsxs("div", { className: "pt-1.5", children: [_jsxs("div", { className: "relative h-2 rounded-full bg-border overflow-hidden flex", children: [dim.bands.map((_, i) => (_jsx("div", { className: `h-full flex-1 bg-primary/20 ${i > 0 ? 'border-l border-card' : ''}`, style: { opacity: 0.25 + (i / Math.max(1, dim.bands.length - 1)) * 0.55 } }, i))), _jsx("div", { className: "absolute top-1/2 -translate-y-1/2 -translate-x-1/2 w-3 h-3 rounded-full bg-primary border-2 border-card shadow", style: { left: `${displayPct}%` } })] }), _jsx("div", { className: "flex mt-0.5", children: dim.bands.map((b, i) => (_jsx("span", { className: "text-[9px] text-text-secondary leading-none text-center", style: { width: `${100 / dim.bands.length}%` }, children: b.label }, i))) })] }));
}
