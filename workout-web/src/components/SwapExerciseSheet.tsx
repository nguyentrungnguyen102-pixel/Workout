import { useMemo, useState } from 'react';
import { X, Search } from 'lucide-react';
import { ExerciseEntry, WorkoutLog, WorkoutPreset } from '../types/workout';
import { findSwapCandidates } from '../lib/exerciseSwap';
import ExerciseIcon from './ExerciseIcon';

interface SwapExerciseSheetProps {
  entry: ExerciseEntry;
  presets: WorkoutPreset[];
  excludeIds: string[];
  favoriteIds?: string[];
  recentLogs: WorkoutLog[];
  onPick: (preset: WorkoutPreset) => void;
  onClose: () => void;
}

function normalize(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

// Bottom sheet (Hevy "Replace exercise") opened from the ⇄ button on a draft
// entry inside the "Lưu buổi tập" modal. Lists same-muscle alternatives
// ranked by lib/exerciseSwap.ts; picking one swaps it in place.
export default function SwapExerciseSheet({ entry, presets, excludeIds, favoriteIds, recentLogs, onPick, onClose }: SwapExerciseSheetProps) {
  const [q, setQ] = useState('');

  // A draft entry whose preset was deleted (custom exercise removed) still
  // needs a source to rank against — synthesise one from the entry itself.
  const source = useMemo<WorkoutPreset>(() => presets.find((p) => p.id === entry.presetId) ?? {
    id: entry.presetId, name: entry.name, nameVi: entry.name, category: entry.category,
    unit: entry.unit, defaultValue: entry.reps ?? 10, icon: '', isCustom: true, usageCount: 0,
  }, [presets, entry]);

  const candidates = useMemo(
    () => findSwapCandidates(source, presets, { excludeIds, favoriteIds, recentLogs }),
    [source, presets, excludeIds, favoriteIds, recentLogs],
  );

  const shown = useMemo(() => {
    const nq = normalize(q.trim());
    if (!nq) return candidates;
    return candidates.filter((c) => normalize(`${c.preset.nameVi} ${c.preset.name}`).includes(nq));
  }, [candidates, q]);

  return (
    <div className="fixed inset-0 z-[65] flex items-end md:items-center md:justify-center bg-black/40" onClick={onClose}
      role="dialog" aria-label="Thay bài tập">
      <div className="bg-background w-full md:max-w-md max-h-[80vh] flex flex-col rounded-t-3xl md:rounded-3xl shadow-2xl"
        onClick={(e) => e.stopPropagation()}>
        <div className="flex items-start justify-between gap-2 px-4 pt-4 pb-3 border-b border-border">
          <div className="min-w-0">
            <h3 className="text-base font-black text-text-main">⇄ Thay bài</h3>
            <p className="text-xs text-text-secondary truncate">Thay <span className="font-semibold">{entry.name}</span> — giữ nguyên vị trí & số hiệp</p>
          </div>
          <button onClick={onClose} aria-label="Đóng" className="p-2 rounded-full hover:bg-card-2 transition-colors flex-shrink-0">
            <X size={18} className="text-text-secondary" />
          </button>
        </div>

        {candidates.length > 0 && (
          <div className="px-4 pt-3">
            <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2">
              <Search size={14} className="text-text-muted flex-shrink-0" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tìm bài thay thế..."
                className="flex-1 min-w-0 bg-transparent text-sm text-text-main outline-none" />
            </div>
          </div>
        )}

        <div className="flex-1 overflow-y-auto px-4 py-3 space-y-2" data-testid="swap-list">
          {candidates.length === 0 ? (
            <p className="text-sm text-text-secondary text-center py-6">Chưa có bài tương tự để thay. Hãy xoá bài này và chọn bài khác ở danh sách.</p>
          ) : shown.length === 0 ? (
            <p className="text-sm text-text-secondary text-center py-6">Không tìm thấy bài phù hợp “{q}”.</p>
          ) : shown.map((c) => (
            <button key={c.preset.id} onClick={() => onPick(c.preset)} data-testid={`swap-option-${c.preset.id}`}
              className="w-full flex items-center gap-3 bg-card border border-border rounded-2xl px-3 py-2.5 text-left hover:border-primary transition-colors">
              <ExerciseIcon presetId={c.preset.id} category={c.preset.category} size={22} className="text-primary flex-shrink-0" />
              <div className="min-w-0 flex-1">
                <p className="text-sm font-bold text-text-main line-clamp-2">{c.preset.nameVi}</p>
                <p className="text-[11px] text-text-secondary">{c.reason}</p>
              </div>
              {c.recentlyUsed && (
                <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary-light text-primary flex-shrink-0">Đã tập</span>
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
