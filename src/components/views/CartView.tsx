import { motion, AnimatePresence } from 'motion/react';
import { Minus, Plus, X, ArrowRight, Gift, ShoppingBag, Check } from 'lucide-react';
import { CartItem, View, SelectedVariant, Product } from '../../types';
import { OptimizedImage } from '../ui/OptimizedImage';
import { useState } from 'react';

interface CartViewProps {
  cart: CartItem[];
  updateQuantity: (id: string, variant: SelectedVariant, delta: number) => void;
  removeFromCart: (id: string, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
  cartTotal: number;
  navigateTo: (view: View, product?: Product, gender?: 'Male' | 'Female' | 'Unisex' | 'All') => void;
}

export function CartView({ 
  cart, 
  updateQuantity, 
  removeFromCart, 
  formatPrice, 
  cartTotal,
  navigateTo 
}: CartViewProps) {
  const [addGiftWrapping, setAddGiftWrapping] = useState(false);
  const FREE_SHIPPING_THRESHOLD = 150;
  const GIFT_WRAPPING_PRICE = 5;

  const totalWithExtras = cartTotal + (addGiftWrapping ? GIFT_WRAPPING_PRICE : 0);
  const shippingProgress = Math.min(100, (cartTotal / FREE_SHIPPING_THRESHOLD) * 100);

  if (cart.length === 0) {
    return (
      <div className="pt-40 max-w-7xl mx-auto px-8 text-center min-h-[70vh] flex flex-col items-center justify-center">
        <ShoppingBag size={32} className="text-gray-100 mb-8 stroke-[1]" />
        <h1 className="text-[20px] md:text-[28px] font-serif mb-6 uppercase tracking-[0.2em] text-black">Empty Collection</h1>
        <p className="text-gray-400 mb-12 max-w-sm mx-auto leading-relaxed text-[11px] uppercase tracking-widest font-normal italic">
          Your curation journey awaits. Discover scents that resonate with your heritage.
        </p>
        <button 
          onClick={() => navigateTo('collections')}
          className="bg-black text-white px-12 py-5 font-serif font-normal uppercase tracking-[0.3em] text-[10px] hover:bg-[#B49960] transition-colors duration-500"
        >
          Explore Collections
        </button>
      </div>
    );
  }

  return (
    <section className="pt-40 pb-32 max-w-[1400px] mx-auto px-8 min-h-screen text-black">
      {/* Header */}
      <div className="flex justify-between items-end mb-20 border-b border-gray-100 pb-10">
        <div className="flex flex-col gap-2">
            <h1 className="text-[24px] md:text-[32px] font-serif font-normal uppercase tracking-[0.1em]">Your Selection</h1>
            <p className="text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-[#B49960]">Refining the Senses</p>
        </div>
        <button 
          onClick={() => navigateTo('collections')}
          className="text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 hover:text-black transition-colors flex items-center gap-3 border-b border-transparent hover:border-black pb-1"
        >
          Continue Shopping <ArrowRight size={12} strokeWidth={1} />
        </button>
      </div>

      <div className="flex flex-col lg:flex-row gap-24">
        {/* Left: Product Grid & Thumbnails */}
        <div className="flex-1">
          {/* Main Hero Grid - Large Editorial Style */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-20">
            <AnimatePresence mode="popLayout">
              {cart.slice(0, 4).map((item, idx) => (
                <motion.div 
                  layout
                  key={`hero-${item.id}-${item.selectedVariant.size}-${item.selectedVariant.type}-${idx}`}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: idx * 0.1 }}
                  className="aspect-[4/5] overflow-hidden bg-gray-50 relative group cursor-pointer"
                  onClick={() => navigateTo('product', item)}
                >
                  <OptimizedImage 
                    src={item.image} 
                    alt={item.name} 
                    aspectRatio="aspect-[4/5]"
                    className="transition-transform duration-1000 group-hover:scale-105"
                    referrerPolicy="no-referrer"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/5 transition-all duration-700" />
                  <div className="absolute bottom-10 left-10 opacity-0 group-hover:opacity-100 transition-all duration-500 translate-y-4 group-hover:translate-y-0">
                     <p className="text-[8px] font-sans uppercase tracking-[0.4em] text-white/60 mb-2">{item.category}</p>
                     <h3 className="text-[14px] font-serif uppercase tracking-[0.2em] text-white">MB {item.name}</h3>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>

          {/* Subheader for list */}
          <div className="mb-10 flex items-center justify-between border-b border-gray-50 pb-4">
             <h3 className="text-[9px] font-sans font-normal uppercase tracking-[0.4em] text-gray-400">Inventory Curation</h3>
             <span className="text-[9px] font-sans text-gray-300 uppercase tracking-widest">{cart.length} Selections</span>
          </div>

          {/* Thumbnails list with detailed interactions */}
          <div className="space-y-8">
            {cart.map((item) => (
              <motion.div 
                layout
                key={`row-${item.id}-${item.selectedVariant.size}-${item.selectedVariant.type}`}
                className="flex gap-4 md:gap-10 items-center justify-between group bg-white p-4 rounded-sm border border-gray-100 shadow-sm md:bg-transparent md:p-0 md:border-0 md:shadow-none"
              >
                <div className="flex gap-4 md:gap-8 items-center flex-1">
                    <div className="w-16 h-20 md:w-20 md:h-24 bg-white border border-gray-100 p-1 flex-shrink-0">
                      <OptimizedImage 
                        src={item.image} 
                        alt={item.name} 
                        aspectRatio="h-full"
                      />
                    </div>
                    <div className="space-y-1">
                        <h4 className="text-[12px] md:text-[13px] font-sans font-bold uppercase tracking-tight text-black">MB {item.name.toLowerCase()}</h4>
                        <p className="text-[10px] md:text-[11px] text-[#B49960] uppercase tracking-widest font-medium">{item.selectedVariant.type === 'Molecule' ? 'Perfumery' : item.selectedVariant.type} · {item.selectedVariant.size}</p>
                        <button 
                          onClick={() => removeFromCart(item.id, item.selectedVariant)}
                          className="text-[10px] uppercase tracking-widest text-red-400 hover:text-red-600 mt-2 flex items-center gap-1 transition-all"
                        >
                          <X size={12} strokeWidth={2} /> Remove
                        </button>
                    </div>
                </div>

                <div className="flex flex-col md:flex-row items-end md:items-center gap-4 md:gap-12">
                    <div className="flex items-center border border-gray-100 px-2 md:px-3 py-1 md:py-1.5 rounded-sm bg-gray-50/50">
                        <button 
                          onClick={() => updateQuantity(item.id, item.selectedVariant, -1)}
                          className="p-1 hover:text-black transition-colors text-gray-400"
                        >
                            <Minus size={12} />
                        </button>
                        <span className="text-[12px] w-8 text-center font-sans font-bold">{item.quantity}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, item.selectedVariant, 1)}
                          className="p-1 hover:text-black transition-colors text-gray-400"
                        >
                            <Plus size={12} />
                        </button>
                    </div>
                    <p className="text-[13px] md:text-[14px] font-bold tracking-tight min-w-[80px] text-right text-black">{formatPrice(item.selectedVariant.price * item.quantity)}</p>
                </div>
              </motion.div>
            ))}
          </div>
        </div>

        {/* Right: Summary Panel (Sticky) */}
        <div className="lg:w-[400px] shrink-0">
          <div className="sticky top-40 bg-white md:bg-gray-50/50 p-6 md:p-12 space-y-8 md:space-y-12 border border-gray-100 rounded-sm shadow-sm">
            <div className="space-y-6 md:space-y-8">
              <h2 className="text-[18px] font-sans font-bold uppercase tracking-tight border-b border-gray-100 pb-4 md:pb-8">Order Summary</h2>
              
              {/* Upsells - Gift Wrapping */}
              <div 
                className="border-b border-gray-100 pb-6 flex items-center justify-between cursor-pointer group"
                onClick={() => setAddGiftWrapping(!addGiftWrapping)}
              >
                <div className="flex items-center gap-4">
                    <Gift size={20} className={addGiftWrapping ? 'text-[#B49960]' : 'text-gray-300'} />
                    <div>
                        <h4 className="text-[12px] font-bold uppercase tracking-tight text-black">Gift Wrapping</h4>
                        <p className="text-[10px] text-gray-400 mt-1 uppercase tracking-normal font-normal">Premium presentation (+{formatPrice(GIFT_WRAPPING_PRICE)})</p>
                    </div>
                </div>
                <div className={`w-5 h-5 border-2 rounded-sm ${addGiftWrapping ? 'bg-black border-black scale-110' : 'border-gray-200 group-hover:border-gray-300'} transition-all duration-300 flex items-center justify-center`}>
                    {addGiftWrapping && <Check size={12} className="text-white" />}
                </div>
              </div>
            </div>

            {/* Totals Section */}
            <div className="space-y-6">
              {/* Free Shipping Progress */}
              <div className="space-y-3">
                  <div className="flex justify-between items-center text-[10px] uppercase tracking-wide font-bold">
                      <span className="text-gray-500">
                        {cartTotal >= FREE_SHIPPING_THRESHOLD 
                          ? "Free Delivery Applied" 
                          : `Free delivery at ${formatPrice(FREE_SHIPPING_THRESHOLD)}`}
                      </span>
                      <span className="text-[#B49960]">
                         {cartTotal >= FREE_SHIPPING_THRESHOLD ? 'DONE' : `${Math.round(shippingProgress)}%`}
                      </span>
                  </div>
                  <div className="h-[3px] bg-gray-100 w-full overflow-hidden rounded-full">
                      <motion.div 
                          key={shippingProgress}
                          initial={{ width: 0 }}
                          animate={{ width: `${shippingProgress}%` }}
                          transition={{ duration: 1.5, ease: [0.22, 1, 0.36, 1] }}
                          className="h-full bg-[#B49960]"
                      />
                  </div>
              </div>

              <div className="space-y-3 pb-8 border-b border-gray-100">
                <div className="flex justify-between text-[13px] uppercase tracking-tight text-gray-500">
                  <span>Subtotal</span>
                  <span className="text-black font-medium">{formatPrice(cartTotal)}</span>
                </div>
                {addGiftWrapping && (
                  <div className="flex justify-between text-[13px] uppercase tracking-tight text-gray-500">
                    <span>Gift Wrapping</span>
                    <span className="text-black font-medium">{formatPrice(GIFT_WRAPPING_PRICE)}</span>
                  </div>
                )}
                <div className="flex justify-between text-[13px] uppercase tracking-tight text-gray-500">
                  <span>Shipping</span>
                  <span className="text-black font-medium uppercase">{cartTotal >= FREE_SHIPPING_THRESHOLD ? 'FREE' : 'TBC'}</span>
                </div>
              </div>
              
              <div className="flex justify-between text-[20px] font-sans font-bold pt-4 text-black uppercase tracking-tight">
                <span>Total</span>
                <span className="text-[#B49960]">{formatPrice(totalWithExtras)}</span>
              </div>

              <div className="space-y-4">
                <button 
                  onClick={() => navigateTo('checkout')}
                  className="w-full bg-black text-white py-5 font-sans font-bold uppercase tracking-[0.1em] text-[13px] hover:bg-[#B49960] transition-colors duration-500 shadow-xl shadow-black/5 rounded-sm"
                >
                  Proceed to Checkout
                </button>
                <button 
                   onClick={() => navigateTo('collections')}
                   className="w-full py-2 text-[11px] font-bold uppercase tracking-tight text-gray-400 hover:text-black transition-colors"
                >
                  Continue Browsing
                </button>
              </div>
            </div>

            <p className="text-center text-[7px] text-gray-300 uppercase tracking-[0.3em] leading-loose px-4">
                Exclusive digital confirmation will be provided upon completion. Regional logistics managed by Maison Al Mubaraka.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
