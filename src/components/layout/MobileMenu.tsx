import { X, LayoutDashboard, User as UserIcon, LogOut, Package, ChevronDown, CheckCircle2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { View } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { auth } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { OptimizedImage } from '../ui/OptimizedImage';
import { useState } from 'react';

interface MobileMenuProps {
  isOpen: boolean;
  setIsOpen: (open: boolean) => void;
  navigateTo: (view: View, product?: any, gender?: any, category?: string) => void;
  currency: 'AED' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'KWD' | 'QAR';
  currencies: Record<string, { symbol: string; name: string; code: string; rate: number }>;
  setCurrency: (curr: 'AED' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'KWD' | 'QAR') => void;
  onSignIn?: () => void;
}

export function MobileMenu({ 
  isOpen, 
  setIsOpen, 
  navigateTo,
  currency,
  currencies,
  setCurrency,
  onSignIn
}: MobileMenuProps) {
  const { user, isAdmin } = useAuth();
  const [isCurrencyOpen, setIsCurrencyOpen] = useState(false);

  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div 
          initial={{ x: '100%' }}
          animate={{ x: 0 }}
          exit={{ x: '100%' }}
          className="fixed inset-0 z-[60] bg-white text-black p-6 flex flex-col overflow-y-auto"
        >
          <div className="flex justify-between items-center mb-8">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center overflow-hidden border border-gray-100">
                {user?.photoURL ? (
                  <OptimizedImage 
                    src={user.photoURL} 
                    alt={user.displayName || 'User'} 
                    aspectRatio="h-full"
                    referrerPolicy="no-referrer" 
                  />
                ) : (
                  <UserIcon size={18} className="text-gray-400" />
                )}
              </div>
              <div className="flex flex-col">
                <p className="text-[10px] font-bold uppercase tracking-widest leading-none mb-1">{user ? (user.displayName || user.email?.split('@')[0]) : 'Guest'}</p>
                {user && <p className="text-[8px] text-gray-400 tracking-tight">{user.email}</p>}
              </div>
            </div>
            <button onClick={() => setIsOpen(false)} className="p-2 hover:bg-gray-50 rounded-full">
              <X size={24} strokeWidth={1} />
            </button>
          </div>

          <div className="flex flex-col gap-6 text-2xl font-normal font-sans">
            {!user && (
              <button 
                onClick={() => {
                  onSignIn?.();
                  setIsOpen(false);
                }} 
                className="text-left flex items-center gap-3 text-[#B49960] border-b border-gray-100 pb-4 mb-2"
              >
                <UserIcon size={24} strokeWidth={1.5} />
                <span className="font-medium tracking-tight">Login / Register</span>
              </button>
            )}
            {isAdmin && (
              <button 
                onClick={() => { navigateTo('admin'); setIsOpen(false); }} 
                className="text-left flex items-center gap-3 text-[#B49960] border-b border-gray-100 pb-4 mb-2"
              >
                <LayoutDashboard size={24} strokeWidth={1.5} />
                <span className="font-medium tracking-tight">Admin Dashboard</span>
              </button>
            )}
            <a href="/home" onClick={(e) => { e.preventDefault(); navigateTo('home'); setIsOpen(false); }} className="text-left hover:text-[#B49960] tracking-tight transition-colors">Home</a>
            <a href="/collections" onClick={(e) => { e.preventDefault(); navigateTo('collections'); setIsOpen(false); }} className="text-left hover:text-[#B49960] tracking-tight transition-colors">Collections</a>
            <a href="/best-sellers" onClick={(e) => { e.preventDefault(); navigateTo('best-sellers'); setIsOpen(false); }} className="text-left hover:text-[#B49960] tracking-tight transition-colors">New arrivals</a>
            <a href="/tracking" onClick={(e) => { e.preventDefault(); navigateTo('tracking'); setIsOpen(false); }} className="text-left hover:text-[#B49960] tracking-tight transition-colors">Track Order</a>
            <a href="/about" onClick={(e) => { e.preventDefault(); navigateTo('about'); setIsOpen(false); }} className="text-left hover:text-[#B49960] tracking-tight transition-colors">About Us</a>
          </div>

          <div className="mt-8 pt-8 border-t border-gray-100 space-y-6">
            {/* Currency Selector */}
            <div className="relative">
              <button 
                onClick={() => setIsCurrencyOpen(!isCurrencyOpen)}
                className="w-full flex items-center justify-between py-3 border-b border-gray-50"
              >
                <div className="flex items-center gap-3">
                  <OptimizedImage 
                    src={`https://flagcdn.com/w20/${currencies[currency].code}.png`} 
                    alt={currency}
                    aspectRatio="w-4 h-auto"
                    containerClassName="w-4 h-auto"
                    referrerPolicy="no-referrer"
                  />
                  <span className="text-[10px] font-normal uppercase tracking-widest text-black">Currency: {currency}</span>
                </div>
                <ChevronDown size={14} className={`transition-transform text-gray-400 ${isCurrencyOpen ? 'rotate-180' : ''}`} />
              </button>
              
              {isCurrencyOpen && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  className="overflow-hidden bg-gray-50 rounded-xl mt-2 p-2 border border-gray-100"
                >
                  {(Object.keys(currencies) as Array<keyof typeof currencies>).map((curr) => (
                    <button
                      key={curr}
                      onClick={() => {
                        setCurrency(curr as any);
                        setIsCurrencyOpen(false);
                      }}
                      className={`w-full text-left px-4 py-3 text-[10px] font-normal uppercase tracking-widest hover:bg-white rounded-lg flex items-center justify-between transition-colors ${currency === curr ? 'text-[#B49960] bg-white shadow-sm' : 'text-gray-400'}`}
                    >
                      <div className="flex items-center gap-3">
                        <OptimizedImage 
                          src={`https://flagcdn.com/w20/${currencies[curr].code}.png`} 
                          alt={curr}
                          aspectRatio="w-4 h-auto"
                          containerClassName="w-4 h-auto"
                          referrerPolicy="no-referrer"
                        />
                        <span>{curr} - {currencies[curr].name}</span>
                      </div>
                      {currency === curr && <CheckCircle2 size={12} />}
                    </button>
                  ))}
                </motion.div>
              )}
            </div>

            {user && (
              <div className="flex flex-col gap-4">
                <button 
                  onClick={() => { navigateTo('tracking'); setIsOpen(false); }}
                  className="flex items-center gap-3 text-gray-500 hover:text-black transition-colors"
                >
                  <Package size={18} strokeWidth={1} />
                  <span className="text-[10px] font-normal uppercase tracking-widest">Track My Orders</span>
                </button>
                <button 
                  onClick={() => {
                    signOut(auth);
                    navigateTo('home');
                    setIsOpen(false);
                  }}
                  className="flex items-center gap-3 text-red-500 hover:text-red-400 transition-colors"
                >
                  <LogOut size={18} strokeWidth={1} />
                  <span className="text-[10px] font-normal uppercase tracking-widest">Sign Out</span>
                </button>
              </div>
            )}
          </div>

          <div className="mt-8 pt-8 pb-12 flex flex-col gap-4 text-[10px] font-normal uppercase tracking-widest text-gray-400">
            <a href="/shipping" onClick={(e) => { e.preventDefault(); navigateTo('shipping'); setIsOpen(false); }} className="text-left hover:text-black transition-colors">Shipping Policy</a>
            <a href="/returns" onClick={(e) => { e.preventDefault(); navigateTo('returns'); setIsOpen(false); }} className="text-left hover:text-black transition-colors">Returns & Exchanges</a>
            <a href="/faq" onClick={(e) => { e.preventDefault(); navigateTo('faq'); setIsOpen(false); }} className="text-left hover:text-black transition-colors">FAQ</a>
            <a href="/contact" onClick={(e) => { e.preventDefault(); navigateTo('contact'); setIsOpen(false); }} className="text-left hover:text-black transition-colors">Contact Us</a>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
