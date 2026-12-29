import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { useUserStore } from '../stores/userStore';
import { getLogsForHeatmap } from '../services/workoutService';
import { WorkoutLog } from '../types/workout';
import { todayString } from '../lib/date';
import {
  buildMonthlyReport,
  buildMonthlyShareText,
  daysInYm,
  firstLoggedYm,
  pctChange,
  shiftYm,
  ymOf,
} from '../lib/monthlyReport';

const YM_RE = /^\d{4}-(0[1-9]|1[0-2])$/;

function Delta({ cur, prev }: { cur: number; prev: number }) {
  const p = pctChange(cur, prev);
  if (p === null) return <span className="text-[11px] text-text-muted">—</span>;
  const up = p >= 0;
  return (
    <span className={`text-[11px] font-bold ${up ? 'text-success' : 'text-danger'}`}>
      {up ? '▲' : '▼'}{Math.abs(p)}%
    </span>
  );
}

function Kpi({ value, label, cur, prev }: { value: string; label: string; cur: number; prev: number }) {
  return (
    <div className="bg-card border border-border rounded-2xl p-3 min-w-0">
      <p className="text-xl font-black text-text-main truncate">{value}</p>
      <div className="flex items-center justify-between gap-1">
        <p className="text-xs text-text-secondary truncate">{label}</p>
        <Delta cur={cur} prev={prev} />
      </div>
    </div>
  );
}

// "📅 Báo cáo tháng" — monthly recap in the style of Hevy's Monthly Report /
// Strava's monthly summary. All numbers come from lib/monthlyReport.ts.
export default function MonthlyReportPage() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { firebaseUser } = useUserStore();
  const [logs, setLogs] = useState<WorkoutLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [toast, setToast] = useState('');
  const toastTimerRef = useRef<ReturnType<typeof setTimeout>>();

  const uid = firebaseUser?.uid;
  const today = todayString();
  const currentYm = ymOf(today);
  const rawYm = params.get('m') || '';
  // Never show a future month; malformed ?m= falls back to this month.
  const ym = YM_RE.test(rawYm) && rawYm <= currentYm ? rawYm : currentYm;

  useEffect(() => {
    if (!uid) return;
    setLoading(true);
    setError(false);
    getLogsForHeatmap(uid, '2000-01-01')
      .then(setLogs)
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [uid]);

  useEffect(() => () => { if (toastTimerRef.current) clearTimeout(toastTimerRef.current); }, []);

  const report = useMemo(() => buildMonthlyReport(logs, ym, today), [logs, ym, today]);
  const minYm = useMemo(() => firstLoggedYm(logs), [logs]);
  const canPrev = !!minYm && ym > minYm;
  const canNext = ym < currentYm;

  const goTo = (target: string) => setParams({ m: target }, { replace: true });

  const showToast = (msg: string) => {
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    setToast(msg);
    toastTimerRef.current = setTimeout(() => setToast(''), 2000);
  };

  const handleShare = async () => {
    const text = buildMonthlyShareText(report);
    if (navigator.share) {
      try {
        await navigator.share({ text, title: `Báo cáo ${report.label}` });
      } catch {
        // cancelled share sheet — nothing to do
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(text);
      showToast('📋 Đã copy báo cáo tháng');
    } catch {
      showToast('Không thể chia sẻ trên trình duyệt này');
    }
  };

  const t = report.totals;
  const p = report.prevTotals;
  const trained = new Set(report.trainedDates);
  const [y, m] = ym.split('-').map(Number);
  const firstDow = (new Date(y, m - 1, 1).getDay() + 6) % 7; // 0 = Mon
  const nDays = daysInYm(ym);
  const cells: Array<number | null> = [
    ...Array.from({ length: firstDow }, () => null),
    ...Array.from({ length: nDays }, (_, i) => i + 1),
  ];
  const maxTopSessions = report.topExercises[0]?.sessions || 1;
  const hasData = t.workouts > 0;

  return (
    <div className="px-4 md:px-8 pt-6 md:pt-8 pb-8 max-w-3xl">
      {toast && (
        <div className="fixed top-4 left-4 right-4 max-w-md mx-auto bg-success text-white text-sm font-semibold py-3 px-4 rounded-xl text-center z-50">
          {toast}
        </div>
      )}

      <div className="flex items-center gap-3 mb-4">
        <button onClick={() => navigate(-1)} aria-label="Quay lại"
          className="p-2 rounded-xl hover:bg-card-2 transition-colors flex-shrink-0">
          <ArrowLeft size={20} className="text-text-secondary" />
        </button>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-black text-text-main">Báo cáo tháng 📅</h1>
          <p className="text-xs text-text-secondary">Tổng kết hoạt động theo từng tháng</p>
        </div>
        {hasData && (
          <button onClick={handleShare} aria-label="Chia sẻ báo cáo"
            className="p-2 rounded-xl bg-card-2 hover:bg-primary-light transition-colors flex-shrink-0">
            <Share2 size={18} className="text-primary" />
          </button>
        )}
      </div>

      {/* Month navigator */}
      <div className="flex items-center justify-between bg-card border border-border rounded-2xl px-2 py-2 mb-4">
        <button onClick={() => goTo(shiftYm(ym, -1))} disabled={!canPrev} aria-label="Tháng trước"
          className="p-2 rounded-xl hover:bg-card-2 disabled:opacity-30 transition-colors">
          <ChevronLeft size={18} className="text-text-secondary" />
        </button>
        <div className="text-center">
          <p className="font-black text-text-main" data-testid="report-month">{report.label}</p>
          <p className="text-[11px] text-text-secondary">
            {report.inProgress ? `Đang diễn ra · ngày ${report.daysElapsed}/${report.daysInMonth}` : 'Đã kết thúc'}
          </p>
        </div>
        <button onClick={() => goTo(shiftYm(ym, 1))} disabled={!canNext} aria-label="Tháng sau"
          className="p-2 rounded-xl hover:bg-card-2 disabled:opacity-30 transition-colors">
          <ChevronRight size={18} className="text-text-secondary" />
        </button>
      </div>

      {loading ? (
        <div className="flex items-center justify-center h-40">
          <div className="w-6 h-6 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        </div>
      ) : error ? (
        <p className="text-center text-danger text-sm py-10">Không tải được dữ liệu. Thử lại sau.</p>
      ) : !hasData ? (
        <div className="bg-card border border-border rounded-2xl p-6 text-center">
          <p className="text-3xl mb-2">🗓️</p>
          <p className="font-bold text-text-main text-sm">Chưa có buổi tập nào trong {report.label.toLowerCase()}</p>
          {report.inProgress && (
            <button onClick={() => navigate('/')}
              className="mt-4 px-4 py-2.5 bg-primary text-white text-sm font-bold rounded-xl">
              Ghi buổi tập đầu tiên
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Hero */}
          <div className="bg-primary rounded-2xl p-5 mb-3 text-white">
            <p className="text-sm opacity-90">{report.label}{report.inProgress ? ' (đến hôm nay)' : ''}</p>
            <p className="text-4xl font-black mt-1" data-testid="report-workouts">{t.workouts} <span className="text-lg font-bold">buổi tập</span></p>
            <p className="text-sm opacity-90 mt-1">
              {t.activeDays}/{report.daysElapsed} ngày có tập
              {report.longestStreak > 1 ? ` · chuỗi dài nhất ${report.longestStreak} ngày` : ''}
            </p>
          </div>

          {/* KPIs vs previous month */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 mb-1">
            <Kpi value={String(t.activeDays)} label="ngày tập" cur={t.activeDays} prev={p.activeDays} />
            <Kpi value={String(t.minutes)} label="phút" cur={t.minutes} prev={p.minutes} />
            <Kpi value={t.kcal.toLocaleString('vi-VN')} label="kcal" cur={t.kcal} prev={p.kcal} />
            <Kpi value={String(t.sets)} label="hiệp" cur={t.sets} prev={p.sets} />
          </div>
          <p className="text-[11px] text-text-muted mb-4 px-1">
            So với {report.prevLabel.toLowerCase()}{report.inProgress ? ` (cùng ${report.daysElapsed} ngày đầu tháng)` : ''}
            {p.workouts > 0 ? ` · ${p.workouts} buổi` : ' · chưa có dữ liệu'}
          </p>

          {t.volumeKg > 0 && (
            <div className="bg-card border border-border rounded-2xl p-4 mb-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-text-secondary">💪 Khối lượng tạ (hiệp × cái × kg)</p>
                <p className="text-lg font-black text-text-main">{t.volumeKg.toLocaleString('vi-VN')} kg</p>
              </div>
              <Delta cur={t.volumeKg} prev={p.volumeKg} />
            </div>
          )}

          {/* Calendar */}
          <div className="bg-card border border-border rounded-2xl p-4 mb-4">
            <p className="text-sm font-bold text-text-main mb-3">Lịch tập</p>
            <div className="grid grid-cols-7 gap-1 text-center">
              {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                <span key={d} className="text-[10px] font-semibold text-text-muted">{d}</span>
              ))}
              {cells.map((day, i) => {
                if (day === null) return <span key={`e${i}`} />;
                const ds = `${ym}-${String(day).padStart(2, '0')}`;
                const on = trained.has(ds);
                const future = ds > today;
                return (
                  <button key={ds} disabled={!on}
                    onClick={() => navigate(`/history/day/${ds}`)}
                    data-trained={on ? '1' : undefined}
                    className={`aspect-square rounded-lg text-xs font-bold flex items-center justify-center transition-colors ${
                      on ? 'bg-primary text-white hover:opacity-90'
                        : future ? 'text-text-muted/50' : 'bg-card-2 text-text-secondary'
                    } ${ds === today ? 'ring-2 ring-primary/50' : ''}`}>
                    {day}
                  </button>
                );
              })}
            </div>
            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-3 text-xs text-text-secondary">
              {report.bestWeek && (
                <span>🗓 Tuần tốt nhất: từ {report.bestWeek.start.slice(8, 10)}/{report.bestWeek.start.slice(5, 7)} ({report.bestWeek.activeDays} ngày)</span>
              )}
              {report.topWeekday && <span>📌 Hay tập nhất: {report.topWeekday.label}</span>}
            </div>
          </div>

          {/* Top exercises */}
          {report.topExercises.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-4 mb-4">
              <p className="text-sm font-bold text-text-main mb-3">⭐ Tập nhiều nhất</p>
              <div className="space-y-2.5">
                {report.topExercises.map((e, i) => (
                  <button key={e.presetId} onClick={() => navigate(`/stats/exercise/${e.presetId}`)}
                    className="w-full text-left">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="truncate text-text-main"><span className="text-text-muted mr-1.5">{i + 1}.</span>{e.name}</span>
                      <span className="flex-shrink-0 text-xs text-text-secondary">{e.sessions} buổi · {e.sets} hiệp</span>
                    </div>
                    <div className="h-1.5 bg-card-2 rounded-full mt-1 overflow-hidden">
                      <div className="h-full bg-primary rounded-full" style={{ width: `${Math.round((e.sessions / maxTopSessions) * 100)}%` }} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Muscle split */}
          {report.muscles.length > 0 && (
            <div className="bg-card border border-border rounded-2xl p-4 mb-4">
              <p className="text-sm font-bold text-text-main mb-3">🎯 Phân bổ nhóm cơ <span className="font-normal text-xs text-text-muted">(theo số hiệp)</span></p>
              <div className="flex h-3 rounded-full overflow-hidden mb-3 bg-card-2">
                {report.muscles.map((mm, i) => (
                  <div key={mm.group} title={`${mm.label} ${mm.pct}%`}
                    style={{ width: `${mm.pct}%`, opacity: 1 - i * 0.12 }}
                    className="bg-primary h-full border-r border-card last:border-r-0" />
                ))}
              </div>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-x-4 gap-y-1 text-xs">
                {report.muscles.map((mm) => (
                  <div key={mm.group} className="flex justify-between gap-2">
                    <span className="text-text-secondary">{mm.label}</span>
                    <span className="font-bold text-text-main">{mm.pct}%</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PRs */}
          <div className="bg-card border border-border rounded-2xl p-4 mb-4">
            <p className="text-sm font-bold text-text-main mb-3">🏆 Kỷ lục mới trong tháng ({report.prs.length})</p>
            {report.prs.length === 0 ? (
              <p className="text-xs text-text-secondary">Chưa phá kỷ lục nào tháng này — thử tăng 1–2 cái hoặc thêm chút tạ ở buổi tới.</p>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                {report.prs.map((pr) => (
                  <button key={pr.presetId} onClick={() => navigate(`/stats/exercise/${pr.presetId}`)}
                    className="bg-card-2 rounded-xl p-3 text-left hover:bg-primary-light transition-colors min-w-0">
                    <p className="text-xs text-text-secondary truncate">{pr.name}</p>
                    <p className="font-black text-text-main text-sm truncate">{pr.label}</p>
                    <p className="text-[11px] text-text-muted">{pr.date.slice(8, 10)}/{pr.date.slice(5, 7)}</p>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button onClick={handleShare}
            className="w-full py-3 bg-primary text-white text-sm font-bold rounded-xl flex items-center justify-center gap-2">
            <Share2 size={16} /> Chia sẻ báo cáo {report.label.toLowerCase()}
          </button>
        </>
      )}
    </div>
  );
}
