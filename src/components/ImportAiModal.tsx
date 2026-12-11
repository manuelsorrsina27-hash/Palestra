import React, { useState } from 'react';
import { X, Copy, Check, ExternalLink, Sparkles } from 'lucide-react';
import { AI_WORKOUT_PROMPT, parseAiWorkoutPlan } from '../utils/aiImport';
import type { WorkoutPlan } from '../types/workout';

interface ImportAiModalProps {
  open: boolean;
  onClose: () => void;
  onImportPlan: (plan: WorkoutPlan) => void;
}

export const ImportAiModal: React.FC<ImportAiModalProps> = ({ open, onClose, onImportPlan }) => {
  const [copied, setCopied] = useState(false);
  const [jsonInput, setJsonInput] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleCopyPrompt = async () => {
    try {
      await navigator.clipboard.writeText(AI_WORKOUT_PROMPT);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setErrorMsg('Copia automatica bloccata dal browser: seleziona e copia il prompt manualmente.');
    }
  };

  const handleConfirmImport = (e: React.FormEvent) => {
    e.preventDefault();
    const result = parseAiWorkoutPlan(jsonInput);
    if (result.error || !result.plan) {
      setErrorMsg(result.error ?? 'Impossibile importare la scheda.');
      return;
    }
    setErrorMsg(null);
    setJsonInput('');
    onImportPlan(result.plan);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-sm">
      <div className="max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#333333] bg-[#202020] p-5 space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#5dd62c]" />
            <h2 className="text-base sm:text-lg font-bold text-[#f8f8f8]">Importa Scheda da AI</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#b8b8b8] hover:text-[#f8f8f8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] p-3.5 space-y-2.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#5dd62c]">
              1. Copia il prompt e allega foto o PDF sull&apos;AI
            </span>
            <div className="flex items-center gap-1.5">
              <a
                href="https://gemini.google.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#323232] bg-[#202020] px-2.5 py-1 text-xs font-semibold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              >
                <span>Gemini</span>
                <ExternalLink className="h-3 w-3 text-[#5dd62c]" />
              </a>
              <a
                href="https://chatgpt.com"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 rounded-lg border border-[#323232] bg-[#202020] px-2.5 py-1 text-xs font-semibold text-[#f8f8f8] hover:border-[#5dd62c] transition"
              >
                <span>ChatGPT</span>
                <ExternalLink className="h-3 w-3 text-[#5dd62c]" />
              </a>
            </div>
          </div>

          <pre className="max-h-36 overflow-auto rounded-lg border border-[#262626] bg-[#161616] p-2.5 text-[11px] text-[#c9c9c9] whitespace-pre-wrap font-mono">
            {AI_WORKOUT_PROMPT}
          </pre>

          <button
            type="button"
            onClick={handleCopyPrompt}
            className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#337418] bg-[#337418]/35 py-2 text-xs font-bold text-[#f8f8f8] hover:border-[#5dd62c] transition"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-[#5dd62c]" />
                <span>Prompt copiato negli appunti</span>
              </>
            ) : (
              <>
                <Copy className="h-4 w-4 text-[#5dd62c]" />
                <span>Copia Prompt</span>
              </>
            )}
          </button>
        </div>

        <form onSubmit={handleConfirmImport} className="space-y-3">
          <label className="block text-xs font-bold uppercase tracking-wider text-[#dcdcdc]">
            2. Incolla qui la risposta JSON generata dall&apos;AI
          </label>
          <textarea
            rows={6}
            value={jsonInput}
            onChange={(e) => {
              setJsonInput(e.target.value);
              if (errorMsg) setErrorMsg(null);
            }}
            placeholder='{ "title": "Scheda Nuova", "days": [ ... ] }'
            className="w-full rounded-xl border border-[#323232] bg-[#0f0f0f] p-3 font-mono text-xs text-[#f8f8f8] placeholder:text-[#6e6e6e] focus:border-[#5dd62c] focus:outline-none"
          />

          {errorMsg && (
            <p className="rounded-xl border border-rose-500/40 bg-rose-950/40 px-3 py-2 text-xs font-medium text-rose-200">
              {errorMsg}
            </p>
          )}

          <button
            type="submit"
            className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#5dd62c] py-2.5 text-sm font-extrabold text-[#0f0f0f] hover:brightness-105 active:scale-[0.99] transition"
          >
            <Sparkles className="h-4 w-4 stroke-[2.5]" />
            <span>Crea Scheda Interattiva</span>
          </button>
        </form>
      </div>
    </div>
  );
};
