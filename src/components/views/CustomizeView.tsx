import { motion } from 'motion/react';
import { Palette, Share2, Sparkles, Wand2 } from 'lucide-react';
import { OptimizedImage } from '../ui/OptimizedImage';
import { View } from '../../types';

interface CustomizeViewProps {
  onOpenStudio: () => void;
  navigateTo: (view: View) => void;
}

export function CustomizeView({ onOpenStudio, navigateTo }: CustomizeViewProps) {
  return (
    <section className="pt-24 md:pt-36 pb-12 overflow-hidden">
      {/* Hero Section */}
      <div className="max-w-7xl mx-auto px-4 grid grid-cols-1 lg:grid-cols-2 gap-16 items-center mb-32">
        <motion.div
          initial={{ opacity: 0, x: -30 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.8 }}
        >
          <span className="text-mahogany font-bold tracking-[0.4em] uppercase text-[10px] mb-6 block">The Atelier</span>
          <h1 className="text-4xl md:text-7xl font-serif font-bold uppercase tracking-tight mb-8 leading-[1.1]">
            Your Signature.<br />
            Our Craft.
          </h1>
          <p className="text-gray-600 text-lg leading-relaxed mb-10 max-w-lg">
            Elevate your presence with a bottle that is uniquely yours. From the heavy crystal vessel to the hand-finished crown, every detail is selected by you, for you.
          </p>
          <button 
            onClick={onOpenStudio}
            className="bg-black text-white px-12 py-5 rounded-full font-serif font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-mahogany transition-all shadow-2xl shadow-black/10"
          >
            Start Designing
          </button>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 1, delay: 0.2 }}
          className="relative aspect-square"
        >
          <div className="absolute inset-0 bg-gray-50 rounded-[4rem] transform rotate-3" />
          <div className="absolute inset-0 bg-white border border-gray-100 rounded-[4rem] p-12 shadow-inner overflow-hidden">
             <OptimizedImage 
              src="https://ik.imagekit.io/fy8fm0juh/1B619F4B-FF84-4D1D-BD36-D68DEFDBF042.png" 
              alt="Custom Bottle Preview" 
              aspectRatio="h-full"
              className="filter drop-shadow-2xl scale-110"
              referrerPolicy="no-referrer"
            />
          </div>
          {/* Floating Accents */}
          <motion.div 
            animate={{ y: [0, -20, 0] }}
            transition={{ duration: 4, repeat: Infinity, ease: "easeInOut" }}
            className="absolute -top-6 -right-6 p-6 bg-white rounded-3xl shadow-xl border border-gray-50"
          >
            <Sparkles className="text-mahogany" size={24} />
          </motion.div>
        </motion.div>
      </div>

      {/* Features Grid */}
      <div className="bg-black py-32">
        <div className="max-w-7xl mx-auto px-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-16">
            <div className="space-y-6">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                <Palette className="text-white" size={24} />
              </div>
              <h3 className="text-white text-xl font-serif">Curated Vessels</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Choose from our library of hand-polished crystal and glass vessels, each with its own weight and story.
              </p>
            </div>
            <div className="space-y-6">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                <Wand2 className="text-white" size={24} />
              </div>
              <h3 className="text-white text-xl font-serif">Metalic Crowns</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Pair your bottle with a weighted crown in gold, silver, or matte black to complete the silhouette.
              </p>
            </div>
            <div className="space-y-6">
              <div className="w-12 h-12 bg-white/10 rounded-2xl flex items-center justify-center">
                <Share2 className="text-white" size={24} />
              </div>
              <h3 className="text-white text-xl font-serif">Aged Concentrations</h3>
              <p className="text-gray-500 text-sm leading-relaxed">
                Finalize your creation by selecting the concentration that matches your desired intensity and sillage.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Final CTA */}
      <div className="py-32 bg-white text-center">
        <div className="max-w-3xl mx-auto px-4">
          <h2 className="text-3xl md:text-5xl font-serif font-bold mb-8 uppercase tracking-widest">Reserved for the Bold</h2>
          <p className="text-gray-500 text-lg mb-12">
            The Signature Touch is not just a perfume. It is your olfactive identity, encased in a masterpiece of design.
          </p>
          <button 
            onClick={onOpenStudio}
            className="border-2 border-black text-black px-16 py-5 rounded-full font-serif font-bold uppercase tracking-[0.3em] text-[10px] hover:bg-black hover:text-white transition-all"
          >
            Open the Studio
          </button>
        </div>
      </div>
    </section>
  );
}
