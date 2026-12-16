import type { ExerciseKind } from '../types/workout';

export interface ExerciseVisualData {
  matchedName: string;
  frames: string[];
  primaryMuscles: string[];
  instructions: string[];
}

interface RawDbExercise {
  name: string;
  primaryMuscles?: string[];
  instructions?: string[];
  images?: string[];
}

const DB_JSON_URL =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/dist/exercises.json';
const DB_IMG_BASE =
  'https://raw.githubusercontent.com/yuhonas/free-exercise-db/main/exercises/';

let cachedExercises: RawDbExercise[] | null = null;
let fetchPromise: Promise<RawDbExercise[]> | null = null;

const ITALIAN_TO_ENGLISH_MAP: Array<[RegExp, string]> = [
  [/chest\s*press/i, 'machine bench press'],
  [/panca\s*piana/i, 'barbell bench press - medium grip'],
  [/panca\s*inclinata/i, 'barbell incline bench press'],
  [/pec\s*deck|croci/i, 'butterfly'],
  [/lat\s*machine/i, 'wide-grip lat pulldown'],
  [/pulley|rematore/i, 'seated cable rows'],
  [/trazioni/i, 'pullups'],
  [/leg\s*press/i, 'leg press'],
  [/leg\s*extension/i, 'leg extensions'],
  [/leg\s*curl/i, 'seated leg curl'],
  [/squat/i, 'barbell squat'],
  [/affondi/i, 'dumbbell lunges'],
  [/shoulder\s*press|lento\s*avanti/i, 'dumbbell shoulder press'],
  [/alzate\s*laterali/i, 'side lateral raise'],
  [/alzate\s*frontali/i, 'front dumbbell raise'],
  [/curl\s*alternato|curl\s*manubri/i, 'alternate incline dumbbell curl'],
  [/curl\s*bilanc/i, 'barbell curl'],
  [/curl/i, 'dumbbell bicep curl'],
  [/push\s*down/i, 'triceps pushdown'],
  [/french\s*press|french\s*mono/i, 'lying triceps press'],
  [/plank/i, 'plank'],
  [/crunch|addominali/i, 'crunches'],
  [/tapis\s*roulant|camminata|corsa/i, 'running, treadmill'],
  [/cyclette|bike/i, 'air bike'],
];

const MUSCLE_IT: Record<string, string> = {
  chest: 'Pettorali',
  shoulders: 'Spalle',
  biceps: 'Bicipiti',
  triceps: 'Tricipiti',
  forearms: 'Avambracci',
  abdominals: 'Addome',
  quadriceps: 'Quadricipiti',
  hamstrings: 'Femorali',
  calves: 'Polpacci',
  glutes: 'Glutei',
  lats: 'Dorsali',
  'middle back': 'Centro Schiena',
  'lower back': 'Lombari',
  traps: 'Trapezio',
};

function translateQuery(italianName: string): string {
  const clean = italianName.trim();
  for (const [pattern, english] of ITALIAN_TO_ENGLISH_MAP) {
    if (pattern.test(clean)) return english;
  }
  return clean.toLowerCase();
}

async function loadExerciseDb(): Promise<RawDbExercise[]> {
  if (cachedExercises) return cachedExercises;
  if (!fetchPromise) {
    fetchPromise = fetch(DB_JSON_URL)
      .then((res) => (res.ok ? (res.json() as Promise<RawDbExercise[]>) : []))
      .then((data) => {
        cachedExercises = Array.isArray(data) ? data : [];
        return cachedExercises;
      })
      .catch(() => []);
  }
  return fetchPromise;
}

export async function resolveExerciseVisual(
  exerciseName: string,
  _kind: ExerciseKind
): Promise<ExerciseVisualData | null> {
  const db = await loadExerciseDb();
  if (!db.length) return null;

  const query = translateQuery(exerciseName);
  const tokens = query
    .replace(/[^a-z0-9\s-]/gi, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 2);

  let best: RawDbExercise | null = null;
  let bestScore = 0;

  for (const item of db) {
    if (!item.images || item.images.length === 0) continue;
    const candidate = item.name.toLowerCase();
    if (candidate === query) {
      best = item;
      break;
    }
    let score = 0;
    if (candidate.includes(query)) score += 10;
    for (const tok of tokens) {
      if (candidate.includes(tok)) score += 2;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (!best || !best.images?.length) return null;

  return {
    matchedName: best.name,
    frames: best.images.map((rel) => `${DB_IMG_BASE}${rel}`),
    primaryMuscles: (best.primaryMuscles ?? []).map(
      (m) => MUSCLE_IT[m.toLowerCase()] ?? m
    ),
    instructions: (best.instructions ?? []).slice(0, 3),
  };
}
