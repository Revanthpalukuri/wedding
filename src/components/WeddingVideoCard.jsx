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
 * Compact Royal Mandap Cinema Showcase Card.
 * Keeps an exact 16:9 uncropped temple stage frame on both mobile and desktop,
 * matching the proportional scale and typography of LiveStream & other sections.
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
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: '-30px' }}
      transition={{ duration: 0.65, delay }}
      className="w-full flex flex-col"
    >
      {/* Compact Royal Header Pill & Title Strip matching site mobile scale */}
      <div className="mb-2 sm:mb-3 flex flex-col items-center text-center px-2">
        <div className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-0.5 rounded-full bg-[#3A0303]/90 border border-[#FFD700]/60 shadow-sm mb-1 sm:mb-1.5">
          <HeaderIcon className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-[#FFD700]" />
          <span className="font-sans-clean text-[8px] sm:text-[10px] uppercase tracking-[0.2em] text-[#FFD700] font-bold">
            {video.badge}
          </span>
        </div>

        <h3
          className={`font-heading-devanagari font-bold text-[#FFF8E7] drop-shadow-md leading-tight ${
            isFeatured ? 'text-lg sm:text-2xl md:text-3xl' : 'text-base sm:text-xl md:text-2xl'
          }`}
        >
          {video.title}
        </h3>

        <p className="font-serif italic text-[10px] sm:text-xs text-[#FFD700]/95 mt-0.5">
          {video.subtitle}
        </p>
      </div>

      {/* Exact 16:9 Royal Temple Stage Artwork Frame (Zero Mobile Stretching/Cropping) */}
      <div className="relative w-full aspect-[16/9] rounded-xl sm:rounded-2xl overflow-hidden border border-[#D4AF37]/65 shadow-[0_14px_38px_rgba(0,0,0,0.85),0_0_20px_rgba(212,175,55,0.14)] bg-[#1A0203] group">
        {/* Edge-to-Edge Uncropped 16:9 Stage Pillars, Drapes, Toran & Oil Diyas */}
        <img
          src={stageBg}
          alt=""
          aria-hidden="true"
          loading="lazy"
          className="absolute inset-0 w-full h-full object-fill pointer-events-none select-none"
          draggable="false"
        />

        {/* Video Window Fitted Cleanly Inside the Recessed Stage Opening */}
        <div className="absolute top-[15.2%] bottom-[9.4%] left-[18%] right-[18%] rounded-[4px] sm:rounded-lg md:rounded-xl overflow-hidden z-10 bg-black border border-[#D4AF37]/50 shadow-2xl">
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
            /* Interactive Luxury HD Cover with Proportional Play Medallion */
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
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/45 transition-opacity duration-300 group-hover/play:via-black/15" />

              {/* Compact Gold Play Button */}
              <div className="relative z-10 flex flex-col items-center gap-1 sm:gap-2">
                <div
                  className={`rounded-full bg-gradient-to-tr from-[#B8860B] via-[#FFD700] to-[#FFF4C2] p-[2px] shadow-[0_0_24px_rgba(255,215,0,0.65)] transition-transform duration-300 group-hover/play:scale-110 group-active/play:scale-95 ${
                    isFeatured ? 'w-9 h-9 sm:w-16 sm:h-16' : 'w-8 h-8 sm:w-12 sm:h-12'
                  }`}
                >
                  <div className="w-full h-full rounded-full bg-[#2A0305]/95 flex items-center justify-center">
                    <Play
                      className={`text-[#FFD700] fill-[#FFD700] translate-x-[1px] ${
                        isFeatured ? 'w-3.5 h-3.5 sm:w-6 sm:h-6' : 'w-3 h-3 sm:w-5 sm:h-5'
                      }`}
                    />
                  </div>
                </div>
                <span className="px-2 sm:px-3 py-0.5 rounded-full bg-[#2A0305]/90 border border-[#FFD700]/65 font-sans-clean text-[7.5px] sm:text-[11px] uppercase tracking-[0.16em] text-[#FFD700] font-bold shadow-md backdrop-blur-xs">
                  ▶ Watch Film
                </span>
              </div>
            </button>
          ) : (
            /* Compact Coming Soon Placeholder scaled to match LiveStream mobile box */
            <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-2 sm:p-4 bg-gradient-to-b from-[#250306] via-[#38060C] to-[#160103] overflow-hidden select-none">
              <img
                src={posterFallback}
                alt={`${video.title} Preview`}
                loading="lazy"
                className="absolute inset-0 w-full h-full object-cover opacity-20 filter blur-[1px] pointer-events-none scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-black/70 pointer-events-none" />

              <div className="relative z-10 w-7 h-7 sm:w-11 sm:h-11 rounded-full bg-gradient-to-tr from-[#D4AF37] via-[#FFF8E7] to-[#AA771C] p-0.5 shadow-[0_0_20px_rgba(212,175,55,0.45)] mb-1 sm:mb-2 flex items-center justify-center">
                <div className="w-full h-full rounded-full bg-[#200305] flex items-center justify-center">
                  <Video className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#FFD700]" />
                </div>
              </div>

              <div className="relative z-10 inline-flex items-center gap-1 px-2 sm:px-3 py-0.5 rounded-full bg-[#D4AF37]/15 border border-[#FFD700]/55 mb-0.5 sm:mb-1.5">
                <Sparkles className="w-2 h-2 sm:w-3 sm:h-3 text-amber-300" />
                <span className="font-sans-clean font-bold text-[7px] sm:text-[10px] uppercase tracking-wider text-[#FFD700]">
                  Releasing Soon
                </span>
              </div>

              <h4 className="relative z-10 font-heading-devanagari text-[11px] sm:text-lg font-bold text-[#FFF8E7] leading-tight">
                Vivek &amp; Varshini
              </h4>
              <p className="relative z-10 font-script-calligraphy text-sm sm:text-2xl text-[#FFD700] leading-tight">
                {video.badge}
              </p>
              <p className="relative z-10 text-[9px] sm:text-xs font-serif italic text-stone-200/85 max-w-xs mt-1 hidden sm:block leading-snug">
                Being crafted with love — streaming right here soon!
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Slim Compact Action Bar directly below the frame (matches LiveStream.jsx) */}
      <div className="mt-2 sm:mt-3 px-3 sm:px-4 py-2 sm:py-2.5 rounded-xl bg-[#340508]/90 border border-[#D4AF37]/45 shadow-lg flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="font-serif italic text-[9.5px] sm:text-xs text-[#FFF8E7]/90 text-center sm:text-left line-clamp-1 sm:line-clamp-2">
          {video.description}
        </p>

        {hasPlayableVideo ? (
          <div className="flex items-center gap-1.5 shrink-0">
            {!isPlaying ? (
              <button
                type="button"
                onClick={handleStartPlayback}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full royal-gold-button font-sans-clean text-[8.5px] sm:text-[11px] font-extrabold uppercase tracking-wider shadow-md transition-all hover:scale-105 active:scale-95 cursor-pointer"
              >
                <Play className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-current" />
                <span>Play</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setIsPlaying(false)}
                className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-[#3A0303] border border-[#FFD700]/60 text-[#FFD700] font-sans-clean text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider shadow-md cursor-pointer"
              >
                <span>Poster</span>
              </button>
            )}

            <a
              href={youtubeWatchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-red-600/90 hover:bg-red-600 text-white border border-red-400/40 font-sans-clean text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider shadow-md transition-all hover:scale-105"
            >
              <Video className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5" />
              <span>YouTube</span>
              <ExternalLink className="w-2.5 h-2.5 opacity-80" />
            </a>

            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 px-2.5 sm:px-3.5 py-1 sm:py-1.5 rounded-full bg-stone-900/90 border border-[#D4AF37]/80 hover:border-[#FFD700] text-amber-200 font-sans-clean text-[8.5px] sm:text-[11px] font-bold uppercase tracking-wider shadow-md transition-all hover:scale-105 cursor-pointer"
            >
              {copied ? (
                <Check className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-emerald-400" />
              ) : (
                <Share2 className="w-2.5 h-2.5 sm:w-3.5 sm:h-3.5 text-amber-400" />
              )}
              <span>{copied ? 'Copied!' : 'Share'}</span>
            </button>
          </div>
        ) : (
          <span className="shrink-0 inline-flex items-center gap-1 px-2.5 py-0.5 sm:py-1 rounded-full bg-[#210203]/90 border border-[#D4AF37]/40 text-[8.5px] sm:text-[11px] font-sans-clean font-semibold text-amber-200/90">
            🌸 Premiere Soon
          </span>
        )}
      </div>
    </motion.article>
  );
}
