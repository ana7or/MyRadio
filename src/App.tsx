import { useEffect, useMemo, useRef, useState } from 'react';
import { Moon, Search, Sun, X } from 'lucide-react';
import { CATEGORY_META, CURATED_STATIONS } from './data/stations';
import { useRadioPlayer } from './hooks/useRadioPlayer';
import type { Station } from './types/station';
import { Header, type NavSection } from './components/Header';
import { NowPlayingHero } from './components/NowPlayingHero';
import { StationCard } from './components/StationCard';
import { PlayerDock } from './components/PlayerDock';
import { DiscoverPanel } from './components/DiscoverPanel';

type TabKey = 'all' | 'international' | 'egypt' | 'arabic' | 'business_regional' | 'favorites' | 'discover';

const STORAGE_FAVORITES_KEY = 'sada_radio_favorites';
const STORAGE_CUSTOM_KEY = 'sada_radio_custom_stations';
const STORAGE_THEME_KEY = 'sada_radio_theme';

const QUICK_TUNE_IDS = ['rt-arabic', 'trt-arabi', 'monte-carlo', 'bbc-arabic', 'alqahera-news', 'extra-news'];

const DEFAULT_FAVORITES = ['rt-arabic', 'trt-arabi', 'monte-carlo', 'bbc-arabic', 'aljazeera-audio', 'alqahera-news', 'extra-news'];

const FILTER_TABS: { id: TabKey; label: string }[] = [
  { id: 'all', label: 'جميع المحطات' },
  { id: 'international', label: 'دولية بالعربية' },
  { id: 'egypt', label: 'أخبار مصر' },
  { id: 'arabic', label: 'عربية وإخبارية' },
  { id: 'business_regional', label: 'اقتصاد ووطنية' },
  { id: 'favorites', label: 'المفضلة' },
  { id: 'discover', label: 'استكشاف المزيد' },
];

export default function App() {
  const directoryRef = useRef<HTMLElement | null>(null);

  const [activeTab, setActiveTab] = useState<TabKey>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isDark, setIsDark] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_THEME_KEY);
      if (saved) return saved === 'dark';
    } catch {
      // ignore
    }
    return true;
  });

  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_FAVORITES_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as string[];
        if (Array.isArray(parsed)) return new Set(parsed);
      }
    } catch {
      // ignore
    }
    return new Set(DEFAULT_FAVORITES);
  });

  const [customStations, setCustomStations] = useState<Station[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_CUSTOM_KEY);
      if (raw) {
        const parsed = JSON.parse(raw) as Station[];
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const allStations = useMemo(
    () => [...CURATED_STATIONS, ...customStations],
    [customStations],
  );

  const player = useRadioPlayer({
    stations: allStations,
    initialStation: CURATED_STATIONS[2], // Monte Carlo Doualiya — pure fast MP3 radio default
  });

  // Sync light/dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (isDark) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem(STORAGE_THEME_KEY, isDark ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [isDark]);

  // Persist favorites
  const toggleFavorite = (stationId: string) => {
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      if (next.has(stationId)) {
        next.delete(stationId);
      } else {
        next.add(stationId);
      }
      try {
        localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const handleAddCustomStation = (station: Station) => {
    setCustomStations((prev) => {
      const next = [station, ...prev];
      try {
        localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
    setFavoriteIds((prev) => {
      const next = new Set(prev);
      next.add(station.id);
      try {
        localStorage.setItem(STORAGE_FAVORITES_KEY, JSON.stringify([...next]));
      } catch {
        // ignore
      }
      return next;
    });
    player.playStation(station, false);
  };

  const handleRemoveCustomStation = (stationId: string) => {
    setCustomStations((prev) => {
      const next = prev.filter((s) => s.id !== stationId);
      try {
        localStorage.setItem(STORAGE_CUSTOM_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const quickStations = useMemo(
    () =>
      QUICK_TUNE_IDS.map((id) => CURATED_STATIONS.find((s) => s.id === id)).filter(
        (s): s is Station => Boolean(s),
      ),
    [],
  );

  const handlePlayStation = (station: Station) => {
    player.playStation(station, station.format === 'youtube');
    if (station.format === 'youtube') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const filteredStations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allStations.filter((s) => {
      if (activeTab === 'international' && s.category !== 'international') return false;
      if (activeTab === 'egypt' && s.category !== 'egypt') return false;
      if (activeTab === 'arabic' && s.category !== 'arabic') return false;
      if (activeTab === 'business_regional' && s.category !== 'business_regional') return false;
      if (activeTab === 'favorites' && !favoriteIds.has(s.id)) return false;

      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.shortName.toLowerCase().includes(q) ||
        s.englishName.toLowerCase().includes(q) ||
        s.country.toLowerCase().includes(q) ||
        s.description.toLowerCase().includes(q)
      );
    });
  }, [activeTab, allStations, favoriteIds, searchQuery]);

  const handleHeaderNav = (nav: NavSection) => {
    setActiveTab(nav);
    if (nav === 'all') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      directoryRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const headerActiveNav: NavSection =
    activeTab === 'international' || activeTab === 'egypt' || activeTab === 'favorites'
      ? activeTab
      : 'all';

  const currentMeta = CATEGORY_META[activeTab];

  return (
    <div className="min-h-screen bg-[var(--surface-canvas)] text-[var(--text-primary)] pb-24">
      {/* Persistent hidden audio element for MP3/AAC Icecast streams */}
      <audio ref={player.audioRef} preload="none" className="hidden" />

      <Header
        activeNav={headerActiveNav}
        onSelectNav={handleHeaderNav}
        onPrimaryAction={player.togglePlayPause}
        playbackStatus={player.status}
      />

      <main>
        <NowPlayingHero
          station={player.currentStation}
          quickStations={quickStations}
          status={player.status}
          errorMessage={player.errorMessage}
          elapsedSeconds={player.elapsedSeconds}
          isFavorite={favoriteIds.has(player.currentStation.id)}
          showVideo={player.showVideo}
          videoRef={player.videoRef}
          onTogglePlay={player.togglePlayPause}
          onRetry={player.retryPlayback}
          onToggleFavorite={toggleFavorite}
          onToggleVideo={player.toggleVideoMode}
          onSelectStation={handlePlayStation}
        />

        {/* Directory Section */}
        <section
          ref={directoryRef}
          id="directory"
          className="mx-auto max-w-[1200px] scroll-mt-20 px-4 pt-6 pb-12 sm:px-6 lg:px-8"
        >
          {/* Utility Bar: Segmented Category Tabs + Search + Theme Toggle */}
          <div className="flex flex-col gap-4 border-t border-[var(--border-hairline)] pt-8 lg:flex-row lg:items-center lg:justify-between">
            <div
              role="tablist"
              aria-label="أقسام المحطات"
              className="flex items-center gap-1 overflow-x-auto pb-1 lg:pb-0"
            >
              {FILTER_TABS.map((tab) => {
                const isActive = activeTab === tab.id;
                const count =
                  tab.id === 'all'
                    ? allStations.length
                    : tab.id === 'egypt'
                      ? allStations.filter((s) => s.category === 'egypt').length
                      : tab.id === 'favorites'
                        ? allStations.filter((s) => favoriteIds.has(s.id)).length
                        : null;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs sm:text-[13px] font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[38px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                      isActive
                        ? 'bg-[var(--surface-panel)] text-[var(--text-primary)] border border-[var(--border-hairline)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--text-primary)] border border-transparent'
                    }`}
                  >
                    <span>{tab.label}</span>
                    {count !== null && (
                      <span className="font-mono text-[11px] tabular-nums text-[var(--text-muted)]">
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {activeTab !== 'discover' && (
                <div className="relative flex-1 sm:w-64 sm:flex-initial">
                  <Search
                    className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="ابحث باسم القناة أو الدولة..."
                    className="h-10 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] pr-9 pl-8 text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-live)] focus:outline-none"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      aria-label="مسح البحث"
                      className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </div>
              )}

              <button
                type="button"
                onClick={() => setIsDark((prev) => !prev)}
                aria-label={isDark ? 'التبديل إلى الوضع الفاتح' : 'التبديل إلى الوضع الداكن'}
                title={isDark ? 'الوضع الفاتح' : 'الوضع الداكن'}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
              >
                {isDark ? (
                  <Sun className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Moon className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          {/* Section Heading */}
          <div className="mt-7 mb-6 flex flex-col gap-1">
            <h2 className="font-display text-2xl font-bold text-[var(--text-primary)]">
              {currentMeta.heading}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] max-w-2xl">
              {currentMeta.summary}
            </p>
          </div>

          {/* Content Grid or Discover Panel */}
          {activeTab === 'discover' ? (
            <DiscoverPanel
              currentStationId={player.currentStation.id}
              playbackStatus={player.status}
              favoriteIds={favoriteIds}
              customStations={customStations}
              onPlayStation={handlePlayStation}
              onToggleFavorite={toggleFavorite}
              onAddCustomStation={handleAddCustomStation}
              onRemoveCustomStation={handleRemoveCustomStation}
            />
          ) : filteredStations.length === 0 ? (
            <div className="rounded-xl border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-6 py-14 text-center">
              <p className="font-display text-base font-bold text-[var(--text-primary)]">
                {activeTab === 'favorites'
                  ? 'لا توجد محطات في المفضلة بعد'
                  : 'لم نجد محطة مطابقة لبحثك'}
              </p>
              <p className="mt-2 text-sm text-[var(--text-secondary)]">
                {activeTab === 'favorites'
                  ? 'اضغط على أيقونة القلب بجانب أي قناة لإضافتها هنا والوصول إليها بسرعة.'
                  : 'جرّب كلمة بحث أخرى أو استكشف المزيد من الإذاعات في الدليل العالمي.'}
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setActiveTab(activeTab === 'favorites' ? 'all' : 'discover');
                }}
                className="mt-5 inline-flex items-center rounded-md bg-[var(--surface-subtle)] px-4 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)] transition-colors cursor-pointer"
              >
                {activeTab === 'favorites' ? 'تصفح جميع المحطات' : 'استكشاف الدليل العالمي'}
              </button>
            </div>
          ) : activeTab === 'all' && !searchQuery.trim() ? (
            /* Editorial grouped view when browsing all stations */
            <div className="space-y-12">
              {(['international', 'egypt', 'arabic', 'business_regional'] as const).map((groupKey) => {
                const groupStations = allStations.filter((s) => s.category === groupKey);
                if (groupStations.length === 0) return null;
                return (
                  <div key={groupKey}>
                    <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
                      <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                        {CATEGORY_META[groupKey].label}
                      </h3>
                      <span className="text-xs text-[var(--text-muted)] tabular-nums">
                        {groupStations.length} محطات
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                      {groupStations.map((station) => (
                        <StationCard
                          key={station.id}
                          station={station}
                          isActive={station.id === player.currentStation.id}
                          playbackStatus={player.status}
                          isFavorite={favoriteIds.has(station.id)}
                          onPlay={handlePlayStation}
                          onToggleFavorite={toggleFavorite}
                        />
                      ))}
                    </div>
                  </div>
                );
              })}

              {customStations.length > 0 && (
                <div>
                  <div className="mb-4 flex items-baseline justify-between gap-4 border-b border-[var(--border-hairline)] pb-3">
                    <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                      محطات مضافة يدوياً
                    </h3>
                    <span className="text-xs text-[var(--text-muted)] tabular-nums">
                      {customStations.length} محطة
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {customStations.map((station) => (
                      <StationCard
                        key={station.id}
                        station={station}
                        isActive={station.id === player.currentStation.id}
                        playbackStatus={player.status}
                        isFavorite={favoriteIds.has(station.id)}
                        onPlay={handlePlayStation}
                        onToggleFavorite={toggleFavorite}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredStations.map((station) => (
                <StationCard
                  key={station.id}
                  station={station}
                  isActive={station.id === player.currentStation.id}
                  playbackStatus={player.status}
                  isFavorite={favoriteIds.has(station.id)}
                  onPlay={handlePlayStation}
                  onToggleFavorite={toggleFavorite}
                />
              ))}
            </div>
          )}
        </section>
      </main>

      <footer className="mx-auto max-w-[1200px] border-t border-[var(--border-hairline)] px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-col items-start justify-between gap-3 text-xs text-[var(--text-muted)] sm:flex-row sm:items-center">
          <p>
            صدى الأخبار — البث الصوتي والمرئي يُنقل مباشرة من الخوادم الرسمية للمحطات، وقد تختلف
            إتاحة بعض القنوات حسب المنطقة الجغرافية.
          </p>
          <p className="tabular-nums whitespace-nowrap shrink-0">
            {CURATED_STATIONS.length} محطة إخبارية مباشرة
          </p>
        </div>
      </footer>

      <PlayerDock
        station={player.currentStation}
        status={player.status}
        volume={player.volume}
        isMuted={player.isMuted}
        isFavorite={favoriteIds.has(player.currentStation.id)}
        showVideo={player.showVideo}
        elapsedSeconds={player.elapsedSeconds}
        sleepTimerMinutes={player.sleepTimerMinutes}
        sleepRemainingSeconds={player.sleepRemainingSeconds}
        onTogglePlay={player.togglePlayPause}
        onNext={() => player.stepStation(1)}
        onPrev={() => player.stepStation(-1)}
        onVolumeChange={player.setVolume}
        onToggleMute={player.toggleMute}
        onToggleFavorite={toggleFavorite}
        onToggleVideo={player.toggleVideoMode}
        onSetSleepTimer={player.setSleepTimer}
      />
    </div>
  );
}
