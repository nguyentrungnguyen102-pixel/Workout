import { WorkoutLog } from '../types/workout';
import { MUSCLE_GROUP_KEYS, MUSCLE_GROUP_LABELS, PRESET_MUSCLE_GROUP } from '../constants/exercises';
import { computeNewPRs, getPRLabel } from '../services/prService';
import { logMinutes } from './energy';
import { addDaysString, weekStartString } from './date';

// "Báo cáo tháng" (v2.37.0) — the monthly recap top apps surface once a
// month (Hevy "Monthly Report", Strava/Fitbit monthly summary): how many
// sessions/days/minutes this month, vs last month, what got trained most,
// which records fell. Pure (no Firestore/DOM) so it is unit-testable; the
// caller passes the FULL log history (needed so a PR is only counted when it
// beats everything before it, not just this month's earlier sessions).

export interface MonthTotals {
  workouts: number;
  activeDays: number;
  minutes: number;
  kcal: number;
  sets: number;
  reps: number;
  volumeKg: number;
}

export interface MonthTopExercise {
  presetId: string;
  name: string;
  sessions: number;
  sets: number;
}

export interface MonthPR {
  presetId: string;
  name: string;
  label: string;
  date: string;
}

export interface MonthMuscleShare {
  group: string;
  label: string;
  sets: number;
  pct: number;
}

export interface MonthlyReport {
  ym: string; // 'YYYY-MM'
  label: string; // 'Tháng 11/2026'
  start: string;
  end: string; // last day of month, or today when the month is in progress
  inProgress: boolean;
  daysInMonth: number;
  daysElapsed: number;
  totals: MonthTotals;
  // Previous month truncated to the SAME number of elapsed days when the
  // current month is still in progress (app-wide rule since v2.21.0: don't
  // compare a partial period with a full one).
  prevTotals: MonthTotals;
  prevLabel: string;
  trainedDates: string[]; // sorted, unique
  longestStreak: number; // consecutive training days within the month
  bestWeek: { start: string; activeDays: number } | null;
  topWeekday: { index: number; label: string; count: number } | null; // 0=T2..6=CN
  topExercises: MonthTopExercise[];
  prs: MonthPR[];
  muscles: MonthMuscleShare[];
}

const WEEKDAY_LABELS = ['Thứ 2', 'Thứ 3', 'Thứ 4', 'Thứ 5', 'Thứ 6', 'Thứ 7', 'Chủ nhật'];

const pad = (n: number) => String(n).padStart(2, '0');

export function ymOf(dateStr: string): string {
  return dateStr.slice(0, 7);
}

// Month arithmetic on 'YYYY-MM' without Date (no timezone pitfalls).
export function shiftYm(ym: string, delta: number): string {
  const [y, m] = ym.split('-').map(Number);
  const idx = y * 12 + (m - 1) + delta;
  return `${Math.floor(idx / 12)}-${pad((idx % 12) + 1)}`;
}

export function daysInYm(ym: string): number {
  const [y, m] = ym.split('-').map(Number);
  return new Date(y, m, 0).getDate();
}

export function ymLabel(ym: string): string {
  const [y, m] = ym.split('-').map(Number);
  return `Tháng ${m}/${y}`;
}

function emptyTotals(): MonthTotals {
  return { workouts: 0, activeDays: 0, minutes: 0, kcal: 0, sets: 0, reps: 0, volumeKg: 0 };
}

function isLive(l: WorkoutLog): boolean {
  return !l.deleted && typeof l.date === 'string' && l.date.length >= 10;
}

export function computeTotals(logs: WorkoutLog[]): MonthTotals {
  const t = emptyTotals();
  const days = new Set<string>();
  for (const log of logs) {
    t.workouts += 1;
    days.add(log.date);
    t.minutes += logMinutes(log);
    t.kcal += log.caloriesEstimate || 0;
    for (const ex of log.exercises || []) {
      const sets = ex.sets || 1;
      t.sets += sets;
      if (ex.unit === 'reps') {
        t.reps += sets * (ex.reps || 0);
        if (ex.weight && ex.reps) t.volumeKg += sets * ex.reps * ex.weight;
      }
    }
  }
  t.activeDays = days.size;
  t.volumeKg = Math.round(t.volumeKg);
  t.kcal = Math.round(t.kcal);
  return t;
}

// Percentage change, null when there is no baseline to compare against.
export function pctChange(cur: number, prev: number): number | null {
  if (prev <= 0) return null;
  return Math.round(((cur - prev) / prev) * 100);
}

function longestRun(sortedDates: string[]): number {
  let best = 0;
  let run = 0;
  let prev: string | null = null;
  for (const d of sortedDates) {
    run = prev && addDaysString(prev, 1) === d ? run + 1 : 1;
    if (run > best) best = run;
    prev = d;
  }
  return best;
}

export function buildMonthlyReport(allLogs: WorkoutLog[], ym: string, today: string): MonthlyReport {
  const live = allLogs.filter(isLive);
  const daysInMonth = daysInYm(ym);
  const start = `${ym}-01`;
  const fullEnd = `${ym}-${pad(daysInMonth)}`;
  const inProgress = today >= start && today <= fullEnd;
  const end = inProgress ? today : fullEnd;
  const daysElapsed = inProgress ? Number(today.slice(8, 10)) : daysInMonth;

  const monthLogs = live
    .filter((l) => l.date >= start && l.date <= end)
    .sort((a, b) => a.date.localeCompare(b.date));

  const prevYm = shiftYm(ym, -1);
  const prevStart = `${prevYm}-01`;
  const prevDays = daysInYm(prevYm);
  const prevEnd = `${prevYm}-${pad(inProgress ? Math.min(daysElapsed, prevDays) : prevDays)}`;
  const prevLogs = live.filter((l) => l.date >= prevStart && l.date <= prevEnd);

  const trainedDates = Array.from(new Set(monthLogs.map((l) => l.date))).sort();

  // Best week (Mon-start) by number of distinct training days; ties → earliest.
  const weekDays = new Map<string, Set<string>>();
  for (const d of trainedDates) {
    const wk = weekStartString(d);
    if (!weekDays.has(wk)) weekDays.set(wk, new Set());
    weekDays.get(wk)!.add(d);
  }
  let bestWeek: MonthlyReport['bestWeek'] = null;
  for (const [wk, set] of [...weekDays.entries()].sort((a, b) => a[0].localeCompare(b[0]))) {
    if (!bestWeek || set.size > bestWeek.activeDays) bestWeek = { start: wk, activeDays: set.size };
  }

  // Most frequent training weekday (counts distinct days, not sessions).
  const wdCount = new Array(7).fill(0);
  for (const d of trainedDates) wdCount[(new Date(d + 'T00:00:00').getDay() + 6) % 7] += 1;
  const maxWd = Math.max(...wdCount);
  const topWeekday = maxWd > 0
    ? { index: wdCount.indexOf(maxWd), label: WEEKDAY_LABELS[wdCount.indexOf(maxWd)], count: maxWd }
    : null;

  // Top exercises by number of sessions they appear in (then sets).
  const exMap = new Map<string, MonthTopExercise>();
  const muscleSets = new Map<string, number>();
  for (const log of monthLogs) {
    const seen = new Set<string>();
    for (const ex of log.exercises || []) {
      const e = exMap.get(ex.presetId) || { presetId: ex.presetId, name: ex.name, sessions: 0, sets: 0 };
      if (!seen.has(ex.presetId)) { e.sessions += 1; seen.add(ex.presetId); }
      e.sets += ex.sets || 1;
      exMap.set(ex.presetId, e);
      const g = PRESET_MUSCLE_GROUP[ex.presetId] || 'fullBody';
      muscleSets.set(g, (muscleSets.get(g) || 0) + (ex.sets || 1));
    }
  }
  const topExercises = [...exMap.values()]
    .sort((a, b) => b.sessions - a.sessions || b.sets - a.sets || a.name.localeCompare(b.name))
    .slice(0, 5);

  const totalMuscleSets = [...muscleSets.values()].reduce((s, v) => s + v, 0);
  const muscles: MonthMuscleShare[] = MUSCLE_GROUP_KEYS
    .map((g) => {
      const sets = muscleSets.get(g) || 0;
      return { group: g, label: MUSCLE_GROUP_LABELS[g], sets, pct: totalMuscleSets ? Math.round((sets / totalMuscleSets) * 100) : 0 };
    })
    .filter((m) => m.sets > 0)
    .sort((a, b) => b.sets - a.sets);

  // PRs set this month: each month log is compared against every log that
  // came before it (earlier dates + earlier sessions of the same day).
  // Only the latest PR per exercise is kept (the one that still stands).
  const before = live.filter((l) => l.date < start);
  const prMap = new Map<string, MonthPR>();
  for (const log of monthLogs) {
    for (const pr of computeNewPRs(before, log)) {
      prMap.set(pr.presetId, { presetId: pr.presetId, name: pr.name, label: getPRLabel(pr), date: log.date });
    }
    before.push(log);
  }
  const prs = [...prMap.values()].sort((a, b) => b.date.localeCompare(a.date) || a.name.localeCompare(b.name));

  return {
    ym,
    label: ymLabel(ym),
    start,
    end,
    inProgress,
    daysInMonth,
    daysElapsed,
    totals: computeTotals(monthLogs),
    prevTotals: computeTotals(prevLogs),
    prevLabel: ymLabel(prevYm),
    trainedDates,
    longestStreak: longestRun(trainedDates),
    bestWeek,
    topWeekday,
    topExercises,
    prs,
    muscles,
  };
}

// Earliest month that has any (non-deleted) log — lower bound for the
// month navigator so the user can't page back into an empty void.
export function firstLoggedYm(allLogs: WorkoutLog[]): string | null {
  let min: string | null = null;
  for (const l of allLogs) {
    if (!isLive(l)) continue;
    if (!min || l.date < min) min = l.date;
  }
  return min ? ymOf(min) : null;
}

function fmtDelta(cur: number, prev: number): string {
  const p = pctChange(cur, prev);
  if (p === null) return '';
  return p >= 0 ? ` (▲${p}%)` : ` (▼${Math.abs(p)}%)`;
}

export function buildMonthlyShareText(r: MonthlyReport): string {
  const t = r.totals;
  const lines = [
    `📅 Báo cáo ${r.label}${r.inProgress ? ` (đến ngày ${r.daysElapsed})` : ''}`,
    `🏋️ ${t.workouts} buổi · ${t.activeDays} ngày tập${fmtDelta(t.workouts, r.prevTotals.workouts)}`,
    `⏱ ${t.minutes} phút · 🔥 ${t.kcal} kcal`,
  ];
  if (t.volumeKg > 0) lines.push(`💪 Khối lượng tạ: ${t.volumeKg.toLocaleString('vi-VN')} kg`);
  if (r.longestStreak > 1) lines.push(`🔥 Chuỗi dài nhất: ${r.longestStreak} ngày liên tiếp`);
  if (r.topExercises.length) {
    lines.push(`⭐ Tập nhiều nhất: ${r.topExercises.slice(0, 3).map((e) => `${e.name} (${e.sessions} buổi)`).join(', ')}`);
  }
  if (r.prs.length) lines.push(`🏆 ${r.prs.length} kỷ lục mới: ${r.prs.slice(0, 3).map((p) => `${p.name} ${p.label}`).join(', ')}`);
  lines.push('— WorkoutTracker');
  return lines.join('\n');
}

// Home-page nudge window: first 7 days of a month, about the month that just
// ended — only when that month actually has sessions to recap.
export function recapPromptYm(allLogs: WorkoutLog[], today: string): string | null {
  if (Number(today.slice(8, 10)) > 7) return null;
  const prevYm = shiftYm(ymOf(today), -1);
  const has = allLogs.some((l) => isLive(l) && ymOf(l.date) === prevYm);
  return has ? prevYm : null;
}
