import { X, ChevronRight, Check, Plus, Minus, ArrowRight } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { OptimizedImage } from './OptimizedImage';
import { SPRAY_BOTTLES, OIL_BOTTLES } from '../../constants';

interface CustomizationDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: (customization: { bottle: string; cap: string; concentration: string; image: string }) => void;
  type: 'Oil' | 'Spray';
  size: string | null;
  currentCustomization: { bottle: string; cap: string; concentration: string; image: string } | null;
  defaultConcentration?: string;
}

export function CustomizationDrawer({ isOpen, onClose, onConfirm, type, size, currentCustomization, defaultConcentration }: CustomizationDrawerProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [selectedBottle, setSelectedBottle] = useState<string | null>(null);
  const [selectedCap, setSelectedCap] = useState<string | null>(null);
  const [selectedConcentration, setSelectedConcentration] = useState<string>(defaultConcentration || 'Parfum');

  useEffect(() => {
    if (isOpen) {
      setStep(1); // Reset step on open
      if (currentCustomization) {
        const bottles = type === 'Spray' ? SPRAY_BOTTLES : (size ? OIL_BOTTLES[size] : []);
        const bottle = bottles?.find(b => b.name === currentCustomization.bottle);
        if (bottle) {
          setSelectedBottle(bottle.id);
          if (type === 'Spray') {
            const cap = (bottle as any).caps?.find((c: any) => c.name === currentCustomization.cap);
            if (cap) setSelectedCap(cap.id);
          }
        }
        setSelectedConcentration(currentCustomization.concentration || defaultConcentration || 'Parfum');
      }
    }
  }, [isOpen, currentCustomization, type, size, defaultConcentration]);

  const currentBottle = type === 'Spray' 
    ? SPRAY_BOTTLES.find(b => b.id === selectedBottle)
    : (size ? OIL_BOTTLES[size]?.find(b => b.id === selectedBottle) : null);

  const availableCaps = type === 'Spray' ? (currentBottle as any)?.caps || [] : [];
  const currentCapObj = availableCaps.find((c: any) => c.id === selectedCap);
  const previewImage = currentCapObj?.image || currentBottle?.image || (type === 'Spray' ? SPRAY_BOTTLES[0].image : (size ? OIL_BOTTLES[size]?.[0].image : ''));

  const handleBottleSelect = (bottleId: string) => {
    setSelectedBottle(bottleId);
    if (type === 'Spray') {
      setSelectedCap(null);
      setStep(2);
    } else {
      const bottleObj = (size ? OIL_BOTTLES[size]?.find(b => b.id === bottleId) : null);
      onConfirm({ bottle: bottleObj?.name || '', cap: 'Standard', concentration: 'Standard', image: bottleObj?.image || '' });
      onClose();
    }
  };

  const handleConfirm = () => {
    if (type === 'Spray' && selectedBottle && selectedCap) {
      onConfirm({ 
        bottle: currentBottle?.name || '', 
        cap: currentCapObj?.name || '', 
        concentration: selectedConcentration,
        image: currentCapObj?.image || currentBottle?.image || '' 
      });
      onClose();
    }
  };

  const bottlesToShow = type === 'Spray' ? SPRAY_BOTTLES : (size ? OIL_BOTTLES[size] || [] : []);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }} 
            animate={{ opacity: 1 }} 
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] bg-white"
            onClick={onClose}
          />
          
          <motion.div 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 10 }}
            className="fixed inset-0 z-[110] flex flex-col justify-between p-6 md:p-12 pointer-events-none"
          >
            <div className="flex-none pointer-events-auto flex items-center justify-between">
              <div className="flex items-center gap-8">
                <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-black">Studio</span>
                <div className="flex gap-2">
                  {[1, 2, 3].map((i) => (
                    <motion.div
                      key={i}
                      animate={{ scale: step === i ? 1.2 : 1, opacity: step === i ? 1 : 0.2 }}
                      className={`w-1 h-1 rounded-full bg-black`}
                    />
                  ))}
                </div>
              </div>
              <button 
                onClick={onClose}
                className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-gray-100 transition-colors"
                aria-label="Close"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 flex flex-col lg:flex-row items-center lg:justify-center gap-12 lg:gap-32 pointer-events-auto overflow-y-auto pt-20 pb-60 px-6">
              {/* Central Visual */}
              <div className="w-full max-w-[280px] md:max-w-sm lg:max-w-md pointer-events-none shrink-0">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={previewImage}
                    initial={{ opacity: 0, scale: 0.95 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 1.05 }}
                    transition={{ duration: 0.5 }}
                    className="aspect-square flex items-center justify-center"
                  >
                    <OptimizedImage 
                      src={previewImage} 
                      alt="Selection Preview" 
                      aspectRatio="h-full"
                      className="filter drop-shadow-xl" 
                    />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Selection Column */}
              <div className="w-full max-w-sm pointer-events-auto">
                <AnimatePresence mode="wait">
                  {step === 1 ? (
                    <motion.div key="step1" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                      <div className="space-y-1">
                        <h3 className="text-xl font-serif italic text-black">The Vessel</h3>
                        <p className="text-[9px] uppercase tracking-widest text-gray-400">Choose your base design</p>
                      </div>
                      <div className="space-y-2">
                        {bottlesToShow.map((b) => (
                          <button
                            key={b.id}
                            onClick={() => handleBottleSelect(b.id)}
                            className="w-full py-4 text-left flex items-center justify-between border-b border-gray-100 hover:border-black transition-all group"
                          >
                            <span className="text-xs uppercase tracking-[0.2em] font-medium text-gray-400 group-hover:text-black">{b.name}</span>
                            <ArrowRight size={14} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : step === 2 ? (
                    <motion.div key="step2" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                      <div className="space-y-1">
                        <button onClick={() => setStep(1)} className="text-[9px] uppercase tracking-widest text-mahogany mb-4 flex items-center gap-2">
                          <Minus size={10} /> Vessels
                        </button>
                        <h3 className="text-xl font-serif italic text-black">The Crown</h3>
                        <p className="text-[9px] uppercase tracking-widest text-gray-400">Select your finish</p>
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        {availableCaps.map((c) => (
                          <button
                            key={c.id}
                            onClick={() => { setSelectedCap(c.id); setStep(3); }}
                            className="group flex flex-col items-center gap-3 p-4 rounded-3xl hover:bg-gray-50 transition-colors"
                          >
                            <div className="w-full aspect-square flex items-center justify-center p-2">
                              <OptimizedImage 
                                src={c.image} 
                                alt={c.name} 
                                aspectRatio="h-full"
                              />
                            </div>
                            <span className="text-[10px] uppercase tracking-[0.15em] text-gray-400 group-hover:text-black">{c.name}</span>
                          </button>
                        ))}
                      </div>
                    </motion.div>
                  ) : (
                    <motion.div key="step3" initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} className="space-y-8">
                      <div className="space-y-1">
                        <button onClick={() => setStep(2)} className="text-[9px] uppercase tracking-widest text-mahogany mb-4 flex items-center gap-2">
                          <Minus size={10} /> Crowns
                        </button>
                        <h3 className="text-xl font-serif italic text-black">The Sillage</h3>
                        <p className="text-[9px] uppercase tracking-widest text-gray-400">Intensity of presence</p>
                      </div>
                      <div className="space-y-3">
                        {['Eau de Parfum', 'Parfum'].map((conc) => (
                          <button
                            key={conc}
                            onClick={() => setSelectedConcentration(conc)}
                            className={`w-full py-6 text-center rounded-full border transition-all ${
                              selectedConcentration === conc ? 'border-black bg-black text-white' : 'border-gray-100 text-gray-400 hover:border-black'
                            }`}
                          >
                            <span className="text-xs uppercase tracking-widest">{conc}</span>
                          </button>
                        ))}
                      </div>
                      <div className="pt-8 flex justify-center">
                        <button
                          onClick={handleConfirm}
                          className="px-12 py-5 bg-black text-white rounded-full text-[10px] font-bold uppercase tracking-[0.5em] hover:bg-mahogany transition-all shadow-xl"
                        >
                          Confirm Signature
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="flex-none flex justify-center pb-4">
               <p className="text-[10px] text-gray-200 tracking-[1em] uppercase select-none">Mubaraka Studio</p>
            </div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
