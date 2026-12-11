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
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-800 bg-slate-950/95 backdrop-blur-md shadow-2xl">
      {mode === 'countdown' && (
        <div className="h-1 w-full bg-slate-900">
          <div className="h-full bg-lime-400 transition-all duration-500" style={{ width: `${pct}%` }} />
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
              className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-3 py-2 text-xs font-bold text-cyan-300 hover:border-cyan-500/50 transition"
            >
              {mode === 'countdown' ? (
                <Timer className="h-4 w-4 text-lime-400" />
              ) : (
                <Watch className="h-4 w-4 text-cyan-400" />
              )}
              <span>{mode === 'countdown' ? 'RECUPERO' : 'CRONO'}</span>
            </button>

            <span
              className={`font-mono text-2xl sm:text-3xl font-bold tracking-tight ${
                mode === 'countdown' && remainingSec === 0 ? 'text-amber-400 animate-pulse' : 'text-white'
              }`}
            >
              {displayTime}
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => adjust(-15)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 transition"
              aria-label="-15 secondi"
            >
              <Minus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setRunning((r) => !r)}
              className={`flex h-10 px-4 items-center justify-center gap-1.5 rounded-xl text-sm font-extrabold active:scale-95 transition ${
                running ? 'bg-amber-400 text-slate-950' : 'bg-lime-400 text-slate-950 hover:bg-lime-300'
              }`}
            >
              {running ? <Pause className="h-4 w-4 fill-current" /> : <Play className="h-4 w-4 fill-current" />}
              <span className="hidden sm:inline">{running ? 'Pausa' : 'Avvia'}</span>
            </button>

            <button
              type="button"
              onClick={() => adjust(15)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 transition"
              aria-label="+15 secondi"
            >
              <Plus className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={reset}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800 text-slate-300 hover:bg-slate-700 active:scale-95 transition"
              aria-label="Reset"
            >
              <RotateCcw className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={() => setMuted((m) => !m)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-800/80 text-slate-300 hover:bg-slate-700 transition"
              aria-label="Audio"
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-lime-400" />}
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
                  ? 'border border-cyan-400/50 bg-cyan-500/20 text-cyan-300'
                  : 'border border-slate-800 bg-slate-900 text-slate-400 hover:text-slate-200'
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
