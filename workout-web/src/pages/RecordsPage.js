import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { getLogsForHeatmap } from '../services/workoutService';
import { computePRs, getPRLabel, sortPRsByRecency } from '../services/prService';
import { CATEGORY_LABELS } from '../constants/exercises';
import ExerciseIcon from '../components/ExerciseIcon';
function formatDateVi(dateStr) {
    const d = new Date(dateStr + 'T00:00:00');
    return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
export default function RecordsPage() {
    const navigate = useNavigate();
    const { firebaseUser } = useUserStore();
    const [logs, setLogs] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState('');
    const [category, setCategory] = useState('all');
    const uid = firebaseUser?.uid;
    useEffect(() => {
        if (!uid)
            return;
        setLoading(true);
        // Full-history source (same as StatsPage's `logs`) so no PR is missed —
        // getRecentLogs(uid, N) would cap at N most recent sessions instead.
        getLogsForHeatmap(uid, '2000-01-01')
            .then(setLogs)
            .catch(() => { })
            .finally(() => setLoading(false));
    }, [uid]);
    const allPRs = useMemo(() => sortPRsByRecency(computePRs(logs)), [logs]);
    const categories = useMemo(() => {
        const present = new Set(allPRs.map((pr) => pr.category));
        return Array.from(present);
    }, [allPRs]);
    const filteredPRs = useMemo(() => {
        return allPRs.filter((pr) => {
            if (category !== 'all' && pr.category !== category)
                return false;
            if (search.trim() && !pr.name.toLowerCase().includes(search.trim().toLowerCase()))
                return false;
            return true;
        });
    }, [allPRs, category, search]);
    return (_jsxs("div", { className: "px-4 md:px-8 pt-6 md:pt-8 pb-8", children: [_jsxs("div", { className: "flex items-center gap-3 mb-5", children: [_jsx("button", { onClick: () => navigate(-1), className: "p-2 rounded-xl hover:bg-card-2 transition-colors", children: _jsx(ArrowLeft, { size: 20, className: "text-text-secondary" }) }), _jsxs("div", { children: [_jsx("h1", { className: "text-xl font-black text-text-main", children: "K\u1EF7 l\u1EE5c c\u00E1 nh\u00E2n \uD83C\uDFC6" }), _jsxs("p", { className: "text-xs text-text-secondary", children: [allPRs.length, " b\u00E0i t\u1EADp \u0111\u00E3 c\u00F3 k\u1EF7 l\u1EE5c"] })] })] }), loading ? (_jsx("div", { className: "flex justify-center py-8", children: _jsx("div", { className: "w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" }) })) : allPRs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("p", { className: "text-4xl mb-3", children: "\uD83C\uDFC6" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Ch\u01B0a c\u00F3 k\u1EF7 l\u1EE5c n\u00E0o \u2014 t\u1EADp v\u00E0i bu\u1ED5i r\u1ED3i quay l\u1EA1i xem nh\u00E9" })] })) : (_jsxs(_Fragment, { children: [_jsxs("div", { className: "relative mb-3", children: [_jsx(Search, { size: 16, className: "absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" }), _jsx("input", { type: "text", value: search, onChange: (e) => setSearch(e.target.value), placeholder: "T\u00ECm b\u00E0i t\u1EADp...", className: "w-full bg-card border border-border rounded-xl pl-9 pr-3 py-2.5 text-sm text-text-main focus:border-primary outline-none transition-colors" })] }), categories.length > 1 && (_jsxs("div", { className: "flex gap-2 overflow-x-auto pb-1 mb-3 -mx-1 px-1", children: [_jsx("button", { onClick: () => setCategory('all'), className: `flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${category === 'all' ? 'bg-primary text-white' : 'bg-card-2 text-text-secondary'}`, children: "T\u1EA5t c\u1EA3" }), categories.map((c) => (_jsx("button", { onClick: () => setCategory(c), className: `flex-shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors ${category === c ? 'bg-primary text-white' : 'bg-card-2 text-text-secondary'}`, children: CATEGORY_LABELS[c] || c }, c)))] })), filteredPRs.length === 0 ? (_jsxs("div", { className: "text-center py-10", children: [_jsx("p", { className: "text-4xl mb-3", children: "\uD83D\uDD0D" }), _jsx("p", { className: "text-text-secondary text-sm", children: "Kh\u00F4ng t\u00ECm th\u1EA5y b\u00E0i t\u1EADp n\u00E0o" })] })) : (_jsx("div", { className: "bg-card rounded-2xl border border-border divide-y divide-border overflow-hidden", children: filteredPRs.map((pr) => (_jsxs("button", { onClick: () => navigate(`/stats/exercise/${pr.presetId}`), className: "w-full flex items-center gap-3 px-4 py-3 hover:bg-card-2 transition-colors text-left", children: [_jsx(ExerciseIcon, { presetId: pr.presetId, category: pr.category, size: 20, className: "text-primary flex-shrink-0" }), _jsxs("div", { className: "flex-1 min-w-0", children: [_jsx("p", { className: "text-sm font-semibold text-text-main truncate", children: pr.name }), _jsx("p", { className: "text-xs text-text-secondary", children: formatDateVi(pr.achievedDate) })] }), _jsx("p", { className: "font-black text-text-main text-sm flex-shrink-0", children: getPRLabel(pr) })] }, pr.presetId))) }))] }))] }));
}
