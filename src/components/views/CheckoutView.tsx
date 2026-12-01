import { useState, useMemo, ChangeEvent, FormEvent, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { ShoppingBag, Truck, ChevronLeft, Check, AlertCircle, Loader2, ArrowRight, Gift, X } from 'lucide-react';
import { CartItem, View, Product } from '../../types';
import { OptimizedImage } from '../ui/OptimizedImage';
import { Skeleton } from '../ui/Skeleton';
import { orderService } from '../../services/orderService';
import { referralService, ReferralCode } from '../../services/referralService';
import { auth } from '../../lib/firebase';

interface CheckoutViewProps {
  formatPrice: (price: number) => string;
  cartTotal: number;
  cart: CartItem[];
  setCart: (cart: CartItem[]) => void;
  navigateTo: (view: View, product?: Product, gender?: any) => void;
  userReferral?: ReferralCode | null;
}

export function CheckoutView({ formatPrice, cartTotal, cart, setCart, navigateTo, userReferral }: CheckoutViewProps) {
  const [loading, setLoading] = useState(true);
  const [deliveryMethod, setDeliveryMethod] = useState<'ship' | 'pickup'>('ship');
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    apartment: '',
    city: '',
    emirate: 'Dubai',
    country: 'United Arab Emirates'
  });

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [orderComplete, setOrderComplete] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Referral state
  const [referralInput, setReferralInput] = useState('');
  const [referralLoading, setReferralLoading] = useState(false);
  const [appliedReferral, setAppliedReferral] = useState<ReferralCode | null>(null);
  const [referralError, setReferralError] = useState<string | null>(null);
  const [rewardClaimed, setRewardClaimed] = useState(false);

  useEffect(() => {
    // Check if returning from a successful Stripe checkout
    const urlParams = new URLSearchParams(window.location.search);
    const status = urlParams.get('status');
    const orderId = urlParams.get('orderId');
    if (status === 'success' && orderId) {
      setOrderComplete(orderId);
      setCart([]);
    }

    // Simulate loading for skeleton shimmer
    const timer = setTimeout(() => {
      setLoading(false);
    }, 1200);
    return () => clearTimeout(timer);
  }, []);

  const discountAmount = (appliedReferral || rewardClaimed) ? cartTotal * 0.1 : 0;
  const subtotalAfterDiscount = cartTotal - discountAmount;

  const FREE_SHIPPING_THRESHOLD = 250;
  const shippingCost = deliveryMethod === 'pickup' ? 0 : (subtotalAfterDiscount >= FREE_SHIPPING_THRESHOLD ? 0 : 15);
  const estimatedTaxes = subtotalAfterDiscount * 0.05; // 5% VAT
  const total = subtotalAfterDiscount + shippingCost + estimatedTaxes;

  const handleInputChange = (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleApplyReferral = async () => {
    if (!referralInput.trim()) return;
    if (rewardClaimed) {
      setReferralError("You cannot claim a reward and use a referral code simultaneously.");
      return;
    }
    setReferralLoading(true);
    setReferralError(null);
    try {
      const codeData = await referralService.getReferralCodeByCode(referralInput.trim());
      if (codeData) {
        if (auth.currentUser && codeData.ownerId === auth.currentUser.uid) {
            setReferralError("You cannot use your own referral code.");
        } else {
            setAppliedReferral(codeData);
            setReferralInput('');
        }
      } else {
        setReferralError("Invalid or inactive referral code.");
      }
    } catch (err) {
      setReferralError("Error validating code.");
    } finally {
      setReferralLoading(false);
    }
  };

  const handleRemoveReferral = () => {
    setAppliedReferral(null);
    setReferralError(null);
  };

  const handleToggleReward = () => {
    if (appliedReferral) {
      setReferralError("You cannot claim a reward and use a referral code simultaneously.");
      return;
    }
    setRewardClaimed(!rewardClaimed);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!agreedToTerms) {
      setError("Please agree to the Terms of Service before proceeding.");
      return;
    }
    setIsSubmitting(true);
    setError(null);

    try {
      if (!formData.firstName || !formData.lastName || !formData.email || !formData.address || !formData.phone || !formData.city) {
          throw new Error("Please fill in all required fields.");
      }

      const orderId = await orderService.createOrder({
        items: cart,
        total: total,
        shippingDetails: formData,
        paymentMethod: 'Cash on Delivery',
        userId: auth.currentUser?.uid || 'guest',
        status: 'pending',
        ...(appliedReferral?.code && { referralCodeUsed: appliedReferral.code }),
        ...((rewardClaimed && userReferral?.code) && { referralCodeUsed: `REWARD-${userReferral.code}` }),
        ...(discountAmount > 0 && { discountAmount }),
        taxes: estimatedTaxes,
        shippingCost
      });

      // Increment usage if referral was used
      if (appliedReferral?.id) {
          await referralService.incrementUsage(appliedReferral.id);
      }

      // Decrement user's own usage if reward was claimed
      if (rewardClaimed && userReferral?.id) {
          await referralService.decrementUsage(userReferral.id);
      }

      setOrderComplete(orderId);
      setCart([]);
    } catch (err: any) {
      setError(err.message || 'An error occurred while placing your order.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (orderComplete) {
    return (
      <motion.div 
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="pt-40 max-w-2xl mx-auto px-6 text-center min-h-[80vh] flex flex-col items-center justify-center font-sans"
      >
        <div className="w-20 h-20 border border-[#B49960] rounded-full flex items-center justify-center mb-10">
            <Check size={32} strokeWidth={1} className="text-[#B49960]" />
        </div>
        <h1 className="text-[20px] md:text-[28px] font-serif font-normal uppercase tracking-[0.2em] mb-6 text-black">Order Received</h1>
        <p className="text-[#B49960] mb-2 uppercase tracking-[0.2em] text-[10px] font-normal">Reference ID: {orderComplete}</p>
        <div className="w-12 h-[1px] bg-gray-100 mx-auto mb-8" />
        <p className="text-gray-500 mb-12 max-w-md mx-auto leading-relaxed text-[11px] font-normal">
          Your journey with Maison Al Mubaraka has begun. A confirmation of your heritage selection has been dispatched. Our artisans will contact you shortly to coordinate your bespoke delivery.
        </p>
        <button 
          onClick={() => navigateTo('home')}
          className="bg-black text-white px-12 py-5 font-serif font-normal uppercase tracking-[0.3em] text-[9px] hover:bg-[#B49960] transition-colors duration-500"
        >
          Return to Portal
        </button>
      </motion.div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-white font-sans flex flex-col pt-0">
        <div className="flex-1 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] lg:grid-cols-[1.2fr_0.8fr]">
          {/* Left Section Skeleton */}
          <div className="bg-white p-6 md:p-12 lg:px-20 lg:pt-12 lg:pb-24 flex flex-col items-center">
            <div className="w-full max-w-xl space-y-10">
               <div className="flex flex-col items-center gap-4 mb-10">
                 <button 
                    onClick={() => navigateTo('home')}
                    className="text-xl md:text-2xl font-sans font-light tracking-[0.6em] transition-opacity uppercase text-black hover:opacity-70 outline-none"
                    aria-label="Maison Al Mubaraka Home"
                  >
                    AL MUBARAKA
                  </button>
                  <div className="flex items-center gap-2 text-[10px] text-gray-400 font-sans">
                    <span className="uppercase tracking-[0.2em] text-[9px]">Checkout</span>
                  </div>
               </div>
               <div className="space-y-10">
                  {/* Delivery Tabs Skeleton */}
                  <Skeleton className="h-14 w-full rounded-lg" />
                  
                  {/* Form Fields Skeleton */}
                  <div className="space-y-6">
                    <Skeleton className="h-12 w-full rounded-md" />
                    <Skeleton className="h-12 w-full rounded-md" />
                    <div className="grid grid-cols-2 gap-4">
                       <Skeleton className="h-12 w-full rounded-md" />
                       <Skeleton className="h-12 w-full rounded-md" />
                    </div>
                    <Skeleton className="h-12 w-full rounded-md" />
                    <Skeleton className="h-12 w-full rounded-md" />
                    <div className="grid grid-cols-2 gap-4">
                       <Skeleton className="h-12 w-full rounded-md" />
                       <Skeleton className="h-12 w-full rounded-md" />
                    </div>
                    <Skeleton className="h-12 w-full rounded-md" />
                  </div>

                  {/* Payment Options Skeleton */}
                  <div className="space-y-4">
                    <Skeleton className="h-4 w-32" />
                    <div className="border border-gray-100 rounded-lg overflow-hidden space-y-[1px] bg-gray-100">
                      <Skeleton className="h-16 w-full" />
                      <Skeleton className="h-16 w-full" />
                    </div>
                  </div>
               </div>
            </div>
          </div>

          {/* Right Section Skeleton (Gold) */}
          <div className="bg-[#B49960] p-6 md:p-12 lg:px-16 lg:pt-12 lg:pb-24 flex flex-col items-center border-l border-black/5">
            <div className="w-full max-w-lg space-y-8">
               <Skeleton className="h-5 w-40 bg-white/20" />
               
               {/* Product Item Skeleton */}
               <div className="space-y-6 pt-2">
                 {[1, 2].map((i) => (
                   <div key={i} className="flex gap-6">
                      <Skeleton className="w-24 h-24 rounded-sm bg-white/20" />
                      <div className="flex-1 space-y-3">
                        <Skeleton className="h-4 w-3/4 bg-white/20" />
                        <Skeleton className="h-3 w-1/2 bg-white/20" />
                        <div className="pt-4 flex justify-between">
                          <Skeleton className="h-3 w-16 bg-white/20" />
                          <Skeleton className="h-3 w-12 bg-white/20" />
                        </div>
                      </div>
                   </div>
                 ))}
               </div>

               {/* Summary Section Skeleton */}
               <div className="space-y-4 pt-8 border-t border-white/10">
                 <div className="space-y-3">
                    <Skeleton className="h-3 w-full bg-white/10" />
                    <Skeleton className="h-3 w-full bg-white/10" />
                    <Skeleton className="h-3 w-full bg-white/10" />
                 </div>
                 <div className="pt-6 border-t border-white/10">
                    <Skeleton className="h-8 w-full bg-white/20" />
                 </div>
               </div>

               {/* Assistance Section Skeleton */}
               <div className="pt-12 space-y-4">
                  <div className="flex items-center gap-3">
                    <Skeleton className="w-5 h-5 rounded-full bg-white/20" />
                    <Skeleton className="h-4 w-32 bg-white/20" />
                  </div>
                  <Skeleton className="h-12 w-full bg-white/10" />
                  <Skeleton className="h-12 w-full bg-white/10" />
               </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white font-sans flex flex-col pt-0">
      <div className="flex-1 grid grid-cols-1 md:grid-cols-[1.1fr_0.9fr] lg:grid-cols-[1.2fr_0.8fr]">
        
        {/* Left Section: Billing & Shipping */}
        <div className="bg-white p-6 md:p-12 lg:px-20 lg:pt-12 lg:pb-24 flex flex-col items-center">
          <div className="w-full max-w-xl space-y-10">
            {/* Header / Brand */}
            <div className="flex flex-col items-center gap-4 mb-10">
              <button 
                onClick={() => navigateTo('home')}
                className="text-xl md:text-2xl font-sans font-light tracking-[0.6em] transition-opacity uppercase text-black hover:opacity-70"
                aria-label="Maison Al Mubaraka Home"
              >
                AL MUBARAKA
              </button>
              <div className="flex items-center gap-2 text-[10px] text-gray-400 font-sans">
                <button className="cursor-pointer hover:text-black uppercase tracking-widest text-[9px]" onClick={() => navigateTo('home')}>Home</button>
                <span>/</span>
                <span className="text-black font-medium uppercase tracking-widest text-[9px]">Checkout</span>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="space-y-10">
              {/* Delivery Method Tabs */}
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-0 border border-gray-100 rounded-lg overflow-hidden">
                  <button 
                    type="button"
                    onClick={() => setDeliveryMethod('ship')}
                    className={`flex items-center justify-center gap-2 py-4 text-[11px] font-medium transition-all ${
                      deliveryMethod === 'ship' ? 'bg-gray-100 text-black shadow-inner' : 'bg-white text-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <Truck size={16} /> Ship
                  </button>
                  <button 
                    type="button"
                    onClick={() => setDeliveryMethod('pickup')}
                    className={`flex items-center justify-center gap-2 py-4 text-[11px] font-medium transition-all ${
                      deliveryMethod === 'pickup' ? 'bg-gray-100 text-black shadow-inner' : 'bg-white text-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    <ShoppingBag size={16} /> Pickup
                  </button>
                </div>
              </div>

              {/* Shipping Address */}
              <div className="space-y-6">
                <div className="flex flex-col gap-4">
                   <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                      <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Email address</label>
                      <input required name="email" value={formData.email} onChange={handleInputChange} type="email" className="w-full bg-transparent text-[12px] focus:outline-none" />
                   </div>

                   <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                      <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Country/Region</label>
                       <select name="country" value={formData.country} onChange={handleInputChange} className="w-full bg-transparent text-[12px] focus:outline-none appearance-none">
                        <option>United Arab Emirates</option>
                        <option>Saudi Arabia</option>
                        <option>Oman</option>
                        <option>Kuwait</option>
                        <option>Qatar</option>
                        <option>Bahrain</option>
                      </select>
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                     <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                        <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">First name</label>
                        <input required name="firstName" value={formData.firstName} onChange={handleInputChange} type="text" className="w-full bg-transparent text-[12px] focus:outline-none" />
                     </div>
                     <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                        <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Last name</label>
                        <input required name="lastName" value={formData.lastName} onChange={handleInputChange} type="text" className="w-full bg-transparent text-[12px] focus:outline-none" />
                     </div>
                   </div>

                   <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                      <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Address</label>
                      <input required name="address" value={formData.address} onChange={handleInputChange} type="text" className="w-full bg-transparent text-[12px] focus:outline-none" />
                   </div>

                   <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                      <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Apartment, suite, etc. (optional)</label>
                      <input name="apartment" value={formData.apartment} onChange={handleInputChange} type="text" className="w-full bg-transparent text-[12px] focus:outline-none" />
                   </div>

                   <div className="grid grid-cols-2 gap-4">
                     <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                        <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">City</label>
                        <input required name="city" value={formData.city} onChange={handleInputChange} type="text" className="w-full bg-transparent text-[12px] focus:outline-none" />
                     </div>
                     <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                        <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Emirate</label>
                        <select name="emirate" value={formData.emirate} onChange={handleInputChange} className="w-full bg-transparent text-[12px] focus:outline-none appearance-none">
                          <option>Dubai</option>
                          <option>Abu Dhabi</option>
                          <option>Sharjah</option>
                          <option>Ajman</option>
                          <option>Umm Al Quwain</option>
                          <option>Ras Al Khaimah</option>
                          <option>Fujairah</option>
                        </select>
                     </div>
                   </div>

                   <div className="relative border border-gray-200 rounded-md p-3 focus-within:border-black transition-colors">
                      <label className="absolute -top-2 left-2 px-1 bg-white text-[10px] uppercase tracking-tight text-gray-400 font-bold">Phone</label>
                      <input required name="phone" value={formData.phone} onChange={handleInputChange} type="tel" className="w-full bg-transparent text-[12px] focus:outline-none" />
                   </div>
                </div>
              </div>

              {/* Shipping Method */}
              <div className="space-y-4">
                <h3 className="text-[14px] font-bold">Shipping method</h3>
                <div className="border border-gray-200 rounded-lg overflow-hidden">
                  <div className="flex items-center justify-between p-5 bg-gray-50/50">
                    <span className="text-[11px]">{deliveryMethod === 'ship' ? 'Door-to-Door Delivery (1-3 Working Days)' : 'In-Store Pickup'}</span>
                    <span className="text-[11px] font-bold">{shippingCost === 0 ? 'FREE' : formatPrice(shippingCost)}</span>
                  </div>
                </div>
              </div>

              {/* Payment Method */}
              <div className="space-y-4">
                <h3 className="text-[14px] font-bold">Payment</h3>
                <p className="text-[11px] text-gray-500">Pay cash upon delivery of your order.</p>
                <div className="border border-gray-200 rounded-lg overflow-hidden bg-gray-50 p-5 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-4 h-4 rounded-full border-2 border-black flex items-center justify-center">
                      <div className="w-2 h-2 rounded-full bg-black" />
                    </div>
                    <div>
                      <span className="text-[12px] font-medium block text-black">Cash on Delivery (COD)</span>
                      <span className="text-[10px] text-gray-500">Pay in cash when your order arrives</span>
                    </div>
                  </div>
                  <Truck size={18} className="text-black/60" />
                </div>
              </div>

              {/* Terms and Service Checkbox */}
              <div className="pt-4">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <input 
                    type="checkbox" 
                    checked={agreedToTerms} 
                    onChange={(e) => setAgreedToTerms(e.target.checked)}
                    className="mt-1"
                  />
                  <span className="text-[10px] text-gray-600 leading-normal">
                    I agree to the <span className="underline cursor-pointer hover:text-black">Terms of Service</span> and <span className="underline cursor-pointer hover:text-black">Privacy Policy</span>. I understand that my selection is subject to availability.
                  </span>
                </label>
              </div>

              <div className="pt-6">
                <AnimatePresence>
                  {error && (
                    <motion.div 
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="mb-6 p-4 bg-red-50 text-red-600 text-[10px] rounded-md border border-red-100 flex items-center gap-2"
                    >
                      <AlertCircle size={14} />
                      {error}
                    </motion.div>
                  )}
                </AnimatePresence>
                <button 
                  type="submit"
                  disabled={isSubmitting || !agreedToTerms}
                  className="w-full bg-[#333333] text-white py-5 rounded-md font-normal text-[15px] transition-all duration-300 disabled:opacity-40 disabled:grayscale shadow-md"
                >
                  {isSubmitting ? <Loader2 className="animate-spin mx-auto" size={20} /> : 'Place Order'}
                </button>
              </div>
            </form>


          </div>
        </div>

        {/* Right Section: Order Summary (Custom Brand Gold) */}
        <div className="bg-[#B49960] p-6 md:p-12 lg:px-16 lg:pt-12 lg:pb-24 flex flex-col items-center border-l border-black/5 text-white">
          <div className="w-full max-w-lg space-y-8">
            <h2 className="text-[15px] font-sans font-medium text-white">
              Order summary ({cart.reduce((acc, item) => acc + item.quantity, 0)} {cart.reduce((acc, item) => acc + item.quantity, 0) === 1 ? 'item' : 'items'})
            </h2>
            
            {/* Products List */}
            <div className="space-y-6 pt-2">
              {cart.map((item) => (
                <div key={`${item.id}-${item.selectedVariant.size}`} className="flex gap-6">
                  <div className="w-24 h-24 bg-white border border-white/20 flex-shrink-0 flex items-center justify-center p-2 rounded-sm relative">
                    <OptimizedImage src={item.image} alt={item.name} aspectRatio="h-full" />
                    <div className="absolute -top-2 -right-2 w-5 h-5 bg-black text-white text-[10px] font-bold rounded-full flex items-center justify-center border border-white">
                      {item.quantity}
                    </div>
                  </div>
                  <div className="flex-1 flex flex-col">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="text-[12px] font-medium text-white leading-tight uppercase tracking-tight">MB {item.name}</h4>
                        <p className="text-[10px] text-white/70 mt-1">{item.selectedVariant.type} {item.selectedVariant.size}</p>
                      </div>
                      <p className="text-[11px] font-medium text-white whitespace-nowrap">{formatPrice(item.selectedVariant.price * item.quantity)}</p>
                    </div>
                    <div className="mt-auto flex items-center justify-between pt-2">
                       <button 
                        type="button"
                        onClick={() => {
                          const newCart = cart.filter(i => !(i.id === item.id && i.selectedVariant.size === item.selectedVariant.size));
                          setCart(newCart);
                        }}
                        className="text-[11px] text-white underline underline-offset-4 hover:opacity-60 transition-opacity uppercase tracking-widest font-medium"
                      >
                        Remove
                      </button>
                      <span className="text-[11px] text-white/60 uppercase tracking-widest">Qty: {item.quantity}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Discount Code Input */}
            <div className="flex gap-2 py-6 border-y border-white/20">
              <input 
                type="text" 
                placeholder="PROMO CODE" 
                value={referralInput}
                onChange={(e) => setReferralInput(e.target.value)}
                className="flex-1 bg-white/10 border border-white/20 rounded-md px-4 py-3 text-white placeholder:text-white/40 text-[10px] focus:outline-none focus:border-white transition-colors uppercase tracking-widest"
              />
              <button 
                type="button"
                onClick={handleApplyReferral}
                disabled={referralLoading || !referralInput.trim()}
                className="px-6 py-3 bg-white text-black rounded-md text-[11px] font-bold uppercase tracking-[0.2em] transition-all disabled:opacity-50"
              >
                {referralLoading ? '...' : 'APPLY'}
              </button>
            </div>

            {/* Subtotal, Shipping, etc. */}
            <div className="space-y-4 pt-4 text-[11px]">
              <div className="flex justify-between">
                <span className="text-white/70">Subtotal</span>
                <span className="text-white font-medium">{formatPrice(cartTotal)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-white font-medium bg-black/10 px-2 py-1 rounded">
                  <span>Privilege Reward</span>
                  <span>-{formatPrice(discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-white/70">{deliveryMethod === 'pickup' ? 'Store Pickup' : 'Standard Delivery'}</span>
                <span className="text-white font-medium">{shippingCost === 0 ? 'Complimentary' : formatPrice(shippingCost)}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-white/70">Taxes</span>
                <span className="text-white font-medium">{formatPrice(estimatedTaxes)}</span>
              </div>
              
              <div className="flex justify-between items-baseline pt-8 mt-4 border-t border-white/20">
                <span className="text-[15px] font-bold uppercase tracking-widest text-white">Total</span>
                <span className="text-[17px] font-bold text-white">{formatPrice(total)}</span>
              </div>
              <p className="text-[10px] text-white/50 mt-2 leading-relaxed">
                Total calculated after shipping method and taxes. Prices are inclusive of VAT where applicable.
              </p>
            </div>

            {/* Dior-style Customer Care Section */}
            <div className="pt-12 space-y-6">
              <div className="flex items-center gap-3">
                <ShoppingBag size={18} strokeWidth={1.5} className="text-white/60" />
                <h3 className="text-[12px] font-medium uppercase tracking-widest text-white">Need assistance?</h3>
              </div>
              <p className="text-[12px] text-white/70 leading-relaxed font-light">
                The Maison Al Mubaraka Customer Care team is available by phone and live chat Sunday to Friday from 9am to 9pm GST or at anytime via email.
              </p>
              <div className="flex flex-col gap-3">
                <button type="button" className="w-full py-4 border border-white rounded-md text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all">
                  Contact us by email
                </button>
                <button type="button" className="w-full py-4 border border-white rounded-md text-[11px] font-bold uppercase tracking-[0.2em] hover:bg-white hover:text-black transition-all">
                  Contact us by phone
                </button>
              </div>
            </div>

            {/* Security & Policies */}
            <div className="pt-12 grid grid-cols-1 gap-12">
               {/* Cash on Delivery */}
               <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Truck size={18} strokeWidth={1.5} className="text-white/60" />
                    <h3 className="text-[11px] font-medium uppercase tracking-widest text-white">Cash on delivery</h3>
                  </div>
                  <p className="text-[11px] text-white/50 leading-relaxed font-light">
                    Pay conveniently in cash when your order is delivered to your doorstep.
                  </p>
               </div>

               {/* Return & Shipping Policy */}
               <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Truck size={18} strokeWidth={1.5} className="text-white/60" />
                    <h3 className="text-[11px] font-medium uppercase tracking-widest text-white">Return and shipping policy</h3>
                  </div>
                  <p className="text-[11px] text-white/50 leading-relaxed font-light">
                    Maison Al Mubaraka offers complimentary returns on all exquisite selections. Items must be returned in their original condition within 14 days of receipt.
                  </p>
               </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
