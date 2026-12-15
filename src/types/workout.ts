export type ExerciseKind = 'strength' | 'timed_hold' | 'cardio' | 'mobility';

export interface ExerciseHistoryEntry {
  date: string;
  weightKg?: number;
  inclinePercent?: number;
  speedKmh?: number;
}

export interface ExerciseItem {
  id: string;
  name: string;
  kind: ExerciseKind;
  sets?: number;
  reps?: string;
  durationSeconds?: number;
  inclinePercent?: number;
  speedKmh?: number;
  restSeconds: number;
  note?: string;
  weightKg?: number;
  lastWeightKg?: number;
  lastInclinePercent?: number;
  lastSpeedKmh?: number;
  history?: ExerciseHistoryEntry[];
  completedSets: boolean[];
  completed?: boolean;
}

export interface WorkoutDay {
  id: string;
  label: string;
  subtitle?: string;
  exercises: ExerciseItem[];
}

export interface WorkoutPlan {
  title: string;
  goal: string;
  instructor: string;
  date: string;
  sheetImage?: string;
  workoutDates?: string[];
  days: WorkoutDay[];
}
