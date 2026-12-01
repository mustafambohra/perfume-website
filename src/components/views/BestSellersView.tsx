import { motion } from 'motion/react';
import { ProductCard } from '../ui/ProductCard';
import { ProductCardSkeleton } from '../ui/Skeleton';
import { Product, View, SelectedVariant } from '../../types';

interface BestSellersViewProps {
  products: Product[];
  isLoading?: boolean;
  navigateTo: (view: View, product?: Product) => void;
  addToCart: (product: Product, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
}

export function BestSellersView({
  products,
  isLoading,
  navigateTo,
  addToCart,
  formatPrice
}: BestSellersViewProps) {
  // Simulating best sellers by taking the first 6 products
  const bestSellers = products.slice(0, 6);

  return (
    <section className="pt-24 min-h-screen">
      {/* Hero Header */}
      <div className="relative h-[50vh] flex items-center justify-center overflow-hidden mb-24">
        <div className="absolute inset-0 bg-neutral-900" />
        <div className="relative z-10 text-center px-4">
          <motion.span 
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-cream/60 text-[10px] font-bold uppercase tracking-[0.5em] mb-4 block"
          >
            The Gold Standard
          </motion.span>
          <motion.h1 
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="text-cream text-5xl md:text-7xl font-serif font-light uppercase tracking-[0.2em]"
          >
            Best Sellers
          </motion.h1>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 pb-24">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-24">
          {isLoading ? (
            Array(6).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
          ) : (
            bestSellers.map((product, index) => (
              <motion.div
                initial={{ opacity: 0, y: 40 }}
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
          )}
        </div>
      </div>
    </section>
  );
}
