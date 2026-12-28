import { useState } from 'react';
import {
  Clock,
  ExternalLink,
  Heart,
  Loader2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
  Tv,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { PlaybackStatus, Station } from '../types/station';
import { EqualizerBars } from './EqualizerBars';

interface PlayerDockProps {
  station: Station;
  status: PlaybackStatus;
  volume: number;
  isMuted: boolean;
  isFavorite: boolean;
  showVideo: boolean;
  elapsedSeconds: number;
  sleepTimerMinutes: number | null;
  sleepRemainingSeconds: number | null;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  onToggleFavorite: (stationId: string) => void;
  onToggleVideo: () => void;
  onSetSleepTimer: (minutes: number | null) => void;
}

const SLEEP_OPTIONS = [15, 30, 60];

function formatClock(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function PlayerDock({
  station,
  status,
  volume,
  isMuted,
  isFavorite,
  showVideo,
  elapsedSeconds,
  sleepTimerMinutes,
  sleepRemainingSeconds,
  onTogglePlay,
  onNext,
  onPrev,
  onVolumeChange,
  onToggleMute,
  onToggleFavorite,
  onToggleVideo,
  onSetSleepTimer,
}: PlayerDockProps) {
  const [sleepMenuOpen, setSleepMenuOpen] = useState(false);
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const isYouTube = station.format === 'youtube';
  const effectiveVolume = isMuted ? 0 : volume;

  return (
    <div
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--border-hairline)] bg-[var(--surface-panel)]/95 backdrop-blur-md"
      role="region"
      aria-label="شريط التحكم بالبث المباشر"
    >
      <div className="mx-auto flex h-[68px] sm:h-[74px] max-w-[1200px] items-center justify-between gap-3 sm:gap-6 px-4 sm:px-6 lg:px-8">
        {/* Station Identity */}
        <div className="flex items-center gap-3 min-w-0 flex-1 sm:flex-initial sm:w-[270px]">
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md font-display text-xs font-bold text-white"
            style={{ backgroundColor: station.emblemTone }}
          >
            {station.monogram}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <p className="font-display text-sm font-bold text-[var(--text-primary)] truncate">
                {station.shortName}
              </p>
              {isPlaying && <EqualizerBars active className="h-3 shrink-0" />}
            </div>
            <p className="text-[11px] text-[var(--text-muted)] truncate font-mono tabular-nums">
              {isPlaying
                ? `مباشر · ${formatClock(elapsedSeconds)}`
                : isLoading
                  ? 'جارٍ الاتصال...'
                  : status === 'error'
                    ? 'تعذّر الاتصال'
                    : station.country}
            </p>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onPrev}
            aria-label="المحطة السابقة"
            className="hidden sm:flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
          >
            <SkipForward className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'إيقاف البث' : 'تشغيل البث'}
            className="flex h-11 w-11 items-center justify-center rounded-full bg-[var(--accent-live)] text-white hover:bg-[#a33627] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--surface-panel)]"
          >
            {isLoading ? (
              <Loader2 className="h-5 w-5 animate-spin" aria-hidden="true" />
            ) : isPlaying ? (
              <Pause className="h-5 w-5 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-5 w-5 fill-current -mr-0.5" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            onClick={onNext}
            aria-label="المحطة التالية"
            className="flex h-9 w-9 items-center justify-center rounded-full text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
          >
            <SkipBack className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Secondary Controls (Volume, Sleep Timer, Video, Favorite) */}
        <div className="hidden md:flex items-center justify-end gap-2 w-[270px] shrink-0">
          {isYouTube && station.externalLiveUrl ? (
            <a
              href={station.externalLiveUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-9 items-center gap-1.5 rounded-md px-2.5 text-xs text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap"
              title="فتح البث الرسمي على يوتيوب"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>يوتيوب</span>
            </a>
          ) : (
            station.hasVideo && (
              <button
                type="button"
                onClick={onToggleVideo}
                aria-label={showVideo ? 'إخفاء الفيديو' : 'عرض الفيديو'}
                title={showVideo ? 'العودة إلى الوضع الصوتي' : 'عرض البث المرئي'}
                className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                  showVideo
                    ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                }`}
              >
                <Tv className="h-4 w-4" aria-hidden="true" />
              </button>
            )
          )}

          {/* Sleep Timer */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setSleepMenuOpen((prev) => !prev)}
              aria-label="مؤقت النوم"
              aria-expanded={sleepMenuOpen}
              className={`inline-flex h-9 items-center gap-1 rounded-md px-2 text-xs transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                sleepRemainingSeconds !== null
                  ? 'bg-[var(--surface-subtle)] text-[var(--accent-brass)] font-mono tabular-nums'
                  : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
              }`}
            >
              <Clock className="h-4 w-4" aria-hidden="true" />
              {sleepRemainingSeconds !== null && (
                <span>{formatClock(sleepRemainingSeconds)}</span>
              )}
            </button>

            {sleepMenuOpen && (
              <div className="absolute bottom-11 left-0 z-50 w-44 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] p-1.5 shadow-xl">
                <p className="px-2.5 py-1.5 text-[11px] font-medium text-[var(--text-muted)]">
                  إيقاف البث تلقائياً بعد:
                </p>
                {SLEEP_OPTIONS.map((mins) => (
                  <button
                    key={mins}
                    type="button"
                    onClick={() => {
                      onSetSleepTimer(mins);
                      setSleepMenuOpen(false);
                    }}
                    className={`flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-xs cursor-pointer transition-colors ${
                      sleepTimerMinutes === mins
                        ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] font-semibold'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <span>{mins} دقيقة</span>
                  </button>
                ))}
                {sleepTimerMinutes !== null && (
                  <button
                    type="button"
                    onClick={() => {
                      onSetSleepTimer(null);
                      setSleepMenuOpen(false);
                    }}
                    className="mt-1 flex w-full items-center rounded-md border-t border-[var(--border-hairline)] px-2.5 py-1.5 text-xs text-[var(--accent-live)] hover:bg-[var(--surface-subtle)] cursor-pointer"
                  >
                    إلغاء المؤقت
                  </button>
                )}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onToggleFavorite(station.id)}
            aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
            className={`flex h-9 w-9 items-center justify-center rounded-md transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
              isFavorite
                ? 'text-[var(--accent-live)]'
                : 'text-[var(--text-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--text-primary)]'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
          </button>

          {/* Volume Control (for direct HTML5 audio/HLS streams) */}
          {!isYouTube && (
            <div className="flex items-center gap-1.5 pr-1">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={isMuted ? 'إلغاء الكتم' : 'كتم الصوت'}
                className="flex h-8 w-8 items-center justify-center rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                {effectiveVolume === 0 ? (
                  <VolumeX className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Volume2 className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={effectiveVolume}
                onChange={(e) => onVolumeChange(Number(e.target.value))}
                aria-label="مستوى الصوت"
                className="studio-slider w-20"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
