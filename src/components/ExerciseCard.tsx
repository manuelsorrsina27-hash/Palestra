import React, { useEffect, useState } from 'react';
import {
  Check,
  Dumbbell,
  Flame,
  Clock,
  Sparkles,
  Minus,
  Plus,
  Trash2,
  StickyNote,
  Eye,
} from 'lucide-react';
import type { ExerciseItem } from '../types/workout';
import { formatSeconds } from '../utils/feedback';

interface ExerciseCardProps {
  exercise: ExerciseItem;
  onToggleSet: (exerciseId: string, setIndex: number) => void;
  onToggleDone: (exerciseId: string) => void;
  onChangeWeight: (exerciseId: string, weight: number) => void;
  onChangeCardioMetrics: (exerciseId: string, incline: number, speed: number) => void;
  onChangeRest: (exerciseId: string, rest: number) => void;
  onChangeNote: (exerciseId: string, note: string) => void;
  onOpenVisual: (exercise: ExerciseItem) => void;
  onStartTimer: (seconds: number) => void;
  onDelete: (exerciseId: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  onToggleSet,
  onToggleDone,
  onChangeWeight,
  onChangeCardioMetrics,
  onChangeRest,
  onChangeNote,
  onOpenVisual,
  onStartTimer,
  onDelete,
}) => {
  const weight = exercise.weightKg ?? 0;
  const incline = exercise.inclinePercent ?? 0;
  const speed = exercise.speedKmh ?? 0;

  const hasSavedNote = Boolean(exercise.note && exercise.note.trim().length > 0);
  const [noteOpen, setNoteOpen] = useState<boolean>(hasSavedNote);
  const [noteDraft, setNoteDraft] = useState<string>(exercise.note ?? '');

  useEffect(() => {
    setNoteDraft(exercise.note ?? '');
  }, [exercise.note]);

  const commitNote = (value: string) => {
    onChangeNote(exercise.id, value.trim());
  };

  const handleToggleNotePanel = () => {
    if (noteOpen) {
      commitNote(noteDraft);
      setNoteOpen(false);
    } else {
      setNoteDraft(exercise.note ?? '');
      setNoteOpen(true);
    }
  };

  return (
    <div className="min-w-0 overflow-hidden rounded-2xl border border-[#2f2f2f] bg-[#202020] p-4 shadow-lg transition hover:border-[#5dd62c]/50">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-1.5">
            {exercise.kind === 'strength' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#5dd62c]/30 bg-[#337418]/35 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#5dd62c]">
                <Dumbbell className="h-3 w-3" /> Forza
              </span>
            )}
            {exercise.kind === 'timed_hold' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#5dd62c]/25 bg-[#337418]/30 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#f8f8f8]">
                <Clock className="h-3 w-3 text-[#5dd62c]" /> Tenuta
              </span>
            )}
            {exercise.kind === 'cardio' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#5dd62c]/25 bg-[#337418]/30 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#f8f8f8]">
                <Flame className="h-3 w-3 text-[#5dd62c]" /> Cardio
              </span>
            )}
            {exercise.kind === 'mobility' && (
              <span className="inline-flex items-center gap-1 rounded-md border border-[#337418] bg-[#337418]/25 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-[#f8f8f8]">
                <Sparkles className="h-3 w-3 text-[#5dd62c]" /> Mobilità
              </span>
            )}

            {(exercise.sets || exercise.reps || exercise.durationSeconds) && (
              <span className="rounded-md border border-[#323232] bg-[#0f0f0f] px-2 py-0.5 text-xs font-semibold text-[#f8f8f8]">
                {exercise.sets ? `${exercise.sets}x` : ''}
                {exercise.reps ?? (exercise.durationSeconds ? `${exercise.durationSeconds}"` : '')}
              </span>
            )}

            {exercise.kind !== 'mobility' && (
              <div className="flex items-center gap-1">
                {[60, 120].map((sec) => (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => onChangeRest(exercise.id, sec)}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-bold transition ${
                      exercise.restSeconds === sec
                        ? 'bg-[#5dd62c] text-[#0f0f0f]'
                        : 'border border-[#303030] bg-[#0f0f0f] text-[#b8b8b8] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8]'
                    }`}
                  >
                    Rec {sec}&quot;
                  </button>
                ))}
              </div>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-bold tracking-tight text-[#f8f8f8] leading-snug">
            {exercise.name}
          </h3>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          <button
            type="button"
            onClick={() => onOpenVisual(exercise)}
            className="rounded-lg border border-[#337418]/60 bg-[#337418]/20 p-1.5 text-[#5dd62c] hover:bg-[#337418]/40 transition"
            aria-label="Visualizza esecuzione esercizio"
            title="Guida visiva esecuzione"
          >
            <Eye className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={handleToggleNotePanel}
            className={`rounded-lg p-1.5 transition ${
              noteOpen || hasSavedNote
                ? 'border border-[#5dd62c]/50 bg-[#337418]/35 text-[#5dd62c]'
                : 'text-[#8a8a8a] hover:bg-[#0f0f0f] hover:text-[#f8f8f8]'
            }`}
            aria-label={noteOpen ? 'Chiudi note esercizio' : 'Apri o modifica note esercizio'}
            title={hasSavedNote ? 'Visualizza o modifica nota' : 'Aggiungi nota'}
          >
            <StickyNote className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => onDelete(exercise.id)}
            className="rounded-lg p-1.5 text-[#8a8a8a] hover:bg-[#0f0f0f] hover:text-[#f8f8f8] transition"
            aria-label="Elimina esercizio"
          >
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {noteOpen && (
        <div className="mt-3 rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] p-2.5 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[#5dd62c]">
              Note esercizio
            </span>
            {noteDraft.trim().length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setNoteDraft('');
                  onChangeNote(exercise.id, '');
                }}
                className="text-[11px] font-semibold text-[#9c9c9c] hover:text-rose-400 transition"
              >
                Svuota
              </button>
            )}
          </div>

          <textarea
            rows={2}
            value={noteDraft}
            onChange={(e) => {
              const nextVal = e.target.value;
              setNoteDraft(nextVal);
              onChangeNote(exercise.id, nextVal);
            }}
            onBlur={(e) => commitNote(e.target.value)}
            placeholder="Scrivi un appunto (es. sedile a 4, fermo 1s in basso...)"
            className="w-full resize-none rounded-lg border border-[#2d2d2d] bg-[#202020] px-2.5 py-1.5 text-xs text-[#f8f8f8] placeholder:text-[#6e6e6e] focus:border-[#5dd62c] focus:outline-none"
          />
        </div>
      )}

      {exercise.kind === 'strength' && (
        <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] px-3 py-2.5">
          <div className="min-w-0">
            <span className="block text-[11px] font-bold uppercase tracking-wider text-[#9c9c9c]">
              Carico (kg)
            </span>
            {typeof exercise.lastWeightKg === 'number' && exercise.lastWeightKg > 0 && (
              <span className="text-[11px] font-semibold text-[#5dd62c]">
                Ultimo: {exercise.lastWeightKg} kg
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeWeight(exercise.id, Math.max(0, weight - 2.5))}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
            >
              <Minus className="h-4 w-4" />
            </button>
            <input
              type="number"
              step="0.5"
              min="0"
              value={weight || ''}
              placeholder="0"
              onChange={(e) => onChangeWeight(exercise.id, Math.max(0, parseFloat(e.target.value) || 0))}
              className="w-20 rounded-lg border border-[#343434] bg-[#202020] px-2 py-1.5 text-center font-mono text-base font-bold text-[#5dd62c] placeholder:text-[#666666] focus:border-[#5dd62c] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChangeWeight(exercise.id, weight + 2.5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {exercise.kind === 'cardio' && (
        <div className="mt-3.5 space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] px-3 py-2">
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#9c9c9c]">
                Pendenza (%)
              </span>
              {typeof exercise.lastInclinePercent === 'number' && exercise.lastInclinePercent > 0 && (
                <span className="text-[11px] font-semibold text-[#5dd62c]">
                  Ultimo: {exercise.lastInclinePercent}%
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeCardioMetrics(
                    exercise.id,
                    Math.max(0, Number((incline - 0.5).toFixed(1))),
                    speed
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
                aria-label="Riduci pendenza"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                step="0.5"
                min="0"
                max="30"
                value={incline || ''}
                placeholder="0"
                onChange={(e) =>
                  onChangeCardioMetrics(
                    exercise.id,
                    Math.max(0, parseFloat(e.target.value) || 0),
                    speed
                  )
                }
                className="w-16 rounded-lg border border-[#343434] bg-[#202020] px-1.5 py-1 text-center font-mono text-sm font-bold text-[#5dd62c] placeholder:text-[#666666] focus:border-[#5dd62c] focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeCardioMetrics(
                    exercise.id,
                    Number((incline + 0.5).toFixed(1)),
                    speed
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
                aria-label="Aumenta pendenza"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 rounded-xl border border-[#2f2f2f] bg-[#0f0f0f] px-3 py-2">
            <div className="min-w-0">
              <span className="block text-[11px] font-bold uppercase tracking-wider text-[#9c9c9c]">
                Velocità (km/h)
              </span>
              {typeof exercise.lastSpeedKmh === 'number' && exercise.lastSpeedKmh > 0 && (
                <span className="text-[11px] font-semibold text-[#5dd62c]">
                  Ultimo: {exercise.lastSpeedKmh} km/h
                </span>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() =>
                  onChangeCardioMetrics(
                    exercise.id,
                    incline,
                    Math.max(0, Number((speed - 0.5).toFixed(1)))
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
                aria-label="Riduci velocità"
              >
                <Minus className="h-3.5 w-3.5" />
              </button>
              <input
                type="number"
                step="0.5"
                min="0"
                max="40"
                value={speed || ''}
                placeholder="0"
                onChange={(e) =>
                  onChangeCardioMetrics(
                    exercise.id,
                    incline,
                    Math.max(0, parseFloat(e.target.value) || 0)
                  )
                }
                className="w-16 rounded-lg border border-[#343434] bg-[#202020] px-1.5 py-1 text-center font-mono text-sm font-bold text-[#5dd62c] placeholder:text-[#666666] focus:border-[#5dd62c] focus:outline-none"
              />
              <button
                type="button"
                onClick={() =>
                  onChangeCardioMetrics(
                    exercise.id,
                    incline,
                    Number((speed + 0.5).toFixed(1))
                  )
                }
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-[#2f2f2f] bg-[#202020] text-[#f8f8f8] hover:border-[#5dd62c]/50 active:scale-95 transition"
                aria-label="Aumenta velocità"
              >
                <Plus className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {(exercise.kind === 'cardio' || exercise.kind === 'timed_hold') && exercise.durationSeconds && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onStartTimer(exercise.durationSeconds!)}
            className="flex items-center gap-2 rounded-xl border border-[#337418] bg-[#337418]/30 px-3.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] hover:bg-[#337418]/45 transition"
          >
            <Clock className="h-4 w-4 text-[#5dd62c]" />
            <span>Avvia {formatSeconds(exercise.durationSeconds)}</span>
          </button>

          {exercise.kind === 'cardio' && (
            <button
              type="button"
              onClick={() => onToggleDone(exercise.id)}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                exercise.completed
                  ? 'bg-[#5dd62c] text-[#0f0f0f]'
                  : 'border border-[#2f2f2f] bg-[#0f0f0f] text-[#d4d4d4] hover:border-[#5dd62c]/50'
              }`}
            >
              <Check className="h-4 w-4" />
              <span>{exercise.completed ? 'Completato' : 'Segna fatto'}</span>
            </button>
          )}
        </div>
      )}

      {exercise.kind === 'mobility' && (
        <div className="mt-3 flex justify-end">
          <button
            type="button"
            onClick={() => onToggleDone(exercise.id)}
            className={`flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-bold transition ${
              exercise.completed
                ? 'bg-[#5dd62c] text-[#0f0f0f]'
                : 'border border-[#2f2f2f] bg-[#0f0f0f] text-[#d4d4d4] hover:border-[#5dd62c]/50'
            }`}
          >
            <Check className="h-4 w-4" />
            <span>{exercise.completed ? 'Completato' : 'Completa'}</span>
          </button>
        </div>
      )}

      {(exercise.kind === 'strength' || exercise.kind === 'timed_hold') && exercise.completedSets.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {exercise.completedSets.map((done, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => onToggleSet(exercise.id, idx)}
              className={`flex h-10 min-w-[54px] items-center justify-center gap-1 rounded-xl px-3 text-xs font-bold transition active:scale-95 ${
                done
                  ? 'bg-[#5dd62c] text-[#0f0f0f] shadow-sm shadow-[#5dd62c]/25'
                  : 'border border-[#323232] bg-[#0f0f0f] text-[#d4d4d4] hover:border-[#5dd62c]/50'
              }`}
            >
              {done && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              <span>S{idx + 1}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
