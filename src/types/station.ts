export type StationCategory = 'international' | 'arabic' | 'egypt' | 'business_regional' | 'custom';

export type StreamFormat = 'mp3' | 'aac' | 'hls' | 'youtube';

export type PlaybackStatus = 'idle' | 'loading' | 'playing' | 'paused' | 'error';

export interface Station {
  id: string;
  name: string;
  shortName: string;
  englishName: string;
  country: string;
  countryCode: string;
  category: StationCategory;
  description: string;
  streamUrl: string;
  fallbackUrls?: string[];
  format: StreamFormat;
  /** True when the primary HLS stream carries live TV video + audio so user may toggle mini video preview */
  hasVideo?: boolean;
  /** Official YouTube channel ID for legitimate 24/7 live embed streams */
  youtubeChannelId?: string;
  /** Optional official web/YouTube live page URL */
  externalLiveUrl?: string;
  /** Short editorial monogram displayed on the station emblem */
  monogram: string;
  /** Subtle desaturated emblem background tone */
  emblemTone: string;
  /** Informational label describing broadcast source type */
  broadcastType: string;
  /** Optional display frequency or band label */
  bandLabel: string;
  /** Optional featured cover image path */
  featuredImage?: string;
}

export interface RadioBrowserStation {
  stationuuid: string;
  name: string;
  url_resolved: string;
  country: string;
  countrycode: string;
  codec: string;
  bitrate: number;
  tags: string;
  hls: number;
}
