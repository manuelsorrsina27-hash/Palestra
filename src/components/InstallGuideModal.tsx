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
      <div className="w-full max-w-md rounded-2xl border border-[#333333] bg-[#202020] p-5 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Smartphone className="h-5 w-5 text-[#5dd62c]" />
            <h2 className="text-base font-bold text-[#f8f8f8]">Installa App sul Telefono</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-[#323232] bg-[#0f0f0f] p-1.5 text-[#b8b8b8] hover:text-[#f8f8f8]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3 text-xs sm:text-sm text-[#dcdcdc]">
          <div className="rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] p-3">
            <p className="font-bold text-[#5dd62c] mb-1">iPhone / iPad (Safari)</p>
            <p>1. Apri il link Vercel in <strong>Safari</strong>.</p>
            <p>2. Tocca il tasto <strong>Condividi</strong> e poi <strong>Aggiungi alla schermata Home</strong>.</p>
          </div>

          <div className="rounded-xl border border-[#2e2e2e] bg-[#0f0f0f] p-3">
            <p className="font-bold text-[#5dd62c] mb-1">Android (Chrome)</p>
            <p>1. Apri il link Vercel in <strong>Chrome</strong>.</p>
            <p>2. Tocca i <strong>tre puntini in alto a destra</strong> e seleziona <strong>Installa app</strong> (o <strong>Aggiungi a schermata Home</strong>).</p>
          </div>
        </div>
      </div>
    </div>
  );
};
