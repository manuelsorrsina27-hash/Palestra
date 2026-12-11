import React, { useEffect, useState } from 'react';
import { Play, Pause, RotateCcw, Plus, Minus, Timer, Watch, Volume2, VolumeX } from 'lucide-react';
import { formatSeconds, triggerTimerAlert } from '../utils/feedback';

interface TimerBarProps {
  presetSeconds: number | null;
  triggerKey: number;
}

export const TimerBar: React.FC<TimerBarProps> = ({ presetSeconds, triggerKey }) => {
  const [mode, setMode] = useState<'countdown' | 'stopwatch'>('countdown');
  const [targetSec, setTargetSec] = useState<number>(60);
  const [remainingSec, setRemainingSec] = useState<number>(60);
  const [stopwatchSec, setStopwatchSec] = useState<number>(0);
  const [running, setRunning] = useState<boolean>(false);
  const [muted, setMuted] = useState<boolean>(false);

  useEffect(() => {
    if (presetSeconds && presetSeconds > 0) {
      setMode('countdown');
      setTargetSec(presetSeconds);
      setRemainingSec(presetSeconds);
      setRunning(true);
    }
  }, [presetSeconds, triggerKey]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (mode === 'stopwatch') {
        setStopwatchSec((s) => s + 1);
      } else {
        setRemainingSec((prev) => {
          if (prev <= 1) {
            setRunning(false);
            triggerTimerAlert(muted);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [running, mode, muted]);

  const selectPreset = (sec: number) => {
    setMode('countdown');
    setTargetSec(sec);
    setRemainingSec(sec);
    setRunning(true);
  };

  const adjust = (delta: number) => {
    if (mode === 'countdown') {
      const next = Math.max(5, remainingSec + delta);
      setRemainingSec(next);
      setTargetSec(next);
    } else {
      setStopwatchSec((s) => Math.max(0, s + delta));
    }
  };

  const reset = () => {
    setRunning(false);
    if (mode === 'countdown') setRemainingSec(targetSec);
    else setStopwatchSec(0);
  };

  const displayTime = mode === 'countdown' ? formatSeconds(remainingSec) : formatSeconds(stopwatchSec);
  const pct = mode === 'countdown' && targetSec > 0 ? Math.min(100, (remainingSec / targetSec) * 100) : 0;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#2e2e2e] bg-[#202020]/95 backdrop-blur-md shadow-2xl">
      {mode === 'countdown' && (
        <div className="h-1 w-full bg-[#0f0f0f]">
          <div className="h-full bg-[#5dd62c] transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
      )}

      <div className="mx-auto max-w-4xl px-3 py-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setRunning(false);
                setMode((m) => (m === 'countdown' ? 'stopwatch' : 'countdown'));
              }}
              className="flex items-center gap-1.5 rounded-xl border border-[#337418] bg-[#0f0f0f] px-3 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
            >
              {mode === 'countdown' ? (
                <Timer className="h-4 w-4 text-[#5dd62c]" />
              ) : (
                <Watch className="h-4 w-4 text-[#5dd62c]" />
              )}
              <span>{mode === 'countdown' ? 'RECUPERO' : 'CRONO'}</span>
            </button>

            <span
              className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight ${
                mode === 'countdown' && remainingSec === 0 ? 'text-[#5dd62c] animate-pulse' : 'text-[#f8f8f8]'
              }`}
            >
              {displayTime}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjust(-15)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
              aria-label="-15 secondi"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`flex h-10 px-4 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold active:scale-95 transition ${
                running
                  ? 'bg-[#337418] text-[#f8f8f8] border border-[#5dd62c]'
                  : 'bg-[#5dd62c] text-[#0f0f0f] hover:brightness-105'
              }`}
            >
              {running ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              <span className="hidden sm:inline">{running ? 'Pausa' : 'Avvia'}</span>
            </button>

            <button
              type="button"
              onClick={() => adjust(15)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
              aria-label="+15 secondi"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={reset}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] text-[#b8b8b8] hover:text-[#f8f8f8] active:scale-95 transition"
              aria-label="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] text-[#d4d4d4] hover:border-[#5dd62c]/50 transition"
              aria-label="Audio"
            >
              {muted ? <VolumeX className="h-4 w-4 text-[#8a8a8a]" /> : <Volume2 className="h-4 w-4 text-[#5dd62c]" />}
            </button>
          </div>
        </div>

        <div className="mt-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {[
            { label: '40s', sec: 40 },
            { label: '60s', sec: 60 },
            { label: '90s', sec: 90 },
            { label: '120s', sec: 120 },
            { label: '10 min', sec: 600 },
          ].map((p) => (
            <button
              key={p.sec}
              type="button"
              onClick={() => selectPreset(p.sec)}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                mode === 'countdown' && targetSec === p.sec
                  ? 'border border-[#5dd62c] bg-[#337418]/45 text-[#f8f8f8]'
                  : 'border border-[#2b2b2b] bg-[#0f0f0f] text-[#a5a5a5] hover:text-[#f8f8f8]'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
