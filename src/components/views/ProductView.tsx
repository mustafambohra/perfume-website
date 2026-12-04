import { ArrowLeft, AlertCircle, Truck, Info, Plus as PlusIcon, Sparkles, Check, Volume2, VolumeX, Play, Pause } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useRef, useMemo } from 'react';
import { ProductCard } from '../ui/ProductCard';
import { Accordion } from '../ui/Accordion';
import { CustomizationDrawer } from '../ui/CustomizationDrawer';
import { Logo } from '../ui/Logo';
import { SEO } from '../SEO';
import { OptimizedImage } from '../ui/OptimizedImage';
import { PRODUCTS, SPRAY_BOTTLES, OIL_BOTTLES } from '../../constants';
import { Product, View, SelectedVariant } from '../../types';

interface ProductViewProps {
  selectedProduct: Product;
  selectedType: 'Oil' | 'Spray' | 'Molecule' | null;
  setSelectedType: (type: 'Oil' | 'Spray' | 'Molecule') => void;
  selectedSize: string | null;
  setSelectedSize: (size: string | null) => void;
  selectedConcentration: 'Eau de Parfum' | 'Parfum' | null;
  setSelectedConcentration: (concentration: 'Eau de Parfum' | 'Parfum') => void;
  OIL_SIZES: string[];
  SPRAY_SIZES: string[];
  SPRAY_CONCENTRATIONS: string[];
  MOLECULE_SIZES: string[];
  getPrice: (product: Product, type: 'Oil' | 'Spray' | 'Molecule' | null, size: string | null, concentration: string | null) => number;
  addToCart: (product: Product, variant: SelectedVariant, overrideImage?: string) => void;
  formatPrice: (price: number) => string;
  navigateTo: (view: View, product?: Product, gender?: 'Male' | 'Female' | 'Unisex' | 'All', category?: string) => void;
  setCurrentView: (view: View) => void;
}

export function ProductView({
  selectedProduct,
  selectedType,
  setSelectedType,
  selectedSize,
  setSelectedSize,
  selectedConcentration,
  setSelectedConcentration,
  OIL_SIZES,
  SPRAY_SIZES,
  SPRAY_CONCENTRATIONS,
  MOLECULE_SIZES,
  getPrice,
  addToCart,
  formatPrice,
  navigateTo,
  setCurrentView
}: ProductViewProps) {
  const isMolecule = selectedProduct.category === 'Perfumery';
  const [isCustomizationOpen, setIsCustomizationOpen] = useState(false);
  const [isMuted, setIsMuted] = useState(true);
  const [isPlaying, setIsPlaying] = useState(true);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [customization, setCustomization] = useState<{ bottle: string; cap: string; concentration: string; image: string } | null>(null);
  const [hasManuallyCustomized, setHasManuallyCustomized] = useState(false);
  const [showFloatingButton, setShowFloatingButton] = useState(false);
  const [activeImageIndex, setActiveImageIndex] = useState(0);
  const orderButtonRef = useRef<HTMLDivElement>(null);

  const productPrice = useMemo(() => {
    return getPrice(selectedProduct, isMolecule ? 'Molecule' : (selectedType || 'Spray'), selectedSize || '50 mL', selectedConcentration || 'Parfum');
  }, [selectedProduct, selectedType, selectedSize, selectedConcentration, isMolecule, getPrice]);

  const productSchema = {
    "@context": "https://schema.org/",
    "@type": "Product",
    "name": `MB ${selectedProduct.name}`,
    "image": selectedProduct.image,
    "description": selectedProduct.description,
    "brand": {
      "@type": "Brand",
      "name": "Maison Al Mubaraka"
    },
    "category": selectedProduct.category,
    "offers": {
      "@type": "Offer",
      "priceCurrency": "AED",
      "price": productPrice,
      "availability": "https://schema.org/InStock",
      "url": window.location.href
    }
  };

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowFloatingButton(!entry.isIntersecting);
      },
      { threshold: 0 }
    );

    if (orderButtonRef.current) {
      observer.observe(orderButtonRef.current);
    }

    return () => {
      if (orderButtonRef.current) {
        observer.unobserve(orderButtonRef.current);
      }
    };
  }, []);

  // Pre-select first customization option
  useEffect(() => {
    setHasManuallyCustomized(false);
    if (selectedType === 'Oil' && selectedSize) {
      const bottles = OIL_BOTTLES[selectedSize];
      if (bottles && bottles.length > 0) {
        setCustomization({
          bottle: bottles[0].name,
          cap: 'Standard',
          concentration: 'Standard',
          image: bottles[0].image
        });
      }
    } else if (selectedType === 'Spray') {
      const bottle = SPRAY_BOTTLES[0];
      const cap = bottle.caps[0];
      setCustomization({
        bottle: bottle.name,
        cap: cap.name,
        concentration: selectedConcentration || 'Parfum',
        image: cap.image
      });
    } else {
      setCustomization(null);
    }
  }, [selectedType, selectedSize]);

  return (
    <section className="pb-0">
      <SEO 
        title={`${selectedProduct.name} - Maison Al Mubaraka`}
        description={selectedProduct.description}
        image={selectedProduct.image}
        type="product"
        schema={productSchema}
      />
      <CustomizationDrawer 
        isOpen={isCustomizationOpen}
        onClose={() => setIsCustomizationOpen(false)}
        onConfirm={(data) => {
          setCustomization(data);
          if (data.concentration !== 'Standard') {
            setSelectedConcentration(data.concentration as any);
          }
          setHasManuallyCustomized(true);
        }}
        type={(selectedType === 'Molecule' ? 'Spray' : selectedType) || 'Spray'}
        size={selectedSize}
        currentCustomization={customization}
        defaultConcentration={selectedConcentration || 'Parfum'}
      />
      
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 items-start min-h-[auto] lg:min-h-screen">
        {/* Mobile-only Image Slider */}
        <div className="lg:hidden relative w-full h-[65vh] overflow-hidden bg-white border-b border-gray-100 order-1">
          <motion.div 
            className="flex h-full"
            animate={{ x: `-${activeImageIndex * 100}%` }}
            transition={{ type: "spring", stiffness: 300, damping: 30 }}
            drag="x"
            dragConstraints={{ left: 0, right: 0 }}
            onDragEnd={(_, info) => {
              if (info.offset.x < -50 && activeImageIndex === 0) setActiveImageIndex(1);
              if (info.offset.x > 50 && activeImageIndex === 1) setActiveImageIndex(0);
            }}
          >
            <div className="w-full h-full flex-shrink-0 relative">
              {(selectedProduct.isNewArrival || selectedProduct.isBestSeller) && (
                <div className="absolute top-8 left-8 z-20 flex flex-col gap-1.5 pointer-events-none">
                  {selectedProduct.isNewArrival && (
                    <span className="text-[8px] font-sans font-bold uppercase tracking-[0.2em] bg-black text-white px-3 py-1 rounded-sm shadow-xl">
                      NEW
                    </span>
                  )}
                  {selectedProduct.isBestSeller && (
                    <span className="text-[8px] font-sans font-bold uppercase tracking-[0.2em] bg-[#B49960] text-white px-3 py-1 rounded-sm shadow-xl">
                      BEST SELLER
                    </span>
                  )}
                </div>
              )}
              <OptimizedImage 
                src={customization?.image || selectedProduct.image} 
                alt={selectedProduct.name} 
                aspectRatio="h-full"
                referrerPolicy="no-referrer"
              />
            </div>
            <div className="w-full h-full flex-shrink-0 flex items-center justify-center bg-gray-50/30">
              <div className="w-60 h-80 overflow-hidden border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)]">
                <OptimizedImage 
                  src="https://ik.imagekit.io/fy8fm0juh/magnific_a-closeup-studio-shot-fea_2962563721.png" 
                  alt="Artistic Detail" 
                  aspectRatio="h-full"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>
          </motion.div>
          
          {/* Slider Dots */}
          <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex gap-3 z-10">
            {[0, 1].map((i) => (
              <button
                key={i}
                onClick={() => setActiveImageIndex(i)}
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  activeImageIndex === i ? 'bg-black w-4' : 'bg-black/20'
                }`}
                aria-label={`Go to image ${i + 1}`}
              />
            ))}
          </div>
        </div>

        {/* Desktop Sections: Artistic Detail */}
        <div className="hidden lg:flex h-screen items-center justify-center border-r border-gray-100 px-8 lg:order-1">
          <div className="w-40 h-60 md:w-52 md:h-80 overflow-hidden border border-gray-100 shadow-[0_4px_20px_rgba(0,0,0,0.02)] transition-transform hover:scale-[1.02] duration-500">
            <OptimizedImage 
              src="https://ik.imagekit.io/fy8fm0juh/magnific_a-closeup-studio-shot-fea_2962563721.png" 
              alt="Artistic Detail" 
              aspectRatio="h-full"
              referrerPolicy="no-referrer"
            />
          </div>
        </div>

        {/* Desktop Sections: Main Product Image */}
        <div className="hidden lg:block relative w-full h-screen border-r border-gray-100 overflow-hidden lg:order-2">
          {(selectedProduct.isNewArrival || selectedProduct.isBestSeller) && (
            <div className="absolute top-12 left-12 z-20 flex flex-col gap-2 pointer-events-none">
              {selectedProduct.isNewArrival && (
                <span className="text-[9px] font-sans font-bold uppercase tracking-[0.3em] bg-black text-white px-4 py-1.5 rounded-sm shadow-2xl">
                  NEW ARRIVAL
                </span>
              )}
              {selectedProduct.isBestSeller && (
                <span className="text-[9px] font-sans font-bold uppercase tracking-[0.3em] bg-[#B49960] text-white px-4 py-1.5 rounded-sm shadow-2xl">
                  BEST SELLER
                </span>
              )}
            </div>
          )}
          <OptimizedImage 
            src={customization?.image || selectedProduct.image} 
            alt={selectedProduct.name} 
            aspectRatio="h-full"
            referrerPolicy="no-referrer"
          />
        </div>

        {/* Right Section: Product Info */}
        <div className="flex flex-col items-center text-start md:text-center max-w-sm mx-auto pt-12 lg:pt-40 pb-20 lg:pb-0 px-6 lg:px-8 w-full order-3">
          <span className="text-black font-sans font-medium text-[10px] md:text-[11px] mb-3 md:mb-5 tracking-widest">Our Interpretation Series – Vol. 1</span>
          <h1 className="text-[20px] md:text-[26px] font-times font-normal mb-3 md:mb-5 tracking-normal px-4 text-[#B49960] leading-tight capitalize">
            MB {selectedProduct.name.toLowerCase()}
          </h1>
          
          <div className="mb-8 w-full flex justify-center items-center gap-2 text-[10px] md:text-[11px] font-sans font-light tracking-tight text-gray-800">
            <span className="capitalize">
              {isMolecule ? 'aroma chemical' : (selectedType === 'Spray' ? 'perfume spray' : 'perfume oil')}
            </span>
            {!isMolecule && (
              <>
                <span className="text-gray-300">•</span>
                <button 
                  onClick={() => {
                    const newType = selectedType === 'Spray' ? 'Oil' : 'Spray';
                    setSelectedType(newType);
                    if (newType === 'Oil') {
                      setSelectedSize('6 mL');
                      setSelectedConcentration(null as any);
                    } else {
                      setSelectedSize('50 mL');
                      setSelectedConcentration('Parfum');
                    }
                    setCustomization(null);
                    setHasManuallyCustomized(false);
                  }}
                  className="text-black border-b border-black/10 hover:border-black transition-colors capitalize"
                >
                  {selectedType === 'Spray' ? 'switch to oil' : 'switch to spray'}
                </button>
              </>
            )}
          </div>

          <AnimatePresence>
            {(selectedType || isMolecule) && (
              <motion.div 
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="mb-6 overflow-hidden w-full max-w-sm"
              >
                {!isMolecule && selectedType === 'Spray' && (
                  <div className="mb-5 w-full flex justify-center">
                    <div className="flex items-center gap-3">
                      <span className="text-[10px] font-normal tracking-wide text-black uppercase">
                        Intensity
                      </span>
                      <div className="flex gap-1">
                        {[...Array(4)].map((_, i) => (
                          <div
                            key={i}
                            className={`w-1.5 h-1.5 rounded-full border border-black ${
                              i < (selectedConcentration === 'Parfum' ? 3 : 2) 
                                ? 'bg-black' 
                                : 'bg-transparent'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                )}

                <div className="flex flex-wrap gap-2 justify-center">
                  {(isMolecule ? MOLECULE_SIZES : (selectedType === 'Oil' ? OIL_SIZES : SPRAY_SIZES)).map(size => {
                    const price = getPrice(selectedProduct, isMolecule ? 'Molecule' : selectedType, size, selectedConcentration);
                    if (price <= 0) return null;
                    
                    return (
                      <button 
                        key={size}
                        onClick={() => setSelectedSize(size)}
                        className={`px-3 py-2 rounded-md text-[10px] md:text-[11px] font-sans font-light transition-all border ${
                          selectedSize === size 
                            ? 'border-black text-black' 
                            : 'border-black/25 text-black/50 hover:border-black hover:text-black'
                        }`}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>

                {!isMolecule && selectedSize && (
                  <motion.div 
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="mt-6 w-full max-w-sm px-4 md:px-0"
                  >
                    <button 
                      onClick={() => {
                        setIsCustomizationOpen(true);
                      }}
                      className="flex items-center gap-4 px-4 py-3 rounded-md bg-white border border-black text-black w-full group hover:bg-gray-50 transition-colors"
                    >
                      <div className="w-7 h-7 flex items-center justify-center">
                        <Logo className="text-black" />
                      </div>
                      <div className="text-left flex-1">
                        <p className="text-[11px] md:text-[12px] font-sans font-medium tracking-tight">Add a personal touch</p>
                        <p className="text-[9px] md:text-[10px] text-gray-500 font-sans font-light">
                          {selectedType === 'Spray' ? 'Sillage, Caps & Bottles' : 'Personalized perfume oil flask'}
                        </p>
                      </div>
                      {!hasManuallyCustomized ? (
                        <PlusIcon size={16} className="text-black group-hover:scale-110 transition-transform" />
                      ) : customization && (
                        <div className="flex items-center gap-2 text-black border border-black/10 px-2 py-1 rounded-md text-[9px] font-sans font-normal uppercase tracking-widest">
                          <Sparkles size={10} />
                        </div>
                      )}
                    </button>
                    {hasManuallyCustomized && customization && (
                      <div className="mt-2 p-3 bg-cream/50 rounded-xl border border-mahogany/10 text-[10px] text-gray-600 flex justify-between items-center">
                        <span>
                          {customization.bottle} Bottle {selectedType === 'Spray' ? `+ ${customization.cap} Cap` : ''}
                        </span>
                        <button onClick={() => {
                          setCustomization(null);
                          setHasManuallyCustomized(false);
                        }} className="text-mahogany font-bold hover:underline">Remove</button>
                      </div>
                    )}
                  </motion.div>
                )}
              </motion.div>
            )}
          </AnimatePresence>

          <div ref={orderButtonRef} className="flex flex-col gap-3 w-full max-w-sm px-4 md:px-0">
                <button 
                  disabled={(!isMolecule && (!selectedType || !selectedSize || (selectedType === 'Spray' && !selectedConcentration))) || (isMolecule && !selectedSize)}
                  onClick={() => {
                    const effectiveType = isMolecule ? 'Molecule' : selectedType;
                    const currentPrice = getPrice(selectedProduct, effectiveType, selectedSize, selectedConcentration);
                    const variant: SelectedVariant = {
                      type: isMolecule ? 'Molecule' : (selectedType === 'Oil' ? 'Oil' : (selectedConcentration === 'Parfum' ? 'Parfum' : 'EDP')),
                      size: selectedSize || '',
                      price: currentPrice
                    };
                    addToCart(selectedProduct, variant, customization?.image);
                  }}
                  className={`w-full py-4 px-6 rounded-md font-sans font-normal transition-all flex justify-between items-center ${
                    (isMolecule && selectedSize) || (selectedType && selectedSize && (selectedType === 'Oil' || selectedConcentration))
                      ? 'bg-[#333333] text-white' 
                      : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                  }`}
                >
                  <span className="text-[12px] md:text-[13px] font-light">
                    {(isMolecule && selectedSize) || (selectedType && selectedSize && (selectedType === 'Oil' || selectedConcentration)) ? 'Order' : 'Select options'}
                  </span>
                  {((isMolecule && selectedSize) || (selectedType && selectedSize && (selectedType === 'Oil' || selectedConcentration))) && (
                    <div className="flex flex-col items-end leading-tight">
                      <span className="text-[12px] md:text-[13px] font-normal tracking-wide">
                        {formatPrice(getPrice(selectedProduct, isMolecule ? 'Molecule' : selectedType, selectedSize, selectedConcentration))}
                      </span>
                      <span className="text-[8px] md:text-[9px] font-light opacity-75 normal-case">
                        Tax included
                      </span>
                    </div>
                  )}
                </button>
          </div>
        </div>
      </div>

      {/* Floating Order Button */}
      <AnimatePresence>
        {showFloatingButton && (
          <motion.div 
            initial={{ y: 100, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 100, opacity: 0 }}
            className="fixed bottom-8 left-1/2 -translate-x-1/2 z-50 w-full max-w-md px-4"
          >
              <button 
                disabled={(!isMolecule && (!selectedType || !selectedSize || (selectedType === 'Spray' && !selectedConcentration))) || (isMolecule && !selectedSize)}
                onClick={() => {
                  const effectiveType = isMolecule ? 'Molecule' : selectedType;
                  const currentPrice = getPrice(selectedProduct, effectiveType, selectedSize, selectedConcentration);
                  const variant: SelectedVariant = {
                    type: isMolecule ? 'Molecule' : (selectedType === 'Oil' ? 'Oil' : (selectedConcentration === 'Parfum' ? 'Parfum' : 'EDP')),
                    size: selectedSize || '',
                    price: currentPrice
                  };
                  addToCart(selectedProduct, variant, customization?.image);
                }}
                className={`w-full py-4 px-8 rounded-md font-sans font-normal transition-all flex justify-between items-center ${
                  (isMolecule && selectedSize) || (selectedType && selectedSize && (selectedType === 'Oil' || selectedConcentration))
                    ? 'bg-[#333333] text-white shadow-2xl' 
                    : 'bg-gray-100 text-gray-300 cursor-not-allowed'
                }`}
              >
                <div className="flex flex-col items-start translate-y-0.5">
                  <span className="text-[12px] font-light tracking-wider">Order</span>
                </div>
                {((isMolecule && selectedSize) || (selectedType && selectedSize && (selectedType === 'Oil' || selectedConcentration))) && (
                  <div className="flex flex-col items-end leading-tight">
                    <span className="text-[12px] font-normal tracking-wide">
                      {formatPrice(getPrice(selectedProduct, isMolecule ? 'Molecule' : selectedType, selectedSize, selectedConcentration))}
                    </span>
                    <span className="text-[8px] font-light opacity-75 normal-case">
                      Tax included
                    </span>
                  </div>
                )}
              </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Cinematic Hero Video Section */}
      <section className="relative h-screen flex items-center justify-center overflow-hidden bg-black">
        <div className="absolute inset-0 z-0">
          <video 
            ref={videoRef}
            autoPlay 
            loop 
            muted={isMuted}
            playsInline
            className="w-full h-full object-cover brightness-[0.4]"
          >
            <source src="https://ik.imagekit.io/fy8fm0juh/Mubaraka.mov" type="video/mp4" />
          </video>
        </div>

          <div className="relative z-10 text-center px-4">
            <h2 className="text-white text-[18px] md:text-[24px] font-times font-normal leading-tight max-w-4xl mx-auto tracking-wide">
              Crafted in Dietlikon, Switzerland. Brought to you by AL MUBARAKA
            </h2>
          </div>

        {/* Video Controls */}
        <div className="absolute bottom-10 left-10 z-20 flex items-center gap-2">
          <button 
            onClick={() => {
              if (videoRef.current) {
                if (isMuted) {
                  videoRef.current.muted = false;
                  setIsMuted(false);
                } else {
                  videoRef.current.muted = true;
                  setIsMuted(true);
                }
              }
            }}
            className="w-10 h-10 flex items-center justify-center bg-black/40 backdrop-blur-md border border-white/10 rounded-sm text-white hover:bg-black/60 transition-colors"
          >
            {isMuted ? <VolumeX size={16} /> : <Volume2 size={16} />}
          </button>
          <button 
            onClick={() => {
              if (videoRef.current) {
                if (isPlaying) {
                  videoRef.current.pause();
                  setIsPlaying(false);
                } else {
                  videoRef.current.play();
                  setIsPlaying(true);
                }
              }
            }}
            className="w-10 h-10 flex items-center justify-center bg-black/40 backdrop-blur-md border border-white/10 rounded-sm text-white hover:bg-black/60 transition-colors"
          >
            {isPlaying ? <Pause size={16} /> : <Play size={16} />}
          </button>
        </div>
      </section>

      {/* Dior-style Editorial Section */}
      <section className="flex flex-col md:flex-row w-full bg-white overflow-hidden">
        {/* Left: Text Content (55.56%) */}
        <div className="w-full md:w-[55.56%] flex flex-col justify-center items-center py-24 px-8 md:px-16 lg:px-24 text-center">
          <div className="flex flex-col items-center">
            <span className="text-[10px] md:text-[11px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 mb-6 block">The fragrance</span>
            <h2 className="text-[20px] md:text-[28px] font-times font-normal mb-10 tracking-tight leading-tight text-[#B49960] max-w-xl uppercase">
              MB {selectedProduct.name}
            </h2>
            <p className="text-[11px] md:text-[13px] text-gray-500 leading-relaxed font-sans font-light mb-16 max-w-lg mx-auto">
              {selectedProduct.description}
            </p>
            
            {(() => {
              const filterValidNotes = (arr: any) => {
                if (!Array.isArray(arr)) return [];
                return arr
                  .map((s: any) => (typeof s === 'string' ? s.trim() : ''))
                  .filter((s: string) => s && !s.toLowerCase().startsWith('loading'));
              };

              const topNotes = filterValidNotes(selectedProduct.notes?.top);
              const middleNotes = filterValidNotes(selectedProduct.notes?.middle);
              const baseNotes = filterValidNotes(selectedProduct.notes?.base);
              const hasAnyNotes = topNotes.length > 0 || middleNotes.length > 0 || baseNotes.length > 0;

              if (!hasAnyNotes) return null;

              return (
                <div className="w-full max-w-xl pt-12 border-t border-gray-100 mb-12">
                  <h3 className="font-sans font-normal text-[9px] md:text-[10px] uppercase tracking-[0.3em] text-black mb-10">Fragrance Notes</h3>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-10">
                    {topNotes.length > 0 && (
                      <div>
                        <p className="text-black uppercase text-[8px] md:text-[9px] font-normal mb-3 tracking-[0.2em]">Top Notes</p>
                        <p className="text-gray-500 text-[10px] md:text-[11px] leading-relaxed font-sans font-light uppercase tracking-tight">
                          {topNotes.join(', ')}
                        </p>
                      </div>
                    )}
                    {middleNotes.length > 0 && (
                      <div>
                        <p className="text-black uppercase text-[8px] md:text-[9px] font-normal mb-3 tracking-[0.2em]">Middle Notes</p>
                        <p className="text-gray-500 text-[10px] md:text-[11px] leading-relaxed font-sans font-light uppercase tracking-tight">
                          {middleNotes.join(', ')}
                        </p>
                      </div>
                    )}
                    {baseNotes.length > 0 && (
                      <div>
                        <p className="text-black uppercase text-[8px] md:text-[9px] font-normal mb-3 tracking-[0.2em]">Base Notes</p>
                        <p className="text-gray-500 text-[10px] md:text-[11px] leading-relaxed font-sans font-light uppercase tracking-tight">
                          {baseNotes.join(', ')}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}
          </div>
        </div>

        {/* Right: Image (44.44%) */}
        <div className="w-full md:w-[44.44%] relative overflow-hidden bg-gray-50 h-[105vh]">
          <OptimizedImage 
            src="https://ik.imagekit.io/fy8fm0juh/freepik__a-minimalist-product-shot-featuring-img2-the-bottl__59308.png" 
            alt="Fragrance details" 
            aspectRatio="h-full"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>

      {/* Personalization Editorial Section */}
      <section className="flex flex-col md:flex-row-reverse w-full bg-white overflow-hidden">
        {/* Right Content area: Centered text (55.56%) */}
        <div className="w-full md:w-[55.56%] flex flex-col justify-center items-center py-24 px-8 md:px-16 lg:px-24 text-center">
          <div className="flex flex-col items-center">
            <span className="text-[10px] md:text-[11px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 mb-6 block">The personalisation</span>
            <h2 className="text-[20px] md:text-[28px] font-sans mb-8 tracking-tight leading-tight text-black max-w-xl uppercase">
              Signature touch
            </h2>
            <p className="text-[11px] md:text-[13px] text-gray-500 leading-relaxed font-sans font-light mb-10 max-w-lg mx-auto">
              A curated collection of signature caps and bottles that echo our perfumery codes – polished metal, deep onyx, and engraved details – bringing a tailored finishing touch to every bottle.
            </p>
            
            <button 
              onClick={() => setIsCustomizationOpen(true)}
              className="text-[10px] md:text-[11px] uppercase tracking-[0.2em] font-sans font-normal border-b border-black/10 pb-0.5 hover:border-black transition-colors"
            >
              Discover
            </button>
          </div>
        </div>

        {/* Left: Image (44.44%) */}
        <div className="w-full md:w-[44.44%] relative overflow-hidden bg-gray-50 h-[105vh]">
          <OptimizedImage 
            src="https://ik.imagekit.io/fy8fm0juh/magnific_a-closeup-studio-shot-fea_2907748525.png" 
            alt="Personalization signature touch" 
            aspectRatio="h-full"
            referrerPolicy="no-referrer"
          />
        </div>
      </section>

      {/* Discovery Section: Info & Similar */}
      <div className="mt-24 max-w-7xl mx-auto px-4">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-24">
          {/* Left Column: Info Dropdowns */}
          <div>
            <div className="flex items-center gap-4 mb-10">
              <div className="w-8 h-px bg-black/10" />
              <h2 className="text-[10px] md:text-[11px] font-sans font-normal uppercase tracking-[0.3em] text-black">Information</h2>
            </div>
            <div className="space-y-2">
              <Accordion title="Disclaimer" icon={AlertCircle}>
                Our fragrances are inspired by famous brands but are not associated with them. We use high-quality ingredients to create similar scent profiles that offer a luxurious experience at an accessible price point.
              </Accordion>
              <Accordion title="Shipping & Returns" icon={Truck}>
                <p className="mb-2">Free shipping all over UAE for orders above 250AED.</p>
                <p className="mb-2">International shipping is available and calculated at checkout.</p>
                <p>Returns are accepted within 7 days of delivery if the product is in its original, unopened packaging.</p>
              </Accordion>
              <Accordion title="How to Use" icon={Info}>
                <p className="mb-2"><strong>Oils:</strong> Use the glass applicator to dab onto pulse points such as wrists, neck, and behind ears. Do not rub, as this can break down the fragrance molecules.</p>
                <p><strong>Sprays:</strong> Hold the bottle 6-8 inches away from your body and mist onto skin or clothing. For longer-lasting scent, apply to moisturized skin.</p>
              </Accordion>
            </div>
          </div>

          {/* Right Column: Layer With */}
          <div>
            <div className="flex items-center gap-4 mb-10">
              <div className="w-8 h-px bg-black/10" />
              <h2 className="text-[10px] md:text-[11px] font-sans font-normal uppercase tracking-[0.3em] text-black">Layer With</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-8">
              {PRODUCTS.filter(p => p.id !== selectedProduct.id).slice(0, 2).map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  formatPrice={formatPrice}
                  onClick={() => {
                    navigateTo('product', product);
                    window.scrollTo(0, 0);
                  }} 
                />
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Section: Similar Perfumes */}
        {PRODUCTS.filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id).length > 0 && (
          <div className="mt-24 pt-24 border-t border-gray-100">
            <div className="flex items-center gap-4 mb-12">
              <div className="w-8 h-px bg-black/10" />
              <h2 className="text-[10px] md:text-[11px] font-sans font-normal uppercase tracking-[0.3em] text-black">Similar Perfumes</h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-8">
              {PRODUCTS.filter(p => p.category === selectedProduct.category && p.id !== selectedProduct.id).slice(0, 4).map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  formatPrice={formatPrice}
                  onClick={() => {
                    navigateTo('product', product);
                    window.scrollTo(0, 0);
                  }} 
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
