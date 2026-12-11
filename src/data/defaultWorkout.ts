import type { WorkoutPlan } from '../types/workout';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_WORKOUT_PLAN: WorkoutPlan = {
  title: 'Scheda FitUP',
  goal: 'MASSA',
  instructor: 'GABRY',
  date: '09/12/26',
  days: [
    {
      id: 'giorno-1',
      label: 'Giorno 1',
      subtitle: 'OGNI ESERCIZIO LENTO E CONTROLLATO',
      exercises: [
        { id: uid(), name: 'Bike o altro', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: 'Chest press', kind: 'strength', sets: 4, reps: '10', restSeconds: 120, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Pec deck', kind: 'strength', sets: 3, reps: '12', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Curl alternato', kind: 'strength', sets: 3, reps: '12 per braccio', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Curl bilancere', kind: 'strength', sets: 3, reps: '15', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Plank sui gomiti', kind: 'timed_hold', sets: 3, durationSeconds: 40, restSeconds: 60, note: 'Obiettivo 40"', completedSets: [false, false, false] },
        { id: uid(), name: 'Crunch a terra', kind: 'strength', sets: 4, reps: '20', restSeconds: 60, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Camminata', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
      ],
    },
    {
      id: 'giorno-2',
      label: 'Giorno 2',
      subtitle: 'OGNI ESERCIZIO LENTO E CONTROLLATO',
      exercises: [
        { id: uid(), name: 'Bike o altro', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: 'Leg press orizz.', kind: 'strength', sets: 4, reps: '10', restSeconds: 120, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Leg extension', kind: 'strength', sets: 3, reps: '12', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Leg curl sitting', kind: 'strength', sets: 3, reps: '15', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Shoulder press', kind: 'strength', sets: 4, reps: '10', restSeconds: 120, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Alzate laterali', kind: 'strength', sets: 3, reps: '12', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Plank sulla braccia', kind: 'timed_hold', sets: 4, durationSeconds: 40, restSeconds: 60, note: 'Obiettivo 40"', completedSets: [false, false, false, false] },
        { id: uid(), name: 'Camminata', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
      ],
    },
    {
      id: 'giorno-3',
      label: 'Giorno 3',
      subtitle: 'OGNI ESERCIZIO LENTO E CONTROLLATO',
      exercises: [
        { id: uid(), name: 'Bike o altro', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: 'Lat machine al petto', kind: 'strength', sets: 4, reps: '12', restSeconds: 120, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Trazioni sdraiato', kind: 'strength', sets: 3, reps: 'max', restSeconds: 120, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Pulley', kind: 'strength', sets: 3, reps: '12', restSeconds: 120, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Push down', kind: 'strength', sets: 3, reps: '15', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'French mono 90°', kind: 'strength', sets: 3, reps: '12 x braccio', restSeconds: 60, weightKg: 0, completedSets: [false, false, false] },
        { id: uid(), name: 'Crunch a terra', kind: 'strength', sets: 4, reps: '20', restSeconds: 60, weightKg: 0, completedSets: [false, false, false, false] },
        { id: uid(), name: 'Camminata', kind: 'cardio', durationSeconds: 600, restSeconds: 60, completedSets: [], completed: false },
      ],
    },
    {
      id: 'fine-allenamento',
      label: 'Fine Allenamento',
      subtitle: 'DA FARE SEMPRE A FINE ALLENAMENTO',
      exercises: [
        { id: uid(), name: 'STRETCHING · Ginocchio al petto separato + unito', kind: 'mobility', restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: "MOBILITA' · Flex-ext colonna", kind: 'mobility', restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: 'STRETCHING · Autoallungamento', kind: 'mobility', restSeconds: 60, completedSets: [], completed: false },
        { id: uid(), name: 'STRETCHING · Flessione anca', kind: 'mobility', restSeconds: 60, completedSets: [], completed: false },
      ],
    },
  ],
};
