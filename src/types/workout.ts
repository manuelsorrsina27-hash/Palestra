export type ExerciseKind = 'strength' | 'timed_hold' | 'cardio' | 'mobility';

export interface ExerciseItem {
  id: string;
  name: string;
  kind: ExerciseKind;
  sets?: number;
  reps?: string;
  durationSeconds?: number;
  restSeconds: number;
  weightKg?: number;
  lastWeightKg?: number;
  inclinePercent?: number;
  lastInclinePercent?: number;
  speedKmh?: number;
  lastSpeedKmh?: number;
  completedSets: boolean[];
  completed?: boolean;
  note?: string;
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
  days: WorkoutDay[];
}
