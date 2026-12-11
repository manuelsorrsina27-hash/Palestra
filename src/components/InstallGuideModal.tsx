import React from 'react';
import { X, Smartphone } from 'lucide-react';

interface InstallGuideModalProps {
  open: boolean;
  onClose: () => void;
}

export const InstallGuideModal: React.FC<InstallGuideModalProps> = ({ open, onClose }) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-2xl border border-slate-700 bg-slate-900 p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-lime-400" />
            <h2 className="text-base font-bold text-white">Installa App sul Telefono</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-slate-300">
          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
            <p className="font-bold text-lime-400 mb-1">iPhone / iPad (Safari)</p>
            <p>1. Apri il link Vercel in <strong>Safari</strong>.</p>
            <p>2. Tocca il tasto <strong>Condividi</strong> e poi <strong>Aggiungi alla schermata Home</strong>.</p>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950 p-3">
            <p className="font-bold text-cyan-400 mb-1">Android (Chrome)</p>
            <p>1. Apri il link Vercel in <strong>Chrome</strong>.</p>
            <p>2. Tocca i <strong>tre puntini in alto a destra</strong> e seleziona <strong>Installa app</strong> (o <strong>Aggiungi a schermata Home</strong>).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
