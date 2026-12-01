import { motion } from 'motion/react';
import { ProductCard } from '../ui/ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { OptimizedImage } from '../ui/OptimizedImage';
import { Product, View, SelectedVariant } from '../../types';

interface GiftSetsViewProps {
  products: Product[];
  isLoading?: boolean;
  navigateTo: (view: View, product?: Product) => void;
  addToCart: (product: Product, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
}

export function GiftSetsView({
  products,
  isLoading,
  navigateTo,
  addToCart,
  formatPrice
}: GiftSetsViewProps) {
  // Filtering for gift sets or simulating with specific products
  const giftSets = products.filter(p => p.category.toLowerCase().includes('gift') || p.category.toLowerCase().includes('set'));

  return (
    <section className="pt-24 min-h-screen">
      {/* Editorial Hero */}
      <div className="relative h-[80vh] w-full overflow-hidden mb-24">
        <OptimizedImage 
          src="https://images.unsplash.com/photo-1592945403244-b3fbafd7f539?auto=format&fit=crop&q=80&w=2000" 
          alt="Gift Sets" 
          aspectRatio="h-full"
          referrerPolicy="no-referrer"
        />
        <div className="absolute inset-0 bg-black/40" />
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-4">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-cream text-[10px] font-bold uppercase tracking-[0.6em] mb-6"
          >
            Art of Gifting
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-cream text-4xl md:text-7xl font-serif font-light uppercase tracking-[0.2em] mb-8 leading-tight"
          >
            Exquisite <br /> Collections
          </motion.h1>
          <motion.p 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
            className="text-cream/80 max-w-xl mx-auto text-sm md:text-lg font-light leading-relaxed mb-12"
          >
            Discover curated sets that combine our most legendary releases with bespoke accessories, presented in signature Maison packaging.
          </motion.p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-32">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-12 gap-y-24">
          {isLoading ? (
            Array(3).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
          ) : giftSets.length > 0 ? (
            giftSets.map((product, index) => (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                key={product.id}
              >
                <ProductCard 
                  product={product} 
                  formatPrice={formatPrice}
                  onClick={() => navigateTo('product', product)} 
                />
              </motion.div>
            ))
          ) : (
            <div className="col-span-full text-center py-32 border border-gray-100 rounded-[3rem]">
              <p className="text-gray-400 font-serif italic text-lg mb-8 outline-none">Private collections are currently being curated.</p>
              <button 
                onClick={() => navigateTo('collections')}
                className="text-black font-bold border-b-2 border-black pb-2 hover:opacity-60 transition-opacity uppercase tracking-widest text-[10px]"
              >
                Explore the Main Registry
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
