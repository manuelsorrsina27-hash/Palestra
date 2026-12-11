import React, { useEffect, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Image as ImageIcon,
  Smartphone,
  X,
  Dumbbell,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { ExerciseKind, WorkoutPlan } from './types/workout';
import { ExerciseCard } from './components/ExerciseCard';
import { TimerBar } from './components/TimerBar';
import { InstallGuideModal } from './components/InstallGuideModal';
import { ImportAiModal } from './components/ImportAiModal';

const PLANS_STORAGE_KEY = 'palestra_plans_v1';
const ACTIVE_PLAN_STORAGE_KEY = 'palestra_active_plan_v1';

const EXERCISE_SUGGESTIONS = [
  'Chest press',
  'Panca piana',
  'Pec deck',
  'Lat machine al petto',
  'Pulley',
  'Trazioni sdraiato',
  'Leg press orizz.',
  'Leg extension',
  'Leg curl sitting',
  'Shoulder press',
  'Alzate laterali',
  'Curl alternato',
  'Curl bilancere',
  'Push down',
  'French mono 90°',
  'Plank sui gomiti',
  'Plank sulla braccia',
  'Crunch a terra',
  'Tapis roulant',
  'Cyclette',
  'Bike o altro',
  'Camminata',
];

function loadInitialPlans(): WorkoutPlan[] {
  try {
    const savedPlans = localStorage.getItem(PLANS_STORAGE_KEY);
    if (savedPlans) {
      const parsed = JSON.parse(savedPlans) as WorkoutPlan[];
      if (Array.isArray(parsed)) return parsed;
    }
  } catch {
    // Fallback vuoto al primo avvio
  }
  return [];
}

export function App() {
  const [plans, setPlans] = useState<WorkoutPlan[]>(loadInitialPlans);
  const [activePlanIndex, setActivePlanIndex] = useState<number>(() => {
    try {
      const idx = parseInt(localStorage.getItem(ACTIVE_PLAN_STORAGE_KEY) || '0', 10);
      return Number.isFinite(idx) && idx >= 0 ? idx : 0;
    } catch {
      return 0;
    }
  });

  const hasPlans = plans.length > 0;
  const safePlanIndex = hasPlans ? Math.min(activePlanIndex, plans.length - 1) : 0;
  const plan = hasPlans ? plans[safePlanIndex] : null;

  const [activeDayId, setActiveDayId] = useState<string>(plan?.days[0]?.id ?? '');
  const [timerPreset, setTimerPreset] = useState<number | null>(null);
  const [timerTrigger, setTimerTrigger] = useState<number>(0);

  const [sheetPreviewUrl, setSheetPreviewUrl] = useState<string | null>(null);
  const [showSheetModal, setShowSheetModal] = useState<boolean>(false);
  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);

  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<ExerciseKind>('strength');
  const [newSets, setNewSets] = useState(3);
  const [newReps, setNewReps] = useState('12');
  const [newRest, setNewRest] = useState(60);
  const [newDuration, setNewDuration] = useState(600);

  useEffect(() => {
    try {
      localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
      localStorage.setItem(ACTIVE_PLAN_STORAGE_KEY, String(safePlanIndex));
    } catch {
      // Ignora limiti storage
    }
  }, [plans, safePlanIndex]);

  useEffect(() => {
    if (!plan) {
      setActiveDayId('');
      return;
    }
    if (!plan.days.some((d) => d.id === activeDayId)) {
      setActiveDayId(plan.days[0]?.id ?? '');
    }
  }, [plan, activeDayId]);

  const activeDay = plan ? plan.days.find((d) => d.id === activeDayId) ?? plan.days[0] : null;

  const updateCurrentPlan = (updater: (current: WorkoutPlan) => WorkoutPlan) => {
    if (!plan) return;
    setPlans((prev) =>
      prev.map((item, idx) => (idx === safePlanIndex ? updater(item) : item))
    );
  };

  const handleImportPlan = (imported: WorkoutPlan) => {
    const nextPlans = [...plans, imported];
    const nextIndex = nextPlans.length - 1;
    setPlans(nextPlans);
    setActivePlanIndex(nextIndex);
    setActiveDayId(imported.days[0]?.id ?? '');
  };

  const handleDeletePlan = () => {
    if (!plan) return;
    const filtered = plans.filter((_, idx) => idx !== safePlanIndex);
    const nextIndex = Math.max(0, filtered.length - 1);
    setPlans(filtered);
    setActivePlanIndex(nextIndex);
    setActiveDayId(filtered[nextIndex]?.days[0]?.id ?? '');
  };

  const triggerRest = (sec: number) => {
    setTimerPreset(sec);
    setTimerTrigger((k) => k + 1);
  };

  const handleToggleSet = (exerciseId: string, setIndex: number) => {
    if (!activeDay) return;
    let restToStart: number | null = null;

    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex;
            const nextSets = [...ex.completedSets];
            const nowDone = !nextSets[setIndex];
            nextSets[setIndex] = nowDone;
            if (nowDone) restToStart = ex.restSeconds || 60;
            return { ...ex, completedSets: nextSets };
          }),
        };
      }),
    }));

    if (restToStart) triggerRest(restToStart);
  };

  const handleToggleDone = (exerciseId: string) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, completed: !ex.completed } : ex
          ),
        };
      }),
    }));
  };

  const handleChangeWeight = (exerciseId: string, weight: number) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, weightKg: weight } : ex
          ),
        };
      }),
    }));
  };

  const handleChangeCardioMetrics = (exerciseId: string, incline: number, speed: number) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) =>
            ex.id === exerciseId
              ? { ...ex, inclinePercent: incline, speedKmh: speed }
              : ex
          ),
        };
      }),
    }));
  };

  const handleChangeRest = (exerciseId: string, rest: number) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) =>
            ex.id === exerciseId ? { ...ex, restSeconds: rest } : ex
          ),
        };
      }),
    }));
  };

  const handleDelete = (exerciseId: string) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) =>
        day.id === activeDay.id
          ? { ...day, exercises: day.exercises.filter((ex) => ex.id !== exerciseId) }
          : day
      ),
    }));
  };

  const handleResetSession = () => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) => ({
            ...ex,
            lastWeightKg: ex.weightKg && ex.weightKg > 0 ? ex.weightKg : ex.lastWeightKg,
            lastInclinePercent:
              ex.inclinePercent && ex.inclinePercent > 0
                ? ex.inclinePercent
                : ex.lastInclinePercent,
            lastSpeedKmh:
              ex.speedKmh && ex.speedKmh > 0 ? ex.speedKmh : ex.lastSpeedKmh,
            completedSets: ex.completedSets.map(() => false),
            completed: false,
          })),
        };
      }),
    }));
  };

  const handleAddExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeDay) return;
    const trimmed = newName.trim();
    if (!trimmed) return;

    const item = {
      id: `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      name: trimmed,
      kind: newKind,
      sets: newKind === 'strength' || newKind === 'timed_hold' ? newSets : undefined,
      reps: newKind === 'strength' ? newReps : undefined,
      durationSeconds: newKind === 'cardio' || newKind === 'timed_hold' ? newDuration : undefined,
      restSeconds: newRest,
      weightKg: 0,
      inclinePercent: newKind === 'cardio' ? 0 : undefined,
      speedKmh: newKind === 'cardio' ? 0 : undefined,
      completedSets:
        newKind === 'strength' || newKind === 'timed_hold'
          ? Array.from({ length: newSets }, () => false)
          : [],
      completed: false,
    };

    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) =>
        day.id === activeDay.id ? { ...day, exercises: [...day.exercises, item] } : day
      ),
    }));
    setNewName('');
  };

  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setSheetPreviewUrl(URL.createObjectURL(file));
    setShowSheetModal(true);
  };

  return (
    <div className="min-h-screen bg-[#0f0f0f] text-[#f8f8f8] pb-36">
      <header className="sticky top-0 z-30 border-b border-[#262626] bg-[#0f0f0f]/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#5dd62c] text-[#0f0f0f] font-black shadow-sm shadow-[#5dd62c]/20">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {plan ? (
                <>
                  <h1 className="truncate text-base sm:text-lg font-extrabold tracking-tight text-[#f8f8f8]">
                    {plan.title} · <span className="text-[#5dd62c]">{plan.goal}</span>
                  </h1>
                  <p className="truncate text-[11px] text-[#9e9e9e]">
                    {plan.instructor} · {plan.date} · Recupero 60&quot; / 120&quot;
                  </p>
                </>
              ) : (
                <>
                  <h1 className="truncate text-base sm:text-lg font-extrabold tracking-tight text-[#f8f8f8]">
                    Palestra <span className="text-[#5dd62c]">Tracker</span>
                  </h1>
                  <p className="truncate text-[11px] text-[#9e9e9e]">
                    Nessuna scheda caricata
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#337418] bg-[#337418]/35 px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              title="Importa scheda tramite AI"
            >
              <Sparkles className="h-4 w-4 text-[#5dd62c]" />
              <span className="hidden sm:inline">Importa da AI</span>
            </button>

            {sheetPreviewUrl && (
              <button
                type="button"
                onClick={() => setShowSheetModal(true)}
                className="rounded-xl border border-[#337418] bg-[#337418]/25 px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              >
                Foto
              </button>
            )}

            <label className="flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#2f2f2f] bg-[#202020] px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition">
              <ImageIcon className="h-4 w-4 text-[#5dd62c]" />
              <span className="hidden md:inline">Scheda</span>
              <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
            </label>

            <button
              type="button"
              onClick={() => setShowInstallModal(true)}
              className="flex items-center gap-1 rounded-xl border border-[#2f2f2f] bg-[#202020] px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              title="Installa su telefono"
            >
              <Smartphone className="h-4 w-4 text-[#5dd62c]" />
              <span className="hidden md:inline">App</span>
            </button>
          </div>
        </div>

        {plan && plans.length > 1 && (
          <div className="mx-auto max-w-4xl px-4 pb-2 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 overflow-x-auto">
              {plans.map((p, idx) => (
                <button
                  key={`${p.title}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePlanIndex(idx);
                    setActiveDayId(p.days[0]?.id ?? '');
                  }}
                  className={`shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                    idx === safePlanIndex
                      ? 'border border-[#5dd62c] bg-[#337418]/45 text-[#f8f8f8]'
                      : 'border border-[#282828] bg-[#171717] text-[#a0a0a0] hover:text-[#f8f8f8]'
                  }`}
                >
                  {p.title}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={handleDeletePlan}
              className="shrink-0 inline-flex items-center gap-1 rounded-lg border border-[#2c2c2c] bg-[#171717] px-2 py-1 text-[11px] text-[#9c9c9c] hover:text-rose-400 transition"
              title="Elimina scheda attiva"
            >
              <Trash2 className="h-3 w-3" />
              <span className="hidden sm:inline">Rimuovi</span>
            </button>
          </div>
        )}

        {plan && plan.days.length > 0 && activeDay && (
          <div className="mx-auto max-w-4xl px-4 pb-2.5 flex items-center gap-2 overflow-x-auto">
            {plan.days.map((day) => {
              const active = day.id === activeDay.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setActiveDayId(day.id)}
                  className={`shrink-0 rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition ${
                    active
                      ? 'bg-[#5dd62c] text-[#0f0f0f] shadow-md shadow-[#5dd62c]/20'
                      : 'border border-[#2b2b2b] bg-[#202020] text-[#cfcfcf] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8]'
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-4xl px-4 pt-4 space-y-4">
        {!plan || !activeDay ? (
          <div className="mt-10 flex flex-col items-center justify-center rounded-2xl border border-[#2d2d2d] bg-[#202020] px-6 py-12 text-center space-y-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#337418] bg-[#0f0f0f] text-[#5dd62c]">
              <Sparkles className="h-7 w-7" />
            </div>
            <div className="space-y-1.5 max-w-sm">
              <h2 className="text-lg font-extrabold text-[#f8f8f8]">
                Carica la tua prima scheda per iniziare
              </h2>
              <p className="text-xs sm:text-sm text-[#a8a8a8]">
                Copia il prompt, allega la foto o il PDF della scheda su Gemini o ChatGPT e incolla qui il risultato.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="inline-flex items-center gap-2 rounded-xl bg-[#5dd62c] px-5 py-3 text-sm font-extrabold text-[#0f0f0f] hover:brightness-105 active:scale-[0.99] transition shadow-md shadow-[#5dd62c]/20"
            >
              <Sparkles className="h-4 w-4 stroke-[2.5]" />
              <span>Carica la tua prima scheda</span>
            </button>
          </div>
        ) : (
          <>
            <div className="flex items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[#f8f8f8]">{activeDay.label}</h2>
                {activeDay.subtitle && (
                  <p className="text-xs font-bold uppercase tracking-wider text-[#5dd62c]">
                    {activeDay.subtitle}
                  </p>
                )}
              </div>

              <button
                type="button"
                onClick={handleResetSession}
                className="flex items-center gap-1.5 rounded-xl border border-[#2e2e2e] bg-[#202020] px-3 py-2 text-xs font-semibold text-[#d4d4d4] hover:border-[#5dd62c]/60 hover:text-[#f8f8f8] transition"
              >
                <RotateCcw className="h-3.5 w-3.5 text-[#5dd62c]" />
                <span>Nuova Sessione</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
              {activeDay.exercises.map((ex) => (
                <ExerciseCard
                  key={ex.id}
                  exercise={ex}
                  onToggleSet={handleToggleSet}
                  onToggleDone={handleToggleDone}
                  onChangeWeight={handleChangeWeight}
                  onChangeCardioMetrics={handleChangeCardioMetrics}
                  onChangeRest={handleChangeRest}
                  onStartTimer={triggerRest}
                  onDelete={handleDelete}
                />
              ))}
            </div>

            <form
              onSubmit={handleAddExercise}
              className="mt-6 rounded-2xl border border-[#2d2d2d] bg-[#202020] p-4 space-y-3"
            >
              <span className="block text-xs font-bold uppercase tracking-wider text-[#dcdcdc]">
                Aggiungi esercizio a {activeDay.label}
              </span>

              <input
                type="text"
                list="exercise-suggestions"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Nome esercizio (es. Chest press, Tapis roulant...)"
                className="w-full rounded-xl border border-[#323232] bg-[#0f0f0f] px-3.5 py-2.5 text-sm text-[#f8f8f8] placeholder:text-[#767676] focus:border-[#5dd62c] focus:outline-none"
              />
              <datalist id="exercise-suggestions">
                {EXERCISE_SUGGESTIONS.map((item) => (
                  <option key={item} value={item} />
                ))}
              </datalist>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <select
                  value={newKind}
                  onChange={(e) => setNewKind(e.target.value as ExerciseKind)}
                  className="rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-xs font-semibold text-[#f8f8f8] focus:border-[#5dd62c] focus:outline-none"
                >
                  <option value="strength">Forza (kg)</option>
                  <option value="timed_hold">Tenuta (sec)</option>
                  <option value="cardio">Cardio (sec / % / km/h)</option>
                  <option value="mobility">Mobilità</option>
                </select>

                {(newKind === 'strength' || newKind === 'timed_hold') && (
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={newSets}
                    onChange={(e) => setNewSets(Math.max(1, parseInt(e.target.value, 10) || 3))}
                    placeholder="Serie"
                    className="rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-xs text-[#f8f8f8] focus:border-[#5dd62c] focus:outline-none"
                  />
                )}

                {newKind === 'strength' && (
                  <input
                    type="text"
                    value={newReps}
                    onChange={(e) => setNewReps(e.target.value)}
                    placeholder="Rip (es. 10 o max)"
                    className="rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-xs text-[#f8f8f8] focus:border-[#5dd62c] focus:outline-none"
                  />
                )}

                {(newKind === 'cardio' || newKind === 'timed_hold') && (
                  <input
                    type="number"
                    min={5}
                    step={5}
                    value={newDuration}
                    onChange={(e) => setNewDuration(Math.max(5, parseInt(e.target.value, 10) || 60))}
                    placeholder="Secondi"
                    className="rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-xs text-[#f8f8f8] focus:border-[#5dd62c] focus:outline-none"
                  />
                )}

                <select
                  value={newRest}
                  onChange={(e) => setNewRest(parseInt(e.target.value, 10))}
                  className="rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-xs font-semibold text-[#f8f8f8] focus:border-[#5dd62c] focus:outline-none"
                >
                  <option value={60}>Recupero 60&quot;</option>
                  <option value={120}>Recupero 120&quot;</option>
                  <option value={90}>Recupero 90&quot;</option>
                </select>
              </div>

              <button
                type="submit"
                className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5dd62c] py-2.5 text-sm font-extrabold text-[#0f0f0f] hover:brightness-105 active:scale-[0.99] transition"
              >
                <Plus className="h-4 w-4 stroke-[2.5]" />
                <span>Aggiungi Esercizio</span>
              </button>
            </form>
          </>
        )}
      </main>

      {showSheetModal && sheetPreviewUrl && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="relative max-h-[90vh] w-full max-w-3xl overflow-auto rounded-2xl border border-[#333333] bg-[#202020] p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-[#dcdcdc]">
                Foto Scheda di Riferimento
              </span>
              <button
                type="button"
                onClick={() => setShowSheetModal(false)}
                className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#b8b8b8] hover:text-[#f8f8f8]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <img src={sheetPreviewUrl} alt="Scheda palestra" className="w-full rounded-xl object-contain" />
          </div>
        </div>
      )}

      <ImportAiModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportPlan={handleImportPlan}
      />

      <InstallGuideModal open={showInstallModal} onClose={() => setShowInstallModal(false)} />

      <TimerBar presetSeconds={timerPreset} triggerKey={timerTrigger} />
    </div>
  );
}

export default App;
