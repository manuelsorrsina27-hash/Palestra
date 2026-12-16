import React, { useEffect, useState } from 'react';
import { X, Play, Pause, ExternalLink, Activity, Dumbbell } from 'lucide-react';
import type { ExerciseItem } from '../types/workout';
import { resolveExerciseVisual, type ExerciseVisualData } from '../utils/exerciseMedia';

interface ExerciseVisualModalProps {
  exercise: ExerciseItem | null;
  onClose: () => void;
}

export const ExerciseVisualModal: React.FC<ExerciseVisualModalProps> = ({
  exercise,
  onClose,
}) => {
  const [loading, setLoading] = useState<boolean>(false);
  const [visual, setVisual] = useState<ExerciseVisualData | null>(null);
  const [frameIndex, setFrameIndex] = useState<number>(0);
  const [playing, setPlaying] = useState<boolean>(true);
  const [imgError, setImgError] = useState<boolean>(false);

  useEffect(() => {
    if (!exercise) return;
    let cancelled = false;
    setLoading(true);
    setVisual(null);
    setFrameIndex(0);
    setPlaying(true);
    setImgError(false);

    void resolveExerciseVisual(exercise.name, exercise.kind).then((res) => {
      if (!cancelled) {
        setVisual(res);
        setLoading(false);
      }
    });

    return () => {
      cancelled = true;
    };
  }, [exercise]);

  useEffect(() => {
    if (!visual || visual.frames.length < 2 || !playing || imgError) return;
    const timer = window.setInterval(() => {
      setFrameIndex((prev) => (prev + 1) % visual.frames.length);
    }, 1050);
    return () => window.clearInterval(timer);
  }, [visual, playing, imgError]);

  if (!exercise) return null;

  const youtubeSearchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(
    `esecuzione corretta ${exercise.name} palestra`
  )}`;

  const hasValidFrames = Boolean(visual && visual.frames.length > 0 && !imgError);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3.5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md overflow-hidden rounded-3xl border border-[#2f2f2f] bg-[#191919] p-4 sm:p-5 space-y-4 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <span className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider text-[#5dd62c]">
              <Activity className="h-3.5 w-3.5" /> Guida Esecuzione
            </span>
            <h3 className="truncate text-lg font-extrabold text-[#f8f8f8]">
              {exercise.name}
            </h3>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] p-2 text-[#b8b8b8] hover:text-[#f8f8f8]"
            aria-label="Chiudi anteprima esercizio"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="relative overflow-hidden rounded-2xl border border-[#2d2d2d] bg-[#0f0f0f]">
          {loading ? (
            <div className="flex h-56 flex-col items-center justify-center gap-2 text-xs text-[#9c9c9c]">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-[#5dd62c] border-t-transparent" />
              <span>Caricamento animazione...</span>
            </div>
          ) : hasValidFrames && visual ? (
            <div className="relative">
              <img
                src={visual.frames[frameIndex]}
                alt={`${exercise.name} fase ${frameIndex + 1}`}
                onError={() => setImgError(true)}
                className="h-64 w-full object-contain bg-white/95 p-2 transition-opacity duration-200"
              />

              {visual.frames.length > 1 && (
                <div className="absolute bottom-2.5 inset-x-2.5 flex items-center justify-between gap-2 rounded-xl bg-[#0f0f0f]/85 px-3 py-1.5 backdrop-blur-md">
                  <span className="text-[11px] font-bold text-[#f8f8f8]">
                    {frameIndex === 0 ? '1 · Posizione iniziale' : '2 · Fase attiva'}
                  </span>

                  <button
                    type="button"
                    onClick={() => setPlaying((p) => !p)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#5dd62c] px-2.5 py-1 text-[11px] font-extrabold text-[#0f0f0f]"
                  >
                    {playing ? (
                      <>
                        <Pause className="h-3 w-3" /> Pausa
                      </>
                    ) : (
                      <>
                        <Play className="h-3 w-3 fill-current" /> Anima
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="flex h-52 flex-col items-center justify-center gap-3 p-5 text-center">
              <div className="relative flex h-20 w-20 items-center justify-center rounded-full border border-[#5dd62c]/40 bg-[#5dd62c]/10">
                <Dumbbell className="h-9 w-9 text-[#5dd62c] animate-bounce" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-bold text-[#f8f8f8]">
                  Movimento controllato · Focus muscolare
                </p>
                <p className="text-[11px] text-[#9c9c9c]">
                  Esegui fase concentrica esplosiva e ritorno lento (2–3 sec).
                </p>
              </div>
            </div>
          )}
        </div>

        {visual && visual.primaryMuscles.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#9c9c9c] mr-1">
              Target:
            </span>
            {visual.primaryMuscles.map((muscle) => (
              <span
                key={muscle}
                className="rounded-lg border border-[#337418] bg-[#337418]/25 px-2.5 py-0.5 text-xs font-bold text-[#5dd62c]"
              >
                {muscle}
              </span>
            ))}
          </div>
        )}

        {exercise.note && (
          <div className="rounded-xl border border-[#2c2c2c] bg-[#111111] px-3 py-2 text-xs text-[#d4d4d4]">
            <strong className="text-[#5dd62c]">Tua nota:</strong> {exercise.note}
          </div>
        )}

        <a
          href={youtubeSearchUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#337418] bg-[#337418]/30 py-2.5 text-xs font-extrabold text-[#f8f8f8] hover:border-[#5dd62c] transition"
        >
          <ExternalLink className="h-4 w-4 text-[#5dd62c]" />
          <span>Guarda video esecuzione su YouTube</span>
        </a>
      </div>
    </div>
  );
};
