import { Heart, Loader2, Pause, Play, Trash2, Tv } from 'lucide-react';
import type { PlaybackStatus, Station } from '../types/station';
import { EqualizerBars } from './EqualizerBars';

interface StationCardProps {
  station: Station;
  isActive: boolean;
  playbackStatus: PlaybackStatus;
  isFavorite: boolean;
  onPlay: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
  onRemove?: (stationId: string) => void;
}

export function StationCard({
  station,
  isActive,
  playbackStatus,
  isFavorite,
  onPlay,
  onToggleFavorite,
  onRemove,
}: StationCardProps) {
  const isPlaying = isActive && playbackStatus === 'playing';
  const isLoading = isActive && playbackStatus === 'loading';
  const isError = isActive && playbackStatus === 'error';

  return (
    <article
      className={`group relative flex h-full flex-col justify-between rounded-xl border p-5 transition-colors duration-150 ${
        isActive
          ? 'border-[var(--accent-live)]/55 bg-[var(--surface-panel)]'
          : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] hover:border-[var(--text-muted)]/40 hover:bg-[var(--surface-subtle)]/50'
      }`}
    >
      <div className="flex flex-col gap-4">
        {/* Top row: Station monogram emblem + quiet metadata + favorite toggle */}
        <div className="flex items-start justify-between gap-2">
          <button
            type="button"
            onClick={() => onPlay(station)}
            className="flex items-center gap-3.5 text-right cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] rounded-lg min-w-0 flex-1"
            aria-label={isPlaying ? `إيقاف ${station.name}` : `تشغيل ${station.name}`}
          >
            <div
              className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold tracking-wide text-white/95"
              style={{ backgroundColor: station.emblemTone }}
            >
              {station.monogram}
            </div>
            <div className="min-w-0">
              <h3 className="font-display text-base font-bold leading-snug text-[var(--text-primary)] truncate">
                {station.name}
              </h3>
              <p className="mt-0.5 flex items-center gap-1.5 text-xs text-[var(--text-muted)] truncate">
                <span>{station.country}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {station.format === 'youtube' ? 'LIVE' : station.format.toUpperCase()}
                </span>
                {station.hasVideo && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span
                      className="inline-flex items-center gap-1"
                      title={
                        station.format === 'youtube'
                          ? 'بث رسمي مباشر عبر يوتيوب'
                          : 'يدعم أيضاً عرض الفيديو المباشر'
                      }
                    >
                      <Tv className="h-3 w-3" aria-hidden="true" />
                      <span>{station.format === 'youtube' ? 'بث رسمي' : 'صوت/فيديو'}</span>
                    </span>
                  </>
                )}
              </p>
            </div>
          </button>

          <div className="flex items-center gap-0.5 shrink-0">
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(station.id)}
                aria-label={`حذف ${station.name}`}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--text-muted)] hover:bg-[var(--accent-live)]/10 hover:text-[var(--accent-live)] transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={() => onToggleFavorite(station.id)}
              aria-label={isFavorite ? `إزالة ${station.name} من المفضلة` : `إضافة ${station.name} إلى المفضلة`}
              aria-pressed={isFavorite}
              className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                isFavorite
                  ? 'text-[var(--accent-live)] bg-[var(--accent-live)]/10'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--surface-subtle)]'
              }`}
            >
              <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Concise editorial description */}
        <p className="text-[13.5px] leading-relaxed text-[var(--text-secondary)] line-clamp-2">
          {station.description}
        </p>
      </div>

      {/* Bottom control row */}
      <div className="mt-5 flex items-center justify-between gap-3 border-t border-[var(--border-hairline)] pt-4">
        <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] min-w-0 truncate">
          {isPlaying ? (
            <>
              <EqualizerBars active className="h-3" />
              <span className="font-medium text-[var(--accent-live)]">يُبث الآن</span>
            </>
          ) : isLoading ? (
            <span className="text-[var(--accent-brass)]">جارٍ الاتصال بالبث...</span>
          ) : isError ? (
            <span className="text-[var(--accent-live)]">تعذّر الاتصال</span>
          ) : (
            <span className="truncate">{station.bandLabel}</span>
          )}
        </div>

        <button
          type="button"
          onClick={() => onPlay(station)}
          className={`inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
            isPlaying
              ? 'bg-[var(--accent-live)] text-white hover:bg-[#a33627]'
              : 'bg-[var(--surface-subtle)] text-[var(--text-primary)] hover:bg-[var(--text-primary)] hover:text-[var(--surface-canvas)]'
          }`}
        >
          {isLoading ? (
            <>
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              <span>اتصال</span>
            </>
          ) : isPlaying ? (
            <>
              <Pause className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>إيقاف</span>
            </>
          ) : (
            <>
              <Play className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
              <span>استماع</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
