import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Play, X, Video, Sparkles, Film, CalendarHeart } from 'lucide-react';
import { getYouTubeId, getYouTubeEmbedUrl } from '../utils/config';
import { triggerHaptic } from '../utils/haptics';

/**
 * Simple, Clear Royal-Bordered Video Showcase Card.
 * - Zero background images behind/around the player
 * - Clear gold-bordered frame so guests immediately spot each playable video
 * - Only "Watch Film" on the video poster + Play / Close toggle in the bottom bar
 *   (no YouTube/Share buttons), returning cleanly to the poster page on close.
 */
export default function WeddingVideoCard({
  videoKey,
  video,
  posterFallback,
  variant = 'prewedding', // 'featured' | 'prewedding'
  onVideoPlayChange,
  delay = 0,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [thumbStage, setThumbStage] = useState(0); // 0: maxresdefault, 1: hqdefault, 2: posterFallback

  const videoId = getYouTubeId(video?.url);
  const hasPlayableVideo = Boolean(video?.isAvailable && videoId);
  const youtubeEmbedUrl = getYouTubeEmbedUrl(
    video?.url,
    'autoplay=1&mute=0&playsinline=1&rel=0&modestbranding=1&enablejsapi=1'
  );

  const thumbnailSrc =
    thumbStage === 0 && videoId
      ? `https://img.youtube.com/vi/${videoId}/maxresdefault.jpg`
      : thumbStage === 1 && videoId
      ? `https://img.youtube.com/vi/${videoId}/hqdefault.jpg`
      : posterFallback;

  const isFeatured = variant === 'featured';
  const HeaderIcon = isFeatured ? CalendarHeart : Film;

  const handleOpenVideo = () => {
    if (!hasPlayableVideo) return;
    triggerHaptic('medium');
    setIsPlaying(true);
    onVideoPlayChange?.(videoKey, true);
  };

  const handleCloseVideo = () => {
    triggerHaptic('light');
    setIsPlaying(false);
    onVideoPlayChange?.(videoKey, false);
  };

  const handleThumbError = () => {
    setThumbStage((prev) => (prev < 2 ? prev + 1 : 2));
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.6, delay }}
      className={`w-full rounded-2xl sm:rounded-3xl bg-[#1A0203] border-2 ${
        isPlaying
          ? 'border-[#FFD700] shadow-[0_14px_45px_rgba(0,0,0,0.9),0_0_24px_rgba(255,215,0,0.22)] relative z-30'
          : 'border-[#D4AF37]/75 shadow-[0_12px_34px_rgba(0,0,0,0.8),0_0_16px_rgba(212,175,55,0.12)]'
      } p-3 sm:p-5 flex flex-col gap-2.5 sm:gap-3.5 transition-all duration-300`}
    >
      {/* Compact Royal Header Strip */}
      <div className="flex flex-col items-center text-center px-1">
        <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#3A0303] border border-[#FFD700]/60 mb-1">
          <HeaderIcon className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFD700]" />
          <span className="font-sans-clean text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#FFD700] font-bold">
            {video.badge}
          </span>
        </div>

        <h3
          className={`font-heading-devanagari font-bold text-[#FFF8E7] leading-tight ${
            isFeatured ? 'text-lg sm:text-2xl md:text-3xl' : 'text-base sm:text-xl md:text-2xl'
          }`}
        >
          {video.title}
        </h3>

        <p className="font-serif italic text-[10px] sm:text-xs text-[#FFD700]/95 mt-0.5">
          {video.subtitle}
        </p>
      </div>

      {/* Prominent Gold-Bordered 16:9 Video Box (Clearly Identifiable, Zero Background Image) */}
      <div className="relative w-full aspect-video rounded-xl sm:rounded-2xl overflow-hidden border-2 border-[#D4AF37] ring-1 ring-[#FFD700]/30 bg-black shadow-2xl">
        {hasPlayableVideo && isPlaying ? (
          <>
            <iframe
              src={youtubeEmbedUrl}
              title={video.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
            {/* Always-Visible Floating Close Button After Opening */}
            <button
              type="button"
              onClick={handleCloseVideo}
              aria-label={`Close ${video.title}`}
              className="absolute top-2 right-2 sm:top-3 sm:right-3 z-20 inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3A0303]/95 hover:bg-[#580B1A] border border-[#FFD700] text-[#FFD700] font-sans-clean text-[9px] sm:text-xs font-bold uppercase tracking-wider shadow-lg backdrop-blur-xs cursor-pointer transition-transform active:scale-95"
            >
              <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Close</span>
            </button>
          </>
        ) : hasPlayableVideo ? (
          /* Clean Video Poster with Clear Centered "Watch Film" Button */
          <button
            type="button"
            onClick={handleOpenVideo}
            aria-label={`Watch ${video.title}`}
            className="relative w-full h-full flex items-center justify-center text-center cursor-pointer group focus:outline-none touch-manipulation"
          >
            <img
              src={thumbnailSrc}
              onError={handleThumbError}
              alt={video.title}
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-black/40 group-hover:via-black/15 transition-colors duration-300" />

            <div className="relative z-10 flex flex-col items-center gap-1.5 sm:gap-2">
              <div
                className={`rounded-full bg-gradient-to-tr from-[#B8860B] via-[#FFD700] to-[#FFF4C2] p-[2px] shadow-[0_0_26px_rgba(255,215,0,0.7)] transition-transform duration-300 group-hover:scale-110 group-active:scale-95 ${
                  isFeatured ? 'w-11 h-11 sm:w-16 sm:h-16' : 'w-10 h-10 sm:w-14 sm:h-14'
                }`}
              >
                <div className="w-full h-full rounded-full bg-[#2A0305]/95 flex items-center justify-center">
                  <Play
                    className={`text-[#FFD700] fill-[#FFD700] translate-x-[1px] ${
                      isFeatured ? 'w-4 h-4 sm:w-7 sm:h-7' : 'w-4 h-4 sm:w-6 sm:h-6'
                    }`}
                  />
                </div>
              </div>

              <span className="px-3 sm:px-4 py-0.5 sm:py-1 rounded-full bg-[#2A0305]/90 border border-[#FFD700]/75 font-sans-clean text-[9px] sm:text-xs uppercase tracking-[0.18em] text-[#FFD700] font-bold shadow-lg backdrop-blur-xs">
                ▶ Watch Film
              </span>
            </div>
          </button>
        ) : (
          /* Clean Simple Coming Soon Video Frame */
          <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-3 sm:p-6 bg-[#1F0305] select-none">
            <div className="w-9 h-9 sm:w-12 sm:h-12 rounded-full bg-[#3A0303] border border-[#FFD700]/70 shadow-[0_0_18px_rgba(212,175,55,0.3)] mb-1.5 sm:mb-2 flex items-center justify-center">
              <Video className="w-4 h-4 sm:w-6 sm:h-6 text-[#FFD700]" />
            </div>

            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#FFD700]/50 mb-1">
              <Sparkles className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-amber-300" />
              <span className="font-sans-clean font-bold text-[8px] sm:text-[10px] uppercase tracking-wider text-[#FFD700]">
                Video Coming Soon
              </span>
            </div>

            <h4 className="font-heading-devanagari text-xs sm:text-lg font-bold text-[#FFF8E7]">
              Vivek &amp; Varshini
            </h4>
            <p className="font-serif italic text-[9.5px] sm:text-xs text-stone-300/85 max-w-xs mt-0.5">
              This wedding film will be available to play right here soon.
            </p>
          </div>
        )}
      </div>

      {/* Bottom Bar: Description + Only Play or Close Button */}
      <div className="px-2.5 sm:px-3.5 py-2 rounded-xl bg-[#2D0407]/90 border border-[#D4AF37]/40 flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="font-serif italic text-[9.5px] sm:text-xs text-[#FFF8E7]/85 text-center sm:text-left line-clamp-1 sm:line-clamp-2">
          {video.description}
        </p>

        {hasPlayableVideo ? (
          isPlaying ? (
            <button
              type="button"
              onClick={handleCloseVideo}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full bg-[#3A0303] hover:bg-[#520508] border border-[#FFD700] text-[#FFD700] font-sans-clean text-[9px] sm:text-[11px] font-bold uppercase tracking-wider shadow-md transition-all active:scale-95 cursor-pointer"
            >
              <X className="w-3 h-3 sm:w-3.5 sm:h-3.5" />
              <span>Close Video</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handleOpenVideo}
              className="shrink-0 inline-flex items-center gap-1.5 px-3 sm:px-4 py-1 sm:py-1.5 rounded-full royal-gold-button font-sans-clean text-[9px] sm:text-[11px] font-extrabold uppercase tracking-wider shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
            >
              <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current" />
              <span>Play Film</span>
            </button>
          )
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1A0203] border border-[#D4AF37]/40 text-[8.5px] sm:text-[11px] font-sans-clean font-semibold text-amber-200/85">
            🌸 Coming Soon
          </span>
        )}
      </div>
    </motion.article>
  );
}
