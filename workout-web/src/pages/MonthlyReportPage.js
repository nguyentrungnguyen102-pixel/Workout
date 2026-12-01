import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { getLogsForHeatmap } from '../services/workoutService';
import { todayString } from '../lib/date';
import { buildMonthlyReport, buildMonthlyShareText, daysInYm, firstLoggedYm, pctChange, shiftYm, ymOf, } from '../lib/monthlyReport';
const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;
function Delta({ cur, prev }) {
    const p = pctChange(cur, prev);
    if (p === null)
        return _jsx("span", { className: "text-[11px] text-text-muted", children: "\u2014" });
    const up = p >= 0;
    return (_jsxs("span", { className: `text-[11px] font-bold ${up ? 'text-success' : 'text-danger'}`, children: [up ? '▲' : '▼', Math.abs(p), "%"] }));
}
function Kpi({ value, label, cur, prev }) {
    return (_jsxs("div", { className: "bg-card border border-border rounded-2xl p-3 min-w-0", children: [_jsx("p", { className: "text-xl font-black text-text-main truncate", children: value }), _jsxs("div", { className: "flex items-center justify-between gap-1", children: [_jsx("p", { className: "text-xs text-text-secondary truncate", children: label }), _jsx(Delta, { cur: cur, prev: prev })] })] }));
}
// "📅 Báo cáo tháng" — monthly recap in the style of Hevy's Monthly Report /
// Strava's monthly summary. All numbers come from lib/monthlyReport.ts.
export default function MonthlyReportPage() {
    const navigate = useNavigate();
    const [params, setParams] = useSearchParams();
    const { firebaseUser } = useUserStore();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const [toast, setToast] = useState('');
    const toastTimerRef = useRef();
    const uid = firebaseUser?.uid;
    const today = todayString();
    const currentYm = ymOf(today);
    const rawYm = params.get('m') || '';
    // Never show a future month; malformed ?m= falls back to this month.
    const ym = YM_RE.test(rawYm) && rawYm <= currentYm ? rawYm : currentYm;
    useEffect(() => {
        if (!uid)
            return;
        setLoading(true);
        setError(false);
        getLogsForHeatmap(uid, '2000-01-01')
            .then(setLogs)
            .catch(() => setError(true))
            .finally(() => setLoading(false));
    }, [uid]);
    useEffect(() => () => { if (toastTimerRef.current)
        clearTimeout(toastTimerRef.current); }, []);
    const report = useMemo(() => buildMonthlyReport(logs, ym, today), [logs, ym, today]);
    const minYm = useMemo(() => firstLoggedYm(logs), [logs]);
    const canPrev = !!minYm && ym > minYm;
    const canNext = ym < currentYm;
    const goTo = (target) => setParams({ m: target }, { replace: true });
    const showToast = (msg) => {
        if (toastTimerRef.current)
            clearTimeout(toastTimerRef.current);
        setToast(msg);
        toastTimerRef.current = setTimeout(() => setToast(''), 2000);
    };
    const handleShare = async () => {
        const text = buildMonthlyShareText(report);
        if (navigator.share) {
            try {
                await navigator.share({ text, title: `Báo cáo ${report.label}` });
            }
            catch {
                // cancelled share sheet — nothing to do
            }
            return;
        }
        try {
            await navigator.clipboard.writeText(text);
            showToast('📋 Đã copy báo cáo tháng');
        }
        catch {
            showToast('Không thể chia sẻ trên trình duyệt này');
        }
    };
    const t = report.totals;
    const p = report.prevTotals;
    const trained = new Set(report.trainedDates);
    const [y, m] = ym.split('-').map(Number);
    const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 0 = Mon
    const nDays = daysInYm(ym);
    const cells = [
        ...Array.from({ length: firstDow }, () => null),
        ...Array.from({ length: nDays }, (_, i) => i + 1),
    ];
    const maxTopSessions = report.topExercises[0]?.sessions || 1;
    const hasData = t.workouts > 0;
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8 max-w-3xl", children: [toast && (_jsx("div", { className: "fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50", children: toast })), _jsxs("div", { className: "flex items-center gap-3 mb-4", children: [_jsx("button", { onClick: () => navigate(-1), "aria-label": "Quay l\u1EA1i", className: "p-2 rounded-xl hover:bg-card-2 transition-colors flex-shrink-0", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("h1", { className: "text-xl font-black text-text-main", children: "B\u00E1o c\u00E1o th\u00E1ng \uD83D\uDCC5" }), _jsx("p", { className: "text-xs text-text-secondary", children: "T\u1ED5ng k\u1EBFt ho\u1EA1t \u0111\u1ED9ng theo t\u1EEBng th\u00E1ng" })] }), hasData && (_jsx("button", { onClick: handleShare, "aria-label": "Chia s\u1EBB b\u00E1o c\u00E1o", className: "p-2 rounded-xl bg-card-2 hover:bg-primary-light transition-colors flex-shrink-0", children: _jsx(Share2, { size: 18, className: "text-primary" }) }))] }), _jsxs("div", { className: "flex items-center justify-between bg-card border border-border rounded-2xl px-2 py-2 mb-4", children: [_jsx("button", { onClick: () => goTo(shiftYm(ym, -1)), disabled: !canPrev, "aria-label": "Th\u00E1ng tr\u01B0\u1EDBc", className: "p-2 rounded-xl hover:bg-card-2 disabled:opacity-30 transition-colors", children: _jsx(ChevronLeft, { size: 18, className: "text-text-secondary" }) }), _jsxs("div", { className: "text-center", children: [_jsx("p", { className: "font-black text-text-main", "data-testid": "report-month", children: report.label }), _jsx("p", { className: "text-[11px] text-text-secondary", children: report.inProgress ? `Đang diễn ra · ngày ${report.daysElapsed}/${report.daysInMonth}` : 'Đã kết thúc' })] }), _jsx("button", { onClick: () => goTo(shiftYm(ym, 1)), disabled: !canNext, "aria-label": "Th\u00E1ng sau", className: "p-2 rounded-xl hover:bg-card-2 disabled:opacity-30 transition-colors", children: _jsx(ChevronRight, { size: 18, className: "text-text-secondary" }) })] }), loading ? (_jsx("div", { className: "flex items-center justify-center h-40", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) })) : error ? (_jsx("p", { className: "text-center text-danger text-sm py-10", children: "Kh\u00F4ng t\u1EA3i \u0111\u01B0\u1EE3c d\u1EEF li\u1EC7u. Th\u1EED l\u1EA1i sau." })) : !hasData ? (_jsxs("div", { className: "bg-card border border-border rounded-2xl p-6 text-center", children: [_jsx("p", { className: "text-3xl mb-2", children: "\uD83D\uDDD3\uFE0F" }), _jsxs("p", { className: "font-bold text-text-main text-sm", children: ["Ch\u01B0a c\u00F3 bu\u1ED5i t\u1EADp n\u00E0o trong ", report.label.toLowerCase()] }), report.inProgress && (_jsx("button", { onClick: () => navigate('/'), className: "mt-4 px-4 py-2.5 bg-primary text-white text-sm font-bold rounded-xl", children: "Ghi bu\u1ED5i t\u1EADp \u0111\u1EA7u ti\u00EAn" }))] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "bg-primary rounded-2xl p-5 mb-3 text-white", children: [_jsxs("p", { className: "text-sm opacity-90", children: [report.label, report.inProgress ? ' (đến hôm nay)' : ''] }), _jsxs("p", { className: "text-4xl font-black mt-1", "data-testid": "report-workouts", children: [t.workouts, " ", _jsx("span", { className: "text-lg font-bold", children: "bu\u1ED5i t\u1EADp" })] }), _jsxs("p", { className: "text-sm opacity-90 mt-1", children: [t.activeDays, "/", report.daysElapsed, " ng\u00E0y c\u00F3 t\u1EADp", report.longestStreak > 1 ? ` · chuỗi dài nhất ${report.longestStreak} ngày` : ''] })] }), _jsxs("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-2 mb-1", children: [_jsx(Kpi, { value: String(t.activeDays), label: "ng\u00E0y t\u1EADp", cur: t.activeDays, prev: p.activeDays }), _jsx(Kpi, { value: String(t.minutes), label: "ph\u00FAt", cur: t.minutes, prev: p.minutes }), _jsx(Kpi, { value: t.kcal.toLocaleString('vi-VN'), label: "kcal", cur: t.kcal, prev: p.kcal }), _jsx(Kpi, { value: String(t.sets), label: "hi\u1EC7p", cur: t.sets, prev: p.sets })] }), _jsxs("p", { className: "text-[11px] text-text-muted mb-4 px-1", children: ["So v\u1EDBi ", report.prevLabel.toLowerCase(), report.inProgress ? ` (cùng ${report.daysElapsed} ngày đầu tháng)` : '', p.workouts > 0 ? ` · ${p.workouts} buổi` : ' · chưa có dữ liệu'] }), t.volumeKg > 0 && (_jsxs("div", { className: "bg-card border border-border rounded-2xl p-4 mb-4 flex items-center justify-between gap-2", children: [_jsxs("div", { className: "min-w-0", children: [_jsx("p", { className: "text-xs text-text-secondary", children: "\uD83D\uDCAA Kh\u1ED1i l\u01B0\u1EE3ng t\u1EA1 (hi\u1EC7p \u00D7 c\u00E1i \u00D7 kg)" }), _jsxs("p", { className: "text-lg font-black text-text-main", children: [t.volumeKg.toLocaleString('vi-VN'), " kg"] })] }), _jsx(Delta, { cur: t.volumeKg, prev: p.volumeKg })] })), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "L\u1ECBch t\u1EADp" }), _jsxs("div", { className: "grid grid-cols-7 gap-1 text-center", children: [['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (_jsx("span", { className: "text-[10px] font-semibold text-text-muted", children: d }, d))), cells.map((day, i) => {
                                        if (day === null)
                                            return _jsx("span", {}, `e${i}`);
                                        const ds = `${ym}-${String(day).padStart(2, '0')}`;
                                        const on = trained.has(ds);
                                        const future = ds > today;
                                        return (_jsx("button", { disabled: !on, onClick: () => navigate(`/history/day/${ds}`), "data-trained": on ? '1' : undefined, className: `aspect-square rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${on ? 'bg-primary text-white hover:opacity-90'
                                                : future ? 'text-text-muted/50' : 'bg-card-2 text-text-secondary'} ${ds === today ? 'ring-2 ring-primary/50' : ''}`, children: day }, ds));
                                    })] }), _jsxs("div", { className: "flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-text-secondary", children: [report.bestWeek && (_jsxs("span", { children: ["\uD83D\uDDD3 Tu\u1EA7n t\u1ED1t nh\u1EA5t: t\u1EEB ", report.bestWeek.start.slice(8, 10), "/", report.bestWeek.start.slice(5, 7), " (", report.bestWeek.activeDays, " ng\u00E0y)"] })), report.topWeekday && _jsxs("span", { children: ["\uD83D\uDCCC Hay t\u1EADp nh\u1EA5t: ", report.topWeekday.label] })] })] }), report.topExercises.length > 0 && (_jsxs("div", { className: "bg-card border border-border rounded-2xl p-4 mb-4", children: [_jsx("p", { className: "text-sm font-bold text-text-main mb-3", children: "\u2B50 T\u1EADp nhi\u1EC1u nh\u1EA5t" }), _jsx("div", { className: "space-y-2.5", children: report.topExercises.map((e, i) => (_jsxs("button", { onClick: () => navigate(`/stats/exercise/${e.presetId}`), className: "w-full text-left", children: [_jsxs("div", { className: "flex items-center justify-between gap-2 text-sm", children: [_jsxs("span", { className: "truncate text-text-main", children: [_jsxs("span", { className: "text-text-muted mr-1.5", children: [i + 1, "."] }), e.name] }), _jsxs("span", { className: "flex-shrink-0 text-xs text-text-secondary", children: [e.sessions, " bu\u1ED5i \u00B7 ", e.sets, " hi\u1EC7p"] })] }), _jsx("div", { className: "h-1.5 bg-card-2 rounded-full mt-1 overflow-hidden", children: _jsx("div", { className: "h-full bg-primary rounded-full", style: { width: `${Math.round((e.sessions / maxTopSessions) * 100)}%` } }) })] }, e.presetId))) })] })), report.muscles.length > 0 && (_jsxs("div", { className: "bg-card border border-border rounded-2xl p-4 mb-4", children: [_jsxs("p", { className: "text-sm font-bold text-text-main mb-3", children: ["\uD83C\uDFAF Ph\u00E2n b\u1ED5 nh\u00F3m c\u01A1 ", _jsx("span", { className: "font-normal text-xs text-text-muted", children: "(theo s\u1ED1 hi\u1EC7p)" })] }), _jsx("div", { className: "flex h-3 rounded-full overflow-hidden mb-3 bg-card-2", children: report.muscles.map((mm, i) => (_jsx("div", { title: `${mm.label} ${mm.pct}%`, style: { width: `${mm.pct}%`, opacity: 1 - i * 0.12 }, className: "bg-primary h-full border-r border-card last:border-r-0" }, mm.group))) }), _jsx("div", { className: "grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-xs", children: report.muscles.map((mm) => (_jsxs("div", { className: "flex justify-between gap-2", children: [_jsx("span", { className: "text-text-secondary", children: mm.label }), _jsxs("span", { className: "font-bold text-text-main", children: [mm.pct, "%"] })] }, mm.group))) })] })), _jsxs("div", { className: "bg-card border border-border rounded-2xl p-4 mb-4", children: [_jsxs("p", { className: "text-sm font-bold text-text-main mb-3", children: ["\uD83C\uDFC6 K\u1EF7 l\u1EE5c m\u1EDBi trong th\u00E1ng (", report.prs.length, ")"] }), report.prs.length === 0 ? (_jsx("p", { className: "text-xs text-text-secondary", children: "Ch\u01B0a ph\u00E1 k\u1EF7 l\u1EE5c n\u00E0o th\u00E1ng n\u00E0y \u2014 th\u1EED t\u0103ng 1\u20132 c\u00E1i ho\u1EB7c th\u00EAm ch\u00FAt t\u1EA1 \u1EDF bu\u1ED5i t\u1EDBi." })) : (_jsx("div", { className: "grid grid-cols-2 md:grid-cols-3 gap-2", children: report.prs.map((pr) => (_jsxs("button", { onClick: () => navigate(`/stats/exercise/${pr.presetId}`), className: "bg-card-2 rounded-xl p-3 text-left hover:bg-primary-light transition-colors min-w-0", children: [_jsx("p", { className: "text-xs text-text-secondary truncate", children: pr.name }), _jsx("p", { className: "font-black text-text-main text-sm truncate", children: pr.label }), _jsxs("p", { className: "text-[11px] text-text-muted", children: [pr.date.slice(8, 10), "/", pr.date.slice(5, 7)] })] }, pr.presetId))) }))] }), _jsxs("button", { onClick: handleShare, className: "w-full py-3 bg-primary text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2", children: [_jsx(Share2, { size: 16 }), " Chia s\u1EBB b\u00E1o c\u00E1o ", report.label.toLowerCase()] })] }))] }));
}
