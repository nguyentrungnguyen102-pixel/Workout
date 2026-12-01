import { jsx as _jsx, jsxs as _jsxs } from "react/jsx-runtime";
import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../services/firebase';
import { useUserStore } from '../stores/userStore';
export default function LoginPage() {
    const { firebaseUser } = useUserStore();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [isSignUp, setIsSignUp] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    if (firebaseUser)
        return _jsx(Navigate, { to: "/", replace: true });
    const handleAuth = async (e) => {
        e.preventDefault();
        if (!email || !password) {
            setError('Nhập email và mật khẩu');
            return;
        }
        setLoading(true);
        setError('');
        try {
            if (isSignUp) {
                const cred = await createUserWithEmailAndPassword(auth, email, password);
                if (name)
                    await updateProfile(cred.user, { displayName: name });
            }
            else {
                await signInWithEmailAndPassword(auth, email, password);
            }
        }
        catch (err) {
            const code = err.code || '';
            setError(code === 'auth/invalid-credential' || code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-login-credentials'
                ? 'Email hoặc mật khẩu không đúng'
                : code === 'auth/email-already-in-use' ? 'Email đã được sử dụng'
                    : code === 'auth/weak-password' ? 'Mật khẩu phải có ít nhất 6 ký tự'
                        : code === 'auth/invalid-email' ? 'Email không hợp lệ'
                            : code === 'auth/too-many-requests' ? 'Quá nhiều lần thử. Thử lại sau'
                                : code === 'auth/network-request-failed' ? 'Lỗi kết nối. Kiểm tra WiFi'
                                    : `Lỗi: ${code || err.message}`);
        }
        finally {
            setLoading(false);
        }
    };
    return (_jsx("div", { className: "min-h-screen flex items-center justify-center bg-background px-6", children: _jsxs("div", { className: "w-full max-w-sm", children: [_jsxs("div", { className: "text-center mb-10", children: [_jsx("div", { className: "text-6xl mb-4", children: "\uD83D\uDCAA" }), _jsx("h1", { className: "text-3xl font-black text-text-main", children: "WorkoutTracker" }), _jsx("p", { className: "text-text-secondary mt-2 text-sm", children: "Ghi nh\u1EADn d\u01B0\u1EDBi 10 gi\u00E2y. Kh\u00F4ng c\u00F3 l\u00FD do \u0111\u1EC3 ngh\u1EC9." })] }), _jsxs("form", { onSubmit: handleAuth, className: "flex flex-col gap-3", children: [isSignUp && (_jsx("input", { className: "w-full bg-card border border-border rounded-xl px-4 py-4 text-text-main placeholder-text-muted focus:border-primary transition-colors", placeholder: "T\u00EAn c\u1EE7a b\u1EA1n", value: name, onChange: e => setName(e.target.value), autoComplete: "name" })), _jsx("input", { className: "w-full bg-card border border-border rounded-xl px-4 py-4 text-text-main placeholder-text-muted focus:border-primary transition-colors", placeholder: "Email", type: "email", value: email, onChange: e => setEmail(e.target.value), autoComplete: "email" }), _jsx("input", { className: "w-full bg-card border border-border rounded-xl px-4 py-4 text-text-main placeholder-text-muted focus:border-primary transition-colors", placeholder: "M\u1EADt kh\u1EA9u", type: "password", value: password, onChange: e => setPassword(e.target.value), autoComplete: isSignUp ? 'new-password' : 'current-password' }), error && _jsx("p", { className: "text-danger text-sm text-center", children: error }), _jsx("button", { type: "submit", disabled: loading, className: "w-full bg-primary text-white font-black text-base py-4 rounded-xl mt-2 disabled:opacity-50 hover:bg-primary-dark transition-colors shadow-lg shadow-primary/30", children: loading ? 'Đang xử lý...' : isSignUp ? 'Tạo tài khoản' : 'Đăng nhập' }), _jsx("button", { type: "button", onClick: () => { setIsSignUp(!isSignUp); setError(''); }, className: "text-primary font-semibold text-sm text-center mt-2", children: isSignUp ? 'Đã có tài khoản? Đăng nhập' : 'Chưa có tài khoản? Đăng ký' })] })] }) }));
}
