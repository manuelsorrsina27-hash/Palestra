import React from 'react';
import { Check, Dumbbell, Flame, Clock, Sparkles, Minus, Plus, Trash2 } from 'lucide-react';
import type { ExerciseItem } from '../types/workout';
import { formatSeconds } from '../utils/feedback';

interface ExerciseCardProps {
  exercise: ExerciseItem;
  onToggleSet: (exerciseId: string, setIndex: number) => void;
  onToggleDone: (exerciseId: string) => void;
  onChangeWeight: (exerciseId: string, weight: number) => void;
  onChangeRest: (exerciseId: string, rest: number) => void;
  onStartTimer: (seconds: number) => void;
  onDelete: (exerciseId: string) => void;
}

export const ExerciseCard: React.FC<ExerciseCardProps> = ({
  exercise,
  onToggleSet,
  onToggleDone,
  onChangeWeight,
  onChangeRest,
  onStartTimer,
  onDelete,
}) => {
  const weight = exercise.weightKg ?? 0;

  return (
    <div className="rounded-2xl border border-slate-800 bg-slate-900/90 p-4 shadow-md transition hover:border-slate-700">
      <div className="flex items-start justify-between gap-2">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-1.5">
            {exercise.kind === 'strength' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-lime-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-lime-300">
                <Dumbbell className="h-3 w-3" /> Forza
              </span>
            )}
            {exercise.kind === 'timed_hold' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-amber-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-amber-300">
                <Clock className="h-3 w-3" /> Tenuta
              </span>
            )}
            {exercise.kind === 'cardio' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-cyan-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
                <Flame className="h-3 w-3" /> Cardio
              </span>
            )}
            {exercise.kind === 'mobility' && (
              <span className="inline-flex items-center gap-1 rounded-md bg-violet-400/15 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wider text-violet-300">
                <Sparkles className="h-3 w-3" /> Mobilità
              </span>
            )}

            {(exercise.sets || exercise.reps || exercise.durationSeconds) && (
              <span className="rounded-md bg-slate-800 px-2 py-0.5 text-xs font-semibold text-slate-200">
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
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    Rec {sec}&quot;
                  </button>
                ))}
              </div>
            )}
          </div>

          <h3 className="text-base sm:text-lg font-bold text-white leading-snug">{exercise.name}</h3>
          {exercise.note && <p className="text-xs text-slate-400">{exercise.note}</p>}
        </div>

        <button
          type="button"
          onClick={() => onDelete(exercise.id)}
          className="rounded-lg p-1.5 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400 transition"
          aria-label="Elimina esercizio"
        >
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      {exercise.kind === 'strength' && (
        <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-slate-800/80 bg-slate-950/75 px-3 py-2.5">
          <div>
            <span className="block text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Carico (kg)
            </span>
            {typeof exercise.lastWeightKg === 'number' && exercise.lastWeightKg > 0 && (
              <span className="text-[11px] font-medium text-cyan-400">
                Ultimo: {exercise.lastWeightKg} kg
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onChangeWeight(exercise.id, Math.max(0, weight - 2.5))}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 transition"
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
              className="w-20 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1.5 text-center font-mono text-base font-bold text-lime-300 focus:border-lime-400 focus:outline-none"
            />
            <button
              type="button"
              onClick={() => onChangeWeight(exercise.id, weight + 2.5)}
              className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-800 text-slate-200 hover:bg-slate-700 active:scale-95 transition"
            >
              <Plus className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {(exercise.kind === 'cardio' || exercise.kind === 'timed_hold') && exercise.durationSeconds && (
        <div className="mt-3 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => onStartTimer(exercise.durationSeconds!)}
            className="flex items-center gap-2 rounded-xl border border-cyan-500/30 bg-cyan-500/15 px-3.5 py-2 text-xs font-bold text-cyan-300 hover:bg-cyan-500/25 transition"
          >
            <Clock className="h-4 w-4" />
            <span>Avvia {formatSeconds(exercise.durationSeconds)}</span>
          </button>

          {exercise.kind === 'cardio' && (
            <button
              type="button"
              onClick={() => onToggleDone(exercise.id)}
              className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                exercise.completed
                  ? 'bg-lime-400 text-slate-950'
                  : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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
                ? 'bg-lime-400 text-slate-950'
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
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
                  ? 'bg-lime-400 text-slate-950 shadow-sm shadow-lime-400/20'
                  : 'border border-slate-700 bg-slate-800 text-slate-300 hover:border-slate-500'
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
