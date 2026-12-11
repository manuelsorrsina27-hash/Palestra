import type { ExerciseItem, ExerciseKind, WorkoutDay, WorkoutPlan } from '../types/workout';

const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;

export const AI_WORKOUT_PROMPT = `Analizza la scheda di allenamento allegata (immagine o PDF) e restituisci SOLO un oggetto JSON valido (senza testo prima o dopo, senza commenti) che rispetti esattamente questa struttura:

{
  "title": "Nome della scheda",
  "goal": "Obiettivo (es. MASSA, FORZA, TONIFICAZIONE)",
  "instructor": "Nome istruttore o Palestra",
  "date": "Data o periodo",
  "days": [
    {
      "id": "giorno-1",
      "label": "Giorno 1",
      "subtitle": "Nota generale del giorno se presente",
      "exercises": [
        {
          "name": "Nome esercizio",
          "kind": "strength",
          "sets": 4,
          "reps": "10",
          "durationSeconds": 60,
          "inclinePercent": 0,
          "speedKmh": 0,
          "restSeconds": 120,
          "note": "Eventuale nota tecnica"
        }
      ]
    }
  ]
}

Regole fondamentali per evitare errori JSON:
- NON usare MAI il simbolo " (virgolette doppie) dentro i testi dei campi (es. per i secondi scrivi "40s" o "40 sec", MAI "40"").
- "kind":
  - "strength": esercizi con serie, ripetizioni e/o carico in kg (imposta "sets" e "reps", ometti "durationSeconds").
  - "timed_hold": esercizi a tenuta/tempo come plank (imposta "sets" e "durationSeconds" in secondi).
  - "cardio": bike, cyclette, tapis roulant, camminata, vogatore (imposta "durationSeconds" in secondi, es. 600 per 10 minuti, ed eventualmente "inclinePercent" e "speedKmh" se indicati).
  - "mobility": stretching o mobilità (imposta "kind": "mobility").
- "restSeconds": usa i secondi di recupero indicati sulla scheda; se non specificato, usa 120 per esercizi pesanti/principali e 60 per complementari, addominali o cardio.
- Restituisci SOLO JSON valido.`;

function normalizeKind(raw: unknown, hasReps: boolean, hasDuration: boolean): ExerciseKind {
  if (raw === 'strength' || raw === 'timed_hold' || raw === 'cardio' || raw === 'mobility') {
    return raw;
  }
  if (hasDuration && !hasReps) return 'cardio';
  if (hasDuration && hasReps) return 'timed_hold';
  return 'strength';
}

function extractJsonString(input: string): string {
  const trimmed = input.trim();
  const fencedMatch = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fencedMatch && fencedMatch[1]) {
    return fencedMatch[1].trim();
  }
  const firstBrace = trimmed.indexOf('{');
  const lastBrace = trimmed.lastIndexOf('}');
  if (firstBrace !== -1 && lastBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

function repairBrokenQuotes(jsonStr: string): string {
  let result = '';
  let inString = false;

  for (let i = 0; i < jsonStr.length; i++) {
    const ch = jsonStr[i];
    const prev = i > 0 ? jsonStr[i - 1] : '';

    if (ch === '"' && prev !== '\\') {
      if (!inString) {
        inString = true;
        result += ch;
      } else {
        let j = i + 1;
        while (j < jsonStr.length && /\s/.test(jsonStr[j])) j++;
        const nextNonSpace = jsonStr[j];

        if (
          nextNonSpace === ':' ||
          nextNonSpace === ',' ||
          nextNonSpace === '}' ||
          nextNonSpace === ']' ||
          nextNonSpace === undefined
        ) {
          inString = false;
          result += ch;
        } else {
          result += '\\"';
        }
      }
    } else {
      result += ch;
    }
  }

  return result;
}

export function parseAiWorkoutPlan(rawText: string): { plan?: WorkoutPlan; error?: string } {
  if (!rawText.trim()) {
    return { error: "Incolla prima la risposta JSON generata dall'AI." };
  }

  const extracted = extractJsonString(rawText);
  let parsed: unknown;

  try {
    parsed = JSON.parse(extracted);
  } catch {
    try {
      parsed = JSON.parse(repairBrokenQuotes(extracted));
    } catch {
      return {
        error: "Il testo incollato non è un JSON valido. Assicurati di copiare tutto il blocco generato dall'AI.",
      };
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    return { error: 'Formato JSON non riconosciuto.' };
  }

  const obj = parsed as Record<string, unknown>;
  const rawDays = Array.isArray(obj.days) ? obj.days : [];
  if (rawDays.length === 0) {
    return { error: 'La scheda deve contenere almeno un giorno in "days".' };
  }

  const days: WorkoutDay[] = rawDays.map((d, dIdx) => {
    const dayObj = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>;
    const label =
      typeof dayObj.label === 'string' && dayObj.label.trim()
        ? dayObj.label.trim()
        : `Giorno ${dIdx + 1}`;
    const idBase = label
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const rawExercises = Array.isArray(dayObj.exercises) ? dayObj.exercises : [];
    const exercises: ExerciseItem[] = rawExercises
      .map((ex): ExerciseItem | null => {
        const exObj = (ex && typeof ex === 'object' ? ex : {}) as Record<string, unknown>;
        const name = typeof exObj.name === 'string' ? exObj.name.trim() : '';
        if (!name) return null;

        const sets =
          typeof exObj.sets === 'number' && Number.isFinite(exObj.sets) && exObj.sets > 0
            ? Math.min(20, Math.round(exObj.sets))
            : undefined;
        const reps =
          typeof exObj.reps === 'string' && exObj.reps.trim()
            ? exObj.reps.trim()
            : typeof exObj.reps === 'number'
            ? String(exObj.reps)
            : undefined;
        const durationSeconds =
          typeof exObj.durationSeconds === 'number' &&
          Number.isFinite(exObj.durationSeconds) &&
          exObj.durationSeconds > 0
            ? Math.round(exObj.durationSeconds)
            : undefined;

        const kind = normalizeKind(exObj.kind, Boolean(reps), Boolean(durationSeconds));
        const restSeconds =
          typeof exObj.restSeconds === 'number' && Number.isFinite(exObj.restSeconds) && exObj.restSeconds > 0
            ? Math.round(exObj.restSeconds)
            : 60;

        const hasSetTrack = kind === 'strength' || kind === 'timed_hold';
        const setCount = sets ?? (hasSetTrack ? 3 : 0);

        const item: ExerciseItem = {
          id: uid(),
          name,
          kind,
          restSeconds,
          weightKg: 0,
          completedSets: Array.from({ length: setCount }, () => false),
          completed: false,
        };

        if (hasSetTrack) item.sets = setCount;
        if (kind === 'strength') item.reps = reps ?? '10';
        else if (reps) item.reps = reps;

        if (kind === 'cardio') {
          item.durationSeconds = durationSeconds ?? 600;
          item.inclinePercent =
            typeof exObj.inclinePercent === 'number' && Number.isFinite(exObj.inclinePercent)
              ? Math.max(0, exObj.inclinePercent)
              : 0;
          item.speedKmh =
            typeof exObj.speedKmh === 'number' && Number.isFinite(exObj.speedKmh)
              ? Math.max(0, exObj.speedKmh)
              : 0;
        } else if (kind === 'timed_hold') {
          item.durationSeconds = durationSeconds ?? 40;
        } else if (durationSeconds) {
          item.durationSeconds = durationSeconds;
        }

        if (typeof exObj.note === 'string' && exObj.note.trim()) {
          item.note = exObj.note.trim();
        }

        return item;
      })
      .filter((item): item is ExerciseItem => item !== null);

    return {
      id: `${idBase || 'giorno'}-${dIdx + 1}-${uid().slice(0, 4)}`,
      label,
      subtitle:
        typeof dayObj.subtitle === 'string' && dayObj.subtitle.trim()
          ? dayObj.subtitle.trim()
          : undefined,
      exercises,
    };
  });

  const hasAnyExercise = days.some((d) => d.exercises.length > 0);
  if (!hasAnyExercise) {
    return { error: "Non ho trovato esercizi validi all'interno dei giorni." };
  }

  const nowDate = new Date().toLocaleDateString('it-IT', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
  });

  const plan: WorkoutPlan = {
    title: typeof obj.title === 'string' && obj.title.trim() ? obj.title.trim() : 'Nuova Scheda',
    goal: typeof obj.goal === 'string' && obj.goal.trim() ? obj.goal.trim().toUpperCase() : 'ALLENAMENTO',
    instructor:
      typeof obj.instructor === 'string' && obj.instructor.trim()
        ? obj.instructor.trim().toUpperCase()
        : 'PALESTRA',
    date: typeof obj.date === 'string' && obj.date.trim() ? obj.date.trim() : nowDate,
    days,
  };

  return { plan };
}
