import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { View } from '../../types';

import { MapPin } from 'lucide-react';

interface AnnouncementBarProps {
  currentView: View;
}

export function AnnouncementBar({ currentView }: AnnouncementBarProps) {
  const announcements = [
    "International shipping",
    "Free delivery in UAE for orders over AED 250.",
    "NEW | Spring Arrivals 2026. Shop Now."
  ];
  const [announcementIndex, setAnnouncementIndex] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setAnnouncementIndex((prev) => (prev + 1) % announcements.length);
    }, 4000);
    return () => clearInterval(timer);
  }, [announcements.length]);

  return (
    <div className="absolute top-0 left-0 right-0 bg-black text-white text-[11px] font-medium py-2.5 overflow-hidden z-[60] h-10 border-b border-white/5">
      <div className="max-w-7xl mx-auto px-4 flex justify-between items-center h-full">
        <div className="w-24 hidden md:block" />
        
        <div className="flex-1 flex justify-center">
          <AnimatePresence mode="wait">
            <motion.p
              key={announcementIndex}
              initial={{ y: 20, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: -20, opacity: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center tracking-widest uppercase text-[9px] px-4"
            >
              {announcements[announcementIndex]}
            </motion.p>
          </AnimatePresence>
        </div>

        <button 
          onClick={() => window.dispatchEvent(new CustomEvent('open-store-locator'))}
          className="hidden md:flex items-center gap-2 hover:opacity-70 transition-opacity translate-y-[-0.5px] group"
        >
          <MapPin size={10} className="text-white/70 group-hover:text-white transition-colors" />
          <span className="tracking-[0.2em] uppercase text-[9px] border-b border-white/30 group-hover:border-white transition-all pb-0.5">
            Store Locator
          </span>
        </button>
      </div>
    </div>
  );
}
