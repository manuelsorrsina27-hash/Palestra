import React from 'react';
import { Dumbbell, CalendarDays, Timer } from 'lucide-react';
import { formatSeconds } from '../utils/feedback';

export type AppSection = 'workout' | 'history' | 'timer';

interface BottomNavProps {
  activeSection: AppSection;
  onSelectSection: (section: AppSection) => void;
  timerRunning: boolean;
  timerRemaining: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({
  activeSection,
  onSelectSection,
  timerRunning,
  timerRemaining,
}) => {
  const items: Array<{
    id: AppSection;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: 'workout',
      label: 'Allenamento',
      icon: <Dumbbell className="h-5 w-5" />,
    },
    {
      id: 'history',
      label: 'Scheda',
      icon: <CalendarDays className="h-5 w-5" />,
    },
    {
      id: 'timer',
      label: 'Timer',
      icon: <Timer className="h-5 w-5" />,
    },
  ];

  return (
    <nav
      aria-label="Navigazione principale"
      className="fixed bottom-0 inset-x-0 z-40 border-t border-[#262626] bg-[#121212]/95 backdrop-blur-lg pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto grid max-w-4xl grid-cols-3 gap-1 px-3 py-2">
        {items.map((item) => {
          const isActive = activeSection === item.id;
          const showLiveBadge = item.id === 'timer' && timerRunning && !isActive;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectSection(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 rounded-2xl py-2 px-2 text-xs font-bold transition ${
                isActive
                  ? 'bg-[#5dd62c]/15 text-[#5dd62c]'
                  : 'text-[#8e8e8e] hover:text-[#f8f8f8]'
              }`}
            >
              <div className="relative">
                {item.icon}
                {showLiveBadge && (
                  <span className="absolute -right-2 -top-1.5 h-2.5 w-2.5 rounded-full bg-[#5dd62c] ring-2 ring-[#121212] animate-pulse" />
                )}
              </div>
              <span className="truncate">
                {showLiveBadge ? formatSeconds(timerRemaining) : item.label}
              </span>
              {isActive && (
                <span className="absolute bottom-0.5 h-1 w-6 rounded-full bg-[#5dd62c]" />
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
