import React, { useState, useRef, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Play, X, ChevronLeft, ChevronRight, Film, Sparkles, Clock, Maximize2 } from 'lucide-react';
import { getYouTubeId, getYouTubeEmbedUrl, isDirectVideoUrl } from '../utils/config';
import { triggerHaptic } from '../utils/haptics';

// Dynamically load the 14 compressed WebP reel poster frames extracted from Marriage Reels
const reelPostersMap = import.meta.glob('../images/reels/*.webp', { eager: true, import: 'default' });
const sortedReelPosters = Object.keys(reelPostersMap)
  .sort()
  .map((key) => reelPostersMap[key]);

function ReelPosterImage({ reel, index, fallbackUrl }) {
  const [thumbStage, setThumbStage] = useState(0);
  const directVideo = isDirectVideoUrl(reel?.url);
  const youtubeId = !directVideo ? getYouTubeId(reel?.url) : '';
  const hasYouTubeThumb = Boolean(reel?.isAvailable && youtubeId);
  const localPoster = reel?.poster || sortedReelPosters[index] || fallbackUrl;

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
 * Interactive 14-Reel Vertical (9:16) Celebration Carousel + True Fullscreen Theater Modal.
 * - Uses genuine thumbnails extracted from Marriage Reels arranged by ceremony & timestamp
 * - Opens in true fullscreen (100vw x 100dvh on mobile, full-height stage on desktop)
 * - Always keeps a prominent Close button visible after opening, plus Prev/Next controls
 */
export default function WeddingReels({ reels = [], photos = [], onVideoPlayChange }) {
  const [activeCategory, setActiveCategory] = useState('All');
  const [sortMode, setSortMode] = useState('ceremony'); // 'ceremony' | 'chronological'
  const [activeModalIndex, setActiveModalIndex] = useState(null);
  const trackRef = useRef(null);
  const modalContainerRef = useRef(null);
  const touchStartXRef = useRef(null);
  const touchEndXRef = useRef(null);

  const categories = useMemo(() => {
    const unique = Array.from(new Set(reels.map((r) => r.category).filter(Boolean)));
    return ['All', ...unique];
  }, [reels]);

  const orderedReels = useMemo(() => {
    const indexed = reels.map((r, idx) => ({ ...r, _originalIdx: idx }));
    if (sortMode === 'chronological') {
      // Chronological sort by date/time string (Dec 17 .. Dec 23)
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

  const activeReel = activeModalIndex !== null ? filteredReels[activeModalIndex] : null;
  const activeDirectVideo = isDirectVideoUrl(activeReel?.url);
  const activeYouTubeId = !activeDirectVideo ? getYouTubeId(activeReel?.url) : '';
  const isPlayableActive = Boolean(activeReel?.isAvailable && (activeDirectVideo || activeYouTubeId));

  // Lock body scroll & pause music + hide background snow whenever any reel modal is open
  useEffect(() => {
    const isOpen = activeModalIndex !== null;
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    onVideoPlayChange?.('weddingReels', Boolean(isOpen && isPlayableActive));

    return () => {
      document.body.style.overflow = '';
      onVideoPlayChange?.('weddingReels', false);
    };
  }, [activeModalIndex, isPlayableActive, onVideoPlayChange]);

  const openModal = (idx) => {
    triggerHaptic('medium');
    setActiveModalIndex(idx);
  };

  const closeModal = useCallback(() => {
    triggerHaptic('light');
    if (document.fullscreenElement) {
      try {
        document.exitFullscreen().catch(() => {});
      } catch (_) {}
    }
    setActiveModalIndex(null);
  }, []);

  const enterNativeFullscreen = () => {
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
    setActiveModalIndex((prev) => (prev + 1) % filteredReels.length);
  }, [filteredReels.length]);

  const prevReel = useCallback(() => {
    if (filteredReels.length === 0) return;
    triggerHaptic('light');
    setActiveModalIndex((prev) => (prev - 1 + filteredReels.length) % filteredReels.length);
  }, [filteredReels.length]);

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

      {/* True Fullscreen Vertical 9:16 Theater Overlay */}
      <AnimatePresence>
        {activeModalIndex !== null && activeReel && (
          <motion.div
            ref={modalContainerRef}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="fixed inset-0 z-[9999] bg-black w-screen h-[100dvh] flex items-center justify-center overflow-hidden select-none"
          >
            {/* Fullscreen Player Frame: 100% edge-to-edge on mobile, full 100dvh vertical on desktop */}
            <div className="relative w-full h-full sm:w-auto sm:aspect-[9/16] sm:max-w-full bg-[#120102] overflow-hidden sm:border-x-2 sm:border-[#D4AF37]/75 shadow-2xl">
              {isPlayableActive ? (
                activeDirectVideo ? (
                  <video
                    key={activeReel.url}
                    src={activeReel.url}
                    controls
                    autoPlay
                    playsInline
                    className="w-full h-full object-contain bg-black"
                  />
                ) : (
                  <iframe
                    key={activeYouTubeId}
                    src={getYouTubeEmbedUrl(
                      activeReel.url,
                      'autoplay=1&mute=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1'
                    )}
                    title={activeReel.title}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                    allowFullScreen
                    className="w-full h-full border-0"
                  />
                )
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-6 bg-gradient-to-b from-[#3A0303] via-[#210202] to-[#120102]">
                  <ReelPosterImage
                    reel={activeReel}
                    index={activeReel._originalIdx}
                    fallbackUrl={
                      photos.length > 0
                        ? photos[(activeReel.id - 1) % photos.length]?.url
                        : '/images/pre_wedding/prewedding_1.jpg'
                    }
                  />
                  <div className="absolute inset-0 bg-black/75 backdrop-blur-[2px]" />

                  <div className="relative z-10 flex flex-col items-center gap-3">
                    <div className="w-16 h-16 rounded-full bg-[#3A0303] border-2 border-[#FFD700] flex items-center justify-center shadow-[0_0_24px_rgba(255,215,0,0.45)]">
                      <Film className="w-7 h-7 text-[#FFD700]" />
                    </div>
                    <span className="px-3.5 py-1 rounded-full bg-[#D4AF37]/20 border border-[#FFD700]/70 font-sans-clean text-xs uppercase tracking-widest text-[#FFD700] font-bold">
                      Reel #{String(activeReel.id || activeModalIndex + 1).padStart(2, '0')} · {activeReel.duration}
                    </span>
                    <h4 className="font-heading-devanagari text-2xl font-bold text-[#FFF8E7] leading-snug">
                      {activeReel.title}
                    </h4>
                    {activeReel.recordedAt && (
                      <p className="font-sans-clean text-xs text-amber-200/80">
                        {activeReel.recordedAt}
                      </p>
                    )}
                    <p className="font-serif italic text-sm text-stone-200/90 max-w-xs mt-1">
                      Video link pending — upload the reel and set its URL in wedding-config.json to stream full screen here!
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Always-Visible Floating Top Bar Over Fullscreen Reel */}
            <div
              className="fixed top-0 inset-x-0 z-50 px-3 sm:px-6 pt-3 sm:pt-5 pb-6 bg-gradient-to-b from-black/85 via-black/40 to-transparent flex items-center justify-between gap-2 pointer-events-none"
              style={{ paddingTop: 'max(0.75rem, env(safe-area-inset-top))' }}
            >
              <div className="pointer-events-auto inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#3A0303]/90 border border-[#FFD700]/80 text-[#FFD700] font-sans-clean text-[11px] sm:text-xs font-bold tracking-wider shadow-lg backdrop-blur-md">
                <Film className="w-3.5 h-3.5" />
                <span>
                  {activeModalIndex + 1} / {filteredReels.length} · {activeReel.category}
                </span>
              </div>

              <div className="pointer-events-auto flex items-center gap-2">
                <button
                  type="button"
                  onClick={enterNativeFullscreen}
                  aria-label="Toggle browser fullscreen"
                  title="Toggle Browser Fullscreen"
                  className="hidden sm:inline-flex items-center justify-center w-9 h-9 rounded-full bg-[#3A0303]/90 hover:bg-[#580B1A] border border-[#D4AF37] text-[#FFD700] shadow-lg backdrop-blur-md cursor-pointer transition-transform active:scale-95"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  aria-label="Close fullscreen reel"
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#580B1A]/95 hover:bg-[#780D23] border-2 border-[#FFD700] text-[#FFD700] font-sans-clean text-xs font-bold uppercase tracking-wider shadow-[0_4px_20px_rgba(0,0,0,0.85)] backdrop-blur-md transition-transform active:scale-95 cursor-pointer"
                >
                  <X className="w-4 h-4 stroke-[2.5]" />
                  <span>Close</span>
                </button>
              </div>
            </div>

            {/* Always-Visible Floating Bottom Bar Over Fullscreen Reel (Title + Close + Next/Prev) */}
            <div
              className="fixed bottom-0 inset-x-0 z-50 px-3 sm:px-6 pb-4 sm:pb-6 pt-8 bg-gradient-to-t from-black/90 via-black/45 to-transparent flex flex-col items-center gap-2.5 pointer-events-none"
              style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
            >
              <div className="text-center pointer-events-none">
                <p className="font-serif italic text-xs sm:text-sm text-[#FFF8E7] drop-shadow-md">
                  {activeReel.title}
                </p>
                {activeReel.recordedAt && (
                  <p className="font-sans-clean text-[10px] text-[#FFD700]/85">
                    {activeReel.recordedAt} • {activeReel.duration}
                  </p>
                )}
              </div>

              <div className="pointer-events-auto flex items-center justify-center gap-2 sm:gap-3">
                <button
                  type="button"
                  onClick={prevReel}
                  className="inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-full bg-[#3A0303]/95 hover:bg-[#520508] border border-[#D4AF37] text-[#FFD700] font-sans-clean text-[11px] sm:text-xs font-bold shadow-lg backdrop-blur-md active:scale-95 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                  <span>Prev</span>
                </button>

                <button
                  type="button"
                  onClick={closeModal}
                  className="inline-flex items-center gap-1 px-3.5 sm:px-4 py-1.5 rounded-full bg-[#580B1A]/95 hover:bg-[#780D23] border border-[#FFD700] text-[#FFF8E7] font-sans-clean text-[11px] sm:text-xs font-bold shadow-lg backdrop-blur-md active:scale-95 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5 text-[#FFD700]" />
                  <span>Close Video</span>
                </button>

                <button
                  type="button"
                  onClick={nextReel}
                  className="inline-flex items-center gap-1 px-3 sm:px-4 py-1.5 rounded-full royal-gold-button font-sans-clean text-[11px] sm:text-xs font-extrabold shadow-lg active:scale-95 cursor-pointer"
                >
                  <span>Next Reel</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
