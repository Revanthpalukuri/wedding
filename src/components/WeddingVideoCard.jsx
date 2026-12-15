import React, { useState } from 'react';
import { motion } from 'framer-motion';
import {
  Play,
  Video,
  Sparkles,
  ExternalLink,
  Share2,
  Check,
  Film,
  CalendarHeart,
} from 'lucide-react';
import { getYouTubeId, getYouTubeWatchUrl, getYouTubeEmbedUrl } from '../utils/config';
import { triggerHaptic } from '../utils/haptics';

/**
 * Reusable Royal Mandap Cinema Showcase Card.
 * Displays an individual wedding film (Save the Date or Pre-Wedding chapter)
 * framed inside a dedicated South Indian royal temple backdrop with interactive playback.
 */
export default function WeddingVideoCard({
  video,
  stageBg,
  posterFallback,
  variant = 'prewedding', // 'featured' | 'prewedding'
  onPlayVideo,
  delay = 0,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [copied, setCopied] = useState(false);
  const [thumbStage, setThumbStage] = useState(0); // 0: maxresdefault, 1: hqdefault, 2: posterFallback

  const videoId = getYouTubeId(video?.url);
  const hasPlayableVideo = Boolean(video?.isAvailable && videoId);
  const youtubeWatchUrl = getYouTubeWatchUrl(video?.url);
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

  const handleStartPlayback = () => {
    if (!hasPlayableVideo) return;
    triggerHaptic('medium');
    onPlayVideo?.();
    setIsPlaying(true);
  };

  const handleCopyLink = () => {
    if (!youtubeWatchUrl) return;
    triggerHaptic('light');
    navigator.clipboard.writeText(youtubeWatchUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  const handleThumbError = () => {
    setThumbStage((prev) => (prev < 2 ? prev + 1 : 2));
  };

  return (
    <motion.article
      initial={{ opacity: 0, y: 28 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-40px' }}
      transition={{ duration: 0.75, delay }}
      className="relative rounded-[28px] sm:rounded-[32px] overflow-hidden border-2 border-[#D4AF37]/75 shadow-[0_24px_65px_rgba(0,0,0,0.88),0_0_28px_rgba(212,175,55,0.16)] bg-[#1A0203] flex flex-col justify-between group"
    >
      {/* Dedicated Royal Temple Cinema Stage Background Artwork */}
      <img
        src={stageBg}
        alt=""
        aria-hidden="true"
        loading="lazy"
        className="absolute inset-0 w-full h-full object-cover object-center pointer-events-none select-none transition-transform duration-1000 group-hover:scale-[1.02]"
        draggable="false"
      />

      {/* Atmospheric Royal Maroon Gradient Scrim so pillars, drapes, garlands & diyas glow cleanly */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#160102]/80 via-[#220305]/35 to-[#120102]/92 pointer-events-none"
      />

      {/* Subtle Inner Antique Gold Hairline Border */}
      <div
        aria-hidden="true"
        className="absolute inset-2 sm:inset-2.5 rounded-[22px] sm:rounded-[24px] border border-[#FFD700]/25 pointer-events-none z-10"
      />

      {/* Top Cinema Stage Header */}
      <div
        className={`relative z-20 flex flex-col items-center text-center ${
          isFeatured
            ? 'px-5 sm:px-10 pt-6 sm:pt-8 pb-4 sm:pb-5'
            : 'px-4 sm:px-7 pt-5 sm:pt-7 pb-3 sm:pb-4'
        }`}
      >
        <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-[#3A0303]/90 border border-[#FFD700]/65 shadow-[0_4px_16px_rgba(0,0,0,0.65)] backdrop-blur-xs mb-2.5">
          <HeaderIcon className="w-3.5 h-3.5 text-[#FFD700]" />
          <span className="font-sans-clean text-[10px] sm:text-xs uppercase tracking-[0.22em] text-[#FFD700] font-bold">
            {video.badge}
          </span>
        </div>

        <h3
          className={`font-heading-devanagari font-bold text-[#FFF8E7] drop-shadow-[0_3px_10px_rgba(0,0,0,0.85)] leading-tight ${
            isFeatured ? 'text-2xl sm:text-4xl md:text-[2.6rem]' : 'text-xl sm:text-2xl md:text-3xl'
          }`}
        >
          {video.title}
        </h3>

        <p
          className={`font-serif italic text-[#FFD700] drop-shadow-sm mt-1 ${
            isFeatured ? 'text-sm sm:text-lg' : 'text-xs sm:text-sm'
          }`}
        >
          {video.subtitle}
        </p>
      </div>

      {/* Center Stage: Framed 16:9 Cinema Player with Flanking Drapes & Pillars Visible */}
      <div
        className={`relative z-20 w-full ${
          isFeatured ? 'px-4 sm:px-12 md:px-16' : 'px-3.5 sm:px-7 md:px-8'
        }`}
      >
        <div className="relative w-full aspect-video rounded-2xl overflow-hidden border-2 border-[#D4AF37] shadow-[0_16px_45px_rgba(0,0,0,0.95),0_0_24px_rgba(255,215,0,0.22)] bg-[#100102]">
          {hasPlayableVideo && isPlaying ? (
            <iframe
              src={youtubeEmbedUrl}
              title={video.title}
              loading="lazy"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full border-0"
            />
          ) : hasPlayableVideo ? (
            /* Interactive Luxury HD Cover with One-Tap Cinema Play */
            <button
              type="button"
              onClick={handleStartPlayback}
              aria-label={`Play ${video.title}`}
              className="relative w-full h-full flex items-center justify-center text-center cursor-pointer group/play focus:outline-none touch-manipulation"
            >
              <img
                src={thumbnailSrc}
                onError={handleThumbError}
                alt={video.title}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover/play:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/50 transition-opacity duration-300 group-hover/play:via-black/15" />

              {/* Top-left subtle HD badge */}
              <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-3.5 z-10 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-black/70 border border-[#FFD700]/50 backdrop-blur-xs">
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-sans-clean text-[9px] sm:text-[11px] uppercase tracking-wider text-[#FFF8E7] font-bold">
                  Tap to Play Film
                </span>
              </div>

              {/* Center Royal Glowing Gold Play Seal */}
              <div className="relative z-10 flex flex-col items-center gap-2.5">
                <div className="relative w-14 h-14 sm:w-20 sm:h-20 rounded-full bg-gradient-to-tr from-[#B8860B] via-[#FFD700] to-[#FFF4C2] p-[3px] shadow-[0_0_35px_rgba(255,215,0,0.65)] transition-transform duration-300 group-hover/play:scale-110 group-active/play:scale-95">
                  <div className="w-full h-full rounded-full bg-[#2A0305]/95 flex items-center justify-center">
                    <Play className="w-6 h-6 sm:w-8 sm:h-8 text-[#FFD700] fill-[#FFD700] translate-x-0.5 drop-shadow-[0_0_10px_rgba(255,215,0,0.8)]" />
                  </div>
                </div>
                <span className="px-3.5 py-1 rounded-full bg-[#2A0305]/90 border border-[#FFD700]/60 font-sans-clean text-[10px] sm:text-xs uppercase tracking-[0.2em] text-[#FFD700] font-bold shadow-lg backdrop-blur-xs">
                  ▶ Watch Now
                </span>
              </div>
            </button>
          ) : (
            /* Coming Soon Royal Premiere Placeholder */
            <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-4 sm:p-6 bg-gradient-to-b from-[#250306] via-[#38060C] to-[#160103] overflow-hidden select-none">
              <img
                src={posterFallback}
                alt={`${video.title} Preview`}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover opacity-25 filter blur-[1.5px] pointer-events-none scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/45 to-black/75 pointer-events-none" />

              <div className="relative z-10 w-11 h-11 sm:w-14 sm:h-14 rounded-full bg-gradient-to-tr from-[#D4AF37] via-[#FFF8E7] to-[#AA771C] p-0.5 shadow-[0_0_28px_rgba(212,175,55,0.5)] mb-2 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-[#200305] flex items-center justify-center">
                  <Video className="w-5 h-5 sm:w-7 sm:h-7 text-[#FFD700]" />
                </div>
              </div>

              <div className="relative z-10 inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#FFD700]/55 mb-1.5">
                <Sparkles className="w-3 h-3 text-amber-300" />
                <span className="font-sans-clean font-bold text-[9px] sm:text-[11px] uppercase tracking-widest text-[#FFD700]">
                  Premiere Releasing Soon
                </span>
              </div>

              <h4 className="relative z-10 font-heading-devanagari text-base sm:text-xl font-bold text-[#FFF8E7] drop-shadow-md">
                Vivek &amp; Varshini
              </h4>
              <p className="relative z-10 font-script-calligraphy text-xl sm:text-2xl text-[#FFD700] mt-0.5">
                {video.badge}
              </p>
              <p className="relative z-10 text-[10px] sm:text-xs font-serif italic text-stone-200/85 max-w-sm mt-1 px-2 leading-relaxed line-clamp-2">
                Being crafted with love — our upcoming film will stream right here soon!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Bottom Royal Plinth Bar: Caption + YouTube / Share Controls */}
      <div
        className={`relative z-20 flex flex-col items-center text-center gap-3 ${
          isFeatured
            ? 'px-5 sm:px-12 pt-4 pb-6 sm:pb-8'
            : 'px-4 sm:px-7 pt-3.5 pb-5 sm:pb-7'
        }`}
      >
        <p className="font-serif italic text-xs sm:text-sm text-[#FFF8E7]/90 max-w-2xl leading-relaxed drop-shadow-sm">
          {video.description}
        </p>

        {hasPlayableVideo ? (
          <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
            {!isPlaying ? (
              <button
                type="button"
                onClick={handleStartPlayback}
                className="inline-flex items-center gap-1.5 px-4 sm:px-5 py-1.5 sm:py-2 rounded-full royal-gold-button font-sans-clean text-[10px] sm:text-xs font-extrabold uppercase tracking-wider shadow-lg transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                <span>Play Film Here</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-[#3A0303]/95 border border-[#FFD700]/60 text-[#FFD700] font-sans-clean text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-md transition-all hover:bg-[#4E0608] cursor-pointer"
              >
                <span>Back to Poster</span>
              </button>
            )}

            <a
              href={youtubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-red-600/90 hover:bg-red-600 text-white border border-red-400/40 font-sans-clean text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-lg transition-all hover:scale-105"
            >
              <Video className="w-3.5 h-3.5" />
              <span>YouTube</span>
              <ExternalLink className="w-3 h-3 opacity-80" />
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1.5 px-3.5 sm:px-4 py-1.5 sm:py-2 rounded-full bg-stone-900/90 border border-[#D4AF37]/80 hover:border-[#FFD700] hover:bg-stone-800 text-amber-200 font-sans-clean text-[10px] sm:text-xs font-bold uppercase tracking-wider shadow-lg transition-all hover:scale-105 cursor-pointer"
            >
              {copied ? (
                <Check className="w-3.5 h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
              )}
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        ) : (
          <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#2A0305]/90 border border-[#D4AF37]/45 text-[10px] sm:text-xs font-sans-clean font-semibold text-amber-200/90 shadow-md">
            <span>🌸 Stay Tuned for the Premiere 🌸</span>
          </div>
        )}
      </div>
    </motion.article>
  );
}
