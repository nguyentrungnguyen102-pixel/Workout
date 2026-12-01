import { create } from 'zustand';
import { addBodyMetric, getBodyMetrics, getLatestBodyMetric } from '../services/bodyService';
export const useBodyStore = create((set, get) => ({
    metrics: [],
    latestMetric: null,
    loading: false,
    loadMetrics: async (uid) => {
        set({ loading: true });
        try {
            const [metrics, latest] = await Promise.all([
                getBodyMetrics(uid, 30),
                getLatestBodyMetric(uid),
            ]);
            set({ metrics, latestMetric: latest });
        }
        catch {
            // Firestore unavailable — keep empty state
        }
        finally {
            set({ loading: false });
        }
    },
    addMetric: async (uid, data) => {
        await addBodyMetric(uid, data);
        await get().loadMetrics(uid);
    },
}));
