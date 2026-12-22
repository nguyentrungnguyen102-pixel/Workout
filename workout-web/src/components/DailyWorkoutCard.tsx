import { useMemo, useState } from 'react';
import { ChevronDown, ChevronUp, Shuffle, Play } from 'lucide-react';
import { WorkoutLog, ExerciseEntry } from '../types/workout';
import { buildDailyDumbbellWorkout } from '../lib/dailyWorkout';
import { formatAmount } from '../lib/format';
import ExerciseIcon from './ExerciseIcon';

interface DailyWorkoutCardProps {
  recentLogs: WorkoutLog[];
  todayDateStr: string;
  hasDraft: boolean;
  trainedToday: boolean;
  onStart: (exercises: ExerciseEntry[]) => void;
}

// "🏋️ Buổi tạ đơn gợi ý hôm nay" — Fitbod-style generated session built from
// the same recovery data as MuscleRecoveryCard (see lib/dailyWorkout.ts).
// One tap loads it into the draft; the user still edits/saves through the
// normal WorkoutSummaryModal flow.
export default function DailyWorkoutCard({ recentLogs, todayDateStr, hasDraft, trainedToday, onStart }: DailyWorkoutCardProps) {
  const [seed, setSeed] = useState(0);
  // null = follow the default (collapsed once today is already logged —
  // todayLog loads async, so this can't be a one-shot initial state);
  // a boolean = the user's explicit toggle, which then sticks.
  const [userExpanded, setUserExpanded] = useState<boolean | null>(null);
  const expanded = userExpanded ?? !trainedToday;

  const plan = useMemo(
    () => buildDailyDumbbellWorkout(recentLogs, todayDateStr, { seed }),
    [recentLogs, todayDateStr, seed]
  );

  const handleStart = () => {
    if (plan.exercises.length === 0) return;
    if (hasDraft && !confirm('Thay buổi tập đang ghi dở bằng buổi gợi ý này?')) return;
    onStart(plan.exercises.map((e) => e.entry));
  };

  return (
    <div className="rounded-2xl border border-border bg-card mb-3 p-3" data-testid="daily-workout-card">
      <button onClick={() => setUserExpanded(!expanded)} className="w-full flex items-center justify-between gap-2 text-left">
        <div className="min-w-0">
          <p className="text-xs font-bold text-text-secondary">🏋️ Buổi tạ đơn gợi ý hôm nay</p>
          {plan.kind === 'dumbbell' ? (
            <p className="text-sm font-bold text-text-main truncate">
              {plan.focusLabels.join(' · ')} · {plan.exercises.length} bài · ~{plan.estimatedMinutes} phút
            </p>
          ) : (
            <p className="text-sm font-bold text-text-main">Ngày nghỉ hồi phục 🌿</p>
          )}
        </div>
        {expanded ? <ChevronUp size={16} className="text-text-muted shrink-0" /> : <ChevronDown size={16} className="text-text-muted shrink-0" />}
      </button>

      {expanded && (
        <div className="mt-2">
          <p className="text-xs text-text-secondary mb-2">💡 {plan.reason}</p>

          {plan.exercises.length > 0 && (
            <ul className="divide-y divide-border mb-3">
              {plan.exercises.map(({ preset, entry, fromHistory }) => (
                <li key={preset.id} className="flex items-center gap-2 py-1.5 min-w-0">
                  <ExerciseIcon presetId={preset.id} category={preset.category} size={18} className="text-primary flex-shrink-0" />
                  <span className="text-xs text-text-main flex-1 min-w-0 truncate">{preset.nameVi}</span>
                  <span className="text-[11px] font-bold text-text-main shrink-0">
                    {entry.sets}×{formatAmount(entry)}{entry.weight ? ` · ${entry.weight}kg` : ''}
                  </span>
                  {fromHistory && (
                    <span className="text-[10px] text-text-muted shrink-0" title="Lấy theo lần tập trước">↺</span>
                  )}
                </li>
              ))}
            </ul>
          )}

          <div className="flex gap-2">
            {plan.exercises.length > 0 && (
              <button onClick={handleStart}
                className="flex-1 flex items-center justify-center gap-1.5 py-2.5 bg-primary text-white text-xs font-bold rounded-xl">
                <Play size={14} /> Bắt đầu buổi này
              </button>
            )}
            {plan.kind === 'dumbbell' && (
              <button onClick={() => setSeed((s) => s + 1)}
                className="flex items-center justify-center gap-1.5 px-3 py-2.5 bg-card-2 border border-border text-text-main text-xs font-bold rounded-xl">
                <Shuffle size={14} /> Đổi bài khác
              </button>
            )}
          </div>
          {plan.exercises.some((e) => e.fromHistory) && (
            <p className="text-[10px] text-text-muted mt-2">↺ = số lượng/tạ lấy theo lần tập gần nhất của bạn</p>
          )}
        </div>
      )}
    </div>
  );
}
