import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { X, MapPin, Phone, Clock, ExternalLink } from 'lucide-react';

interface StoreLocatorModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const StoreLocatorModal: React.FC<StoreLocatorModalProps> = ({ isOpen, onClose }) => {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isOpen]);

  const storeInfo = {
    name: "Al Mubaraka Perfumes LLC",
    address: "Al Mubaraka Perfumes Trading LLC, 28C St - Al Daghaya - Deira - Dubai",
    landmark: "",
    phone: "+971 54 402 9088",
    phone2: "+971 58 120 7815",
    hours: [
      { day: "Monday - Saturday", time: "09:30 AM - 02:00 PM | 05:00 PM - 09:30 PM" },
      { day: "Friday", time: "09:30 AM - 12:15 PM | 05:00 PM - 09:30 PM" },
      { day: "Sunday", time: "CLOSED" }
    ],
    mapUrl: "https://maps.app.goo.gl/qgLbQHDFgvb3SmwC6"
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center px-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 20 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 20 }}
            className="relative bg-cream w-full max-w-lg rounded-2xl shadow-2xl overflow-hidden"
          >
            {/* Header */}
            <div className="relative h-48 bg-[#1a1a1a] flex items-center justify-center overflow-hidden">
              <div 
                className="absolute inset-0 opacity-40 bg-cover bg-center"
                style={{ backgroundImage: 'url(https://picsum.photos/seed/dubai-perfume/800/400)' }}
              />
              <div className="relative z-10 text-center px-6">
                <h2 className="text-cream text-2xl font-serif italic mb-2">Visit Our Store</h2>
                <div className="w-12 h-px bg-cream/30 mx-auto" />
              </div>
              <button 
                onClick={onClose}
                className="absolute top-4 right-4 p-2 rounded-full bg-white/10 text-cream hover:bg-white/20 transition-colors"
                aria-label="Close"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            <div className="p-8">
              <div className="space-y-8">
                {/* Store Name & Address */}
                <div>
                  <div className="flex items-start gap-4 mb-4">
                    <div className="w-10 h-10 rounded-full bg-mahogany/10 flex items-center justify-center shrink-0">
                      <MapPin size={20} className="text-mahogany" />
                    </div>
                    <div>
                      <h3 className="font-semibold text-lg text-mahogany mb-1">{storeInfo.name}</h3>
                      <p className="text-gray-600 text-sm leading-relaxed">
                        {storeInfo.address}
                      </p>
                      <p className="text-xs text-gray-400 mt-1 italic">
                        {storeInfo.landmark}
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  {/* Contact */}
                  <div className="space-y-4">
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Contact Us</h4>
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center gap-3 text-gray-700">
                        <Phone size={16} className="text-mahogany/60" />
                        <span className="text-sm font-light font-mono">{storeInfo.phone}</span>
                      </div>
                      <div className="flex items-center gap-3 text-gray-700">
                        <Phone size={16} className="text-mahogany/60" />
                        <span className="text-sm font-light font-mono">{(storeInfo as any).phone2}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => window.open(storeInfo.mapUrl, '_blank')}
                      className="flex items-center gap-2 text-mahogany text-xs font-bold hover:opacity-70 transition-opacity"
                    >
                      <ExternalLink size={14} />
                      GET DIRECTIONS
                    </button>
                  </div>

                  {/* Hours */}
                  <div className="space-y-4">
                    <h4 className="text-[10px] uppercase tracking-widest font-bold text-gray-400">Store Hours</h4>
                    {storeInfo.hours.map((h, i) => (
                      <div key={i} className="flex flex-col">
                        <span className="text-[10px] text-gray-500 font-medium uppercase">{h.day}</span>
                        <span className="text-sm text-gray-700">{h.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Action */}
              <div className="mt-10 pt-8 border-t border-gray-100">
                <button 
                  onClick={() => window.open(storeInfo.mapUrl, '_blank')}
                  className="w-full bg-mahogany text-cream py-4 rounded-xl font-bold text-xs uppercase tracking-widest hover:opacity-90 transition-opacity"
                >
                  View on Google Maps
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
