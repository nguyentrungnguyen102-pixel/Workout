import { useCallback, useEffect, useRef, useState } from 'react';

// Sound / vibration / keep-screen-on, shared by the interval timer and the
// guided session. All three are best-effort: unsupported or denied is silent.
const SOUND_KEY = 'intervalTimerSound';

function readSoundPref(): boolean {
  try { return localStorage.getItem(SOUND_KEY) !== '0'; } catch { return true; }
}

export function vibrate(pattern: number | number[]) {
  try { navigator.vibrate?.(pattern); } catch { /* unsupported */ }
}

export function useSessionCues() {
  const [soundOn, setSoundOn] = useState(readSoundPref);
  const audioRef = useRef<AudioContext | null>(null);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);
  // False after release/unmount, so a lock granted late isn't kept forever.
  const wantLockRef = useRef(false);

  // Must be called from a tap: mobile browsers block audio otherwise.
  const ensureAudio = useCallback(() => {
    try {
      if (!audioRef.current) {
        const Ctor = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (Ctor) audioRef.current = new Ctor();
      }
      audioRef.current?.resume().catch(() => {});
    } catch { /* ignore */ }
  }, []);

  const beep = useCallback((freq: number, ms: number) => {
    if (!soundOn) return;
    const ctx = audioRef.current;
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      osc.type = 'sine';
      gain.gain.setValueAtTime(0.25, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + ms / 1000);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + ms / 1000);
    } catch { /* audio unavailable — silent fallback */ }
  }, [soundOn]);

  const toggleSound = useCallback(() => {
    setSoundOn((v) => {
      const next = !v;
      try { localStorage.setItem(SOUND_KEY, next ? '1' : '0'); } catch { /* ignore */ }
      return next;
    });
  }, []);

  const requestWakeLock = useCallback(async () => {
    wantLockRef.current = true;
    try {
      if ('wakeLock' in navigator && !wakeLockRef.current) {
        const lock = await navigator.wakeLock.request('screen');
        if (!wantLockRef.current || wakeLockRef.current) { lock.release().catch(() => {}); return; }
        wakeLockRef.current = lock;
        lock.addEventListener('release', () => { if (wakeLockRef.current === lock) wakeLockRef.current = null; });
      }
    } catch { /* denied / unsupported — timers still work */ }
  }, []);

  const releaseWakeLock = useCallback(() => {
    wantLockRef.current = false;
    wakeLockRef.current?.release().catch(() => {});
    wakeLockRef.current = null;
  }, []);

  useEffect(() => () => {
    releaseWakeLock();
    audioRef.current?.close().catch(() => {});
    audioRef.current = null;
  }, [releaseWakeLock]);

  return { soundOn, toggleSound, ensureAudio, beep, requestWakeLock, releaseWakeLock };
}
