import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUserStore } from '../stores/userStore';
import { useBodyStore } from '../stores/bodyStore';
const GOAL_OPTIONS = [
    { label: '90 phút', value: 90, desc: '~3 buổi/tuần' },
    { label: '150 phút', value: 150, desc: '~5 buổi/tuần ⭐' },
    { label: '240 phút', value: 240, desc: '~6 buổi/tuần' },
    { label: '300 phút', value: 300, desc: 'Mỗi ngày 🔥' },
];
const SESSION_OPTIONS = [2, 3, 4, 5];
export default function OnboardingPage() {
    const navigate = useNavigate();
    const { firebaseUser, profile, updateProfile } = useUserStore();
    const { addMetric } = useBodyStore();
    const [step, setStep] = useState(0);
    const [goalMinutes, setGoalMinutes] = useState(150);
    const [goalSessions, setGoalSessions] = useState(3);
    const [saving, setSaving] = useState(false);
    // Demographics — all optional/skippable, collected in step 3. Used later
    // by the fitness-assessment feature (lib/energy.ts + lib/standards.ts) to
    // personalize calorie estimates and pick the right sex/age-band norm
    // table; nothing here blocks finishing onboarding.
    const [sex, setSex] = useState(undefined);
    const [birthYear, setBirthYear] = useState('');
    const [heightCm, setHeightCm] = useState('');
    const [weightKg, setWeightKg] = useState('');
    if (profile?.onboardingDone) {
        navigate('/');
        return null;
    }
    const finishOnboarding = async (includeDemographics) => {
        if (!firebaseUser)
            return;
        setSaving(true);
        try {
            const profileUpdate = {
                weeklyGoalMinutes: goalMinutes,
                weeklyGoalSessions: goalSessions,
                onboardingDone: true,
            };
            if (includeDemographics) {
                if (sex)
                    profileUpdate.sex = sex;
                const by = parseInt(birthYear, 10);
                if (!isNaN(by) && by > 1900)
                    profileUpdate.birthYear = by;
                const h = parseFloat(heightCm);
                if (!isNaN(h) && h > 0)
                    profileUpdate.heightCm = h;
            }
            await updateProfile(firebaseUser.uid, profileUpdate);
            if (includeDemographics) {
                const w = parseFloat(weightKg);
                if (!isNaN(w) && w > 0) {
                    await addMetric(firebaseUser.uid, { weight: w });
                }
            }
            navigate('/');
        }
        finally {
            setSaving(false);
        }
    };
    return (_jsxs("div", { className: "min-h-screen flex flex-col items-center justify-center bg-background px-6 max-w-md mx-auto", children: [_jsx("div", { className: "flex gap-2 mb-10", children: [0, 1, 2, 3].map(i => (_jsx("div", { className: `h-2 rounded-full transition-all ${i === step ? 'w-6 bg-primary' : i < step ? 'w-2 bg-primary/40' : 'w-2 bg-border'}` }, i))) }), step === 0 && (_jsxs("div", { className: "text-center", children: [_jsx("div", { className: "text-6xl mb-6", children: "\uD83D\uDC4B" }), _jsx("h1", { className: "text-3xl font-black text-text-main mb-3", children: "Ch\u00E0o m\u1EEBng!" }), _jsx("p", { className: "text-text-secondary leading-relaxed", children: "C\u00F9ng setup m\u1EE5c ti\u00EAu t\u1EADp luy\u1EC7n \u0111\u1EC3 app c\u00F3 th\u1EC3 theo d\u00F5i v\u00E0 nh\u1EAFc nh\u1EDF b\u1EA1n hi\u1EC7u qu\u1EA3 h\u01A1n." }), _jsx("button", { onClick: () => setStep(1), className: "mt-10 w-full bg-primary text-white font-black py-4 rounded-xl shadow-lg shadow-primary/30", children: "B\u1EAFt \u0111\u1EA7u \u2192" })] })), step === 1 && (_jsxs("div", { className: "w-full", children: [_jsx("h2", { className: "text-2xl font-black text-text-main mb-2 text-center", children: "M\u1EE5c ti\u00EAu h\u00E0ng tu\u1EA7n" }), _jsx("p", { className: "text-text-secondary text-sm text-center mb-6", children: "T\u1ED5ng s\u1ED1 ph\u00FAt t\u1EADp m\u1ED7i tu\u1EA7n" }), _jsx("div", { className: "flex flex-col gap-3", children: GOAL_OPTIONS.map(opt => (_jsxs("button", { onClick: () => setGoalMinutes(opt.value), className: `flex items-center justify-between p-4 rounded-xl border-2 transition-all ${goalMinutes === opt.value ? 'border-primary bg-primary-light' : 'border-border bg-card'}`, children: [_jsx("span", { className: `font-bold text-base ${goalMinutes === opt.value ? 'text-primary' : 'text-text-main'}`, children: opt.label }), _jsx("span", { className: "text-text-secondary text-sm", children: opt.desc })] }, opt.value))) }), _jsx("button", { onClick: () => setStep(2), className: "mt-6 w-full bg-primary text-white font-black py-4 rounded-xl shadow-lg shadow-primary/30", children: "Ti\u1EBFp theo \u2192" })] })), step === 2 && (_jsxs("div", { className: "w-full", children: [_jsx("h2", { className: "text-2xl font-black text-text-main mb-2 text-center", children: "S\u1ED1 bu\u1ED5i m\u1ED7i tu\u1EA7n" }), _jsx("p", { className: "text-text-secondary text-sm text-center mb-6", children: "B\u1EA1n mu\u1ED1n t\u1EADp m\u1EA5y bu\u1ED5i?" }), _jsx("div", { className: "flex gap-3 justify-center", children: SESSION_OPTIONS.map(n => (_jsx("button", { onClick: () => setGoalSessions(n), className: `w-16 h-16 rounded-xl border-2 font-black text-xl transition-all ${goalSessions === n ? 'border-primary bg-primary text-white' : 'border-border bg-card text-text-main'}`, children: n }, n))) }), _jsxs("p", { className: "text-text-secondary text-sm text-center mt-3", children: [goalSessions, " ng\u00E0y/tu\u1EA7n"] }), _jsx("button", { onClick: () => setStep(3), className: "mt-8 w-full bg-primary text-white font-black py-4 rounded-xl shadow-lg shadow-primary/30", children: "Ti\u1EBFp theo \u2192" })] })), step === 3 && (_jsxs("div", { className: "w-full", children: [_jsx("h2", { className: "text-2xl font-black text-text-main mb-2 text-center", children: "H\u1ED3 s\u01A1 th\u1EC3 ch\u1EA5t" }), _jsx("p", { className: "text-text-secondary text-sm text-center mb-6", children: "Gi\u00FAp app t\u00EDnh calo v\u00E0 \u0111\u00E1nh gi\u00E1 th\u1EC3 l\u1EF1c ch\u00EDnh x\u00E1c h\u01A1n (c\u00F3 th\u1EC3 b\u1ECF qua)" }), _jsxs("div", { className: "space-y-4", children: [_jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "Gi\u1EDBi t\u00EDnh" }), _jsx("div", { className: "flex gap-2", children: ['male', 'female'].map(s => (_jsx("button", { onClick: () => setSex(s), className: `flex-1 py-3 rounded-xl border-2 font-bold text-sm transition-all ${sex === s ? 'border-primary bg-primary-light text-primary' : 'border-border bg-card text-text-main'}`, children: s === 'male' ? 'Nam' : 'Nữ' }, s))) })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "N\u0103m sinh" }), _jsx("input", { type: "number", placeholder: "VD: 1990", value: birthYear, onChange: (e) => setBirthYear(e.target.value), className: "w-full bg-card border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "Chi\u1EC1u cao (cm)" }), _jsx("input", { type: "number", placeholder: "VD: 170", value: heightCm, onChange: (e) => setHeightCm(e.target.value), className: "w-full bg-card border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors" })] }), _jsxs("div", { children: [_jsx("label", { className: "text-xs font-semibold text-text-secondary mb-1.5 block", children: "C\u00E2n n\u1EB7ng (kg)" }), _jsx("input", { type: "number", placeholder: "VD: 65", value: weightKg, onChange: (e) => setWeightKg(e.target.value), className: "w-full bg-card border border-border rounded-xl px-4 py-3 text-text-main text-sm focus:border-primary outline-none transition-colors" })] })] }), _jsx("button", { onClick: () => finishOnboarding(true), disabled: saving, className: "mt-6 w-full bg-primary text-white font-black py-4 rounded-xl shadow-lg shadow-primary/30 disabled:opacity-50", children: saving ? 'Đang lưu...' : 'Bắt đầu tập! 🚀' }), _jsx("button", { onClick: () => finishOnboarding(false), disabled: saving, className: "mt-3 w-full text-text-secondary font-semibold text-sm py-2 disabled:opacity-50", children: "B\u1ECF qua" })] }))] }));
}
