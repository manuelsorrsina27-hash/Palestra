import React from 'react';
import { Play, Pause, RotateCcw, Plus, Minus, Volume2, VolumeX, Timer } from 'lucide-react';
import { formatSeconds } from '../utils/feedback';

interface TimerSectionProps {
  remaining: number;
  running: boolean;
  soundOn: boolean;
  onToggleRun: () => void;
  onReset: () => void;
  onAdjustSeconds: (delta: number) => void;
  onSelectPreset: (sec: number) => void;
  onToggleSound: () => void;
}

const PRESETS = [
  { label: '30s', sec: 30 },
  { label: '40s', sec: 40 },
  { label: '60s', sec: 60 },
  { label: '90s', sec: 90 },
  { label: '120s', sec: 120 },
  { label: '3 min', sec: 180 },
  { label: '10 min', sec: 600 },
];

export const TimerSection: React.FC<TimerSectionProps> = ({
  remaining,
  running,
  soundOn,
  onToggleRun,
  onReset,
  onAdjustSeconds,
  onSelectPreset,
  onToggleSound,
}) => {
  return (
    <section className="mx-auto max-w-md space-y-5 pt-2">
      <div className="rounded-3xl border border-[#2b2b2b] bg-[#191919] p-6 text-center shadow-xl space-y-6">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#337418] bg-[#337418]/25 px-3 py-1 text-xs font-bold uppercase tracking-wider text-[#5dd62c]">
            <Timer className="h-3.5 w-3.5" />
            {running ? 'Recupero attivo' : 'Timer recupero'}
          </span>

          <button
            type="button"
            onClick={onToggleSound}
            className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#2f2f2f] bg-[#101010] text-[#cccccc] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8] transition"
            aria-label={soundOn ? 'Disattiva audio' : 'Attiva audio'}
          >
            {soundOn ? <Volume2 className="h-4 w-4 text-[#5dd62c]" /> : <VolumeX className="h-4 w-4" />}
          </button>
        </div>

        <div className="py-4">
          <div className="font-mono text-6xl sm:text-7xl font-black tracking-tight tabular-nums text-[#f8f8f8]">
            {formatSeconds(remaining)}
          </div>
          <p className="mt-2 text-xs text-[#8f8f8f]">
            Sincronizzato anche se cambi scheda o blocchi lo schermo
          </p>
        </div>

        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onAdjustSeconds(-10)}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2f2f2f] bg-[#101010] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
            aria-label="Riduci 10 secondi"
          >
            <Minus className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={onToggleRun}
            className={`flex h-14 min-w-[148px] items-center justify-center gap-2 rounded-2xl px-6 text-base font-extrabold transition active:scale-95 ${
              running
                ? 'border border-[#5dd62c] bg-[#101010] text-[#5dd62c]'
                : 'bg-[#5dd62c] text-[#0f0f0f] shadow-lg shadow-[#5dd62c]/25'
            }`}
          >
            {running ? <Pause className="h-5 w-5" /> : <Play className="h-5 w-5 fill-current" />}
            <span>{running ? 'Pausa' : 'Avvia'}</span>
          </button>

          <button
            type="button"
            onClick={() => onAdjustSeconds(10)}
            className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#2f2f2f] bg-[#101010] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
            aria-label="Aumenta 10 secondi"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>

        <div className="pt-1">
          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#2c2c2c] bg-[#101010] px-4 py-2 text-xs font-bold text-[#bdbdbd] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8] transition"
          >
            <RotateCcw className="h-3.5 w-3.5 text-[#5dd62c]" />
            <span>Azzera / Ripristina</span>
          </button>
        </div>
      </div>

      <div className="rounded-3xl border border-[#2b2b2b] bg-[#191919] p-4 space-y-3">
        <span className="block text-xs font-bold uppercase tracking-wider text-[#9c9c9c]">
          Tempi rapidi
        </span>
        <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
          {PRESETS.map((p) => {
            const active = remaining === p.sec;
            return (
              <button
                key={p.sec}
                type="button"
                onClick={() => onSelectPreset(p.sec)}
                className={`rounded-xl py-2.5 text-xs font-extrabold transition ${
                  active
                    ? 'bg-[#5dd62c] text-[#0f0f0f]'
                    : 'border border-[#2b2b2b] bg-[#101010] text-[#d4d4d4] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8]'
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
