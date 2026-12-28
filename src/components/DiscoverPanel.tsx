import { FormEvent, useEffect, useState } from 'react';
import { Loader2, Plus, Search } from 'lucide-react';
import type { PlaybackStatus, RadioBrowserStation, Station } from '../types/station';
import { StationCard } from './StationCard';

interface DiscoverPanelProps {
  currentStationId: string;
  playbackStatus: PlaybackStatus;
  favoriteIds: Set<string>;
  customStations: Station[];
  onPlayStation: (station: Station) => void;
  onToggleFavorite: (stationId: string) => void;
  onAddCustomStation: (station: Station) => void;
  onRemoveCustomStation: (stationId: string) => void;
}

const QUICK_TOPICS = [
  { query: '', label: 'إذاعات الأخبار العربية' },
  { query: 'egypt', label: 'مصر' },
  { query: 'algeria', label: 'الجزائر' },
  { query: 'morocco', label: 'المغرب' },
  { query: 'tunisia', label: 'تونس' },
  { query: 'jordan', label: 'الأردن' },
];

function mapToStation(rb: RadioBrowserStation): Station {
  const cleanName = rb.name.trim().slice(0, 48) || 'إذاعة عربية';
  const codec = (rb.codec || (rb.hls ? 'hls' : 'mp3')).toLowerCase();
  const format = rb.hls === 1 || rb.url_resolved.includes('.m3u8')
    ? 'hls'
    : codec.includes('aac')
      ? 'aac'
      : 'mp3';
  const initials = cleanName
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0] || '')
    .join('')
    .toUpperCase() || 'FM';

  return {
    id: `rb-${rb.stationuuid}`,
    name: cleanName,
    shortName: cleanName.slice(0, 20),
    englishName: rb.country || 'Arabic Radio',
    country: rb.country || 'دولي',
    countryCode: rb.countrycode || 'INT',
    category: 'custom',
    description: rb.tags ? `التصنيف: ${rb.tags.split(',').slice(0, 3).join(' · ')}` : 'إذاعة حية من دليل Radio Browser العالمي.',
    streamUrl: rb.url_resolved,
    format,
    hasVideo: false,
    monogram: initials.slice(0, 3),
    emblemTone: '#2E3540',
    broadcastType: 'راديو مباشر',
    bandLabel: `${format.toUpperCase()}${rb.bitrate ? ` · ${rb.bitrate}k` : ''}`,
  };
}

export function DiscoverPanel({
  currentStationId,
  playbackStatus,
  favoriteIds,
  customStations,
  onPlayStation,
  onToggleFavorite,
  onAddCustomStation,
  onRemoveCustomStation,
}: DiscoverPanelProps) {
  const [query, setQuery] = useState('');
  const [activeTopic, setActiveTopic] = useState('');
  const [results, setResults] = useState<Station[]>([]);
  const [loading, setLoading] = useState(false);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Add custom station form
  const [customName, setCustomName] = useState('');
  const [customUrl, setCustomUrl] = useState('');
  const [customCountry, setCustomCountry] = useState('');
  const [formError, setFormError] = useState<string | null>(null);

  const fetchStations = async (searchTerm: string) => {
    setLoading(true);
    setFetchError(null);
    try {
      const params = new URLSearchParams({
        language: 'arabic',
        limit: '12',
        order: 'votes',
        reverse: 'true',
        hidebroken: 'true',
      });
      if (searchTerm.trim()) {
        params.set('name', searchTerm.trim());
      } else {
        params.set('tag', 'news');
      }

      const res = await fetch(`https://de1.api.radio-browser.info/json/stations/search?${params.toString()}`);
      if (!res.ok) throw new Error('Network error');
      const data = (await res.json()) as RadioBrowserStation[];
      const mapped = data
        .filter((item) => item.url_resolved && item.url_resolved.startsWith('https://'))
        .map(mapToStation);
      setResults(mapped);
    } catch {
      setFetchError('تعذّر الاتصال بدليل الإذاعات العالمي حالياً. يمكنك إعادة المحاولة أو إضافة رابط بث مباشر.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchStations('');
  }, []);

  const handleSearchSubmit = (e: FormEvent) => {
    e.preventDefault();
    setActiveTopic(query);
    void fetchStations(query);
  };

  const handleCustomSubmit = (e: FormEvent) => {
    e.preventDefault();
    setFormError(null);
    const name = customName.trim();
    const url = customUrl.trim();
    if (!name) {
      setFormError('أدخل اسم المحطة.');
      return;
    }
    try {
      const parsed = new URL(url);
      if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
        setFormError('يجب أن يبدأ الرابط بـ https:// أو http://');
        return;
      }
    } catch {
      setFormError('رابط البث غير صالح. تأكد من كتابته كاملاً.');
      return;
    }

    const isHls = url.toLowerCase().includes('.m3u8');
    const newStation: Station = {
      id: `custom-${Date.now()}`,
      name,
      shortName: name.slice(0, 20),
      englishName: customCountry.trim() || 'Custom Stream',
      country: customCountry.trim() || 'مخصصة',
      countryCode: 'CST',
      category: 'custom',
      description: 'محطة مضافة يدوياً إلى دليلك الخاص.',
      streamUrl: url,
      format: isHls ? 'hls' : url.toLowerCase().includes('.aac') ? 'aac' : 'mp3',
      hasVideo: isHls,
      monogram: name.slice(0, 2),
      emblemTone: '#3F3A2F',
      broadcastType: isHls ? 'بث HLS مخصص' : 'راديو مخصص',
      bandLabel: isHls ? 'HLS · مخصص' : 'صوت · مخصص',
    };
    onAddCustomStation(newStation);
    setCustomName('');
    setCustomUrl('');
    setCustomCountry('');
  };

  return (
    <div className="space-y-10">
      {/* Live Global Directory Search */}
      <div>
        <form onSubmit={handleSearchSubmit} className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="ابحث عن أي إذاعة عربية عالمية (مثال: Cairo، Tunis، News)..."
              className="h-11 w-full rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] pr-10 pl-4 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-live)] focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-lg bg-[var(--text-primary)] px-6 text-sm font-semibold text-[var(--surface-canvas)] hover:opacity-90 transition-opacity whitespace-nowrap shrink-0 cursor-pointer"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Search className="h-4 w-4" aria-hidden="true" />}
            <span>بحث في الدليل</span>
          </button>
        </form>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          {QUICK_TOPICS.map((topic) => (
            <button
              key={topic.label}
              type="button"
              onClick={() => {
                setQuery(topic.query);
                setActiveTopic(topic.query);
                void fetchStations(topic.query);
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                activeTopic === topic.query
                  ? 'bg-[var(--surface-subtle)] text-[var(--text-primary)] ring-1 ring-[var(--border-hairline)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]/70 hover:text-[var(--text-primary)]'
              }`}
            >
              {topic.label}
            </button>
          ))}
        </div>

        {fetchError && (
          <p className="mt-4 text-sm text-[var(--accent-live)]">{fetchError}</p>
        )}

        {loading && results.length === 0 ? (
          <div className="mt-8 flex items-center justify-center gap-2 text-sm text-[var(--text-muted)] py-10">
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            <span>جارٍ تحميل المحطات الحية...</span>
          </div>
        ) : (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {results.map((station) => (
              <StationCard
                key={station.id}
                station={station}
                isActive={station.id === currentStationId}
                playbackStatus={playbackStatus}
                isFavorite={favoriteIds.has(station.id)}
                onPlay={onPlayStation}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>
        )}
      </div>

      {/* Add Custom Stream URL */}
      <div className="border-t border-[var(--border-hairline)] pt-8">
        <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
          إضافة رابط بث خاص
        </h3>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">
          يدعم روابط البث المباشر بصيغة MP3 أو AAC أو HLS (.m3u8) وتُحفظ محلياً في متصفحك.
        </p>

        <form onSubmit={handleCustomSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-12">
          <input
            type="text"
            value={customName}
            onChange={(e) => setCustomName(e.target.value)}
            placeholder="اسم المحطة"
            className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-live)] focus:outline-none sm:col-span-3"
          />
          <input
            type="url"
            dir="ltr"
            value={customUrl}
            onChange={(e) => setCustomUrl(e.target.value)}
            placeholder="https://example.com/stream.m3u8"
            className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3.5 text-sm text-left font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-live)] focus:outline-none sm:col-span-5"
          />
          <input
            type="text"
            value={customCountry}
            onChange={(e) => setCustomCountry(e.target.value)}
            placeholder="البلد (اختياري)"
            className="h-11 rounded-lg border border-[var(--border-hairline)] bg-[var(--surface-panel)] px-3.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-live)] focus:outline-none sm:col-span-2"
          />
          <button
            type="submit"
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-lg bg-[var(--accent-live)] px-4 text-sm font-semibold text-white hover:bg-[#a33627] transition-colors cursor-pointer sm:col-span-2 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>إضافة</span>
          </button>
        </form>

        {formError && <p className="mt-2 text-xs text-[var(--accent-live)]">{formError}</p>}

        {customStations.length > 0 && (
          <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customStations.map((station) => (
              <StationCard
                key={station.id}
                station={station}
                isActive={station.id === currentStationId}
                playbackStatus={playbackStatus}
                isFavorite={favoriteIds.has(station.id)}
                onPlay={onPlayStation}
                onToggleFavorite={onToggleFavorite}
                onRemove={onRemoveCustomStation}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
