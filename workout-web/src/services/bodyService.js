import { collection, addDoc, getDocs, query, where, serverTimestamp, } from 'firebase/firestore';
import { db } from './firebase';
import { todayString } from '../lib/date';
export async function addBodyMetric(uid, data) {
    const clean = { userId: uid, date: todayString(), createdAt: serverTimestamp() };
    if (data.weight !== undefined)
        clean.weight = data.weight;
    if (data.chestCm !== undefined)
        clean.chestCm = data.chestCm;
    if (data.hipCm !== undefined)
        clean.hipCm = data.hipCm;
    if (data.armCm !== undefined)
        clean.armCm = data.armCm;
    if (data.waistCm !== undefined)
        clean.waistCm = data.waistCm;
    if (data.neckCm !== undefined)
        clean.neckCm = data.neckCm;
    const ref = await addDoc(collection(db, 'bodyMetrics'), clean);
    return ref.id;
}
// No limit()/orderBy() — see workoutService.ts for why: an unordered
// limit() returns an arbitrary slice once a user's history exceeds the cap,
// which can silently drop the most recent weigh-in.
export async function getBodyMetrics(uid, count = 30) {
    const q = query(collection(db, 'bodyMetrics'), where('userId', '==', uid));
    const snap = await getDocs(q);
    return snap.docs
        .map((d) => ({ id: d.id, ...d.data() }))
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, count);
}
export async function getLatestBodyMetric(uid) {
    const metrics = await getBodyMetrics(uid, 1);
    return metrics[0] || null;
}
