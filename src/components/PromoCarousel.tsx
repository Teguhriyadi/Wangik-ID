import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ChevronLeft, ChevronRight, Tag, ShieldCheck, Truck, Clock, Award } from 'lucide-react';
import { PromoSlide } from '../types';

interface PromoCarouselProps {
  slides?: PromoSlide[];
}

function getSlideIcon(type?: string) {
  switch (type) {
    case 'Tag':
      return <Tag className="w-3.5 h-3.5 text-luxury-gold" />;
    case 'Truck':
      return <Truck className="w-3.5 h-3.5 text-luxury-gold" />;
    case 'ShieldCheck':
      return <ShieldCheck className="w-3.5 h-3.5 text-luxury-gold" />;
    case 'Clock':
      return <Clock className="w-3.5 h-3.5 text-luxury-gold" />;
    case 'Award':
      return <Award className="w-3.5 h-3.5 text-luxury-gold" />;
    default:
      return <Tag className="w-3.5 h-3.5 text-luxury-gold" />;
  }
}

export default function PromoCarousel({ slides = [] }: PromoCarouselProps) {
  const activeSlides = slides;
  const [currentIndex, setCurrentIndex] = useState(0);

  useEffect(() => {
    if (activeSlides.length <= 1) return;
    const interval = setInterval(() => {
      setCurrentIndex((prevIndex) => (prevIndex + 1) % activeSlides.length);
    }, 6000);
    return () => clearInterval(interval);
  }, [activeSlides]);

  const handlePrev = () => {
    if (activeSlides.length === 0) return;
    setCurrentIndex((prevIndex) => (prevIndex - 1 + activeSlides.length) % activeSlides.length);
  };

  const handleNext = () => {
    if (activeSlides.length === 0) return;
    setCurrentIndex((prevIndex) => (prevIndex + 1) % activeSlides.length);
  };

  if (!activeSlides || activeSlides.length === 0) return null;

  return (
    <motion.section 
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-100px" }}
      transition={{ duration: 0.8 }}
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-6"
    >
      <div className="relative overflow-hidden border border-neutral-200 bg-neutral-900 aspect-16/9 md:aspect-[21/9] flex items-center justify-center">
        {/* Carousel slide transition */}
        <div className="absolute inset-0 w-full h-full">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentIndex}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.8 }}
              className="absolute inset-0 w-full h-full"
            >
              <img
                src={activeSlides[currentIndex].image}
                alt={activeSlides[currentIndex].title}
                className="w-full h-full object-cover opacity-60 mix-blend-luminosity hover:scale-105 transition-transform duration-10000"
                referrerPolicy="no-referrer"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-neutral-950 via-neutral-950/70 to-transparent" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Floating details */}
        <div className="absolute inset-y-0 left-0 flex flex-col justify-center px-8 md:px-16 lg:px-24 max-w-xl md:max-w-2xl text-left z-10 space-y-3 pointer-events-none">
          <div className="inline-flex items-center gap-1.5 self-start bg-neutral-900/90 border border-luxury-gold/30 px-3 py-1">
            {getSlideIcon(activeSlides[currentIndex].iconType)}
            <span className="text-[9px] font-mono tracking-widest text-luxury-gold uppercase font-bold">
              {activeSlides[currentIndex].tag}
            </span>
          </div>

          <h2 className="font-serif text-xl sm:text-2xl md:text-3xl lg:text-4xl font-bold tracking-tight text-white leading-tight">
            {activeSlides[currentIndex].title}
          </h2>

          <p className="text-[11px] sm:text-xs text-neutral-300 font-sans leading-relaxed max-w-lg">
            {activeSlides[currentIndex].subtitle}
          </p>
        </div>

        {/* Navigation Buttons */}
        <button
          onClick={handlePrev}
          className="absolute left-4 p-2 bg-neutral-950/60 hover:bg-neutral-950 text-white border border-neutral-800 hover:border-luxury-gold/50 transition-all duration-300 z-20 cursor-pointer"
          title="Slide Sebelumnya"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        <button
          onClick={handleNext}
          className="absolute right-4 p-2 bg-neutral-950/60 hover:bg-neutral-950 text-white border border-neutral-800 hover:border-luxury-gold/50 transition-all duration-300 z-20 cursor-pointer"
          title="Slide Berikutnya"
        >
          <ChevronRight className="w-4 h-4" />
        </button>

        {/* Pagination Dots */}
        <div className="absolute bottom-4 inset-x-0 flex justify-center gap-2 z-20">
          {activeSlides.map((_, idx) => (
            <button
              key={idx}
              onClick={() => setCurrentIndex(idx)}
              className={`h-1.5 transition-all duration-300 ${
                idx === currentIndex ? 'w-6 bg-luxury-gold' : 'w-1.5 bg-neutral-600 hover:bg-neutral-400'
              }`}
              title={`Slide Ke-${idx + 1}`}
            />
          ))}
        </div>
      </div>
    </motion.section>
  );
}
