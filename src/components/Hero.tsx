import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { ShopSettings } from '../types';

import heroLinenImg from '../assets/images/hero_perfume_linen_1796453823159.jpg';
import heroWoodyImg from '../assets/images/hero_perfume_woody_1796453825994.jpg';
import heroBotanicalImg from '../assets/images/hero_perfume_botanical_1796453823119.jpg';

interface HeroProps {
  onScrollToShop: () => void;
  shopSettings: ShopSettings;
}

interface HeroSlide {
  id: string;
  kicker: string;
  headlineStart: string;
  headlineAccent: string;
  headlineEnd: string;
  description: string;
  image: string;
  imageAlt: string;
  objectPosition: string;
}

const AUTOPLAY_INTERVAL_MS = 6000;
const SWIPE_THRESHOLD_PX = 48;

export default function Hero({ onScrollToShop, shopSettings }: HeroProps) {
  const shopName = shopSettings.shopName || 'Wangik';
  const defaultDescription =
    shopSettings.shopDescription ||
    'Reseller parfum dengan pilihan aroma berkualitas untuk menemani setiap aktivitas kamu. Temukan wangi favoritmu bersama kami.';
  const operationalHours = shopSettings.operationalHours || 'Setiap Hari, 09:00 - 21:00 WIB';

  const slides: HeroSlide[] = [
    {
      id: 'signature-character',
      kicker: `Eksklusif ${shopName} Signature Series`,
      headlineStart: 'Seni Menemukan ',
      headlineAccent: 'Jejak Keharuman',
      headlineEnd: ' Karakter Dirimu.',
      description: defaultDescription,
      image: heroLinenImg,
      imageAlt: 'Botol parfum kaca amber di atas batu travertine alami dengan cahaya pagi lembut',
      objectPosition: 'object-[72%_center] lg:object-right',
    },
    {
      id: 'daily-woody',
      kicker: 'Kurasi Aroma Harian & Klasik',
      headlineStart: 'Wangi Berkarakter Untuk ',
      headlineAccent: 'Setiap Momen',
      headlineEnd: ' Berharga.',
      description:
        'Pilihan parfum original dari sentuhan segar hingga nuansa woody yang hangat, dirancang menemani aktivitas harian dengan ketahanan optimal.',
      image: heroWoodyImg,
      imageAlt: 'Dua botol Eau de Parfum kaca di atas meja kayu ek dengan bayangan jendela alami',
      objectPosition: 'object-[76%_center] lg:object-right',
    },
    {
      id: 'botanical-craft',
      kicker: 'Jaminan Keaslian & Sampel Pilihan',
      headlineStart: 'Hadirkan Kesan Pertama ',
      headlineAccent: 'Yang Selalu',
      headlineEnd: ' Diingat.',
      description:
        'Temukan aroma autentik yang mencerminkan kepribadianmu lengkap dengan jaminan 100% original serta bonus gift dan sampel di setiap pemesanan.',
      image: heroBotanicalImg,
      imageAlt: 'Botol parfum kaca bertutup kuningan bersama sampel atomizer dan dedaunan alami di rak batu',
      objectPosition: 'object-[75%_center] lg:object-right',
    },
  ];

  const [currentIndex, setCurrentIndex] = useState(0);
  const [direction, setDirection] = useState(1);
  const [isPaused, setIsPaused] = useState(false);
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});

  // Pointer drag / swipe tracking
  const [dragOffsetX, setDragOffsetX] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const pointerStartXRef = useRef<number | null>(null);
  const pointerStartYRef = useRef<number | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const isHorizontalDragRef = useRef<boolean | null>(null);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mediaQuery.matches);
    const handler = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mediaQuery.addEventListener('change', handler);
    return () => mediaQuery.removeEventListener('change', handler);
  }, []);

  const goToSlide = useCallback(
    (nextIndex: number, dir?: number) => {
      const normalized = (nextIndex + slides.length) % slides.length;
      if (normalized === currentIndex) return;
      const computedDir =
        dir !== undefined ? dir : normalized > currentIndex ? 1 : -1;
      setDirection(computedDir);
      setCurrentIndex(normalized);
    },
    [currentIndex, slides.length]
  );

  const handleNext = useCallback(() => {
    setDirection(1);
    setCurrentIndex((prev) => (prev + 1) % slides.length);
  }, [slides.length]);

  const handlePrev = useCallback(() => {
    setDirection(-1);
    setCurrentIndex((prev) => (prev - 1 + slides.length) % slides.length);
  }, [slides.length]);

  // Auto-advance carousel timer
  useEffect(() => {
    if (isPaused || isDragging || prefersReducedMotion || slides.length <= 1) return;
    const timer = window.setInterval(() => {
      setDirection(1);
      setCurrentIndex((prev) => (prev + 1) % slides.length);
    }, AUTOPLAY_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [isPaused, isDragging, prefersReducedMotion, currentIndex, slides.length]);

  // Interactive mouse drag and touch swipe handlers
  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    const target = e.target as HTMLElement;
    if (target.closest('button, a, input, select, textarea')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    pointerStartXRef.current = e.clientX;
    pointerStartYRef.current = e.clientY;
    pointerIdRef.current = e.pointerId;
    isHorizontalDragRef.current = null;
    setIsDragging(true);
    setDragOffsetX(0);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    if (pointerStartXRef.current === null || pointerStartYRef.current === null) return;
    if (pointerIdRef.current !== e.pointerId) return;

    const deltaX = e.clientX - pointerStartXRef.current;
    const deltaY = e.clientY - pointerStartYRef.current;

    if (isHorizontalDragRef.current === null) {
      if (Math.abs(deltaX) > 10 || Math.abs(deltaY) > 10) {
        isHorizontalDragRef.current = Math.abs(deltaX) >= Math.abs(deltaY);
      }
    }

    if (isHorizontalDragRef.current) {
      // Gentle damped horizontal feedback while dragging
      const clamped = Math.max(-90, Math.min(90, deltaX * 0.35));
      setDragOffsetX(clamped);
    }
  };

  const finishDrag = (e: React.PointerEvent<HTMLElement>) => {
    if (pointerStartXRef.current === null || pointerIdRef.current !== e.pointerId) return;

    const deltaX = e.clientX - pointerStartXRef.current;
    const wasHorizontal = isHorizontalDragRef.current !== false;

    if (wasHorizontal && Math.abs(deltaX) >= SWIPE_THRESHOLD_PX) {
      if (deltaX < 0) {
        handleNext();
      } else {
        handlePrev();
      }
    }

    pointerStartXRef.current = null;
    pointerStartYRef.current = null;
    pointerIdRef.current = null;
    isHorizontalDragRef.current = null;
    setIsDragging(false);
    setDragOffsetX(0);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLElement>) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault();
      handleNext();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      handlePrev();
    }
  };

  const activeSlide = slides[currentIndex];
  const slideNumber = String(currentIndex + 1).padStart(2, '0');
  const totalSlidesLabel = String(slides.length).padStart(2, '0');

  return (
    <section
      aria-label="Koleksi Unggulan Wangik"
      aria-roledescription="carousel"
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={finishDrag}
      onPointerCancel={finishDrag}
      className={`relative overflow-hidden isolate w-full max-w-full bg-luxury-stone border-b border-luxury-gold/20 select-none touch-pan-y focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-luxury-gold ${
        isDragging ? 'cursor-grabbing' : 'cursor-grab'
      }`}
    >
      {/* Full-bleed Floating Background Photography Layer */}
      <div className="absolute inset-0 z-0 overflow-hidden bg-gradient-to-br from-[#f5f5f3] via-[#ece8e1] to-[#e2dcd1]">
        <AnimatePresence initial={false} custom={direction} mode="popLayout">
          <motion.div
            key={activeSlide.id}
            custom={direction}
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? 48 : -48 }
            }
            animate={{ opacity: 1, x: dragOffsetX }}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, x: direction > 0 ? -48 : 48 }
            }
            transition={{
              duration: isDragging ? 0 : 0.75,
              ease: [0.16, 1, 0.3, 1],
            }}
            className="absolute inset-0 w-full h-full"
          >
            {!failedImages[activeSlide.id] ? (
              <img
                src={activeSlide.image}
                alt={activeSlide.imageAlt}
                draggable={false}
                referrerPolicy="no-referrer"
                onError={() =>
                  setFailedImages((prev) => ({ ...prev, [activeSlide.id]: true }))
                }
                className={`w-full h-full object-cover ${activeSlide.objectPosition}`}
              />
            ) : (
              <div className="w-full h-full bg-gradient-to-br from-[#f5f5f3] via-[#ebe5da] to-[#ddd4c5]" />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Left-to-right seamless transparent fade: solid/airy editorial base on left, clear photography emerging on right */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none md:hidden bg-[linear-gradient(90deg,rgba(245,245,243,0.97)_0%,rgba(245,245,243,0.90)_58%,rgba(245,245,243,0.52)_100%)]"
        />
        <div
          aria-hidden="true"
          className="hidden md:block absolute inset-0 pointer-events-none bg-[linear-gradient(90deg,#f5f5f3_0%,rgba(245,245,243,0.96)_35%,rgba(245,245,243,0.82)_50%,rgba(245,245,243,0.28)_66%,rgba(245,245,243,0)_84%)]"
        />
        {/* Subtle vertical edge feather so photography floats naturally inside the hero canvas */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-[linear-gradient(180deg,rgba(245,245,243,0.28)_0%,rgba(245,245,243,0)_16%,rgba(245,245,243,0)_84%,rgba(245,245,243,0.42)_100%)]"
        />
      </div>

      {/* Foreground Content & Controls Container */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 min-h-[540px] sm:min-h-[580px] lg:min-h-[620px] flex flex-col justify-between py-12 sm:py-16 lg:py-20">
        {/* Left Editorial Text Column */}
        <div className="my-auto max-w-xl lg:max-w-[560px] text-left">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={activeSlide.id}
              initial={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? 20 : -20 }
              }
              animate={{ opacity: 1, x: 0 }}
              exit={
                prefersReducedMotion
                  ? { opacity: 0 }
                  : { opacity: 0, x: direction > 0 ? -20 : 20 }
              }
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
            >
              {/* Quiet unboxed kicker with thin horizontal rule */}
              <div className="flex items-center gap-3 mb-5">
                <span aria-hidden="true" className="block w-8 h-px bg-luxury-gold-dark shrink-0" />
                <span className="text-xs font-sans tracking-wide text-luxury-gold-dark font-semibold">
                  {activeSlide.kicker}
                </span>
              </div>

              {/* Editorial Serif Headline */}
              <h1 className="font-serif text-3xl sm:text-4xl lg:text-[3.25rem] font-bold tracking-tight text-luxury-charcoal leading-[1.15] text-balance">
                {activeSlide.headlineStart}
                <span className="italic font-medium text-luxury-gold-dark">
                  {activeSlide.headlineAccent}
                </span>
                {activeSlide.headlineEnd}
              </h1>

              {/* Body Copy */}
              <p className="mt-5 text-sm sm:text-[15px] text-neutral-700 leading-relaxed max-w-lg font-sans whitespace-pre-line">
                {activeSlide.description}
              </p>
            </motion.div>
          </AnimatePresence>

          {/* Operational Hours - clean unboxed metadata, no circular icon */}
          <div className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-sans text-neutral-700">
            <span className="font-semibold text-luxury-gold-dark">Jam Buka:</span>
            <span className="font-medium text-neutral-800">{operationalHours}</span>
          </div>

          {/* Action CTA & Value Highlights */}
          <div className="mt-8 flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
            <button
              id="scroll-to-shop-btn"
              type="button"
              onClick={onScrollToShop}
              className="bg-luxury-charcoal hover:bg-neutral-800 text-white px-7 py-3.5 text-xs font-semibold uppercase tracking-widest transition-colors duration-200 flex items-center justify-center gap-2.5 whitespace-nowrap shrink-0 rounded-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-luxury-charcoal"
            >
              <span>Jelajahi Koleksi</span>
              <ArrowDown className="w-3.5 h-3.5" aria-hidden="true" />
            </button>

            <div className="flex items-center gap-6 pt-1 sm:pt-0">
              <div className="text-left">
                <span className="block font-serif text-lg font-bold text-luxury-charcoal leading-none tabular-nums">
                  100%
                </span>
                <span className="block mt-1 text-[11px] font-sans text-neutral-600">
                  Original Guarantee
                </span>
              </div>

              <span aria-hidden="true" className="w-px h-8 bg-neutral-300 shrink-0" />

              <div className="text-left">
                <span className="block font-serif text-lg font-bold text-luxury-charcoal leading-none">
                  Free
                </span>
                <span className="block mt-1 text-[11px] font-sans text-neutral-600">
                  Gift &amp; Sample
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Carousel Bar: Sharp Linear Progress Indicators & Square Prev/Next Controls */}
        <div className="mt-10 pt-5 border-t border-neutral-300/60 flex items-center justify-between gap-4">
          {/* Linear Bar Indicators + Tabular Counter (Zero Circles / Zero Dots) */}
          <div className="flex items-center gap-4">
            <span className="font-mono text-xs tabular-nums text-neutral-700 font-medium whitespace-nowrap">
              {slideNumber} / {totalSlidesLabel}
            </span>

            <div className="flex items-center gap-2" role="tablist" aria-label="Pilih slide hero">
              {slides.map((slide, idx) => {
                const isActive = idx === currentIndex;
                return (
                  <button
                    key={slide.id}
                    type="button"
                    role="tab"
                    aria-selected={isActive}
                    aria-label={`Slide ${idx + 1}: ${slide.kicker}`}
                    onClick={() => goToSlide(idx)}
                    className="py-4 px-0.5 cursor-pointer group focus-visible:outline-2 focus-visible:outline-luxury-charcoal"
                  >
                    <span className="relative block h-[2px] w-8 sm:w-12 bg-neutral-300 overflow-hidden rounded-none">
                      {isActive && (
                        <motion.span
                          key={`${slide.id}-${isPaused ? 'paused' : 'playing'}`}
                          initial={{ scaleX: 0 }}
                          animate={{ scaleX: isPaused || prefersReducedMotion ? 1 : 1 }}
                          transition={
                            isPaused || prefersReducedMotion
                              ? { duration: 0.2 }
                              : { duration: AUTOPLAY_INTERVAL_MS / 1000, ease: 'linear' }
                          }
                          className="absolute inset-0 bg-luxury-charcoal origin-left"
                        />
                      )}
                      {!isActive && (
                        <span className="absolute inset-0 bg-luxury-gold-dark/0 group-hover:bg-luxury-gold-dark/60 transition-colors" />
                      )}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Sharp Square Navigation Controls (Zero Circles) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrev}
              aria-label="Slide sebelumnya"
              className="w-11 h-11 flex items-center justify-center rounded-none border border-neutral-300/90 bg-white/85 hover:bg-luxury-charcoal hover:border-luxury-charcoal text-luxury-charcoal hover:text-white backdrop-blur-xs transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-luxury-charcoal"
            >
              <ChevronLeft className="w-4 h-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="Slide berikutnya"
              className="w-11 h-11 flex items-center justify-center rounded-none border border-neutral-300/90 bg-white/85 hover:bg-luxury-charcoal hover:border-luxury-charcoal text-luxury-charcoal hover:text-white backdrop-blur-xs transition-colors duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-luxury-charcoal"
            >
              <ChevronRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
