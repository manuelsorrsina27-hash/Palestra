import React, { useState } from 'react';
import { X, Upload, FileText, Sparkles, Check, AlertCircle, Loader2, ClipboardPaste } from 'lucide-react';
import type { WorkoutPlan } from '../types/workout';
import { AI_WORKOUT_PROMPT, parseAiWorkoutPlan } from '../utils/aiImport';

interface ImportAiModalProps {
  open: boolean;
  onClose: () => void;
  onImportPlan: (plan: WorkoutPlan) => void;
}

const MAX_RAW_FILE_BYTES = 5 * 1024 * 1024; // 5 MB

function readFileAsBase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Lettura file non riuscita.'));
        return;
      }
      const commaIdx = reader.result.indexOf(',');
      resolve(commaIdx >= 0 ? reader.result.slice(commaIdx + 1) : reader.result);
    };
    reader.onerror = () => reject(new Error('Errore durante la lettura del file.'));
    reader.readAsDataURL(file);
  });
}

async function prepareImageForUpload(file: File, maxDim = 1600, quality = 0.82): Promise<{
  mimeType: string;
  base64Data: string;
}> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Lettura immagine non riuscita.'));
    };
    reader.onerror = () => reject(new Error('Errore lettura immagine.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Immagine non valida.'));
    image.src = dataUrl;
  });

  const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    const base64Data = await readFileAsBase64(file);
    return { mimeType: file.type || 'image/jpeg', base64Data };
  }

  ctx.drawImage(img, 0, 0, w, h);
  const compressedUrl = canvas.toDataURL('image/jpeg', quality);
  const commaIdx = compressedUrl.indexOf(',');
  return {
    mimeType: 'image/jpeg',
    base64Data: commaIdx >= 0 ? compressedUrl.slice(commaIdx + 1) : compressedUrl,
  };
}

export const ImportAiModal: React.FC<ImportAiModalProps> = ({
  open,
  onClose,
  onImportPlan,
}) => {
  const [mode, setMode] = useState<'file' | 'manual'>('file');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [accessCode, setAccessCode] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [rawJson, setRawJson] = useState<string>('');
  const [copiedPrompt, setCopiedPrompt] = useState<boolean>(false);

  if (!open) return null;

  const handleFilePick = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0] ?? null;
    e.target.value = '';
    setError(null);

    if (!file) return;
    if (file.size > MAX_RAW_FILE_BYTES) {
      setError('Il file supera i 5 MB. Scegli una foto o un PDF più leggero.');
      return;
    }
    setSelectedFile(file);
  };

  const handleExtractWithApi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setError('Seleziona prima una foto o un PDF della scheda.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const payload = selectedFile.type.startsWith('image/')
        ? await prepareImageForUpload(selectedFile)
        : {
            mimeType: selectedFile.type || 'application/pdf',
            base64Data: await readFileAsBase64(selectedFile),
          };

      const res = await fetch('/api/parse-workout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mimeType: payload.mimeType,
          base64Data: payload.base64Data,
          accessCode: accessCode.trim() || undefined,
        }),
      });

      const textResponse = await res.text();
      let parsedBody: unknown;
      try {
        parsedBody = JSON.parse(textResponse);
      } catch {
        setError('Risposta non valida dal server.');
        setLoading(false);
        return;
      }

      if (!res.ok) {
        const errObj = parsedBody as { error?: string };
        setError(errObj?.error || `Errore durante l'analisi (${res.status}).`);
        setLoading(false);
        return;
      }

      const result = parseAiWorkoutPlan(JSON.stringify(parsedBody));
      if (result.error || !result.plan) {
        setError(result.error || 'Impossibile leggere la scheda generata.');
        setLoading(false);
        return;
      }

      onImportPlan(result.plan);
      setSelectedFile(null);
      setRawJson('');
      setError(null);
      setLoading(false);
      onClose();
    } catch {
      setError('Errore di connessione durante il caricamento. Riprova.');
      setLoading(false);
    }
  };

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_WORKOUT_PROMPT);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 2000);
    } catch {
      setError('Impossibile copiare automaticamente il prompt.');
    }
  };

  const handleManualImport = () => {
    const res = parseAiWorkoutPlan(rawJson);
    if (res.error || !res.plan) {
      setError(res.error || 'JSON non valido.');
      return;
    }
    onImportPlan(res.plan);
    setRawJson('');
    setError(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-4 backdrop-blur-sm">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-[#323232] bg-[#202020] text-[#f8f8f8] shadow-2xl">
        <div className="flex items-center justify-between border-b border-[#2d2d2d] px-4 py-3.5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#5dd62c]" />
            <h2 className="text-base font-extrabold">Importa Scheda</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#303030] bg-[#0f0f0f] p-1.5 text-[#b5b5b5] hover:text-[#f8f8f8]"
            aria-label="Chiudi"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex gap-2 border-b border-[#2a2a2a] bg-[#181818] px-4 py-2">
          <button
            type="button"
            onClick={() => {
              setMode('file');
              setError(null);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              mode === 'file'
                ? 'bg-[#5dd62c] text-[#0f0f0f]'
                : 'border border-[#2e2e2e] bg-[#202020] text-[#cccccc] hover:border-[#5dd62c]/50'
            }`}
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Carica Foto o PDF</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setMode('manual');
              setError(null);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
              mode === 'manual'
                ? 'bg-[#5dd62c] text-[#0f0f0f]'
                : 'border border-[#2e2e2e] bg-[#202020] text-[#cccccc] hover:border-[#5dd62c]/50'
            }`}
          >
            <ClipboardPaste className="h-3.5 w-3.5" />
            <span>Incolla JSON</span>
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {error && (
            <div className="flex items-start gap-2 rounded-xl border border-rose-500/40 bg-rose-950/40 p-3 text-xs text-rose-200">
              <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {mode === 'file' ? (
            <form onSubmit={handleExtractWithApi} className="space-y-4">
              <p className="text-xs sm:text-sm text-[#bdbdbd]">
                Seleziona una foto chiara o il PDF della scheda: l&apos;app estrae giorni, esercizi, serie, ripetizioni e recuperi in automatico.
              </p>

              <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[#363636] bg-[#0f0f0f] px-4 py-8 text-center hover:border-[#5dd62c] transition">
                <FileText className="h-8 w-8 text-[#5dd62c]" />
                <span className="text-sm font-bold text-[#f8f8f8]">
                  {selectedFile ? selectedFile.name : 'Tocca per scegliere Foto o PDF'}
                </span>
                <span className="text-[11px] text-[#8f8f8f]">
                  JPG, PNG, WEBP o PDF (max 5 MB)
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={handleFilePick}
                  className="hidden"
                />
              </label>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-[#9c9c9c] mb-1">
                  Codice accesso (se impostato)
                </label>
                <input
                  type="password"
                  value={accessCode}
                  onChange={(e) => setAccessCode(e.target.value)}
                  placeholder="Opzionale"
                  className="w-full rounded-xl border border-[#323232] bg-[#0f0f0f] px-3 py-2 text-sm text-[#f8f8f8] placeholder:text-[#666666] focus:border-[#5dd62c] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading || !selectedFile}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5dd62c] py-3 text-sm font-extrabold text-[#0f0f0f] disabled:opacity-45 hover:brightness-105 transition"
              >
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Analisi scheda in corso...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4 stroke-[2.5]" />
                    <span>Estrai e Importa Scheda</span>
                  </>
                )}
              </button>
            </form>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold uppercase tracking-wider text-[#dcdcdc]">
                  Prompt di riserva
                </span>
                <button
                  type="button"
                  onClick={handleCopyPrompt}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-[#337418] bg-[#337418]/35 px-3 py-1.5 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
                >
                  {copiedPrompt ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#5dd62c]" />
                      <span>Copiato</span>
                    </>
                  ) : (
                    <span>Copia Prompt</span>
                  )}
                </button>
              </div>

              <textarea
                rows={7}
                value={rawJson}
                onChange={(e) => setRawJson(e.target.value)}
                placeholder='Incolla qui la risposta JSON generata da Gemini o ChatGPT...'
                className="w-full rounded-xl border border-[#323232] bg-[#0f0f0f] p-3 font-mono text-xs text-[#f8f8f8] placeholder:text-[#666666] focus:border-[#5dd62c] focus:outline-none"
              />

              <button
                type="button"
                onClick={handleManualImport}
                className="w-full rounded-xl bg-[#5dd62c] py-2.5 text-sm font-extrabold text-[#0f0f0f] hover:brightness-105 transition"
              >
                Importa JSON
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
