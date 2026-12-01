import { collection, addDoc, getDocs, deleteDoc, doc, query, where, limit, serverTimestamp, } from 'firebase/firestore';
import { db } from './firebase';
export async function getCustomPresets(uid) {
    // Single where clause only — avoids composite index; sort client-side
    const q = query(collection(db, 'workouts'), where('userId', '==', uid), limit(100));
    const snap = await getDocs(q);
    return snap.docs
        .map((d) => ({ ...d.data(), id: d.id }))
        .filter((p) => p.isCustom)
        .sort((a, b) => (b.usageCount || 0) - (a.usageCount || 0));
}
export async function saveCustomPreset(uid, data) {
    const ref = await addDoc(collection(db, 'workouts'), {
        name: data.nameVi,
        nameVi: data.nameVi,
        category: data.category,
        unit: data.unit,
        defaultValue: data.defaultValue,
        defaultSets: data.defaultSets,
        icon: data.icon,
        isCustom: true,
        userId: uid,
        usageCount: 0,
        createdAt: serverTimestamp(),
    });
    return {
        id: ref.id,
        name: data.nameVi,
        nameVi: data.nameVi,
        category: data.category,
        unit: data.unit,
        defaultValue: data.defaultValue,
        defaultSets: data.defaultSets,
        icon: data.icon,
        isCustom: true,
        userId: uid,
        usageCount: 0,
    };
}
export async function deleteCustomPreset(presetId) {
    await deleteDoc(doc(db, 'workouts', presetId));
}
