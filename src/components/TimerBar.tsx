import React, { useEffect, useRef, useState } from 'react';
import { Play, Pause, RotateCcw, Plus, Minus, Volume2, VolumeX, Timer } from 'lucide-react';
import { formatSeconds, playTimerDoneSound } from '../utils/feedback';

interface TimerBarProps {
  presetSeconds: number | null;
  triggerKey: number;
}

const PRESETS = [
  { label: '40s', sec: 40 },
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '120s', sec: 120 },
  { label: '10 min', sec: 600 },
];

export const TimerBar: React.FC<TimerBarProps> = ({ presetSeconds, triggerKey }) => {
  const [remaining, setRemaining] = useState<number>(60);
  const [running, setRunning] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const endTimeRef = useRef<number | null>(null);
  const remainingRef = useRef<number>(60);
  const soundOnRef = useRef<boolean>(true);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  remainingRef.current = remaining;
  soundOnRef.current = soundOn;

  const releaseWakeLock = async () => {
    if (wakeLockRef.current) {
      try {
        await wakeLockRef.current.release();
      } catch {
        // Ignora errori di rilascio
      }
      wakeLockRef.current = null;
    }
  };

  const requestWakeLock = async () => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) return;
    if (document.visibilityState !== 'visible') return;
    try {
      if (!wakeLockRef.current) {
        wakeLockRef.current = await navigator.wakeLock.request('screen');
      }
    } catch {
      // Alcuni browser o stati non concedono il wake lock
    }
  };

  const syncFromClock = () => {
    if (!running || endTimeRef.current === null) return;
    const diffSec = Math.ceil((endTimeRef.current - Date.now()) / 1000);
    if (diffSec <= 0) {
      endTimeRef.current = null;
      setRemaining(0);
      setRunning(false);
      void releaseWakeLock();
      if (soundOnRef.current) playTimerDoneSound();
    } else {
      setRemaining(diffSec);
    }
  };

  useEffect(() => {
    if (presetSeconds && presetSeconds > 0) {
      endTimeRef.current = Date.now() + presetSeconds * 1000;
      setRemaining(presetSeconds);
      setRunning(true);
    }
  }, [presetSeconds, triggerKey]);

  useEffect(() => {
    if (!running) {
      endTimeRef.current = null;
      void releaseWakeLock();
      return;
    }

    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + remainingRef.current * 1000;
    }

    void requestWakeLock();
    syncFromClock();

    const id = window.setInterval(() => {
      syncFromClock();
    }, 250);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncFromClock();
        void requestWakeLock();
      }
    };

    window.addEventListener('focus', syncFromClock);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', syncFromClock);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [running]);

  useEffect(() => {
    return () => {
      void releaseWakeLock();
    };
  }, []);

  const selectPreset = (sec: number) => {
    setRemaining(sec);
    if (running) {
      endTimeRef.current = Date.now() + sec * 1000;
    } else {
      endTimeRef.current = null;
    }
  };

  const adjustSeconds = (delta: number) => {
    const next = Math.max(0, remaining + delta);
    setRemaining(next);
    if (running) {
      if (next <= 0) {
        endTimeRef.current = null;
        setRunning(false);
      } else {
        endTimeRef.current = Date.now() + next * 1000;
      }
    }
  };

  const handleToggleRun = () => {
    if (running) {
      syncFromClock();
      setRunning(false);
    } else {
      const startSec = remaining > 0 ? remaining : 60;
      setRemaining(startSec);
      endTimeRef.current = Date.now() + startSec * 1000;
      setRunning(true);
    }
  };

  const handleReset = () => {
    setRunning(false);
    endTimeRef.current = null;
    setRemaining(presetSeconds || 60);
  };

  return (
    <div className="fixed bottom-0 inset-x-0 z-40 border-t border-[#2b2b2b] bg-[#141414]/95 backdrop-blur-md">
      <div className="h-1 w-full bg-[#5dd62c]" />
      <div className="mx-auto max-w-4xl px-3 sm:px-4 py-2.5 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="inline-flex items-center gap-1 rounded-lg border border-[#337418] bg-[#337418]/30 px-2 py-1 text-[11px] font-bold uppercase tracking-wider text-[#5dd62c]">
              <Timer className="h-3.5 w-3.5" /> Recupero
            </span>
            <span className="font-mono text-2xl sm:text-3xl font-black tracking-tight text-[#f8f8f8]">
              {formatSeconds(remaining)}
            </span>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => adjustSeconds(-10)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
              aria-label="Riduci 10 secondi"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleRun}
              className={`flex h-9 items-center gap-1.5 rounded-xl px-4 text-xs sm:text-sm font-extrabold transition active:scale-95 ${
                running
                  ? 'border border-[#5dd62c] bg-[#202020] text-[#5dd62c]'
                  : 'bg-[#5dd62c] text-[#0f0f0f] shadow-md shadow-[#5dd62c]/20'
              }`}
            >
              {running ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4 fill-current" />}
              <span>{running ? 'Pausa' : 'Avvia'}</span>
            </button>

            <button
              type="button"
              onClick={() => adjustSeconds(10)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
              aria-label="Aumenta 10 secondi"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleReset}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#202020] text-[#cccccc] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8] transition"
              aria-label="Reset timer"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setSoundOn((s) => !s)}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#202020] text-[#cccccc] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8] transition"
              aria-label={soundOn ? 'Disattiva audio' : 'Attiva audio'}
            >
              {soundOn ? <Volume2 className="h-4 w-4 text-[#5dd62c]" /> : <VolumeX className="h-4 w-4" />}
            </button>
          </div>
        </div>

        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {PRESETS.map((p) => {
            const active = remaining === p.sec;
            return (
              <button
                key={p.sec}
                type="button"
                onClick={() => selectPreset(p.sec)}
                className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                  active
                    ? 'bg-[#5dd62c] text-[#0f0f0f]'
                    : 'border border-[#2b2b2b] bg-[#202020] text-[#bdbdbd] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
