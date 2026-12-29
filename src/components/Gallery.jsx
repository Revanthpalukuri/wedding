import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronLeft, ChevronRight, Camera, Film } from 'lucide-react';
import { weddingConfig } from '../utils/config';
import { triggerHaptic } from '../utils/haptics';
import WeddingVideoCard from './WeddingVideoCard';
import WeddingReels from './WeddingReels';
import galleryTempleBg from '../images/gallery/gallery_temple_bg.webp';
import damaskPattern from '../images/gallery/damask_pattern.webp';

// Dynamically load all images placed in src/images/pre_wedding/
const preWeddingImagesMap = import.meta.glob('../images/pre_wedding/*.{jpg,jpeg,png,webp,avif,JPG,JPEG,PNG,WEBP}', { eager: true, import: 'default' });

const configPhotos = weddingConfig.preWeddingPhotos || [];

const preWeddingPhotos = Object.values(preWeddingImagesMap).map((url, idx) => {
  const itemConfig = configPhotos[idx] || {};
  const caption = typeof itemConfig === 'string' ? itemConfig : (itemConfig.caption || `Moment of Love ${idx + 1} ✨`);
  const title = typeof itemConfig === 'object' && itemConfig.title ? itemConfig.title : `Moment of Love ${idx + 1}`;

  return {
    url,
    title,
    caption,
    category: 'Pre-Wedding Photos',
  };
});

export default function Gallery({ onVideoPlayChange }) {
  const [activeImageIndex, setActiveImageIndex] = useState(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const scrollContainerRef = useRef(null);

  // Auto detect active slide while scrolling
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const scrollLeft = container.scrollLeft;
    const cardWidth = container.offsetWidth > 640 ? 334 : 270; // card width + gap
    const index = Math.round(scrollLeft / cardWidth);
    const boundedIndex = Math.max(0, Math.min(preWeddingPhotos.length - 1, index));
    if (boundedIndex !== currentSlide) {
      setCurrentSlide(boundedIndex);
    }
  };

  const scrollToSlide = (index) => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const cardWidth = container.offsetWidth > 640 ? 334 : 270;
    container.scrollTo({
      left: index * cardWidth,
      behavior: 'smooth',
    });
    setCurrentSlide(index);
  };

  // Automatically advance photos every 3.5 seconds in a continuous loop
  useEffect(() => {
    if (isPaused || activeImageIndex !== null || preWeddingPhotos.length === 0) return;

    const interval = setInterval(() => {
      setCurrentSlide((prev) => {
        const next = (prev + 1) % preWeddingPhotos.length;
        if (scrollContainerRef.current) {
          const container = scrollContainerRef.current;
          const cardWidth = container.offsetWidth > 640 ? 334 : 270;
          container.scrollTo({
            left: next * cardWidth,
            behavior: 'smooth',
          });
        }
        return next;
      });
    }, 3500);

    return () => clearInterval(interval);
  }, [isPaused, activeImageIndex, preWeddingPhotos.length]);

  const scrollPrev = () => {
    const nextIndex = currentSlide === 0 ? preWeddingPhotos.length - 1 : currentSlide - 1;
    scrollToSlide(nextIndex);
  };

  const scrollNext = () => {
    const nextIndex = (currentSlide + 1) % preWeddingPhotos.length;
    scrollToSlide(nextIndex);
  };

  const touchStartXRef = useRef(null);
  const touchEndXRef = useRef(null);

  const openLightbox = (index) => {
    setActiveImageIndex(index);
    triggerHaptic('light');
  };

  const closeLightbox = useCallback(() => {
    setActiveImageIndex(null);
    triggerHaptic('light');
  }, []);

  const nextLightboxImage = useCallback(() => {
    setActiveImageIndex((prev) => (prev + 1) % preWeddingPhotos.length);
    triggerHaptic('light');
  }, []);

  const prevLightboxImage = useCallback(() => {
    setActiveImageIndex((prev) => (prev - 1 + preWeddingPhotos.length) % preWeddingPhotos.length);
    triggerHaptic('light');
  }, []);

  // Keyboard navigation for Lightbox
  useEffect(() => {
    if (activeImageIndex === null) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') closeLightbox();
      if (e.key === 'ArrowRight') nextLightboxImage();
      if (e.key === 'ArrowLeft') prevLightboxImage();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeImageIndex, closeLightbox, nextLightboxImage, prevLightboxImage]);

  const handleLightboxTouchStart = (e) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleLightboxTouchMove = (e) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleLightboxTouchEnd = () => {
    if (touchStartXRef.current === null || touchEndXRef.current === null) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    if (distance > 40) {
      nextLightboxImage();
    } else if (distance < -40) {
      prevLightboxImage();
    }
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  const { saveTheDate, preWedding1, preWedding2 } = weddingConfig.videos;

  return (
    <section
      id="gallery"
      className="py-10 sm:py-16 px-3 sm:px-6 bg-[#210202] text-[#FFF8E7] relative overflow-hidden"
    >
      {/* Seamless Royal Maroon & Antique Gold Lotus Damask Background for the Whole Section */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-45 pointer-events-none"
        style={{
          backgroundImage: `url(${damaskPattern})`,
          backgroundRepeat: 'repeat',
          backgroundSize: '260px auto',
        }}
      />

      {/* Top & Bottom Seamless Velvet Fades matching adjacent sections */}
      <div
        aria-hidden="true"
        className="absolute inset-0 bg-gradient-to-b from-[#210202] via-transparent to-[#210202] pointer-events-none"
      />

      {/* Atmospheric Royal Marigold Canopy Backdrop behind top section header */}
      <div aria-hidden="true" className="absolute top-0 inset-x-0 h-[260px] sm:h-[420px] pointer-events-none overflow-hidden">
        <img
          src={galleryTempleBg}
          alt=""
          loading="lazy"
          className="w-full h-full object-cover object-top opacity-45"
          draggable="false"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-[#210202]/75 via-[#210202]/55 to-[#210202]" />
      </div>

      {/* Subtle Warm Gold Ambient Glow */}
      <div
        aria-hidden="true"
        className="absolute top-20 left-1/2 -translate-x-1/2 w-[320px] sm:w-[520px] h-[160px] sm:h-[260px] rounded-full bg-[#D4AF37]/12 blur-[90px] sm:blur-[110px] pointer-events-none"
      />

      <div className="max-w-7xl mx-auto space-y-10 sm:space-y-16 relative z-10">
        
        {/* Main Section Header — simple clean layout, no background image */}
        <div id="videos" className="text-center max-w-2xl mx-auto pt-1 sm:pt-2">
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.7 }}
          >
            <span className="inline-flex items-center gap-1.5 px-3 py-0.5 sm:px-4 sm:py-1 rounded-full bg-[#3A0303] border border-[#D4AF37]/60 font-sans-clean text-[8.5px] sm:text-xs uppercase tracking-[0.24em] text-[#FFD700] mb-2 font-semibold shadow-sm">
              <Film className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-[#FFD700]" />
              <span>Wedding Films &amp; Memories</span>
            </span>
            <h2 className="font-heading-devanagari text-2xl sm:text-4xl md:text-5xl text-[#FFF8E7] font-bold">
              Wedding Films &amp; Gallery
            </h2>
            <div className="my-2.5 sm:my-4 flex items-center justify-center gap-2.5 sm:gap-3">
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-r from-transparent to-[#D4AF37]" />
              <span className="text-[#FFD700] text-sm sm:text-lg">🪷</span>
              <span className="h-[1px] w-12 sm:w-20 bg-gradient-to-l from-transparent to-[#D4AF37]" />
            </div>
            <p className="font-serif italic text-[11px] sm:text-sm md:text-base text-[#FFD700] max-w-sm sm:max-w-xl mx-auto px-2">
              Tap any video below to watch our Save the Date film and pre-wedding memories.
            </p>
          </motion.div>
        </div>

        {/* SECTION 1: All 3 Wedding Videos Displayed Separately */}
        <div className="space-y-7 sm:space-y-10">
          {/* 1A. Featured Film #1: Save The Date */}
          <div className="max-w-4xl mx-auto">
            <WeddingVideoCard
              videoKey="saveTheDate"
              video={saveTheDate}
              posterFallback={preWeddingPhotos[0]?.url || '/images/pre_wedding/prewedding_1.jpg'}
              variant="featured"
              onVideoPlayChange={onVideoPlayChange}
              delay={0.05}
            />
          </div>

          {/* Subheader introducing the 2 Pre-Wedding Films */}
          <div className="text-center max-w-xl mx-auto pt-1 sm:pt-2">
            <p className="font-sans-clean text-[8.5px] sm:text-xs uppercase tracking-[0.24em] text-[#FFD700]/90 font-bold">
              Our Love Story in Motion
            </p>
            <h3 className="font-script-calligraphy text-2xl sm:text-4xl text-[#FFF8E7] mt-0.5 sm:mt-1 drop-shadow-md">
              Pre-Wedding Cinema
            </h3>
            <div className="mt-1.5 sm:mt-2.5 flex items-center justify-center gap-2.5 sm:gap-3">
              <span className="h-px w-10 sm:w-12 bg-[#D4AF37]/45" />
              <span className="text-[#FFD700] text-xs sm:text-sm">✨</span>
              <span className="h-px w-10 sm:w-12 bg-[#D4AF37]/45" />
            </div>
          </div>

          {/* 1B. Two Pre-Wedding Films Shown Separately */}
          <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-8">
            <WeddingVideoCard
              videoKey="preWedding1"
              video={preWedding1}
              posterFallback={preWeddingPhotos[3]?.url || '/images/pre_wedding/prewedding_4.jpg'}
              variant="prewedding"
              onVideoPlayChange={onVideoPlayChange}
              delay={0.1}
            />

            <WeddingVideoCard
              videoKey="preWedding2"
              video={preWedding2}
              posterFallback={preWeddingPhotos[1]?.url || '/images/pre_wedding/prewedding_2.jpg'}
              variant="prewedding"
              onVideoPlayChange={onVideoPlayChange}
              delay={0.15}
            />
          </div>
        </div>

        {/* SECTION 2: 13 Celebration Reels Carousel + Vertical Player Modal */}
        <WeddingReels
          reels={weddingConfig.reels}
          photos={preWeddingPhotos}
          onVideoPlayChange={onVideoPlayChange}
        />

        {/* SECTION 3: Animated Horizontal Moments of Love Carousel */}
        <div className="relative max-w-6xl mx-auto">
          {/* Header matching animated style */}
          <div className="text-center mb-6">
            <p className="font-serif text-xs text-[#FFD700] tracking-[0.25em] uppercase font-semibold">
              CAPTURED MOMENTS
            </p>
            <h2 className="font-script-calligraphy text-5xl sm:text-6xl text-[#FFF8E7] mt-2 drop-shadow-md">
              Moments of Love
            </h2>
            <div className="my-4 flex items-center justify-center gap-3">
              <span className="h-px w-16 bg-[#D4AF37]/40"></span>
              <span className="text-[#FFD700] text-lg">❀</span>
              <span className="h-px w-16 bg-[#D4AF37]/40"></span>
            </div>
          </div>

          {/* Animated Carousel Track & Navigation Buttons */}
          <div
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
            className="relative mt-4"
          >
            {/* Left Chevron Button */}
            <button
              onClick={scrollPrev}
              aria-label="Scroll left"
              className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#3A0303]/90 hover:bg-[#580B1A] text-[#FFD700] border border-[#D4AF37]/60 items-center justify-center shadow-[0_8px_25px_rgba(0,0,0,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 hidden md:flex cursor-pointer"
            >
              <ChevronLeft className="h-6 w-6" />
            </button>

            {/* Right Chevron Button */}
            <button
              onClick={scrollNext}
              aria-label="Scroll right"
              className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#3A0303]/90 hover:bg-[#580B1A] text-[#FFD700] border border-[#D4AF37]/60 items-center justify-center shadow-[0_8px_25px_rgba(0,0,0,0.6)] hover:scale-105 active:scale-95 transition-all duration-300 hidden md:flex cursor-pointer"
            >
              <ChevronRight className="h-6 w-6" />
            </button>

            {/* Horizontal Scroll Track */}
            <div
              ref={scrollContainerRef}
              onScroll={handleScroll}
              className="flex overflow-x-auto gap-5 sm:gap-6 snap-x snap-mandatory py-10 px-4 sm:px-8 scroll-smooth [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden"
            >
              {preWeddingPhotos.map((photo, idx) => {
                const isActive = currentSlide === idx;
                const isEven = idx % 2 === 0;

                return (
                  <div
                    key={photo.url}
                    onClick={() => {
                      if (isActive) {
                        openLightbox(idx);
                      } else {
                        scrollToSlide(idx);
                      }
                    }}
                    className={`gallery-card shrink-0 snap-center w-[250px] sm:w-[310px] aspect-[3/4] cursor-pointer transition-all duration-500 ease-out transform ${
                      isActive
                        ? 'scale-105 opacity-100 z-10 shadow-[0_20px_45px_rgba(0,0,0,0.7)] rotate-0'
                        : isEven
                        ? 'rotate-2 scale-95 opacity-60 hover:opacity-90'
                        : '-rotate-2 scale-95 opacity-60 hover:opacity-90'
                    }`}
                  >
                    <div className="w-full h-full rounded-[1.8rem] overflow-hidden border-4 border-white bg-white p-[4px] shadow-2xl transition-shadow duration-300">
                      <div className="w-full h-full rounded-[1.4rem] overflow-hidden relative group bg-black/40">
                        <img
                          src={photo.url}
                          alt={photo.title}
                          loading="lazy"
                          className="w-full h-full object-cover transform duration-700 group-hover:scale-105"
                        />
                        {/* Hover Overlay with Search / Zoom Icon */}
                        <div className="absolute inset-0 bg-[#2B0404]/30 opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex items-center justify-center">
                          <span className="w-12 h-12 rounded-full bg-white/95 text-[#580B1A] flex items-center justify-center shadow-md scale-90 group-hover:scale-100 transition-transform duration-300 text-lg">
                            🔍
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dynamic Romantic Caption */}
          <div className="text-center mt-2 min-h-[44px] px-4">
            <p
              key={currentSlide}
              className="font-script-calligraphy text-3xl sm:text-4xl text-[#FFD700] transition-opacity duration-500 drop-shadow-sm"
            >
              {preWeddingPhotos[currentSlide]?.caption || 'With you, every place is magical ✨'}
            </p>
          </div>

          {/* Pagination Pill Dots */}
          <div className="flex justify-center items-center gap-2.5 mt-6 pb-4">
            {preWeddingPhotos.map((_, idx) => {
              const isActive = currentSlide === idx;
              return (
                <button
                  key={idx}
                  onClick={() => scrollToSlide(idx)}
                  aria-label={`Go to slide ${idx + 1}`}
                  className={`h-2.5 rounded-full transition-all duration-350 cursor-pointer ${
                    isActive
                      ? 'w-7 bg-[#FFD700] shadow-[0_0_10px_rgba(255,215,0,0.6)]'
                      : 'w-2.5 bg-[#FFD700]/30 hover:bg-[#FFD700]/60'
                  }`}
                />
              );
            })}
          </div>
        </div>

        {/* Lightbox Modal */}
        <AnimatePresence>
          {activeImageIndex !== null && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onTouchStart={handleLightboxTouchStart}
              onTouchMove={handleLightboxTouchMove}
              onTouchEnd={handleLightboxTouchEnd}
              className="fixed inset-0 z-50 bg-black/95 backdrop-blur-xl flex flex-col items-center justify-center p-3 sm:p-8 select-none"
            >
              {/* Top Photo Counter Badge */}
              <div className="absolute top-4 sm:top-6 left-1/2 -translate-x-1/2 z-50 px-3.5 py-1.5 rounded-full bg-[#580B1A] border-2 border-[#FFD700] text-[#FFD700] font-sans-clean text-[11px] sm:text-xs font-bold tracking-widest shadow-[0_0_20px_rgba(0,0,0,0.8),0_0_12px_rgba(255,215,0,0.4)] flex items-center gap-1.5 pointer-events-none">
                <Camera className="w-3.5 h-3.5 text-[#FFD700]" />
                <span>{activeImageIndex + 1} / {preWeddingPhotos.length}</span>
              </div>

              {/* Close Button - High Visibility Royal Gold & Maroon */}
              <button
                onClick={closeLightbox}
                aria-label="Close photo viewer"
                className="absolute top-4 right-4 sm:top-6 sm:right-6 z-50 w-11 h-11 sm:w-12 sm:h-12 rounded-full bg-[#580B1A] hover:bg-[#780D23] text-[#FFD700] border-2 border-[#FFD700] shadow-[0_0_25px_rgba(0,0,0,0.9),0_0_15px_rgba(255,215,0,0.5)] flex items-center justify-center hover:scale-110 active:scale-90 transition-all duration-200 cursor-pointer"
              >
                <X className="w-6 h-6 stroke-[2.5]" />
              </button>

              {/* Left / Previous Navigation Button - High Visibility Royal Gold & Maroon */}
              <button
                onClick={prevLightboxImage}
                aria-label="Previous photo"
                className="absolute left-2.5 sm:left-6 md:left-10 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#580B1A] hover:bg-[#780D23] text-[#FFD700] border-2 border-[#FFD700] shadow-[0_0_25px_rgba(0,0,0,0.9),0_0_15px_rgba(255,215,0,0.6)] flex items-center justify-center hover:scale-110 active:scale-90 transition-all duration-200 cursor-pointer"
              >
                <ChevronLeft className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
              </button>

              {/* Right / Next Navigation Button - High Visibility Royal Gold & Maroon */}
              <button
                onClick={nextLightboxImage}
                aria-label="Next photo"
                className="absolute right-2.5 sm:right-6 md:right-10 top-1/2 -translate-y-1/2 z-50 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-[#580B1A] hover:bg-[#780D23] text-[#FFD700] border-2 border-[#FFD700] shadow-[0_0_25px_rgba(0,0,0,0.9),0_0_15px_rgba(255,215,0,0.6)] flex items-center justify-center hover:scale-110 active:scale-90 transition-all duration-200 cursor-pointer"
              >
                <ChevronRight className="w-7 h-7 sm:w-8 sm:h-8 stroke-[2.5]" />
              </button>

              {/* Active Image and Caption Container */}
              <div className="max-w-4xl max-h-[85vh] text-center flex flex-col items-center justify-center px-2">
                <img
                  src={preWeddingPhotos[activeImageIndex].url}
                  alt={preWeddingPhotos[activeImageIndex].title}
                  className="max-w-full max-h-[60vh] sm:max-h-[70vh] mx-auto object-contain rounded-2xl border-4 border-white shadow-2xl"
                />
                <div className="mt-4 sm:mt-6 text-[#FFF8E7] px-4">
                  <span className="font-sans-clean text-[10px] sm:text-xs uppercase tracking-widest text-[#FFD700] font-bold block mb-1">
                    {preWeddingPhotos[activeImageIndex].category}
                  </span>
                  <h3 className="font-script-calligraphy text-2xl sm:text-4xl text-[#FFD700] drop-shadow-md leading-tight">
                    {preWeddingPhotos[activeImageIndex].caption}
                  </h3>
                </div>

                {/* Mobile Bottom Quick-Navigation Controls (Easy One-Thumb Access) */}
                <div className="mt-3.5 flex items-center justify-center gap-3 z-50 sm:hidden">
                  <button
                    onClick={prevLightboxImage}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#580B1A] text-[#FFD700] border-2 border-[#FFD700] font-sans-clean text-xs font-bold shadow-lg active:scale-90 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4 stroke-[2.5]" />
                    <span>Prev</span>
                  </button>
                  <div className="flex gap-1.5 items-center px-1">
                    {preWeddingPhotos.map((_, idx) => (
                      <span
                        key={idx}
                        className={`h-2 rounded-full transition-all duration-300 ${
                          idx === activeImageIndex
                            ? 'bg-[#FFD700] w-5 shadow-[0_0_8px_#FFD700]'
                            : 'bg-white/40 w-2'
                        }`}
                      />
                    ))}
                  </div>
                  <button
                    onClick={nextLightboxImage}
                    className="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-[#580B1A] text-[#FFD700] border-2 border-[#FFD700] font-sans-clean text-xs font-bold shadow-lg active:scale-90 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </section>
  );
}
