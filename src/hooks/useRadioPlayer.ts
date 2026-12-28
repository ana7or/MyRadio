import { useCallback, useEffect, useRef, useState } from 'react';
import Hls from 'hls.js';
import type { PlaybackStatus, Station } from '../types/station';

const STORAGE_VOLUME_KEY = 'sada_radio_volume';
const STORAGE_LAST_STATION_KEY = 'sada_radio_last_station';

interface UseRadioPlayerOptions {
  stations: Station[];
  initialStation: Station;
}

export function useRadioPlayer({ stations, initialStation }: UseRadioPlayerOptions) {
  const [currentStation, setCurrentStation] = useState<Station>(() => {
    try {
      const savedId = localStorage.getItem(STORAGE_LAST_STATION_KEY);
      if (savedId) {
        const match = stations.find((s) => s.id === savedId);
        if (match) return match;
      }
    } catch {
      // ignore storage read error
    }
    return initialStation;
  });

  const [status, setStatus] = useState<PlaybackStatus>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [volume, setVolumeState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_VOLUME_KEY);
      if (saved !== null) {
        const num = Number(saved);
        if (!Number.isNaN(num) && num >= 0 && num <= 1) return num;
      }
    } catch {
      // ignore
    }
    return 0.85;
  });
  const [isMuted, setIsMuted] = useState(false);
  const [showVideo, setShowVideo] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [sleepTimerMinutes, setSleepTimerMinutes] = useState<number | null>(null);
  const [sleepRemainingSeconds, setSleepRemainingSeconds] = useState<number | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const hlsRef = useRef<Hls | null>(null);
  const activeAttemptRef = useRef(0);
  const fallbackIndexRef = useRef(0);
  const activeElementRef = useRef<'audio' | 'video' | null>(null);

  const applyVolumeToElements = useCallback(
    (vol: number, muted: boolean) => {
      if (audioRef.current) {
        audioRef.current.volume = vol;
        audioRef.current.muted = muted;
      }
      if (videoRef.current) {
        videoRef.current.volume = vol;
        videoRef.current.muted = muted;
      }
    },
    [],
  );

  const cleanupMedia = useCallback(() => {
    if (hlsRef.current) {
      try {
        hlsRef.current.destroy();
      } catch {
        // ignore
      }
      hlsRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.removeAttribute('src');
      audioRef.current.load();
    }
    if (videoRef.current) {
      videoRef.current.pause();
      videoRef.current.removeAttribute('src');
      videoRef.current.load();
    }
    activeElementRef.current = null;
  }, []);

  const getUrlCandidates = useCallback((station: Station): string[] => {
    const candidates = [station.streamUrl, ...(station.fallbackUrls ?? [])];
    return candidates.filter((u, idx) => Boolean(u) && candidates.indexOf(u) === idx);
  }, []);

  const isHlsUrl = (station: Station, url: string) =>
    station.format === 'hls' || url.toLowerCase().includes('.m3u8');

  const startPlayback = useCallback(
    async (station: Station, urlIndex = 0) => {
      const attemptId = ++activeAttemptRef.current;
      fallbackIndexRef.current = urlIndex;
      const candidates = getUrlCandidates(station);
      const targetUrl = candidates[urlIndex];

      if (!targetUrl) {
        setStatus('error');
        setErrorMessage('رابط البث غير متاح حالياً.');
        return;
      }

      cleanupMedia();
      setErrorMessage(null);

      // Official YouTube Live embed channels render inside the hero iframe directly
      if (station.format === 'youtube' && station.youtubeChannelId) {
        setShowVideo(true);
        setStatus('playing');
        return;
      }

      setStatus('loading');
      applyVolumeToElements(volume, isMuted);

      const tryNextOrFail = (msg: string) => {
        if (activeAttemptRef.current !== attemptId) return;
        const nextIdx = urlIndex + 1;
        if (nextIdx < candidates.length) {
          void startPlayback(station, nextIdx);
        } else {
          setStatus('error');
          setErrorMessage(msg);
        }
      };

      const useHls = isHlsUrl(station, targetUrl);

      if (useHls) {
        const videoEl = videoRef.current;
        if (!videoEl) {
          tryNextOrFail('تعذّر تهيئة مشغل البث المباشر.');
          return;
        }
        activeElementRef.current = 'video';
        videoEl.volume = volume;
        videoEl.muted = isMuted;

        if (Hls.isSupported()) {
          const hls = new Hls({
            enableWorker: true,
            lowLatencyMode: true,
            backBufferLength: 30,
            maxBufferLength: 20,
            manifestLoadingTimeOut: 12000,
            levelLoadingTimeOut: 12000,
            fragLoadingTimeOut: 12000,
          });
          hlsRef.current = hls;

          hls.on(Hls.Events.MANIFEST_PARSED, () => {
            if (activeAttemptRef.current !== attemptId) return;
            // Save bandwidth in radio audio-only mode by choosing lowest bitrate video track
            if (!showVideo && hls.levels.length > 1) {
              hls.nextLevel = 0;
            } else {
              hls.nextLevel = -1;
            }
            videoEl.play().catch((err: unknown) => {
              if (activeAttemptRef.current !== attemptId) return;
              const name = err instanceof Error ? err.name : '';
              if (name === 'NotAllowedError') {
                setStatus('paused');
                setErrorMessage('اضغط على زر التشغيل لبدء الصوت في المتصفح.');
              } else {
                tryNextOrFail('تعذّر تشغيل هذا البث المباشر حالياً.');
              }
            });
          });

          hls.on(Hls.Events.ERROR, (_event, data) => {
            if (activeAttemptRef.current !== attemptId) return;
            if (data.fatal) {
              if (data.type === Hls.ErrorTypes.NETWORK_ERROR) {
                tryNextOrFail('تعذّر الاتصال بخادم المحطة. قد يكون البث متوقفاً مؤقتاً.');
              } else if (data.type === Hls.ErrorTypes.MEDIA_ERROR) {
                hls.recoverMediaError();
              } else {
                tryNextOrFail('حدث خطأ أثناء تشغيل البث. جرّب إعادة المحاولة.');
              }
            }
          });

          hls.loadSource(targetUrl);
          hls.attachMedia(videoEl);
        } else if (videoEl.canPlayType('application/vnd.apple.mpegurl')) {
          videoEl.src = targetUrl;
          videoEl.play().catch(() => {
            tryNextOrFail('تعذّر تشغيل البث المباشر عبر هذا المتصفح.');
          });
        } else {
          tryNextOrFail('متصفحك لا يدعم تشغيل بث HLS المباشر.');
        }
      } else {
        const audioEl = audioRef.current;
        if (!audioEl) {
          tryNextOrFail('تعذّر تهيئة مشغل الصوت.');
          return;
        }
        activeElementRef.current = 'audio';
        audioEl.volume = volume;
        audioEl.muted = isMuted;
        audioEl.src = targetUrl;
        audioEl.load();
        audioEl.play().catch((err: unknown) => {
          if (activeAttemptRef.current !== attemptId) return;
          const name = err instanceof Error ? err.name : '';
          if (name === 'NotAllowedError') {
            setStatus('paused');
            setErrorMessage('اضغط على زر التشغيل لبدء الصوت.');
          } else {
            tryNextOrFail('تعذّر الوصول إلى بث الإذاعة حالياً. قد يكون الرابط محجوباً جغرافياً.');
          }
        });
      }
    },
    [applyVolumeToElements, cleanupMedia, getUrlCandidates, isMuted, showVideo, volume],
  );

  const playStation = useCallback(
    (station: Station, openVideo?: boolean) => {
      if (station.id === currentStation.id && status === 'playing') {
        cleanupMedia();
        setStatus('paused');
        return;
      }
      setCurrentStation(station);
      if (typeof openVideo === 'boolean') {
        setShowVideo(openVideo && Boolean(station.hasVideo));
      } else if (!station.hasVideo) {
        setShowVideo(false);
      }
      setElapsedSeconds(0);
      try {
        localStorage.setItem(STORAGE_LAST_STATION_KEY, station.id);
      } catch {
        // ignore
      }
      void startPlayback(station, 0);
    },
    [cleanupMedia, currentStation.id, startPlayback, status],
  );

  const togglePlayPause = useCallback(() => {
    if (status === 'playing' || status === 'loading') {
      activeAttemptRef.current += 1;
      cleanupMedia();
      setStatus('paused');
      setErrorMessage(null);
    } else {
      void startPlayback(currentStation, 0);
    }
  }, [cleanupMedia, currentStation, startPlayback, status]);

  const retryPlayback = useCallback(() => {
    void startPlayback(currentStation, 0);
  }, [currentStation, startPlayback]);

  const stepStation = useCallback(
    (direction: 1 | -1) => {
      if (stations.length === 0) return;
      const idx = stations.findIndex((s) => s.id === currentStation.id);
      const nextIdx =
        idx === -1 ? 0 : (idx + direction + stations.length) % stations.length;
      const next = stations[nextIdx];
      playStation(next, false);
    },
    [currentStation.id, playStation, stations],
  );

  const setVolume = useCallback(
    (nextVol: number) => {
      const clamped = Math.max(0, Math.min(1, nextVol));
      setVolumeState(clamped);
      if (clamped > 0 && isMuted) setIsMuted(false);
      applyVolumeToElements(clamped, clamped === 0);
      try {
        localStorage.setItem(STORAGE_VOLUME_KEY, String(clamped));
      } catch {
        // ignore
      }
    },
    [applyVolumeToElements, isMuted],
  );

  const toggleMute = useCallback(() => {
    setIsMuted((prev) => {
      const next = !prev;
      applyVolumeToElements(volume, next);
      return next;
    });
  }, [applyVolumeToElements, volume]);

  const toggleVideoMode = useCallback(() => {
    if (!currentStation.hasVideo) return;
    setShowVideo((prev) => {
      const next = !prev;
      if (hlsRef.current && hlsRef.current.levels.length > 1) {
        hlsRef.current.nextLevel = next ? -1 : 0;
      }
      return next;
    });
  }, [currentStation.hasVideo]);

  const setSleepTimer = useCallback((minutes: number | null) => {
    setSleepTimerMinutes(minutes);
    setSleepRemainingSeconds(minutes ? minutes * 60 : null);
  }, []);

  // Wire native HTMLMediaElement events
  useEffect(() => {
    const audioEl = audioRef.current;
    const videoEl = videoRef.current;

    const handlePlaying = (source: 'audio' | 'video') => {
      if (activeElementRef.current !== source) return;
      setStatus('playing');
      setErrorMessage(null);
    };

    const handleWaiting = (source: 'audio' | 'video') => {
      if (activeElementRef.current !== source) return;
      setStatus('loading');
    };

    const handleError = (source: 'audio' | 'video') => {
      if (activeElementRef.current !== source) return;
      if (source === 'audio') {
        const candidates = getUrlCandidates(currentStation);
        const nextIdx = fallbackIndexRef.current + 1;
        if (nextIdx < candidates.length) {
          void startPlayback(currentStation, nextIdx);
        } else {
          setStatus('error');
          setErrorMessage('تعذّر تحميل بث الإذاعة. جرّب إعادة المحاولة أو اختر محطة أخرى.');
        }
      }
    };

    const onAudioPlaying = () => handlePlaying('audio');
    const onAudioWaiting = () => handleWaiting('audio');
    const onAudioError = () => handleError('audio');

    const onVideoPlaying = () => handlePlaying('video');
    const onVideoWaiting = () => handleWaiting('video');

    audioEl?.addEventListener('playing', onAudioPlaying);
    audioEl?.addEventListener('waiting', onAudioWaiting);
    audioEl?.addEventListener('error', onAudioError);

    videoEl?.addEventListener('playing', onVideoPlaying);
    videoEl?.addEventListener('waiting', onVideoWaiting);

    return () => {
      audioEl?.removeEventListener('playing', onAudioPlaying);
      audioEl?.removeEventListener('waiting', onAudioWaiting);
      audioEl?.removeEventListener('error', onAudioError);

      videoEl?.removeEventListener('playing', onVideoPlaying);
      videoEl?.removeEventListener('waiting', onVideoWaiting);
    };
  }, [currentStation, getUrlCandidates, startPlayback]);

  // Listening session timer
  useEffect(() => {
    if (status !== 'playing') return;
    const interval = window.setInterval(() => {
      setElapsedSeconds((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(interval);
  }, [status]);

  // Sleep timer countdown
  useEffect(() => {
    if (sleepRemainingSeconds === null) return;
    if (sleepRemainingSeconds <= 0) {
      cleanupMedia();
      setStatus('paused');
      setSleepTimerMinutes(null);
      setSleepRemainingSeconds(null);
      return;
    }
    const timer = window.setTimeout(() => {
      setSleepRemainingSeconds((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [cleanupMedia, sleepRemainingSeconds]);

  // Media Session API for lock-screen / hardware media keys
  useEffect(() => {
    if (typeof navigator === 'undefined' || !('mediaSession' in navigator)) return;
    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentStation.name,
        artist: `${currentStation.country} · ${currentStation.broadcastType}`,
        album: 'صدى الأخبار',
      });
      navigator.mediaSession.playbackState = status === 'playing' ? 'playing' : 'paused';
      navigator.mediaSession.setActionHandler('play', () => {
        if (status !== 'playing') void startPlayback(currentStation, 0);
      });
      navigator.mediaSession.setActionHandler('pause', () => {
        cleanupMedia();
        setStatus('paused');
      });
      navigator.mediaSession.setActionHandler('nexttrack', () => stepStation(1));
      navigator.mediaSession.setActionHandler('previoustrack', () => stepStation(-1));
    } catch {
      // ignore unsupported handlers
    }
  }, [cleanupMedia, currentStation, startPlayback, status, stepStation]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      activeAttemptRef.current += 1;
      cleanupMedia();
    };
  }, [cleanupMedia]);

  return {
    currentStation,
    status,
    errorMessage,
    volume,
    isMuted,
    showVideo,
    elapsedSeconds,
    sleepTimerMinutes,
    sleepRemainingSeconds,
    audioRef,
    videoRef,
    playStation,
    togglePlayPause,
    retryPlayback,
    stepStation,
    setVolume,
    toggleMute,
    toggleVideoMode,
    setSleepTimer,
  };
}
