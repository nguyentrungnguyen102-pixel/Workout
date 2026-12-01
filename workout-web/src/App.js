import { jsx as _jsx, jsxs as _jsxs, Fragment as _Fragment } from "react/jsx-runtime";
import { useEffect, Component } from 'react';
import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './services/firebase';
import { useUserStore } from './stores/userStore';
import LoginPage from './pages/LoginPage';
import OnboardingPage from './pages/OnboardingPage';
import Layout from './components/Layout';
import QuickAddPage from './pages/QuickAddPage';
import LogDetailPage from './pages/LogDetailPage';
import DayDetailPage from './pages/DayDetailPage';
import BodyPage from './pages/BodyPage';
import CriteriaPage from './pages/CriteriaPage';
import StatsPage from './pages/StatsPage';
import ExerciseProgressPage from './pages/ExerciseProgressPage';
import RecordsPage from './pages/RecordsPage';
import MonthlyReportPage from './pages/MonthlyReportPage';
import SettingsPage from './pages/SettingsPage';
import ProgramsPage from './pages/ProgramsPage';
import ProgramDetailPage from './pages/ProgramDetailPage';
import ProgramBuilderPage from './pages/ProgramBuilderPage';
class ErrorBoundary extends Component {
    constructor() {
        super(...arguments);
        Object.defineProperty(this, "state", {
            enumerable: true,
            configurable: true,
            writable: true,
            value: { error: null }
        });
    }
    static getDerivedStateFromError(error) { return { error }; }
    render() {
        if (this.state.error) {
            const err = this.state.error;
            return (_jsx("div", { className: "min-h-screen flex items-center justify-center bg-background p-6", children: _jsxs("div", { className: "max-w-md w-full bg-card border border-danger/30 rounded-2xl p-6", children: [_jsx("p", { className: "text-danger font-black text-lg mb-2", children: "L\u1ED7i kh\u1EDFi \u0111\u1ED9ng app" }), _jsx("p", { className: "text-text-secondary text-sm font-mono break-all", children: err.message })] }) }));
        }
        return this.props.children;
    }
}
function AuthGuard({ children }) {
    const { firebaseUser, loading } = useUserStore();
    if (loading)
        return _jsx("div", { className: "flex items-center justify-center h-screen", children: _jsx("div", { className: "w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" }) });
    if (!firebaseUser)
        return _jsx(Navigate, { to: "/login", replace: true });
    return _jsx(_Fragment, { children: children });
}
export default function App() {
    const { setFirebaseUser, loadProfile } = useUserStore();
    useEffect(() => {
        const unsub = onAuthStateChanged(auth, (user) => {
            setFirebaseUser(user);
            if (user)
                loadProfile(user.uid);
        });
        return unsub;
    }, [setFirebaseUser, loadProfile]);
    return (_jsx(ErrorBoundary, { children: _jsx(HashRouter, { children: _jsxs(Routes, { children: [_jsx(Route, { path: "/login", element: _jsx(LoginPage, {}) }), _jsx(Route, { path: "/onboarding", element: _jsx(AuthGuard, { children: _jsx(OnboardingPage, {}) }) }), _jsxs(Route, { element: _jsx(AuthGuard, { children: _jsx(Layout, {}) }), children: [_jsx(Route, { index: true, element: _jsx(QuickAddPage, {}) }), _jsx(Route, { path: "history", element: _jsx(Navigate, { to: "/stats", replace: true }) }), _jsx(Route, { path: "history/day/:date", element: _jsx(DayDetailPage, {}) }), _jsx(Route, { path: "history/:logId", element: _jsx(LogDetailPage, {}) }), _jsx(Route, { path: "body", element: _jsx(Navigate, { to: "/settings/body", replace: true }) }), _jsx(Route, { path: "stats", element: _jsx(StatsPage, {}) }), _jsx(Route, { path: "stats/records", element: _jsx(RecordsPage, {}) }), _jsx(Route, { path: "stats/monthly", element: _jsx(MonthlyReportPage, {}) }), _jsx(Route, { path: "stats/exercise/:presetId", element: _jsx(ExerciseProgressPage, {}) }), _jsx(Route, { path: "settings", element: _jsx(SettingsPage, {}) }), _jsx(Route, { path: "settings/body", element: _jsx(BodyPage, {}) }), _jsx(Route, { path: "settings/criteria", element: _jsx(CriteriaPage, {}) }), _jsx(Route, { path: "programs", element: _jsx(ProgramsPage, {}) }), _jsx(Route, { path: "programs/builder", element: _jsx(ProgramBuilderPage, {}) }), _jsx(Route, { path: "programs/builder/:id", element: _jsx(ProgramBuilderPage, {}) }), _jsx(Route, { path: "programs/:id", element: _jsx(ProgramDetailPage, {}) })] }), _jsx(Route, { path: "*", element: _jsx(Navigate, { to: "/", replace: true }) })] }) }) }));
}
