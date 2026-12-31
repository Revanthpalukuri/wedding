import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { motion } from 'framer-motion';
import {
  Play,
  X,
  ChevronLeft,
  ChevronRight,
  Film,
  Sparkles,
  Clock,
  Maximize2,
  Minimize2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { getYouTubeId, isDirectVideoUrl } from '../utils/config';
import { triggerHaptic } from '../utils/haptics';

// Dynamically load the 14 compressed WebP reel poster frames extracted from Marriage Reels
const reelPostersMap = import.meta.glob('../images/reels/*.webp', { eager: true, import: 'default' });
const sortedReelPosters = Object.keys(reelPostersMap)
  .sort()
  .map((key) => reelPostersMap[key]);

const sourceFilePosterIdx = {
  'Enagagement.MOV': 0,
  'vratam.MOV': 1,
  'Vratam1.MOV': 2,
  'Haldi.MOV': 3,
  'Haldi1.MOV': 4,
  'Pellikturu.MOV': 5,
  'Entrance2.MOV': 6,
  'Entrance1.MOV': 7,
  'Entrance.MOV': 8,
  'Marriage1.MOV': 9,
  'Marriage.MOV': 10,
  'Reception2.MOV': 11,
  'Reception1.MOV': 12,
  'Reception.MOV': 13,
};

function ReelPosterImage({ reel, index, fallbackUrl }) {
  const [thumbStage, setThumbStage] = useState(0);
  const directVideo = isDirectVideoUrl(reel?.url);
  const youtubeId = !directVideo ? getYouTubeId(reel?.url) : '';
  const hasYouTubeThumb = Boolean(reel?.isAvailable && youtubeId);
  const mappedIndex =
    reel?.sourceFile && sourceFilePosterIdx[reel.sourceFile] !== undefined
      ? sourceFilePosterIdx[reel.sourceFile]
      : index;
  const localPoster = reel?.poster || sortedReelPosters[mappedIndex] || fallbackUrl;

  const src =
    hasYouTubeThumb && thumbStage === 0
      ? `https://img.youtube.com/vi/${youtubeId}/maxresdefault.jpg`
      : hasYouTubeThumb && thumbStage === 1
      ? `https://img.youtube.com/vi/${youtubeId}/hqdefault.jpg`
      : localPoster;

  const handleError = () => {
    setThumbStage((prev) => (prev < 2 ? prev + 1 : 2));
  };

  if (!src) return null;

  return (
    <img
      src={src}
      onError={handleError}
      alt={reel?.title || 'Wedding Reel'}
      loading="lazy"
      className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
    />
  );
}

/**
 * Interactive 14-Reel Vertical (9:16) Celebration Carousel + True Fullscreen Portal Player.
 * - Pre-warms a persistent YouTube IFrame Player offscreen on mount so tapping any reel
 *   triggers unMute() + loadVideoById() + playVideo() synchronously inside the tap gesture.
 * - Automatically attempts unmuted playback first; only falls back to muted autoplay if a
 *   mobile browser strictly blocks unmuted cross-origin audio without an iframe tap.
 */
export default function WeddingReels({ reels = [], photos = [], onVideoPlayChange }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [sortMode, setSortMode] = useState('ceremony'); // 'ceremony' | 'chronological'
  const [activeModalIndex, setActiveModalIndex] = useState(null);
  const [isNativeFullscreen, setIsNativeFullscreen] = useState(false);
  const [isReelMuted, setIsReelMuted] = useState(false);

  const trackRef = useRef(null);
  const modalContainerRef = useRef(null);
  const ytHostRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const loadedYtIdRef = useRef(null);
  const pendingPlayRef = useRef(null);
  const autoplayCheckTimerRef = useRef(null);
  const videoElRef = useRef(null);
  const isReelMutedRef = useRef(false);
  const activeModalIndexRef = useRef(null);
  const touchStartXRef = useRef(null);
  const touchEndXRef = useRef(null);

  useEffect(() => {
    isReelMutedRef.current = isReelMuted;
  }, [isReelMuted]);

  useEffect(() => {
    activeModalIndexRef.current = activeModalIndex;
  }, [activeModalIndex]);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(reels.map((r) => r.category).filter(Boolean)));
    return ['All', ...unique];
  }, [reels]);

  const orderedReels = useMemo(() => {
    const indexed = reels.map((r, idx) => ({ ...r, _originalIdx: idx }));
    if (sortMode === 'chronological') {
      const parseStamp = (str = '') => {
        const m = String(str).match(/Dec\s+(\d+)\s*•\s*(\d+):(\d+)\s*(AM|PM)/i);
        if (!m) return 0;
        const day = parseInt(m[1], 10);
        let hour = parseInt(m[2], 10);
        const min = parseInt(m[3], 10);
        const ap = m[4].toUpperCase();
        if (ap === 'PM' && hour !== 12) hour += 12;
        if (ap === 'AM' && hour === 12) hour = 0;
        return day * 10000 + hour * 100 + min;
      };
      return [...indexed].sort((a, b) => parseStamp(a.recordedAt) - parseStamp(b.recordedAt));
    }
    return indexed;
  }, [reels, sortMode]);

  const filteredReels = useMemo(() => {
    if (activeCategory === 'All') return orderedReels;
    return orderedReels.filter((r) => r.category === activeCategory);
  }, [orderedReels, activeCategory]);

  const firstYouTubeReelId = useMemo(() => {
    const found = reels.find((r) => r.isAvailable && !isDirectVideoUrl(r.url) && getYouTubeId(r.url));
    return found ? getYouTubeId(found.url) : '';
  }, [reels]);

  const activeReel = activeModalIndex !== null ? filteredReels[activeModalIndex] : null;
  const activeDirectVideo = isDirectVideoUrl(activeReel?.url);
  const activeYouTubeId = !activeDirectVideo ? getYouTubeId(activeReel?.url) : '';
  const isPlayableActive = Boolean(activeReel?.isAvailable && (activeDirectVideo || activeYouTubeId));

  const clearAutoplayCheck = () => {
    if (autoplayCheckTimerRef.current) {
      clearTimeout(autoplayCheckTimerRef.current);
      autoplayCheckTimerRef.current = null;
    }
  };

  // Synchronous playback trigger (runs inside tap/click handler to unlock unmuted mobile audio)
  const playYouTubeById = useCallback((ytId, wantSound = true) => {
    clearAutoplayCheck();
    if (!ytId) return;

    const player = ytPlayerRef.current;
    if (!player || !ytReadyRef.current) {
      pendingPlayRef.current = { ytId, wantSound };
      return;
    }

    try {
      if (wantSound) {
        player.unMute();
        player.setVolume(100);
        setIsReelMuted(false);
      } else {
        player.mute();
        setIsReelMuted(true);
      }

      if (loadedYtIdRef.current === ytId) {
        const state = typeof player.getPlayerState === 'function' ? player.getPlayerState() : -1;
        if (state !== -1 && state !== 5 && typeof player.seekTo === 'function') {
          player.seekTo(0, true);
        }
        player.playVideo();
      } else {
        loadedYtIdRef.current = ytId;
        player.loadVideoById({ videoId: ytId, startSeconds: 0 });
        player.playVideo();
      }

      // Safety fallback: if mobile browser blocked unmuted playback, recover smoothly with muted autoplay
      if (wantSound) {
        autoplayCheckTimerRef.current = setTimeout(() => {
          if (activeModalIndexRef.current === null || !ytPlayerRef.current) return;
          try {
            const state = ytPlayerRef.current.getPlayerState();
            const muted = ytPlayerRef.current.isMuted();
            // State 1 = playing, 3 = buffering
            if (state !== 1 && state !== 3) {
              ytPlayerRef.current.mute();
              ytPlayerRef.current.playVideo();
              setIsReelMuted(true);
            } else if (muted) {
              setIsReelMuted(true);
            }
          } catch (_) {}
        }, 900);
      }
    } catch (_) {}
  }, []);

  // Pre-warm a single persistent YouTube player once on mount (autoplay: 0 so nothing plays until clicked)
  useEffect(() => {
    if (!firstYouTubeReelId) return;

    let cancelled = false;
    let pollTimer = null;

    const initPrewarmedPlayer = () => {
      if (cancelled || !ytHostRef.current || ytPlayerRef.current || !window.YT?.Player) return;

      const mountTarget = document.createElement('div');
      mountTarget.style.width = '100%';
      mountTarget.style.height = '100%';
      ytHostRef.current.innerHTML = '';
      ytHostRef.current.appendChild(mountTarget);

      loadedYtIdRef.current = firstYouTubeReelId;

      ytPlayerRef.current = new window.YT.Player(mountTarget, {
        width: '100%',
        height: '100%',
        videoId: firstYouTubeReelId,
        playerVars: {
          autoplay: 0, // Wait silently until user clicks a reel
          mute: 0,
          playsinline: 1,
          rel: 0,
          modestbranding: 1,
          fs: 0,
          controls: 1,
          enablejsapi: 1,
          origin: typeof window !== 'undefined' ? window.location.origin : '',
        },
        events: {
          onReady: () => {
            if (cancelled) return;
            ytReadyRef.current = true;
            if (pendingPlayRef.current) {
              const { ytId, wantSound } = pendingPlayRef.current;
              pendingPlayRef.current = null;
              playYouTubeById(ytId, wantSound);
            }
          },
          onStateChange: (event) => {
            if (cancelled) return;
            if (event.data === 1) {
              try {
                setIsReelMuted(Boolean(event.target.isMuted()));
              } catch (_) {}
            }
          },
        },
      });
    };

    if (!window.YT?.Player) {
      if (!document.querySelector('script[src*="youtube.com/iframe_api"]')) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      pollTimer = setInterval(() => {
        if (window.YT?.Player) {
          clearInterval(pollTimer);
          initPrewarmedPlayer();
        }
      }, 100);
    } else {
      initPrewarmedPlayer();
    }

    return () => {
      cancelled = true;
      if (pollTimer) clearInterval(pollTimer);
      clearAutoplayCheck();
      if (ytPlayerRef.current) {
        try {
          ytPlayerRef.current.destroy();
        } catch (_) {}
        ytPlayerRef.current = null;
      }
      ytReadyRef.current = false;
    };
  }, [firstYouTubeReelId, playYouTubeById]);

  // Lock page scroll & pause background music + hide snow whenever fullscreen reel modal is open
  useEffect(() => {
    const isOpen = activeModalIndex !== null;
    if (isOpen) {
      document.documentElement.style.overflow = 'hidden';
      document.body.style.overflow = 'hidden';
    } else {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
    }
    onVideoPlayChange?.('weddingReels', Boolean(isOpen && isPlayableActive));

    return () => {
      document.documentElement.style.overflow = '';
      document.body.style.overflow = '';
      onVideoPlayChange?.('weddingReels', false);
    };
  }, [activeModalIndex, isPlayableActive, onVideoPlayChange]);

  // Direct MP4 mobile autoplay with sound (falls back to muted autoplay only if blocked)
  useEffect(() => {
    if (activeModalIndex === null || !activeDirectVideo || !videoElRef.current) return;
    const vid = videoElRef.current;
    vid.muted = false;
    setIsReelMuted(false);
    const attemptPlay = vid.play();
    if (attemptPlay && typeof attemptPlay.catch === 'function') {
      attemptPlay.catch(() => {
        vid.muted = true;
        setIsReelMuted(true);
        vid.play().catch(() => {});
      });
    }
  }, [activeModalIndex, activeDirectVideo, activeReel?.url]);

  useEffect(() => {
    const handleFsChange = () => {
      setIsNativeFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', handleFsChange);
    return () => document.removeEventListener('fullscreenchange', handleFsChange);
  }, []);

  const triggerReelForIndex = useCallback(
    (idx, wantSound = true) => {
      const target = filteredReels[idx];
      if (!target) return;
      const isDirect = isDirectVideoUrl(target.url);
      const ytId = !isDirect ? getYouTubeId(target.url) : '';
      const canPlay = Boolean(target.isAvailable && (isDirect || ytId));

      if (!canPlay || isDirect) {
        clearAutoplayCheck();
        if (ytPlayerRef.current && ytReadyRef.current) {
          try {
            ytPlayerRef.current.pauseVideo();
          } catch (_) {}
        }
        return;
      }

      playYouTubeById(ytId, wantSound);
    },
    [filteredReels, playYouTubeById]
  );

  const openModal = (idx) => {
    triggerHaptic('medium');
    setIsReelMuted(false);
    setActiveModalIndex(idx);
    // Synchronously start playback with sound inside this exact user click gesture
    triggerReelForIndex(idx, true);
  };

  const closeModal = useCallback(() => {
    triggerHaptic('light');
    clearAutoplayCheck();
    pendingPlayRef.current = null;
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch (_) {}
    }
    if (videoElRef.current) {
      try {
        videoElRef.current.pause();
      } catch (_) {}
    }
    if (document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }
    setActiveModalIndex(null);
  }, []);

  const toggleSound = () => {
    triggerHaptic('light');
    const nextMuted = !isReelMuted;
    setIsReelMuted(nextMuted);

    if (activeDirectVideo && videoElRef.current) {
      videoElRef.current.muted = nextMuted;
      if (!nextMuted) {
        videoElRef.current.play().catch(() => {});
      }
      return;
    }

    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        if (nextMuted) {
          ytPlayerRef.current.mute();
        } else {
          ytPlayerRef.current.unMute();
          ytPlayerRef.current.setVolume(100);
          ytPlayerRef.current.playVideo();
        }
      } catch (_) {}
    }
  };

  const toggleNativeFullscreen = () => {
    const el = modalContainerRef.current;
    if (!el) return;
    if (document.fullscreenElement) {
      document.exitFullscreen().catch(() => {});
    } else if (typeof el.requestFullscreen === 'function') {
      el.requestFullscreen().catch(() => {});
    }
  };

  const nextReel = useCallback(() => {
    if (filteredReels.length === 0) return;
    triggerHaptic('light');
    const nextIdx = ((activeModalIndexRef.current ?? 0) + 1) % filteredReels.length;
    setActiveModalIndex(nextIdx);
    triggerReelForIndex(nextIdx, !isReelMutedRef.current);
  }, [filteredReels.length, triggerReelForIndex]);

  const prevReel = useCallback(() => {
    if (filteredReels.length === 0) return;
    triggerHaptic('light');
    const prevIdx =
      ((activeModalIndexRef.current ?? 0) - 1 + filteredReels.length) % filteredReels.length;
    setActiveModalIndex(prevIdx);
    triggerReelForIndex(prevIdx, !isReelMutedRef.current);
  }, [filteredReels.length, triggerReelForIndex]);

  useEffect(() => {
    if (activeModalIndex === null) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') closeModal();
      if (e.key === 'ArrowRight') nextReel();
      if (e.key === 'ArrowLeft') prevReel();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeModalIndex, closeModal, nextReel, prevReel]);

  const handleTouchStart = (e) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) return;
    const diff = touchStartXRef.current - touchEndXRef.current;
    if (diff > 45) nextReel();
    else if (diff < -45) prevReel();
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  const scrollTrack = (direction) => {
    if (!trackRef.current) return;
    triggerHaptic('light');
    trackRef.current.scrollBy({ left: direction * 220, behavior: 'smooth' });
  };

  if (!reels || reels.length === 0) return null;

  const isModalOpen = activeModalIndex !== null && Boolean(activeReel);

  // Persistent portal overlay: offscreen when closed so YT.Player stays ready for instant mobile autoplay with sound!
  const persistentPortalOverlay = (
    <div
      ref={modalContainerRef}
      onTouchStart={isModalOpen ? handleTouchStart : undefined}
      onTouchMove={isModalOpen ? handleTouchMove : undefined}
      onTouchEnd={isModalOpen ? handleTouchEnd : undefined}
      aria-hidden={!isModalOpen}
      className={
        isModalOpen
          ? 'fixed inset-0 z-[100000] bg-black w-screen h-[100dvh] flex flex-col overflow-hidden select-none'
          : 'fixed -left-[9999px] -top-[9999px] w-[320px] h-[568px] opacity-0 pointer-events-none overflow-hidden'
      }
      style={
        isModalOpen
          ? {
              paddingTop: 'env(safe-area-inset-top)',
              paddingBottom: 'env(safe-area-inset-bottom)',
            }
          : undefined
      }
    >
      {/* 1. Dedicated Top Control Bar (Outside video frame — always visible & clickable) */}
      {isModalOpen && (
        <div className="shrink-0 w-full bg-black border-b border-white/10 px-3 sm:px-6 py-2.5 flex items-center justify-between gap-2 z-20">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-zinc-900 border border-[#FFD700]/60 text-[#FFD700] font-sans-clean text-[11px] sm:text-xs font-bold tracking-wider truncate">
            <Film className="w-3.5 h-3.5 shrink-0" />
            <span className="truncate">
              {activeModalIndex + 1} / {filteredReels.length} · {activeReel.category}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {isPlayableActive && (
              <button
                type="button"
                onClick={toggleSound}
                aria-label={isReelMuted ? 'Unmute reel sound' : 'Mute reel sound'}
                className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full border font-sans-clean text-[11px] sm:text-xs font-bold uppercase tracking-wider cursor-pointer transition-all active:scale-95 touch-manipulation ${
                  isReelMuted
                    ? 'bg-[#FFD700] border-[#FFD700] text-[#2A0305] animate-pulse shadow-[0_0_12px_rgba(255,215,0,0.6)]'
                    : 'bg-zinc-900 border-[#D4AF37]/70 text-[#FFD700]'
                }`}
              >
                {isReelMuted ? (
                  <>
                    <VolumeX className="w-3.5 h-3.5" />
                    <span>Tap for Sound</span>
                  </>
                ) : (
                  <>
                    <Volume2 className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Sound On</span>
                  </>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={toggleNativeFullscreen}
              aria-label={isNativeFullscreen ? 'Exit browser fullscreen' : 'Enter browser fullscreen'}
              title={isNativeFullscreen ? 'Exit Fullscreen' : 'Browser Fullscreen'}
              className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-[#D4AF37]/70 text-[#FFD700] cursor-pointer transition-transform active:scale-95"
            >
              {isNativeFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>

            <button
              type="button"
              onClick={closeModal}
              aria-label="Close fullscreen reel"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#660B14] hover:bg-[#8B0000] border-2 border-[#FFD700] text-[#FFF8E7] font-sans-clean text-xs font-extrabold uppercase tracking-wider shadow-lg active:scale-95 cursor-pointer touch-manipulation"
            >
              <X className="w-4 h-4 text-[#FFD700] stroke-[2.5]" />
              <span>Close</span>
            </button>
          </div>
        </div>
      )}

      {/* 2. Pure Fullscreen Video Stage (Solid Black Background, Instant Playback) */}
      <div className="flex-1 min-h-0 w-full bg-black flex items-center justify-center relative overflow-hidden">
        <div className="w-full h-full sm:w-auto sm:h-full sm:aspect-[9/16] sm:max-w-full bg-black relative flex items-center justify-center">
          {/* Persistent Pre-Warmed YouTube Player Host */}
          <div
            ref={ytHostRef}
            className={`w-full h-full bg-black ${
              isModalOpen && isPlayableActive && !activeDirectVideo
                ? 'opacity-100 pointer-events-auto'
                : 'opacity-0 pointer-events-none absolute inset-0'
            }`}
          />

          {/* Direct MP4 Player when direct file URL is configured */}
          {isModalOpen && isPlayableActive && activeDirectVideo && (
            <video
              ref={videoElRef}
              key={activeReel.url}
              src={activeReel.url}
              controls
              autoPlay
              playsInline
              muted={isReelMuted}
              className="w-full h-full object-contain bg-black relative z-10"
            />
          )}

          {/* Coming Soon screen (Solid Black, No extra background artwork) */}
          {isModalOpen && !isPlayableActive && (
            <div className="w-full h-full flex flex-col items-center justify-center text-center p-6 bg-black relative z-10">
              <div className="w-16 h-16 rounded-full bg-zinc-900 border-2 border-[#FFD700] flex items-center justify-center mb-3">
                <Film className="w-7 h-7 text-[#FFD700]" />
              </div>
              <span className="px-3.5 py-1 rounded-full bg-zinc-900 border border-[#FFD700]/60 font-sans-clean text-xs uppercase tracking-widest text-[#FFD700] font-bold mb-2">
                Reel #{String(activeReel.id || activeModalIndex + 1).padStart(2, '0')} · {activeReel.duration}
              </span>
              <h4 className="font-heading-devanagari text-xl sm:text-2xl font-bold text-[#FFF8E7] leading-snug">
                {activeReel.title}
              </h4>
              {activeReel.recordedAt && (
                <p className="font-sans-clean text-xs text-amber-200/80 mt-1">
                  {activeReel.recordedAt}
                </p>
              )}
              <p className="font-serif italic text-xs sm:text-sm text-stone-300/85 max-w-xs mt-2">
                Video link pending — upload the reel and paste its URL in wedding-config.json to play full screen here.
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 3. Dedicated Bottom Control Bar (Outside video frame — always visible & clickable on mobile) */}
      {isModalOpen && (
        <div className="shrink-0 w-full bg-black border-t border-white/10 px-3 sm:px-6 py-2.5 flex flex-col items-center gap-2 z-20">
          <div className="text-center w-full truncate px-2">
            <span className="font-serif italic text-xs sm:text-sm text-[#FFF8E7]">
              {activeReel.title}
            </span>
            {activeReel.recordedAt && (
              <span className="font-sans-clean text-[10px] sm:text-xs text-[#FFD700]/80 ml-2">
                ({activeReel.recordedAt})
              </span>
            )}
          </div>

          <div className="w-full max-w-md flex items-center justify-between sm:justify-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={prevReel}
              aria-label="Previous reel"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-full bg-zinc-900 hover:bg-zinc-800 border border-[#D4AF37] text-[#FFD700] font-sans-clean text-xs font-bold shadow-md active:scale-95 cursor-pointer touch-manipulation"
            >
              <ChevronLeft className="w-4 h-4 shrink-0" />
              <span>Previous</span>
            </button>

            <button
              type="button"
              onClick={closeModal}
              aria-label="Close video and return"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-full bg-[#660B14] hover:bg-[#8B0000] border border-[#FFD700] text-[#FFF8E7] font-sans-clean text-xs font-bold shadow-md active:scale-95 cursor-pointer touch-manipulation"
            >
              <X className="w-4 h-4 text-[#FFD700] shrink-0" />
              <span>Close</span>
            </button>

            <button
              type="button"
              onClick={nextReel}
              aria-label="Next reel"
              className="flex-1 sm:flex-initial inline-flex items-center justify-center gap-1 px-3 sm:px-4 py-2 rounded-full royal-gold-button font-sans-clean text-xs font-extrabold shadow-md active:scale-95 cursor-pointer touch-manipulation"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4 shrink-0" />
            </button>
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div id="reels" className="relative max-w-6xl mx-auto">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: '-30px' }}
        transition={{ duration: 0.7 }}
        className="rounded-2xl sm:rounded-3xl border-2 border-[#D4AF37]/75 bg-[#1A0203]/95 shadow-[0_18px_50px_rgba(0,0,0,0.85),0_0_24px_rgba(212,175,55,0.14)] overflow-hidden"
      >
        <div className="h-[3px] w-full bg-gradient-to-r from-transparent via-[#FFD700] to-transparent opacity-80" />

        <div className="p-4 sm:p-7 space-y-4 sm:space-y-6">
          {/* Header */}
          <div className="text-center space-y-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:px-3.5 sm:py-1 rounded-full bg-[#3A0303] border border-[#D4AF37]/70 font-sans-clean text-[8.5px] sm:text-xs uppercase tracking-[0.22em] text-[#FFD700] font-semibold">
              <Sparkles className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFD700]" />
              <span>Marriage Reels · {reels.length} Moments</span>
            </span>

            <h3 className="font-script-calligraphy text-3xl sm:text-5xl text-[#FFF8E7] drop-shadow-md leading-tight">
              Celebration Reels
            </h3>

            <p className="font-serif italic text-[11px] sm:text-sm text-[#FFD700]/90">
              Swipe left or right &amp; tap any reel to watch in full screen
            </p>
          </div>

          {/* Sort Mode & Category Filter Pills */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-center gap-2">
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSortMode('ceremony');
                }}
                className={`px-2.5 py-0.5 rounded-full font-sans-clean text-[9px] sm:text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  sortMode === 'ceremony'
                    ? 'bg-[#D4AF37]/25 border-[#FFD700] text-[#FFD700]'
                    : 'bg-transparent border-[#D4AF37]/30 text-[#FFF8E7]/70 hover:border-[#D4AF37]/60'
                }`}
              >
                By Ceremony
              </button>
              <button
                type="button"
                onClick={() => {
                  triggerHaptic('light');
                  setSortMode('chronological');
                }}
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-sans-clean text-[9px] sm:text-[11px] font-bold uppercase tracking-wider border transition-all cursor-pointer ${
                  sortMode === 'chronological'
                    ? 'bg-[#D4AF37]/25 border-[#FFD700] text-[#FFD700]'
                    : 'bg-transparent border-[#D4AF37]/30 text-[#FFF8E7]/70 hover:border-[#D4AF37]/60'
                }`}
              >
                <Clock className="w-2.5 h-2.5 sm:w-3 sm:h-3" />
                <span>By Timestamp</span>
              </button>
            </div>

            <div className="flex items-center gap-2 overflow-x-auto pb-1 justify-start sm:flex-wrap sm:justify-center sm:overflow-visible [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden">
              {categories.map((cat) => {
                const count =
                  cat === 'All'
                    ? reels.length
                    : reels.filter((r) => r.category === cat).length;
                const isSelected = activeCategory === cat;

                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => {
                      triggerHaptic('light');
                      setActiveCategory(cat);
                      trackRef.current?.scrollTo({ left: 0, behavior: 'smooth' });
                    }}
                    className={`shrink-0 px-3 py-1 sm:px-3.5 sm:py-1.5 rounded-full font-sans-clean text-[10px] sm:text-xs font-bold transition-all cursor-pointer border touch-manipulation ${
                      isSelected
                        ? 'bg-[#FFD700] text-[#2A0305] border-[#FFD700] shadow-[0_0_14px_rgba(255,215,0,0.4)]'
                        : 'bg-[#3A0303] text-[#FFF8E7]/85 border-[#D4AF37]/45 hover:border-[#FFD700]'
                    }`}
                  >
                    {cat} ({count})
                  </button>
                );
              })}
            </div>
          </div>

          {/* Horizontal Snap Carousel of 9:16 Portrait Reel Cards */}
          <div
            ref={trackRef}
            className="flex gap-3 sm:gap-4 overflow-x-auto snap-x snap-mandatory py-2 px-1 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
          >
            {filteredReels.map((reel, idx) => {
              const isCardPlayable = Boolean(
                reel.isAvailable && (isDirectVideoUrl(reel.url) || getYouTubeId(reel.url))
              );
              const fallbackPhoto =
                photos.length > 0
                  ? photos[(reel.id - 1) % photos.length]?.url
                  : '/images/pre_wedding/prewedding_1.jpg';

              return (
                <button
                  key={reel.id || idx}
                  type="button"
                  onClick={() => openModal(idx)}
                  aria-label={`Open reel ${reel.id}: ${reel.title}`}
                  className="shrink-0 snap-center w-[142px] sm:w-[172px] aspect-[9/16] rounded-2xl border-2 border-[#D4AF37]/80 hover:border-[#FFD700] overflow-hidden relative flex flex-col justify-between p-2.5 text-left bg-[#260205] shadow-xl transition-transform duration-300 hover:scale-[1.03] active:scale-95 cursor-pointer group touch-manipulation"
                >
                  {/* Real Poster Frame Extracted From Marriage Reels */}
                  <ReelPosterImage
                    reel={reel}
                    index={reel._originalIdx}
                    fallbackUrl={fallbackPhoto}
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/25 to-black/65 pointer-events-none" />

                  {/* Top Badges: Number & Duration */}
                  <div className="relative z-10 flex items-center justify-between gap-1 w-full">
                    <span className="px-2 py-0.5 rounded-full bg-black/75 border border-[#D4AF37]/60 font-sans-clean text-[9px] sm:text-[10px] font-bold text-[#FFD700]">
                      #{String(reel.id || idx + 1).padStart(2, '0')}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-black/75 font-sans-clean text-[9px] sm:text-[10px] text-[#FFF8E7]/95 font-semibold">
                      {reel.duration || '0:35'}
                    </span>
                  </div>

                  {/* Centered Gold Play Seal */}
                  <div className="relative z-10 my-auto flex items-center justify-center w-full">
                    <div
                      className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full p-[2px] transition-transform duration-300 group-hover:scale-110 ${
                        isCardPlayable
                          ? 'bg-gradient-to-tr from-[#B8860B] via-[#FFD700] to-[#FFF4C2] shadow-[0_0_20px_rgba(255,215,0,0.6)]'
                          : 'bg-[#D4AF37]/75 shadow-md'
                      }`}
                    >
                      <div className="w-full h-full rounded-full bg-[#2A0305]/95 flex items-center justify-center">
                        <Play className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFD700] fill-[#FFD700] translate-x-[1px]" />
                      </div>
                    </div>
                  </div>

                  {/* Bottom Category, Title & Timestamp */}
                  <div className="relative z-10 space-y-0.5 w-full">
                    <div className="font-sans-clean text-[9px] sm:text-[10px] font-bold text-[#FFD700] uppercase tracking-wider truncate">
                      {reel.category}
                    </div>
                    <div className="font-serif text-[11px] sm:text-xs font-semibold text-[#FFF8E7] leading-snug line-clamp-2 drop-shadow-sm">
                      {reel.title}
                    </div>
                    {reel.recordedAt && (
                      <div className="font-sans-clean text-[8.5px] sm:text-[9.5px] text-amber-200/75 truncate">
                        {reel.recordedAt}
                      </div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Bottom Counter & Track Scroll Controls */}
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#D4AF37]/25 text-[10px] sm:text-xs font-sans-clean text-[#FFF8E7]/85">
            <span>
              Showing {filteredReels.length} of {reels.length} Reels
            </span>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => scrollTrack(-1)}
                aria-label="Scroll reels left"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#3A0303] hover:bg-[#520508] border border-[#D4AF37]/60 text-[#FFD700] font-semibold transition-all cursor-pointer active:scale-95"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
                <span>Prev</span>
              </button>

              <button
                type="button"
                onClick={() => scrollTrack(1)}
                aria-label="Scroll reels right"
                className="inline-flex items-center gap-1 px-2.5 sm:px-3 py-1 rounded-full bg-[#3A0303] hover:bg-[#520508] border border-[#D4AF37]/60 text-[#FFD700] font-semibold transition-all cursor-pointer active:scale-95"
              >
                <span>Next</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Pre-warmed Persistent Portal Overlay onto document.body */}
      {typeof document !== 'undefined' ? createPortal(persistentPortalOverlay, document.body) : null}
    </div>
  );
}
