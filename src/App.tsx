import React, { useEffect, useRef, useState } from 'react';
import {
  Plus,
  RotateCcw,
  Image as ImageIcon,
  Smartphone,
  X,
  Dumbbell,
  Sparkles,
  Trash2,
  ZoomIn,
  ZoomOut,
  Timer,
} from 'lucide-react';
import type { ExerciseItem, ExerciseKind, WorkoutPlan } from './types/workout';
import { ExerciseCard } from './components/ExerciseCard';
import { ExerciseVisualModal } from './components/ExerciseVisualModal';
import { ExerciseVisualModal } from './components/ExerciseVisualModal';
import { BottomNav, type AppSection } from './components/BottomNav';
import { TimerSection } from './components/TimerSection';
import { InstallGuideModal } from './components/InstallGuideModal';
import { ImportAiModal } from './components/ImportAiModal';
import { fileToCompressedSheetDataUrl } from './utils/imageSheet';
import { formatSeconds, playTimerDoneSound } from './utils/feedback';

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

function isRunningStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = window.navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    Boolean(nav.standalone)
  );
}

function getTodayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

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

const SpotifyBadgeIcon: React.FC = () => (
  <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden="true">
    <path d="M12 1.5C6.21 1.5 1.5 6.21 1.5 12S6.21 22.5 12 22.5 22.5 17.79 22.5 12 17.79 1.5 12 1.5zm4.82 15.14a.66.66 0 0 1-.91.22c-2.49-1.52-5.63-1.86-9.33-1.02a.66.66 0 1 1-.29-1.29c4.05-.92 7.52-.53 10.31 1.18.31.19.41.6.22.91zm1.29-2.86a.82.82 0 0 1-1.13.27c-2.85-1.75-7.2-2.26-10.57-1.24a.82.82 0 1 1-.48-1.57c3.85-1.17 8.64-.6 11.91 1.41.39.24.51.75.27 1.13zm.11-2.98C14.8 8.77 9.15 8.58 5.88 9.57a.99.99 0 1 1-.57-1.89c3.75-1.14 9.99-.92 13.93 1.42a.99.99 0 0 1-1.02 1.7z" />
  </svg>
);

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

  const [activeSection, setActiveSection] = useState<AppSection>('workout');
  const [isStandaloneApp, setIsStandaloneApp] = useState<boolean>(isRunningStandalone);

  const hasPlans = plans.length > 0;
  const safePlanIndex = hasPlans ? Math.min(activePlanIndex, plans.length - 1) : 0;
  const plan = hasPlans ? plans[safePlanIndex] : null;

  const [activeDayId, setActiveDayId] = useState<string>(plan?.days[0]?.id ?? '');

  // Stato Timer centralizzato (funziona tra tab e stand-by)
  const [lastPresetSec, setLastPresetSec] = useState<number>(60);
  const [remaining, setRemaining] = useState<number>(60);
  const [running, setRunning] = useState<boolean>(false);
  const [soundOn, setSoundOn] = useState<boolean>(true);

  const endTimeRef = useRef<number | null>(null);
  const remainingRef = useRef<number>(60);
  const soundOnRef = useRef<boolean>(true);
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  remainingRef.current = remaining;
  soundOnRef.current = soundOn;

  const [showSheetModal, setShowSheetModal] = useState<boolean>(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const [showInstallModal, setShowInstallModal] = useState<boolean>(false);
  const [showImportModal, setShowImportModal] = useState<boolean>(false);
  const [visualExercise, setVisualExercise] = useState<ExerciseItem | null>(null);
  const [visualExercise, setVisualExercise] = useState<ExerciseItem | null>(null);

  const [newName, setNewName] = useState('');
  const [newKind, setNewKind] = useState<ExerciseKind>('strength');
  const [newSets, setNewSets] = useState(3);
  const [newReps, setNewReps] = useState('12');
  const [newRest, setNewRest] = useState(60);
  const [newDuration, setNewDuration] = useState(600);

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
      // Alcuni stati non concedono wake lock
    }
  };

  const syncTimerFromClock = () => {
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
    if (!running) {
      endTimeRef.current = null;
      void releaseWakeLock();
      return;
    }

    if (endTimeRef.current === null) {
      endTimeRef.current = Date.now() + remainingRef.current * 1000;
    }

    void requestWakeLock();
    syncTimerFromClock();

    const id = window.setInterval(() => {
      syncTimerFromClock();
    }, 250);

    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncTimerFromClock();
        void requestWakeLock();
      }
    };

    window.addEventListener('focus', syncTimerFromClock);
    document.addEventListener('visibilitychange', onVisibilityChange);

    return () => {
      window.clearInterval(id);
      window.removeEventListener('focus', syncTimerFromClock);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [running]);

  useEffect(() => {
    return () => {
      void releaseWakeLock();
    };
  }, []);

  useEffect(() => {
    const syncStandalone = () => setIsStandaloneApp(isRunningStandalone());
    syncStandalone();

    const mediaQuery = window.matchMedia('(display-mode: standalone)');
    const onAppInstalled = () => setIsStandaloneApp(true);

    mediaQuery.addEventListener('change', syncStandalone);
    window.addEventListener('appinstalled', onAppInstalled);

    return () => {
      mediaQuery.removeEventListener('change', syncStandalone);
      window.removeEventListener('appinstalled', onAppInstalled);
    };
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PLANS_STORAGE_KEY, JSON.stringify(plans));
      localStorage.setItem(ACTIVE_PLAN_STORAGE_KEY, String(safePlanIndex));
    } catch {
      setSheetError("Spazio locale esaurito: prova con un'immagine più leggera.");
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

  const startTimerWithSeconds = (sec: number) => {
    const safeSec = Math.max(1, sec);
    setLastPresetSec(safeSec);
    setRemaining(safeSec);
    endTimeRef.current = Date.now() + safeSec * 1000;
    setRunning(true);
  };

  const handleToggleTimerRun = () => {
    if (running) {
      syncTimerFromClock();
      setRunning(false);
    } else {
      const startSec = remaining > 0 ? remaining : lastPresetSec;
      setRemaining(startSec);
      endTimeRef.current = Date.now() + startSec * 1000;
      setRunning(true);
    }
  };

  const handleResetTimer = () => {
    setRunning(false);
    endTimeRef.current = null;
    setRemaining(lastPresetSec);
  };

  const handleAdjustTimerSeconds = (delta: number) => {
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

  const handleSelectTimerPreset = (sec: number) => {
    setLastPresetSec(sec);
    setRemaining(sec);
    if (running) {
      endTimeRef.current = Date.now() + sec * 1000;
    } else {
      endTimeRef.current = null;
    }
  };

  const resetViewerTransform = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
    setIsDragging(false);
  };

  const handleCloseSheetModal = () => {
    resetViewerTransform();
    setShowSheetModal(false);
  };

  const activeDay = plan ? plan.days.find((d) => d.id === activeDayId) ?? plan.days[0] : null;
  const currentSheetImage = plan?.sheetImage;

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
    setActiveSection('workout');
  };

  const handleDeletePlan = () => {
    if (!plan) return;
    const filtered = plans.filter((_, idx) => idx !== safePlanIndex);
    const nextIndex = Math.max(0, filtered.length - 1);
    setPlans(filtered);
    setActivePlanIndex(nextIndex);
    setActiveDayId(filtered[nextIndex]?.days[0]?.id ?? '');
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

    if (restToStart) startTimerWithSeconds(restToStart);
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

  const handleChangeNote = (exerciseId: string, note: string) => {
    if (!activeDay) return;
    updateCurrentPlan((current) => ({
      ...current,
      days: current.days.map((day) => {
        if (day.id !== activeDay.id) return day;
        return {
          ...day,
          exercises: day.exercises.map((ex) => {
            if (ex.id !== exerciseId) return ex;
            const next = { ...ex };
            if (note.trim().length > 0) {
              next.note = note;
            } else {
              delete next.note;
            }
            return next;
          }),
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
    const today = getTodayIsoDate();
    const hadActivity = activeDay.exercises.some(
      (ex) =>
        ex.completed ||
        ex.completedSets.some(Boolean) ||
        (ex.weightKg ?? 0) > 0 ||
        (ex.speedKmh ?? 0) > 0
    );

    updateCurrentPlan((current) => {
      const existingDates = current.workoutDates ?? [];
      const nextDates =
        hadActivity && !existingDates.includes(today)
          ? [...existingDates, today].sort()
          : existingDates;

      return {
        ...current,
        workoutDates: nextDates,
        days: current.days.map((day) => {
          if (day.id !== activeDay.id) return day;
          return {
            ...day,
            exercises: day.exercises.map((ex) => {
              const hasMetrics =
                (ex.weightKg ?? 0) > 0 ||
                (ex.inclinePercent ?? 0) > 0 ||
                (ex.speedKmh ?? 0) > 0;
              const prevHistory = ex.history ?? [];
              const filteredHistory = prevHistory.filter((h) => h.date !== today);
              const nextHistory = hasMetrics
                ? [
                    ...filteredHistory,
                    {
                      date: today,
                      weightKg: ex.weightKg && ex.weightKg > 0 ? ex.weightKg : undefined,
                      inclinePercent:
                        ex.inclinePercent && ex.inclinePercent > 0
                          ? ex.inclinePercent
                          : undefined,
                      speedKmh: ex.speedKmh && ex.speedKmh > 0 ? ex.speedKmh : undefined,
                    },
                  ]
                : prevHistory;

              return {
                ...ex,
                lastWeightKg: ex.weightKg && ex.weightKg > 0 ? ex.weightKg : ex.lastWeightKg,
                lastInclinePercent:
                  ex.inclinePercent && ex.inclinePercent > 0
                    ? ex.inclinePercent
                    : ex.lastInclinePercent,
                lastSpeedKmh:
                  ex.speedKmh && ex.speedKmh > 0 ? ex.speedKmh : ex.lastSpeedKmh,
                history: nextHistory,
                completedSets: ex.completedSets.map(() => false),
                completed: false,
              };
            }),
          };
        }),
      };
    });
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

  const handlePhotoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !plan) return;

    setSheetError(null);
    try {
      const compressedDataUrl = await fileToCompressedSheetDataUrl(file);
      updateCurrentPlan((current) => ({
        ...current,
        sheetImage: compressedDataUrl,
      }));
    } catch {
      setSheetError("Impossibile caricare l'immagine della scheda.");
    }
  };

  const handleRemoveSheetImage = () => {
    updateCurrentPlan((current) => {
      const next = { ...current };
      delete next.sheetImage;
      return next;
    });
    handleCloseSheetModal();
  };

  const handleZoomStep = (delta: number) => {
    setZoom((prev) => {
      const next = Math.min(4, Math.max(1, Number((prev + delta).toFixed(2))));
      if (next === 1) setPan({ x: 0, y: 0 });
      return next;
    });
  };

  const handleWheelZoom = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.25 : -0.25;
    handleZoomStep(delta);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (zoom <= 1) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging || zoom <= 1) return;
    setPan({
      x: e.clientX - dragStart.x,
      y: e.clientY - dragStart.y,
    });
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    setIsDragging(false);
  };

  return (
    <div className="min-h-screen overflow-x-hidden bg-[#0f0f0f] text-[#f8f8f8] pb-28">
      <header className="sticky top-0 z-30 border-b border-[#222222] bg-[#0f0f0f]/95 backdrop-blur-md">
        <div className="mx-auto max-w-4xl px-3.5 sm:px-4 py-3 flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#5dd62c] text-[#0f0f0f] font-black shadow-sm shadow-[#5dd62c]/20">
              <Dumbbell className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              {plan ? (
                <>
                  <h1 className="truncate text-base sm:text-lg font-extrabold tracking-tight text-[#f8f8f8]">
                    {plan.title} · <span className="text-[#5dd62c]">{plan.goal}</span>
                  </h1>
                  <p className="truncate text-[11px] text-[#969696]">
                    {plan.instructor} · {plan.date}
                  </p>
                </>
              ) : (
                <>
                  <h1 className="truncate text-base sm:text-lg font-extrabold tracking-tight text-[#f8f8f8]">
                    Palestra <span className="text-[#5dd62c]">Tracker</span>
                  </h1>
                  <p className="truncate text-[11px] text-[#969696]">
                    Nessuna scheda caricata
                  </p>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            {running && activeSection !== 'timer' && (
              <button
                type="button"
                onClick={() => setActiveSection('timer')}
                className="flex items-center gap-1 rounded-xl border border-[#5dd62c]/50 bg-[#5dd62c]/15 px-2.5 py-2 font-mono text-xs font-extrabold text-[#5dd62c] animate-pulse"
                title="Apri timer attivo"
              >
                <Timer className="h-3.5 w-3.5" />
                <span>{formatSeconds(remaining)}</span>
              </button>
            )}

            <a
              href="https://open.spotify.com"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1.5 rounded-xl border border-[#1db954]/40 bg-[#1db954]/15 px-2.5 py-2 text-xs font-bold text-[#1ed760] hover:bg-[#1db954]/25 transition"
              title="Apri Spotify"
            >
              <SpotifyBadgeIcon />
              <span className="hidden sm:inline">Spotify</span>
            </a>

            <button
              type="button"
              onClick={() => setShowImportModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-[#337418] bg-[#337418]/35 px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              title="Importa scheda tramite AI"
            >
              <Sparkles className="h-4 w-4 text-[#5dd62c]" />
              <span className="hidden sm:inline">Importa</span>
            </button>

            {!isStandaloneApp && (
              <button
                type="button"
                onClick={() => setShowInstallModal(true)}
                className="flex items-center gap-1 rounded-xl border border-[#2f2f2f] bg-[#1a1a1a] px-2.5 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
                title="Installa su telefono"
              >
                <Smartphone className="h-4 w-4 text-[#5dd62c]" />
                <span className="hidden md:inline">App</span>
              </button>
            )}
          </div>
        </div>

        {sheetError && (
          <div className="mx-auto max-w-4xl px-3.5 sm:px-4 pb-2">
            <p className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-1.5 text-xs text-rose-200">
              {sheetError}
            </p>
          </div>
        )}

        {plan && plans.length > 1 && (
          <div className="mx-auto max-w-4xl px-3.5 sm:px-4 pb-2 flex items-center justify-between gap-2 min-w-0">
            <div className="flex items-center gap-1.5 overflow-x-auto min-w-0 py-0.5">
              {plans.map((p, idx) => (
                <button
                  key={`${p.title}-${idx}`}
                  type="button"
                  onClick={() => {
                    setActivePlanIndex(idx);
                    setActiveDayId(p.days[0]?.id ?? '');
                  }}
                  className={`max-w-[175px] truncate shrink-0 rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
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
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Rimuovi</span>
            </button>
          </div>
        )}

        {activeSection === 'workout' && plan && plan.days.length > 0 && activeDay && (
          <div className="mx-auto max-w-4xl px-3.5 sm:px-4 pb-2.5 flex items-center gap-2 overflow-x-auto">
            {plan.days.map((day) => {
              const active = day.id === activeDay.id;
              return (
                <button
                  key={day.id}
                  type="button"
                  onClick={() => setActiveDayId(day.id)}
                  className={`shrink-0 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition ${
                    active
                      ? 'bg-[#5dd62c] text-[#0f0f0f] shadow-md shadow-[#5dd62c]/20'
                      : 'border border-[#2b2b2b] bg-[#1a1a1a] text-[#cfcfcf] hover:border-[#5dd62c]/50 hover:text-[#f8f8f8]'
                  }`}
                >
                  {day.label}
                </button>
              );
            })}
          </div>
        )}
      </header>

      <main className="mx-auto max-w-4xl px-3.5 sm:px-4 pt-4 space-y-4">
        {activeSection === 'timer' && (
          <TimerSection
            remaining={remaining}
            running={running}
            soundOn={soundOn}
            onToggleRun={handleToggleTimerRun}
            onReset={handleResetTimer}
            onAdjustSeconds={handleAdjustTimerSeconds}
            onSelectPreset={handleSelectTimerPreset}
            onToggleSound={() => setSoundOn((s) => !s)}
          />
        )}

        {activeSection === 'history' && (
          <div className="space-y-4">
            <div className="rounded-3xl border border-[#2b2b2b] bg-[#191919] p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-extrabold text-[#f8f8f8]">La mia scheda</h2>
                  <p className="text-xs text-[#9c9c9c]">
                    Foto originale della scheda sempre a portata di mano
                  </p>
                </div>

                {plan && (
                  <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-[#5dd62c] px-3 py-2 text-xs font-extrabold text-[#0f0f0f] hover:brightness-105 transition">
                    <ImageIcon className="h-4 w-4" />
                    <span>{currentSheetImage ? 'Cambia foto' : 'Carica foto'}</span>
                    <input type="file" accept="image/*" onChange={handlePhotoChange} className="hidden" />
                  </label>
                )}
              </div>

              {currentSheetImage ? (
                <button
                  type="button"
                  onClick={() => {
                    resetViewerTransform();
                    setShowSheetModal(true);
                  }}
                  className="group relative block w-full overflow-hidden rounded-2xl border border-[#2f2f2f] bg-[#0f0f0f]"
                >
                  <img
                    src={currentSheetImage}
                    alt="Scheda palestra"
                    className="max-h-72 w-full object-cover object-top transition duration-200 group-hover:scale-[1.01]"
                  />
                  <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-3 text-left">
                    <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#5dd62c] px-2.5 py-1 text-xs font-extrabold text-[#0f0f0f]">
                      <ZoomIn className="h-3.5 w-3.5" /> Tocca per ingrandire
                    </span>
                  </div>
                </button>
              ) : (
                <div className="rounded-2xl border border-dashed border-[#303030] bg-[#111111] px-4 py-8 text-center">
                  <p className="text-xs text-[#8e8e8e]">
                    {plan
                      ? 'Nessuna foto allegata a questa scheda. Caricala dal tasto qui sopra.'
                      : 'Importa prima una scheda per allegare la foto.'}
                  </p>
                </div>
              )}
            </div>

            <div className="rounded-3xl border border-[#2b2b2b] bg-[#191919] p-5 text-center space-y-1.5">
              <h3 className="text-sm font-extrabold text-[#f8f8f8]">
                Calendario Presenze &amp; Grafici Carichi
              </h3>
              <p className="text-xs text-[#9c9c9c]">
                In arrivo nelle prossime due sotto-consegne: i tuoi allenamenti registrati con &ldquo;Nuova Sessione&rdquo; sono già pronti per essere mostrati qui.
              </p>
            </div>
          </div>
        )}

        {activeSection === 'workout' && (
          <>
            {!plan || !activeDay ? (
              <div className="mt-10 flex flex-col items-center justify-center rounded-3xl border border-[#2d2d2d] bg-[#191919] px-6 py-12 text-center space-y-4">
                <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#337418] bg-[#0f0f0f] text-[#5dd62c]">
                  <Sparkles className="h-7 w-7" />
                </div>
                <div className="space-y-1.5 max-w-sm">
                  <h2 className="text-lg font-extrabold text-[#f8f8f8]">
                    Carica la tua prima scheda per iniziare
                  </h2>
                  <p className="text-xs sm:text-sm text-[#a8a8a8]">
                    Carica la foto o il PDF della scheda per importarla in automatico oppure incolla il JSON.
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
                <div className="flex items-start sm:items-center justify-between gap-2.5">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base sm:text-lg font-bold text-[#f8f8f8] leading-snug break-words">
                      {activeDay.label}
                    </h2>
                    {activeDay.subtitle && (
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#5dd62c] leading-snug mt-0.5">
                        {activeDay.subtitle}
                      </p>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={handleResetSession}
                    className="shrink-0 flex items-center gap-1.5 rounded-xl border border-[#2e2e2e] bg-[#191919] px-3 py-2 text-xs font-semibold text-[#d4d4d4] hover:border-[#5dd62c]/60 hover:text-[#f8f8f8] transition"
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
                      onChangeNote={handleChangeNote}
                      onOpenVisual={setVisualExercise}
                      onOpenVisual={setVisualExercise}
                      onStartTimer={startTimerWithSeconds}
                      onDelete={handleDelete}
                    />
                  ))}
                </div>

                <form
                  onSubmit={handleAddExercise}
                  className="mt-6 rounded-3xl border border-[#2d2d2d] bg-[#191919] p-4 space-y-3"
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
          </>
        )}
      </main>

      {showSheetModal && currentSheetImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-4 backdrop-blur-sm">
          <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-[#333333] bg-[#202020] p-3 sm:p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#dcdcdc]">
                Foto Scheda · Zoom {Math.round(zoom * 100)}%
              </span>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => handleZoomStep(-0.5)}
                  disabled={zoom <= 1}
                  className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#f8f8f8] disabled:opacity-40 hover:border-[#5dd62c] transition"
                  aria-label="Riduci zoom"
                >
                  <ZoomOut className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={resetViewerTransform}
                  className="rounded-lg border border-[#323232] bg-[#0f0f0f] px-2.5 py-1 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
                >
                  1x
                </button>
                <button
                  type="button"
                  onClick={() => handleZoomStep(0.5)}
                  disabled={zoom >= 4}
                  className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#f8f8f8] disabled:opacity-40 hover:border-[#5dd62c] transition"
                  aria-label="Aumenta zoom"
                >
                  <ZoomIn className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={handleRemoveSheetImage}
                  className="rounded-lg border border-rose-500/40 bg-rose-950/35 px-2.5 py-1 text-xs font-bold text-rose-200 hover:bg-rose-950/60 transition"
                >
                  Elimina foto
                </button>
                <button
                  type="button"
                  onClick={handleCloseSheetModal}
                  className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#b8b8b8] hover:text-[#f8f8f8]"
                  aria-label="Chiudi anteprima"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <div
              onWheel={handleWheelZoom}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              className={`relative flex min-h-[260px] flex-1 items-center justify-center overflow-hidden rounded-xl border border-[#2d2d2d] bg-[#0f0f0f] select-none touch-none ${
                zoom > 1 ? (isDragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-zoom-in'
              }`}
              onClick={() => {
                if (zoom === 1) setZoom(2);
              }}
            >
              <img
                src={currentSheetImage}
                alt="Scheda palestra"
                draggable={false}
                style={{
                  transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
                  transformOrigin: 'center center',
                }}
                className="max-h-[72vh] w-auto max-w-full rounded-lg object-contain transition-transform duration-75"
              />
            </div>
          </div>
        </div>
      )}

      <ImportAiModal
        open={showImportModal}
        onClose={() => setShowImportModal(false)}
        onImportPlan={handleImportPlan}
      />

      <InstallGuideModal open={showInstallModal} onClose={() => setShowInstallModal(false)} />

      <ExerciseVisualModal exercise={visualExercise} onClose={() => setVisualExercise(null)} />

      <ExerciseVisualModal exercise={visualExercise} onClose={() => setVisualExercise(null)} />

      <BottomNav
        activeSection={activeSection}
        onSelectSection={setActiveSection}
        timerRunning={running}
        timerRemaining={remaining}
      />
    </div>
  );
}

export default App;


