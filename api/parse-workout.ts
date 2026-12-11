import type { IncomingMessage, ServerResponse } from 'node:http';

interface ParseRequestBody {
  mimeType?: string;
  base64Data?: string;
  accessCode?: string;
}

const WORKOUT_RESPONSE_SCHEMA = {
  type: 'OBJECT',
  required: ['title', 'goal', 'instructor', 'date', 'days'],
  properties: {
    title: { type: 'STRING' },
    goal: { type: 'STRING' },
    instructor: { type: 'STRING' },
    date: { type: 'STRING' },
    days: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        required: ['id', 'label', 'exercises'],
        properties: {
          id: { type: 'STRING' },
          label: { type: 'STRING' },
          subtitle: { type: 'STRING' },
          exercises: {
            type: 'ARRAY',
            items: {
              type: 'OBJECT',
              required: ['name', 'kind', 'restSeconds'],
              properties: {
                name: { type: 'STRING' },
                kind: {
                  type: 'STRING',
                  enum: ['strength', 'timed_hold', 'cardio', 'mobility'],
                },
                sets: { type: 'INTEGER' },
                reps: { type: 'STRING' },
                durationSeconds: { type: 'INTEGER' },
                inclinePercent: { type: 'NUMBER' },
                speedKmh: { type: 'NUMBER' },
                restSeconds: { type: 'INTEGER' },
                note: { type: 'STRING' },
              },
            },
          },
        },
      },
    },
  },
};

const SYSTEM_INSTRUCTION = `Estrai la scheda di allenamento dall'immagine o dal PDF allegato in modo fedele e completo.
Regole:
- "strength": esercizi con serie, ripetizioni e/o carico in kg (imposta "sets" e "reps").
- "timed_hold": esercizi a tenuta/tempo come plank (imposta "sets" e "durationSeconds" in secondi).
- "cardio": bike, cyclette, tapis roulant, camminata, vogatore (imposta "durationSeconds" in secondi, es. 600 per 10 min, ed eventualmente "inclinePercent" e "speedKmh" se indicati).
- "mobility": stretching o mobilità.
- "restSeconds": usa i secondi di recupero indicati sulla scheda; se mancanti, usa 120 per esercizi pesanti/principali e 60 per complementari, addominali o cardio.
- Non usare virgolette doppie (") non escapate dentro i testi: per i secondi scrivi "40s" o "40 sec".`;

async function readJsonBody(req: IncomingMessage): Promise<ParseRequestBody | null> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  if (!raw) return null;
  return JSON.parse(raw) as ParseRequestBody;
}

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

export default async function handler(req: IncomingMessage, res: ServerResponse) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Metodo non consentito.' }));
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.statusCode = 500;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Variabile GEMINI_API_KEY non configurata su Vercel.',
      })
    );
    return;
  }

  let body: ParseRequestBody | null;
  try {
    body = await readJsonBody(req);
  } catch {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Corpo della richiesta non valido.' }));
    return;
  }

  const requiredCode = process.env.WORKOUT_ACCESS_CODE?.trim();
  if (requiredCode && (body?.accessCode ?? '').trim() !== requiredCode) {
    res.statusCode = 401;
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ error: 'Codice di accesso non valido.' }));
    return;
  }

  const mimeType = (body?.mimeType ?? '').trim();
  const base64Data = (body?.base64Data ?? '').trim();

  const allowedTypes = new Set([
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ]);

  if (!allowedTypes.has(mimeType) || !base64Data) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Allega un file valido (JPG, PNG, WEBP o PDF).',
      })
    );
    return;
  }

  if (base64Data.length > 8_500_000) {
    res.statusCode = 413;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'File troppo grande: riduci la risoluzione o usa un PDF più leggero.',
      })
    );
    return;
  }

  const model = process.env.GEMINI_MODEL?.trim() || 'gemini-3.5-flash-lite';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  const payload = JSON.stringify({
    systemInstruction: {
      parts: [{ text: SYSTEM_INSTRUCTION }],
    },
    contents: [
      {
        role: 'user',
        parts: [
          {
            inlineData: {
              mimeType,
              data: base64Data,
            },
          },
          {
            text: 'Converti questa scheda di allenamento nel formato JSON richiesto.',
          },
        ],
      },
    ],
    generationConfig: {
      responseMimeType: 'application/json',
      responseSchema: WORKOUT_RESPONSE_SCHEMA,
    },
  });

  const retryDelays = [1000, 2500];

  try {
    let geminiRes: Response | null = null;
    let data: {
      error?: { message?: string };
      candidates?: Array<{
        content?: {
          parts?: Array<{ text?: string }>;
        };
      }>;
    } = {};

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      geminiRes = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: payload,
      });

      data = (await geminiRes.json()) as typeof data;

      const isTransient = geminiRes.status === 503 || geminiRes.status === 429;
      if (!isTransient || attempt === retryDelays.length) {
        break;
      }

      await sleep(retryDelays[attempt]);
    }

    if (!geminiRes || !geminiRes.ok) {
      res.statusCode = geminiRes?.status || 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(
        JSON.stringify({
          error: data.error?.message || 'Errore durante la chiamata a Gemini API.',
        })
      );
      return;
    }

    const jsonText =
      data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim() ?? '';

    if (!jsonText) {
      res.statusCode = 502;
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify({ error: 'Gemini non ha restituito alcun contenuto.' }));
      return;
    }

    res.statusCode = 200;
    res.setHeader('Content-Type', 'application/json');
    res.end(jsonText);
  } catch {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json');
    res.end(
      JSON.stringify({
        error: 'Errore di rete verso Gemini API. Riprova tra qualche secondo.',
      })
    );
  }
}
