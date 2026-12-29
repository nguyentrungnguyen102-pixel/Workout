import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, Minus, Play, Plus, SkipForward, Square, Undo2, Volume2, VolumeX } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { useWorkoutStore } from '../stores/workoutStore';
import { getGuide } from '../constants/exerciseGuides';
import { ExerciseEntry } from '../types/workout';
import { formatAmountWithWeight, formatElapsedClock } from '../lib/format';
import { findPreviousEntry, formatEntryShort, formatShortDate } from '../lib/previousPerformance';
import { weightChipsFor } from '../lib/dumbbellSet';
import {
  CountdownState, countdownAt, finishedSets, isContinuous, isExerciseDone, nextUnfinished, sessionProgress, targetSets,
} from '../lib/guidedSession';
import { useElapsedSeconds } from '../hooks/useElapsedSeconds';
import { useSessionCues, vibrate } from '../hooks/useSessionCues';
import ExerciseIcon from '../components/ExerciseIcon';

// "Tập theo hướng dẫn" — v2.41.0 (Phase 24). One exercise, one set at a time,
// like Nike Training Club / Hevy's live workout. Works on the ordinary draft,
// so every way of building a session (grid, program day, generated dumbbell
// session, "Tập lại") can be guided and is saved by the usual summary modal.
// There is deliberately no rest countdown: it was removed on request in v2.1.0.
export default function GuidedSessionPage() {
  const navigate = useNavigate();
  const { profile, firebaseUser } = useUserStore();
  const { draft, editingLogId, recentLogs, loadRecentLogs, updateExercise, setDoneSets, finishGuidedSession, startDraft, dismissDraftResumed } = useWorkoutStore();
  const { soundOn, toggleSound, ensureAudio, beep, requestWakeLock, releaseWakeLock } = useSessionCues();

  const { exercises, doneSets } = draft;
  const active = exercises.length > 0 && !editingLogId;
  const [currentId, setCurrentId] = useState<string | null>(() => nextUnfinished(exercises, doneSets));
  const [undoStack, setUndoStack] = useState<string[]>([]);
  const [countdownStart, setCountdownStart] = useState<number | null>(null);
  const [countdown, setCountdown] = useState<CountdownState | null>(null);
  const elapsed = useElapsedSeconds(draft.startedAt, active);
  const progress = sessionProgress(exercises, doneSets);
  const current = exercises.find((e) => e.presetId === currentId) ?? null;
  const uid = firebaseUser?.uid;

  useEffect(() => {
    if (!active) return;
    startDraft();
    dismissDraftResumed();
    requestWakeLock();
    // The browser drops the lock whenever the tab is hidden.
    const onVisible = () => { if (document.visibilityState === 'visible') requestWakeLock(); };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      releaseWakeLock();
    };
  }, [active, startDraft, dismissDraftResumed, requestWakeLock, releaseWakeLock]);

  // The router keeps the previous page's scroll offset, and the exercise list
  // sits below the fold: always bring the current set into view.
  useEffect(() => { window.scrollTo(0, 0); }, [currentId]);

  // Opened directly / after a reload: "Lần trước" still needs the history.
  useEffect(() => {
    if (uid && useWorkoutStore.getState().recentLogs.length === 0) loadRecentLogs(uid).catch(() => {});
  }, [uid, loadRecentLogs]);

  const completeSet = useCallback((presetId: string) => {
    // Read fresh state: the countdown calls this from an interval.
    const { draft: d } = useWorkoutStore.getState();
    const ex = d.exercises.find((e) => e.presetId === presetId);
    if (!ex || isExerciseDone(ex, d.doneSets)) return;
    const count = finishedSets(ex, d.doneSets) + 1;
    setDoneSets(presetId, count);
    setUndoStack((s) => [...s, presetId]);
    beep(880, 250);
    vibrate(200);
    if (count >= targetSets(ex)) {
      setCurrentId(nextUnfinished(d.exercises, { ...d.doneSets, [presetId]: count }, presetId));
    }
  }, [beep, setDoneSets]);

  const stopCountdown = () => { setCountdownStart(null); setCountdown(null); };

  const workSec = current?.durationSeconds ?? 0;
  const lastBeepRef = useRef('');
  useEffect(() => {
    if (countdownStart === null || !currentId) return;
    const tick = () => {
      const st = countdownAt(Date.now() - countdownStart, workSec);
      if (st.phase === 'done') {
        window.clearInterval(id);
        setCountdownStart(null);
        setCountdown(null);
        completeSet(currentId);
        return;
      }
      setCountdown(st);
      const key = `${st.phase}-${st.remainingSec}`;
      if (key !== lastBeepRef.current) {
        if (st.phase === 'work' && st.remainingSec === workSec) beep(1046, 400);
        else if (st.remainingSec <= 3) beep(587, 120);
        lastBeepRef.current = key;
      }
    };
    const id = window.setInterval(tick, 200);
    tick();
    return () => window.clearInterval(id);
  }, [countdownStart, currentId, workSec, completeSet, beep]);

  const previous = useMemo(() => (currentId ? findPreviousEntry(recentLogs, currentId) : null), [recentLogs, currentId]);

  if (!active) {
    return (
      <div className="px-4 md:px-8 pt-16 max-w-xl mx-auto text-center">
        <p className="text-4xl mb-3">🏋️</p>
        <p className="font-black text-lg text-text-main mb-1">
          {editingLogId ? 'Bạn đang sửa một buổi tập cũ' : 'Chưa có bài nào để tập'}
        </p>
        <p className="text-sm text-text-secondary mb-5">
          {editingLogId ? 'Lưu hoặc huỷ sửa trước khi bắt đầu buổi mới.' : 'Thêm bài ở trang Tập, hoặc bắt đầu một buổi trong Chương trình.'}
        </p>
        <button onClick={() => navigate('/')} className="px-6 py-3 bg-primary text-white font-black rounded-2xl">Về trang Tập</button>
      </div>
    );
  }

  const goTo = (presetId: string | null) => { stopCountdown(); setCurrentId(presetId); };

  const undo = () => {
    const id = undoStack[undoStack.length - 1];
    const ex = exercises.find((e) => e.presetId === id);
    if (!id || !ex) return;
    setDoneSets(id, finishedSets(ex, doneSets) - 1);
    setUndoStack((s) => s.slice(0, -1));
    goTo(id);
  };

  const finish = () => {
    if (!progress.complete && !confirm(`Mới xong ${progress.finished}/${progress.total} hiệp. Kết thúc và chỉ ghi phần đã tập?`)) return;
    finishGuidedSession();
    navigate('/', { replace: true, state: { openSummary: true } });
  };

  const adjust = (ex: ExerciseEntry, dir: 1 | -1) => {
    if (ex.unit === 'reps') updateExercise(ex.presetId, { reps: Math.max(1, (ex.reps ?? 0) + dir) });
    else if (ex.unit === 'seconds') updateExercise(ex.presetId, { durationSeconds: Math.max(5, (ex.durationSeconds ?? 0) + dir * 5) });
    else if (ex.unit === 'minutes') updateExercise(ex.presetId, { durationSeconds: Math.max(60, (ex.durationSeconds ?? 0) + dir * 60) });
    else updateExercise(ex.presetId, { distance: Math.max(0.5, Math.round(((ex.distance ?? 0) + dir * 0.5) * 10) / 10) });
  };

  const renderCurrent = (ex: ExerciseEntry) => {
    const sets = targetSets(ex);
    const finished = finishedSets(ex, doneSets);
    const done = finished >= sets;
    const guide = getGuide(ex.presetId);
    const counting = countdownStart !== null && countdown !== null;
    const canSkip = nextUnfinished(exercises, doneSets, ex.presetId) !== ex.presetId && !done;

    return (
      <>
        <div className="bg-card rounded-2xl border border-border p-4 text-center mb-3" data-testid="guided-current">
          <ExerciseIcon presetId={ex.presetId} category={ex.category} size={56} className="text-primary mx-auto mb-2" />
          <h1 className="text-xl font-black text-text-main leading-tight">{ex.name}</h1>
          <p className="text-sm font-bold text-primary mt-1" data-testid="guided-set">
            {done ? 'Đã xong bài này ✅' : isContinuous(ex) ? 'Tập liên tục' : `Hiệp ${finished + 1}/${sets}`}
          </p>

          {counting ? (
            <div className="my-3">
              <p className="text-sm font-black tracking-widest text-text-secondary">{countdown.phase === 'prep' ? 'VÀO TƯ THẾ' : 'GIỮ!'}</p>
              <p className="text-7xl font-black tabular-nums text-text-main leading-none" data-testid="guided-countdown">{countdown.remainingSec}</p>
            </div>
          ) : (
            <div className="flex items-center justify-center gap-4 my-3">
              <button onClick={() => adjust(ex, -1)} aria-label="Giảm" className="w-11 h-11 rounded-xl bg-card-2 border border-border flex items-center justify-center text-text-main">
                <Minus size={18} />
              </button>
              <p className="text-3xl font-black text-text-main tabular-nums min-w-[8.5rem]" data-testid="guided-target">{formatAmountWithWeight(ex)}</p>
              <button onClick={() => adjust(ex, 1)} aria-label="Tăng" className="w-11 h-11 rounded-xl bg-card-2 border border-border flex items-center justify-center text-text-main">
                <Plus size={18} />
              </button>
            </div>
          )}

          {previous && (
            <p className="text-xs text-text-secondary mb-3">
              ⏮ Lần trước ({formatShortDate(previous.date)}): <b className="text-text-main">{formatEntryShort(previous.entry)}</b>
            </p>
          )}

          {!counting && ex.category === 'dumbbell' && (
            <div className="flex flex-wrap justify-center gap-1.5 mb-3">
              {weightChipsFor(profile?.dumbbellWeights, ex.weight).map((w) => (
                <button key={w} onClick={() => updateExercise(ex.presetId, { weight: w })} aria-pressed={ex.weight === w}
                  className={`px-3 py-1.5 rounded-full border text-xs font-semibold ${
                    ex.weight === w ? 'bg-primary text-white border-primary' : 'bg-card-2 border-border text-text-secondary'
                  }`}>
                  {w}kg
                </button>
              ))}
            </div>
          )}

          {counting ? (
            <button onClick={stopCountdown} className="w-full py-4 bg-card-2 border border-border text-text-main font-black rounded-2xl flex items-center justify-center gap-2">
              <Square size={18} /> Dừng đếm giờ
            </button>
          ) : done ? (
            !isContinuous(ex) && (
              <button onClick={() => updateExercise(ex.presetId, { sets: sets + 1 })}
                className="w-full py-4 bg-card-2 border border-border text-text-main font-black rounded-2xl">
                + Thêm 1 hiệp
              </button>
            )
          ) : (
            <>
              {ex.unit === 'seconds' && workSec > 0 && (
                <button onClick={() => { ensureAudio(); lastBeepRef.current = ''; setCountdownStart(Date.now()); }}
                  className="w-full py-4 mb-2 bg-primary text-white font-black rounded-2xl flex items-center justify-center gap-2">
                  <Play size={18} /> Đếm giờ {workSec} giây
                </button>
              )}
              <button onClick={() => { ensureAudio(); completeSet(ex.presetId); }}
                className={`w-full py-4 font-black rounded-2xl flex items-center justify-center gap-2 ${
                  ex.unit === 'seconds' ? 'bg-card-2 border border-border text-text-main' : 'bg-primary text-white'
                }`}>
                <Check size={20} /> {isContinuous(ex) ? 'Xong bài' : `Xong hiệp ${finished + 1}`}
              </button>
            </>
          )}

          <div className="flex justify-center gap-5 mt-3 text-xs font-bold text-text-secondary">
            {undoStack.length > 0 && (
              <button onClick={undo} className="flex items-center gap-1 py-1"><Undo2 size={14} /> Hoàn tác</button>
            )}
            {!isContinuous(ex) && !done && !counting && (
              <button onClick={() => updateExercise(ex.presetId, { sets: sets + 1 })} className="flex items-center gap-1 py-1"><Plus size={14} /> Thêm hiệp</button>
            )}
            {canSkip && (
              <button onClick={() => goTo(nextUnfinished(exercises, doneSets, ex.presetId))} className="flex items-center gap-1 py-1">
                <SkipForward size={14} /> Để sau
              </button>
            )}
          </div>
        </div>

        {guide && (
          <div className="bg-card rounded-2xl border border-border p-4 mb-3">
            <p className="text-xs font-bold text-text-secondary mb-2 uppercase tracking-wide">Cách tập</p>
            <ol className="space-y-1.5 list-decimal pl-5 text-sm text-text-main">
              {guide.steps.map((step) => <li key={step}>{step}</li>)}
            </ol>
            {guide.tips?.map((tip) => <p key={tip} className="text-xs text-text-secondary mt-2">⚠️ {tip}</p>)}
          </div>
        )}
      </>
    );
  };

  return (
    <div className="px-4 md:px-8 pt-4 md:pt-6 pb-28 max-w-xl mx-auto" data-testid="guided-session">
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => navigate('/')} className="flex items-center gap-2 text-text-secondary">
          <ArrowLeft size={18} /> <span className="text-sm font-semibold">Thoát</span>
        </button>
        <span className="font-mono text-sm font-bold text-text-main tabular-nums">⏱ {formatElapsedClock(elapsed)}</span>
        <button onClick={toggleSound} aria-label={soundOn ? 'Tắt âm thanh' : 'Bật âm thanh'} className="p-2 rounded-xl text-text-secondary hover:bg-card-2">
          {soundOn ? <Volume2 size={18} /> : <VolumeX size={18} />}
        </button>
      </div>

      <div className="mb-4">
        <div className="flex justify-between text-xs font-bold text-text-secondary mb-1">
          <span>Tiến độ buổi tập</span>
          <span data-testid="guided-progress">{progress.finished}/{progress.total} hiệp</span>
        </div>
        <div className="h-2 bg-card-2 rounded-full overflow-hidden">
          <div className="h-full bg-success rounded-full transition-all" style={{ width: `${(progress.finished / progress.total) * 100}%` }} />
        </div>
      </div>

      {current ? renderCurrent(current) : (
        <div className="bg-card rounded-2xl border border-border p-6 text-center mb-3">
          <p className="text-5xl mb-2">🎉</p>
          <p className="text-xl font-black text-text-main">Xong cả buổi!</p>
          <p className="text-sm text-text-secondary mt-1">{exercises.length} bài · {progress.total} hiệp · {formatElapsedClock(elapsed)}</p>
          {undoStack.length > 0 && (
            <button onClick={undo} className="mt-3 text-xs font-bold text-text-secondary inline-flex items-center gap-1"><Undo2 size={14} /> Hoàn tác hiệp cuối</button>
          )}
        </div>
      )}

      <button onClick={finish} disabled={progress.finished === 0}
        className={`w-full py-4 font-black rounded-2xl mb-4 disabled:opacity-40 ${
          progress.complete ? 'bg-primary text-white' : 'bg-card border border-border text-text-main'
        }`}>
        {progress.complete ? 'Xem lại & lưu buổi tập' : 'Kết thúc sớm & lưu'}
      </button>

      <p className="text-xs font-bold text-text-secondary mb-2">CÁC BÀI TRONG BUỔI</p>
      <ul className="bg-card rounded-2xl border border-border divide-y divide-border">
        {exercises.map((ex) => (
          <li key={ex.presetId}>
            <button onClick={() => goTo(ex.presetId)} aria-current={ex.presetId === currentId}
              className="w-full flex items-center gap-2 px-3 py-2.5 text-left">
              <ExerciseIcon presetId={ex.presetId} category={ex.category} size={18} className="text-primary flex-shrink-0" />
              <span className={`text-sm flex-1 min-w-0 truncate ${ex.presetId === currentId ? 'font-black text-primary' : 'text-text-main'}`}>{ex.name}</span>
              <span className={`text-xs font-bold shrink-0 ${isExerciseDone(ex, doneSets) ? 'text-success' : 'text-text-secondary'}`}>
                {isExerciseDone(ex, doneSets) ? '✓ ' : ''}{finishedSets(ex, doneSets)}/{targetSets(ex)}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
