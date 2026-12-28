import { Pause, Play } from 'lucide-react';
import type { PlaybackStatus } from '../types/station';

export type NavSection = 'all' | 'international' | 'egypt' | 'favorites';

interface HeaderProps {
  activeNav: NavSection;
  onSelectNav: (nav: NavSection) => void;
  onPrimaryAction: () => void;
  playbackStatus: PlaybackStatus;
}

const NAV_ITEMS: { id: NavSection; label: string }[] = [
  { id: 'all', label: 'الرئيسية' },
  { id: 'international', label: 'دولية بالعربية' },
  { id: 'egypt', label: 'أخبار مصر' },
  { id: 'favorites', label: 'المفضلة' },
];

export function Header({
  activeNav,
  onSelectNav,
  onPrimaryAction,
  playbackStatus,
}: HeaderProps) {
  const isPlaying = playbackStatus === 'playing';

  return (
    <header className="sticky top-0 z-30 border-b border-[var(--border-hairline)] bg-[var(--surface-canvas)]/92 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onSelectNav('all')}
          className="font-display text-xl font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] rounded-sm"
        >
          صدى الأخبار
        </button>

        {/* Zone 2: 4 clean single-line navigation links */}
        <nav
          aria-label="التنقل الرئيسي"
          className="hidden md:flex items-center gap-6 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] rounded-sm ${
                  isActive
                    ? 'text-[var(--text-primary)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute inset-x-0 -bottom-[21px] h-[2px] bg-[var(--accent-live)]"
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onPrimaryAction}
            className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-live)] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#a33627] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[40px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-canvas)]"
          >
            {isPlaying ? (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>إيقاف البث</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>تشغيل البث</span>
              </>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
