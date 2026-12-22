// Always signed in as a fake local user — no network, no real account.
const user = { uid: 'e2e-user', displayName: 'Tester', email: 'tester@example.com', photoURL: null };
export const getAuth = () => ({ currentUser: user });
export const onAuthStateChanged = (_auth, cb) => { setTimeout(() => cb(user), 0); return () => {}; };
export const signOut = async () => {};
export const signInWithEmailAndPassword = async () => ({ user });
export const createUserWithEmailAndPassword = async () => ({ user });
export const updateProfile = async () => {};
