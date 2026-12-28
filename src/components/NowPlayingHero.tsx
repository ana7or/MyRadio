import type { RefObject } from 'react';
import {
  ExternalLink,
  Heart,
  Loader2,
  Pause,
  Play,
  Radio,
  RotateCcw,
  Tv,
  Volume2,
} from 'lucide-react';
import type { PlaybackStatus, Station } from '../types/station';
import { HERO_STUDIO_IMAGE } from '../data/stations';
import { EqualizerBars } from './EqualizerBars';

interface NowPlayingHeroProps {
  station: Station;
  quickStations: Station[];
  status: PlaybackStatus;
  errorMessage: string | null;
  elapsedSeconds: number;
  isFavorite: boolean;
  showVideo: boolean;
  videoRef: RefObject<HTMLVideoElement | null>;
  onTogglePlay: () => void;
  onRetry: () => void;
  onToggleFavorite: (stationId: string) => void;
  onToggleVideo: () => void;
  onSelectStation: (station: Station) => void;
}

function formatDuration(totalSeconds: number): string {
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  if (hrs > 0) return `${pad(hrs)}:${pad(mins)}:${pad(secs)}`;
  return `${pad(mins)}:${pad(secs)}`;
}

export function NowPlayingHero({
  station,
  quickStations,
  status,
  errorMessage,
  elapsedSeconds,
  isFavorite,
  showVideo,
  videoRef,
  onTogglePlay,
  onRetry,
  onToggleFavorite,
  onToggleVideo,
  onSelectStation,
}: NowPlayingHeroProps) {
  const isPlaying = status === 'playing';
  const isLoading = status === 'loading';
  const isError = status === 'error';
  const isYouTube = station.format === 'youtube' && Boolean(station.youtubeChannelId);
  const youtubeActive = isYouTube && isPlaying;
  const videoVisible = Boolean(!isYouTube && station.hasVideo && showVideo);
  const backdropImage = station.featuredImage || HERO_STUDIO_IMAGE;

  return (
    <section className="mx-auto max-w-[1200px] px-4 pt-8 pb-6 sm:px-6 lg:px-8 lg:pt-12 lg:pb-8">
      <div className="grid grid-cols-1 items-stretch gap-8 lg:grid-cols-12 lg:gap-10">
        {/* Main Editorial & Active Station Control Column */}
        <div className="flex flex-col justify-between lg:col-span-7">
          <div>
            <p className="text-xs font-medium tracking-wide text-[var(--accent-brass)]">
              بث مباشر على مدار الساعة · وضع صوتي خفيف
            </p>

            <h1 className="mt-3 font-display text-[clamp(2rem,3.6vw,3.1rem)] font-extrabold leading-[1.2] text-[var(--text-primary)] [text-wrap:balance]">
              كل أخبار العالم بالعربية في راديو واحد
            </h1>

            <p className="mt-4 max-w-xl text-[15px] leading-relaxed text-[var(--text-secondary)]">
              استمع مباشرة إلى الإذاعات الدولية الناطقة بالعربية والشبكات الإخبارية العربية
              بصوت صافٍ وموفّر للبيانات، مع خيار عرض الصورة للقنوات المرئية وقتما شئت.
            </p>
          </div>

          {/* Active Station Control Surface (Single elevation, zero nested card box clutter) */}
          <div className="mt-8 border-t border-[var(--border-hairline)] pt-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3.5 min-w-0">
                <div
                  className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg font-display text-sm font-bold text-white"
                  style={{ backgroundColor: station.emblemTone }}
                >
                  {station.monogram}
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="font-display text-lg font-bold text-[var(--text-primary)] truncate">
                      {station.name}
                    </h2>
                    {isPlaying && <EqualizerBars active className="h-3.5 shrink-0" />}
                  </div>
                  <p className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <span>{station.country}</span>
                    <span aria-hidden="true">·</span>
                    <span>{station.broadcastType}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono tabular-nums">
                      {isPlaying
                        ? `مباشر ${formatDuration(elapsedSeconds)}`
                        : isLoading
                          ? 'جارٍ الاتصال...'
                          : isError
                            ? 'انقطع الاتصال'
                            : station.bandLabel}
                    </span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={isError ? onRetry : onTogglePlay}
                  className="inline-flex items-center gap-2 rounded-md bg-[var(--accent-live)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#a33627] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                      <span>جارٍ الاتصال</span>
                    </>
                  ) : isError ? (
                    <>
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      <span>إعادة المحاولة</span>
                    </>
                  ) : isPlaying ? (
                    <>
                      <Pause className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>إيقاف مؤقت</span>
                    </>
                  ) : (
                    <>
                      <Play className="h-4 w-4 fill-current" aria-hidden="true" />
                      <span>استمع الآن</span>
                    </>
                  )}
                </button>

                {isYouTube && station.externalLiveUrl ? (
                  <a
                    href={station.externalLiveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3.5 py-2.5 text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)] transition-colors duration-150 whitespace-nowrap shrink-0 min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)]"
                    title="فتح البث الرسمي على يوتيوب"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>فتح على يوتيوب</span>
                  </a>
                ) : (
                  station.hasVideo && (
                    <button
                      type="button"
                      onClick={onToggleVideo}
                      aria-pressed={videoVisible}
                      className={`inline-flex items-center gap-1.5 rounded-md border px-3.5 py-2.5 text-xs font-semibold transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer min-h-[42px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                        videoVisible
                          ? 'border-[var(--text-primary)] bg-[var(--text-primary)] text-[var(--surface-canvas)]'
                          : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--text-muted)]'
                      }`}
                      title="التبديل بين الوضع الصوتي وعرض الفيديو المباشر"
                    >
                      {videoVisible ? (
                        <>
                          <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>صوت فقط</span>
                        </>
                      ) : (
                        <>
                          <Tv className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>عرض الفيديو</span>
                        </>
                      )}
                    </button>
                  )
                )}

                <button
                  type="button"
                  onClick={() => onToggleFavorite(station.id)}
                  aria-label={isFavorite ? 'إزالة من المفضلة' : 'إضافة إلى المفضلة'}
                  aria-pressed={isFavorite}
                  className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-md border transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                    isFavorite
                      ? 'border-[var(--accent-live)]/50 bg-[var(--accent-live)]/10 text-[var(--accent-live)]'
                      : 'border-[var(--border-hairline)] bg-[var(--surface-panel)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              </div>
            </div>

            {errorMessage && (
              <p
                role="alert"
                className="mt-3 text-xs font-medium text-[var(--accent-live)]"
              >
                {errorMessage}
              </p>
            )}

            {/* Quick Tune Row — directly surfaces the stations the user asked for */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[var(--text-muted)] ml-1 whitespace-nowrap">
                انتقال سريع:
              </span>
              {quickStations.map((qs) => {
                const active = qs.id === station.id;
                return (
                  <button
                    key={qs.id}
                    type="button"
                    onClick={() => onSelectStation(qs)}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--accent-live)] ${
                      active
                        ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {qs.shortName}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Media Column: Studio Artwork or Seamless Live HLS Video */}
        <div className="relative overflow-hidden rounded-xl border border-[var(--border-hairline)] bg-[#111316] min-h-[260px] lg:col-span-5 lg:h-full">
          {/* Persistent HLS <video> element lives here so toggling video mode never interrupts audio */}
          <video
            ref={videoRef}
            playsInline
            controls={videoVisible}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-200 ${
              videoVisible ? 'opacity-100 z-20 bg-black' : 'opacity-0 pointer-events-none z-0'
            }`}
          />

          {/* Official YouTube Live Embed when playing an Egyptian official YouTube Live channel */}
          {youtubeActive && station.youtubeChannelId && (
            <iframe
              key={station.id}
              src={`https://www.youtube-nocookie.com/embed/live_stream?channel=${station.youtubeChannelId}&autoplay=1&rel=0`}
              title={`بث مباشر — ${station.name}`}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
              className="absolute inset-0 z-30 h-full w-full border-0 bg-black"
            />
          )}

          {/* Editorial broadcast studio photograph with safe fallback */}
          <div
            className={`absolute inset-0 bg-gradient-to-br from-[#20242a] via-[#15171b] to-[#0f1012] transition-opacity duration-200 ${
              videoVisible || youtubeActive ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <img
              src={backdropImage}
              alt="استوديو البث الإذاعي للأخبار العربية"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
              onError={(e) => {
                e.currentTarget.style.display = 'none';
              }}
            />
            <div
              className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/15"
              aria-hidden="true"
            />
            <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-4 p-5 text-white">
              <div className="min-w-0">
                <p className="flex items-center gap-1.5 text-xs text-white/75">
                  <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{isPlaying ? 'على الهواء الآن' : 'الاستوديو المباشر'}</span>
                </p>
                <p className="mt-1 font-display text-xl font-bold leading-tight truncate">
                  {station.name}
                </p>
                <p className="mt-1 text-xs text-white/70 truncate">
                  {station.englishName} · {station.country}
                </p>
              </div>
              {isPlaying && (
                <div className="flex shrink-0 items-end gap-1 pb-1">
                  <EqualizerBars active className="h-6" barClassName="bg-white/90" />
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
