import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Sparkles, Bot, ArrowRight, Loader2, CheckCircle2 } from 'lucide-react';
import { ProductCard } from '../ui/ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { JarvisSphere } from '../ui/JarvisSphere';
import { Logo } from '../ui/Logo';
import { SEO } from '../SEO';
import { OptimizedImage } from '../ui/OptimizedImage';
import { Product, View, SelectedVariant } from '../../types';
import { newsletterService } from '../../services/newsletterService';

interface HomeViewProps {
  products: Product[];
  isLoading?: boolean;
  businessMode?: boolean;
  navigateTo: (view: View, product?: Product, gender?: 'Male' | 'Female' | 'Unisex' | 'All', category?: string) => void;
  formatPrice: (price: number) => string;
  addToCart: (product: Product, variant: SelectedVariant) => void;
}

export function HomeView({ products, isLoading, businessMode, navigateTo, formatPrice, addToCart }: HomeViewProps) {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const [submittingNewsletter, setSubmittingNewsletter] = useState(false);
  const [newsletterSuccess, setNewsletterSuccess] = useState(false);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newsletterEmail || submittingNewsletter) return;

    setSubmittingNewsletter(true);
    try {
      await newsletterService.subscribe(newsletterEmail);
      setNewsletterSuccess(true);
      setNewsletterEmail('');
      setTimeout(() => setNewsletterSuccess(false), 5000);
    } catch (error) {
      console.error('Newsletter error:', error);
    } finally {
      setSubmittingNewsletter(false);
    }
  };

  const orgSchema = {
    "@context": "https://schema.org",
    "@type": "Organization",
    "name": "Maison Al Mubaraka",
    "url": "https://almubaraka.com",
    "logo": "https://almubaraka.com/logo.png",
    "contactPoint": {
      "@type": "ContactPoint",
      "telephone": "+971-4-226-6699",
      "contactType": "customer service",
      "areaServed": "AE",
      "availableLanguage": ["Arabic", "English"]
    },
    "sameAs": [
      "https://instagram.com/maisonalmubaraka",
      "https://facebook.com/maisonalmubaraka"
    ]
  };

  return (
    <>
      <SEO 
        title="Maison Al Mubaraka | Luxury Heritage Perfumery Dubai"
        description="Experience the finest collection of luxury perfume oils, molecules, and sprays. Maison Al Mubaraka brings centuries of heritage to modern perfumery in Dubai."
        schema={orgSchema}
      />
      {/* Hero Section */}
      <section className="relative w-full mt-24 px-[25px] pt-[20px] pb-[40px] grid grid-cols-2 gap-[30px] bg-white overflow-hidden">
        <div 
          className="flex flex-col space-y-4 h-full cursor-pointer group"
          onClick={() => navigateTo('collections')}
        >
          <div className="relative h-[85vh] overflow-hidden bg-gray-50">
            <OptimizedImage 
              src="https://ik.imagekit.io/fy8fm0juh/magnific_a-closeup-studio-shot-fea_2907859214.png?updatedAt=1777735823754" 
              alt="Minimalist Perfume Detail 1" 
              aspectRatio="h-full"
              className="transition-transform duration-1000 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col items-start space-y-1">
            <h2 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black flex items-center gap-1.5">
              <span>Brand Inspirations</span>
              <span className="text-[9px] uppercase tracking-[0.15em] font-light text-black/40 group-hover:text-black transition-colors">→</span>
            </h2>
            <p className="text-[9px] md:text-[11px] font-sans font-normal tracking-tight text-black/70">
              Our most loved scents, curated for you.
            </p>
          </div>
        </div>
        <div 
          className="flex flex-col space-y-4 h-full cursor-pointer group"
          onClick={() => navigateTo('collections')}
        >
          <div className="relative h-[85vh] overflow-hidden bg-gray-50">
            <OptimizedImage 
              src="https://ik.imagekit.io/fy8fm0juh/pexels-nord6-16321824.jpg?updatedAt=1777578629563" 
              alt="Minimalist Perfume Detail 2" 
              aspectRatio="h-full"
              className="transition-transform duration-1000 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col items-start space-y-1">
            <h3 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black flex items-center gap-1.5">
              <span>Old Heritage</span>
              <span className="text-[9px] uppercase tracking-[0.15em] font-light text-black/40 group-hover:text-black transition-colors">→</span>
            </h3>
            <p className="text-[9px] md:text-[11px] font-sans font-normal tracking-tight text-black/70">
              Pure dehnl-oud oil
            </p>
          </div>
        </div>
      </section>

      {/* Featured Products - Editorial Layout */}
      <section className="relative w-full px-[25px] mt-[10px] mb-[60px] bg-white overflow-hidden">
        <div className="flex flex-col items-start space-y-6 w-full">
          <div className="flex flex-col items-start space-y-1">
            <h2 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black uppercase">
              New Arrivals
            </h2>
            <p className="text-[9px] md:text-[11px] font-sans font-light tracking-tight text-gray-500">
              Explore our newest perfume creations and signature formulations
            </p>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-[30px] w-full">
            {isLoading ? (
              Array(4).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
            ) : (
              products.slice(0, 4).map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  businessMode={businessMode}
                  formatPrice={formatPrice}
                  nameColor="text-[#B49960]"
                  onClick={() => navigateTo('product', product)} 
                />
              ))
            )}
          </div>
        </div>
      </section>

      {/* New Arrivals for Perfumery */}
      <section className="relative w-full px-[25px] mt-[10px] mb-[60px] bg-white overflow-hidden">
        <div className="relative w-full h-[85vh] md:h-[95vh] overflow-hidden bg-gray-50 mb-6">
          <video 
            autoPlay 
            loop 
            muted 
            playsInline
            className="w-full h-full object-cover"
          >
            <source src="https://ik.imagekit.io/fy8fm0juh/0504.mov" type="video/mp4" />
          </video>
        </div>
        
        <div className="flex flex-col items-start space-y-1">
          <h3 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black uppercase">
            New arrivals for perfumery
          </h3>
          <p className="text-[9px] md:text-[11px] font-sans font-light tracking-tight text-gray-500">
            3% Hedione molecule for space and diffusion
          </p>
          <button 
            onClick={() => navigateTo('collections', undefined, 'All', 'Perfumery')}
            className="mt-4 text-[9px] uppercase tracking-[0.2em] font-light border-b border-black/10 pb-0.5 hover:border-black transition-colors"
          >
            Discover
          </button>
        </div>
      </section>

      {/* Gender Collections Section - Editorial Layout */}
      <section className="relative w-full px-[25px] mt-[60px] mb-[120px] grid grid-cols-1 md:grid-cols-3 gap-[30px] bg-white overflow-hidden">
        <div 
          className="flex flex-col cursor-pointer group"
          onClick={() => navigateTo('collections', undefined, 'Male')}
        >
          <div className="relative aspect-[3/4] overflow-hidden bg-gray-50 mb-4">
            <OptimizedImage 
              src="https://eclecticlight.co/wp-content/uploads/2018/09/royervercingetorixcaesar.jpg?w=1024" 
              alt="Male Collection" 
              aspectRatio="aspect-[3/4]"
              className="transition-transform duration-1000 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col">
            <h3 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black uppercase">For Him</h3>
            <span className="text-[9px] uppercase tracking-[0.2em] font-light border-b border-black/10 pb-0.5 self-start group-hover:border-black transition-colors mt-2">
              Browse
            </span>
          </div>
        </div>

        <div 
          className="flex flex-col cursor-pointer group"
          onClick={() => navigateTo('collections', undefined, 'Unisex')}
        >
          <div className="relative aspect-[3/4] overflow-hidden bg-gray-50 mb-4">
            <OptimizedImage 
              src="https://render.fineartamerica.com/images/images-profile-flow/400/images/artworkimages/mediumlarge/3/old-smithfield-market-art-dozen.jpg" 
              alt="Unisex Collection" 
              aspectRatio="aspect-[3/4]"
              className="transition-transform duration-1000 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col">
            <h3 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black uppercase">Unisex</h3>
            <span className="text-[9px] uppercase tracking-[0.2em] font-light border-b border-black/10 pb-0.5 self-start group-hover:border-black transition-colors mt-2">
              Browse
            </span>
          </div>
        </div>

        <div 
          className="flex flex-col cursor-pointer group"
          onClick={() => navigateTo('collections', undefined, 'Female')}
        >
          <div className="relative aspect-[3/4] overflow-hidden bg-gray-50 mb-4">
            <OptimizedImage 
              src="https://s26162.pcdn.co/wp-content/uploads/2025/10/HEDD_2024_UT_240124_TAGPAR_03071RC_3000-1.jpg" 
              alt="Female Collection" 
              aspectRatio="aspect-[3/4]"
              className="transition-transform duration-1000 group-hover:scale-105"
              referrerPolicy="no-referrer"
            />
          </div>
          <div className="flex flex-col">
            <h3 className="text-[10px] md:text-[12px] font-sans font-normal tracking-tight text-black uppercase">For Her</h3>
            <span className="text-[9px] uppercase tracking-[0.2em] font-light border-b border-black/10 pb-0.5 self-start group-hover:border-black transition-colors mt-2">
              Browse
            </span>
          </div>
        </div>
      </section>

      {/* Newsletter - Minimal Editorial */}
      <section className="py-24 px-[25px] bg-white text-center">
        <div className="max-w-xl mx-auto flex flex-col items-center space-y-8">
          <div className="space-y-2">
            <h2 className="text-[11px] md:text-[13px] font-sans font-normal uppercase tracking-[0.3em] text-black">Join the Inner Circle</h2>
            <p className="text-[9px] md:text-[11px] font-sans font-light text-gray-400 tracking-tight">Stay updated on our latest creations and stories.</p>
          </div>
          
          {newsletterSuccess ? (
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-[11px] md:text-sm font-sans font-light italic text-gray-500"
            >
              Subscription confirmed.
            </motion.div>
          ) : (
            <form className="flex w-full max-w-md border-b border-black/10 py-2 focus-within:border-black transition-colors" onSubmit={handleNewsletterSubmit}>
              <input 
                type="email" 
                required
                value={newsletterEmail}
                onChange={(e) => setNewsletterEmail(e.target.value)}
                placeholder="Email Address" 
                className="flex-1 bg-transparent outline-none text-[10px] md:text-[12px] font-sans font-light tracking-tight placeholder:text-gray-300"
              />
              <button 
                disabled={submittingNewsletter}
                className="text-[9px] uppercase tracking-[0.2em] font-light hover:opacity-50 transition-opacity disabled:opacity-30"
              >
                {submittingNewsletter ? '...' : 'Subscribe'}
              </button>
            </form>
          )}
        </div>
      </section>
    </>
  );
}

