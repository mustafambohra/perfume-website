import { ShoppingBag, X, Minus, Plus, Trash2, Gift, ArrowRight, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CartItem, View, SelectedVariant } from '../../types';
import { OptimizedImage } from '../ui/OptimizedImage';
import { useState } from 'react';

interface CartDrawerProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  cart: CartItem[];
  updateQuantity: (id: string, variant: SelectedVariant, delta: number) => void;
  removeFromCart: (id: string, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
  cartTotal: number;
  navigateTo: (view: View) => void;
}

export function CartDrawer({
  isOpen,
  setIsOpen,
  cart,
  updateQuantity,
  removeFromCart,
  formatPrice,
  cartTotal,
  navigateTo
}: CartDrawerProps) {
  const [addGiftWrapping, setAddGiftWrapping] = useState(false);
  const FREE_SHIPPING_THRESHOLD = 150;
  const GIFT_WRAPPING_PRICE = 5;

  const totalWithExtras = cartTotal + (addGiftWrapping ? GIFT_WRAPPING_PRICE : 0);
  const shippingProgress = Math.min(100, (cartTotal / FREE_SHIPPING_THRESHOLD) * 100);
  const totalItemCount = cart.reduce((sum, item) => sum + item.quantity, 0);

  return (
    <AnimatePresence>
      {isOpen && (
        <>
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsOpen(false)}
            className="fixed inset-0 z-[70] bg-black/20 backdrop-blur-[2px]"
          />
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 32, stiffness: 350 }}
            className="fixed top-0 right-0 bottom-0 z-[80] w-full max-w-sm sm:max-w-md bg-white flex flex-col shadow-2xl"
          >
            {/* Drawer Header */}
            <div className="px-6 py-5 flex items-center justify-between border-b border-gray-100">
              <div className="flex items-center gap-2">
                <h2 className="text-[13px] font-sans font-medium uppercase tracking-[0.15em] text-black">
                  Shopping Bag
                </h2>
                {totalItemCount > 0 && (
                  <span className="text-[11px] font-mono text-gray-400">({totalItemCount})</span>
                )}
              </div>
              <button 
                onClick={() => setIsOpen(false)} 
                className="p-1 text-gray-400 hover:text-black transition-colors"
                aria-label="Close cart"
              >
                <X size={18} strokeWidth={1.5} />
              </button>
            </div>

            {/* Drawer Content */}
            <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 custom-scrollbar text-black">
              {cart.length === 0 ? (
                <div className="h-full min-h-[300px] flex flex-col items-center justify-center text-center">
                  <ShoppingBag size={28} className="text-gray-300 mb-4 stroke-[1]" />
                  <p className="text-[11px] font-sans uppercase tracking-[0.15em] text-gray-400 mb-6">Your bag is empty</p>
                  <button 
                    onClick={() => { setIsOpen(false); navigateTo('collections'); }}
                    className="text-[11px] font-medium uppercase tracking-[0.15em] text-black border-b border-black pb-0.5 hover:text-[#B49960] hover:border-[#B49960] transition-colors"
                  >
                    Discover Fragrances
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Shipping Progress Bar - Minimal */}
                  <div className="pb-3 border-b border-gray-100 space-y-1.5">
                    <div className="flex justify-between items-center text-[10px] uppercase tracking-wider font-sans">
                      <span className="text-gray-500">
                        {cartTotal >= FREE_SHIPPING_THRESHOLD 
                          ? "Complimentary Shipping Unlocked" 
                          : `Add ${formatPrice(FREE_SHIPPING_THRESHOLD - cartTotal)} for free shipping`}
                      </span>
                    </div>
                    <div className="h-[2px] bg-gray-100 w-full overflow-hidden">
                      <motion.div 
                        initial={{ width: 0 }}
                        animate={{ width: `${shippingProgress}%` }}
                        transition={{ duration: 0.8, ease: "easeOut" }}
                        className="h-full bg-black"
                      />
                    </div>
                  </div>

                  {/* Cart Items List */}
                  <div className="divide-y divide-gray-100">
                    {cart.map((item, idx) => (
                      <motion.div 
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: idx * 0.04 }}
                        key={`${item.id}-${item.selectedVariant.type}-${item.selectedVariant.size}`} 
                        className="py-4 flex gap-4 items-start"
                      >
                        <div className="w-16 h-20 bg-gray-50 flex-shrink-0 relative overflow-hidden border border-gray-100/60">
                          <OptimizedImage 
                            src={item.image} 
                            alt={"MB " + item.name} 
                            aspectRatio="h-full"
                            referrerPolicy="no-referrer" 
                          />
                        </div>
                        <div className="flex-1 min-w-0 flex flex-col justify-between h-20">
                          <div>
                            <div className="flex justify-between items-start gap-2">
                              <h3 className="text-[12px] font-sans font-medium tracking-tight uppercase text-black truncate">
                                MB {item.name.toLowerCase()}
                              </h3>
                              <button 
                                onClick={() => removeFromCart(item.id, item.selectedVariant)}
                                className="text-gray-300 hover:text-black transition-colors p-0.5"
                                title="Remove item"
                              >
                                <X size={14} strokeWidth={1.5} />
                              </button>
                            </div>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider mt-0.5">
                              {item.selectedVariant.type === 'Molecule' ? 'Perfumery' : item.selectedVariant.type} · {item.selectedVariant.size}
                            </p>
                          </div>

                          <div className="flex items-center justify-between">
                            <div className="flex items-center border border-gray-200 text-xs">
                              <button 
                                onClick={() => updateQuantity(item.id, item.selectedVariant, -1)} 
                                className="px-2 py-1 text-gray-400 hover:text-black transition-colors"
                              >
                                <Minus size={10} />
                              </button>
                              <span className="px-2 text-[11px] font-mono font-medium">{item.quantity}</span>
                              <button 
                                onClick={() => updateQuantity(item.id, item.selectedVariant, 1)} 
                                className="px-2 py-1 text-gray-400 hover:text-black transition-colors"
                              >
                                <Plus size={10} />
                              </button>
                            </div>
                            <p className="text-[12px] font-medium tracking-tight text-black">
                              {formatPrice(item.selectedVariant.price * item.quantity)}
                            </p>
                          </div>
                        </div>
                      </motion.div>
                    ))}
                  </div>

                  {/* Gift Wrapping Option - Sleek minimal row */}
                  <div 
                    className="pt-2 pb-1 cursor-pointer group flex items-center justify-between text-xs"
                    onClick={() => setAddGiftWrapping(!addGiftWrapping)}
                  >
                    <div className="flex items-center gap-2.5">
                      <Gift size={14} className={addGiftWrapping ? 'text-[#B49960]' : 'text-gray-400'} />
                      <span className="text-[11px] font-sans text-gray-600 group-hover:text-black transition-colors">
                        Bespoke Gift Packaging (+{formatPrice(GIFT_WRAPPING_PRICE)})
                      </span>
                    </div>
                    <div className={`w-3.5 h-3.5 border text-[9px] flex items-center justify-center transition-colors ${addGiftWrapping ? 'bg-black border-black text-white' : 'border-gray-300'}`}>
                      {addGiftWrapping && <Check size={10} strokeWidth={2} />}
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Drawer Footer */}
            {cart.length > 0 && (
              <div className="p-6 pt-4 border-t border-gray-100 bg-white space-y-4">
                <div className="space-y-2 text-[12px]">
                  <div className="flex justify-between text-gray-500 uppercase tracking-wider text-[10px]">
                    <span>Subtotal</span>
                    <span className="text-black font-medium text-[12px]">{formatPrice(cartTotal)}</span>
                  </div>
                  {addGiftWrapping && (
                    <div className="flex justify-between text-gray-500 uppercase tracking-wider text-[10px]">
                      <span>Gift Wrapping</span>
                      <span className="text-black font-medium text-[12px]">{formatPrice(GIFT_WRAPPING_PRICE)}</span>
                    </div>
                  )}
                  <div className="flex justify-between items-baseline pt-2 border-t border-gray-100">
                    <span className="text-[11px] font-medium uppercase tracking-[0.15em] text-black">Total</span>
                    <span className="text-[15px] font-bold text-black">{formatPrice(totalWithExtras)}</span>
                  </div>
                </div>

                <div className="space-y-2 pt-1">
                  <button 
                    onClick={() => { setIsOpen(false); navigateTo('checkout'); }}
                    className="w-full bg-black text-white py-3.5 text-[11px] font-medium uppercase tracking-[0.2em] hover:bg-[#B49960] transition-colors duration-300 flex items-center justify-center gap-2"
                  >
                    <span>Proceed to Checkout</span>
                    <ArrowRight size={14} />
                  </button>
                  <button 
                    onClick={() => { setIsOpen(false); navigateTo('cart'); }}
                    className="w-full py-1.5 text-[10px] uppercase tracking-[0.15em] text-gray-400 hover:text-black transition-colors"
                  >
                    View Detailed Bag
                  </button>
                </div>
              </div>
            )}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
