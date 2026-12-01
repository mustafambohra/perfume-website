import { Search, ShoppingBag, Menu, X, ChevronDown, ChevronRight, CheckCircle2, User as UserIcon, LogOut, Package, Gift, Copy, Check, Heart } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect, useMemo, useRef } from 'react';
import { View, Product } from '../../types';
import { auth } from '../../lib/firebase';
import { signOut } from 'firebase/auth';
import { useAuth } from '../../context/AuthContext';
import { ReferralCode } from '../../services/referralService';

interface HeaderProps {
  currentView: View;
  currency: 'AED' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'KWD' | 'QAR';
  currencies: Record<string, { symbol: string; name: string; code: string; rate: number }>;
  setCurrency: (curr: 'AED' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'KWD' | 'QAR') => void;
  cartCount: number;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  setIsMenuOpen: (open: boolean) => void;
  setIsCartOpen: (open: boolean) => void;
  navigateTo: (view: View, product?: Product, gender?: 'Male' | 'Female' | 'Unisex' | 'All', category?: string) => void;
  userReferral?: ReferralCode | null;
  products: Product[];
  onSignIn?: () => void;
}

export function Header({
  currentView,
  currency,
  currencies,
  setCurrency,
  cartCount,
  isSearchOpen,
  setIsSearchOpen,
  searchQuery,
  setSearchQuery,
  setIsMenuOpen,
  setIsCartOpen,
  navigateTo,
  userReferral,
  products,
  onSignIn
}: HeaderProps) {
  const [isVisible, setIsVisible] = useState(true);
  const [isAtTop, setIsAtTop] = useState(true);
  const [copiedReferral, setCopiedReferral] = useState(false);
  const [isProfileOpen, setIsProfileOpen] = useState(false);

  const searchResults = useMemo(() => {
    if (!searchQuery.trim()) return [];
    return products.filter(p => 
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (p.inspiredBy && p.inspiredBy.toLowerCase().includes(searchQuery.toLowerCase()))
    ).slice(0, 5);
  }, [searchQuery, products]);

  const [headerTop, setHeaderTop] = useState(0);
  const lastScrollYRef = useRef(0);
  const { user, isAdmin } = useAuth();
  const isProductView = currentView === 'product';

  const handleCopyReferral = () => {
    if (userReferral?.code) {
      navigator.clipboard.writeText(userReferral.code);
      setCopiedReferral(true);
      setTimeout(() => setCopiedReferral(false), 2000);
    }
  };

  useEffect(() => {
    // Initial top calculation
    if (!isProductView) {
      setHeaderTop(Math.max(0, 40 - window.scrollY));
    } else {
      setHeaderTop(0);
    }

    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const lastScrollY = lastScrollYRef.current;
      
      // Check if at top
      setIsAtTop(currentScrollY < 50);

      // Handle dynamic top position
      if (!isProductView) {
        // Only update if we are within the range where it matters (0-40)
        // or if it was previously non-zero and now should be zero
        const newTop = Math.max(0, 40 - currentScrollY);
        setHeaderTop(newTop);
      } else {
        setHeaderTop(0);
      }

      // Check scroll direction for visibility
      // Use a threshold to avoid jitter
      if (currentScrollY > lastScrollY && currentScrollY > 150) {
        setIsVisible(false); // Scrolling down
      } else if (currentScrollY < lastScrollY || currentScrollY <= 150) {
        setIsVisible(true); // Scrolling up
      }

      lastScrollYRef.current = currentScrollY;
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [isProductView]);

  // Determine background and text colors
  const headerClasses = `fixed left-0 right-0 z-50 transition-opacity duration-500 ease-in-out
    ${isVisible ? 'opacity-100' : 'opacity-0 pointer-events-none'}
    ${isAtTop && isProductView 
      ? 'bg-transparent text-black border-transparent shadow-none' 
      : 'bg-white text-black'
    }
  `;

  const navLinkClass = 'text-[9px] uppercase tracking-[0.25em] font-light hover:opacity-50 transition-opacity';
  const iconClass = 'hover:opacity-50 transition-opacity';

  return (
    <header className={headerClasses} style={{ top: `${headerTop}px` }}>
      <nav className="max-w-full mx-auto px-6 md:px-12">
        <div className="h-16 grid grid-cols-3 items-center">
          {/* Left: Navigation */}
          <div className="hidden md:flex items-center gap-8">
            <a 
              href="/collections" 
              onClick={(e) => { e.preventDefault(); navigateTo('collections'); }} 
              className={navLinkClass}
            >
              Shop
            </a>
            <a 
              href="/best-sellers" 
              onClick={(e) => { e.preventDefault(); navigateTo('best-sellers'); }} 
              className={navLinkClass}
            >
              New in
            </a>
            <a 
              href="/about" 
              onClick={(e) => { e.preventDefault(); navigateTo('about'); }} 
              className={navLinkClass}
            >
              About
            </a>
          </div>
          
          {/* Mobile Menu Icon */}
          <div className="md:hidden flex items-center">
            <button onClick={() => setIsMenuOpen(true)} className={iconClass}>
              <Menu size={20} strokeWidth={1.5} />
            </button>
          </div>

          {/* Center: Logo */}
          <div className="flex justify-center">
            <a 
              href="/home"
              onClick={(e) => { e.preventDefault(); navigateTo('home'); }}
              className="text-base md:text-lg font-sans font-light tracking-[0.6em] transition-opacity uppercase text-inherit no-underline"
              aria-label="Maison Al Mubaraka Home"
            >
              AL MUBARAKA
            </a>
          </div>

          {/* Right: Actions */}
          <div className="flex items-center justify-end gap-5 md:gap-8">
            <button 
              onClick={() => setIsSearchOpen(!isSearchOpen)}
              className={iconClass}
              aria-label="Search"
            >
              <Search size={18} strokeWidth={1} />
            </button>

            <div className="relative">
              <button 
                onClick={() => user ? setIsProfileOpen(!isProfileOpen) : onSignIn?.()}
                className={`${iconClass} hidden md:flex items-center gap-2`}
                aria-label="Account"
              >
                <UserIcon size={16} strokeWidth={1} />
                {user && (
                  <span className="text-[8px] uppercase tracking-[0.1em] font-light hidden lg:block">
                    {user.displayName?.split(' ')[0] || 'Member'}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {isProfileOpen && user && (
                  <>
                    <div 
                      className="fixed inset-0 z-[-1]" 
                      onClick={() => setIsProfileOpen(false)} 
                    />
                    <motion.div
                      initial={{ opacity: 0, y: 10, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 10, scale: 0.95 }}
                      className="absolute right-0 mt-6 w-64 bg-white border border-gray-100 shadow-2xl p-6 space-y-6"
                    >
                      <div className="space-y-4 pb-4 border-b border-gray-100">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full border border-gray-100 flex items-center justify-center text-gray-400">
                            <UserIcon size={20} strokeWidth={1} />
                          </div>
                          <div>
                            <p className="text-[10px] font-serif uppercase tracking-widest text-black">{user.displayName}</p>
                            <p className="text-[8px] text-gray-400 truncate w-32 uppercase tracking-tighter">{user.email}</p>
                          </div>
                        </div>
                        
                        {userReferral && (
                          <div className="bg-gray-50/50 p-3 border border-gray-100 flex items-center justify-between">
                            <div className="space-y-1">
                              <p className="text-[7px] text-gray-400 uppercase tracking-widest">Your Code</p>
                              <p className="text-[9px] font-medium tracking-[0.2em]">{userReferral.code}</p>
                            </div>
                            <button 
                              onClick={handleCopyReferral}
                              className="p-1.5 hover:bg-white border border-transparent hover:border-gray-100 transition-all text-gray-400 hover:text-black"
                            >
                              {copiedReferral ? <Check size={12} className="text-[#B49960]" /> : <Copy size={12} strokeWidth={1} />}
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="space-y-3">
                        {isAdmin && (
                          <button 
                            onClick={() => { navigateTo('admin'); setIsProfileOpen(false); }}
                            className="w-full flex items-center gap-3 text-[9px] uppercase tracking-[0.2em] text-[#B49960] font-normal hover:opacity-50 transition-opacity pb-2 mb-2 border-b border-gray-50"
                          >
                            <Package size={14} strokeWidth={1} /> Admin Dashboard
                          </button>
                        )}
                        <button 
                          onClick={() => { navigateTo('tracking'); setIsProfileOpen(false); }}
                          className="w-full flex items-center gap-3 text-[9px] uppercase tracking-[0.25em] text-gray-600 hover:text-black transition-colors"
                        >
                          <Package size={14} strokeWidth={1} /> Track Order
                        </button>
                        <button 
                          onClick={() => { signOut(auth); setIsProfileOpen(false); }}
                          className="w-full flex items-center gap-3 text-[9px] uppercase tracking-[0.25em] text-gray-300 hover:text-black transition-colors pt-2 border-t border-gray-50"
                        >
                          <LogOut size={14} strokeWidth={1} /> Logout
                        </button>
                      </div>
                    </motion.div>
                  </>
                )}
              </AnimatePresence>
            </div>

            <button 
              onClick={() => setIsCartOpen(true)}
              className={`${iconClass} relative`}
            >
              <ShoppingBag size={18} strokeWidth={1} />
              {cartCount > 0 && (
                <span className="absolute -top-1 -right-2 text-[8px] font-light">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </nav>

      {/* Search Overlay */}
      <AnimatePresence>
        {isSearchOpen && (
          <motion.div 
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className={`absolute top-full left-0 right-0 bg-cream border-gray-100 p-4 shadow-xl`}
          >
            <div className="max-w-3xl mx-auto relative">
              <input 
                autoFocus
                type="text" 
                placeholder="Search fragrances..."
                className={`w-full bg-mahogany/5 text-mahogany placeholder:text-mahogany/40 border-none rounded-lg py-3 px-12 focus:ring-2 focus:ring-mahogany/50 transition-all`}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-mahogany/40" size={20} />
              <button 
                onClick={() => setIsSearchOpen(false)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-mahogany/40 hover:text-mahogany"
              >
                <X size={20} />
              </button>

              {/* Search Results Dropdown */}
              <AnimatePresence>
                {searchResults.length > 0 && (
                  <motion.div
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 10 }}
                    className="absolute top-full left-0 right-0 bg-white shadow-2xl mt-2 rounded-xl overflow-hidden border border-gray-100 z-50"
                  >
                    <div className="p-2">
                      <p className="text-[8px] uppercase tracking-widest text-gray-400 p-2 border-b border-gray-50 mb-1">Top Suggestions</p>
                      {searchResults.map((product) => (
                        <button
                          key={product.id}
                          onClick={() => {
                            navigateTo('product', product);
                            setIsSearchOpen(false);
                            setSearchQuery('');
                          }}
                          className="w-full flex items-center gap-4 p-3 hover:bg-gray-50 transition-colors group"
                        >
                          <div className="w-12 h-12 bg-gray-50 rounded-lg overflow-hidden flex-shrink-0">
                            <img src={product.image} alt={product.name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-500" />
                          </div>
                          <div className="text-left flex-1">
                            <h4 className="text-[11px] font-sans font-bold uppercase tracking-tight text-black">MB {product.name.toLowerCase()}</h4>
                            <p className="text-[9px] text-gray-400 font-light truncate max-w-[200px]">
                              {product.inspiredBy ? `Inspired by ${product.inspiredBy}` : product.category}
                            </p>
                          </div>
                          <ChevronRight size={14} className="text-gray-300 group-hover:translate-x-1 transition-transform" />
                        </button>
                      ))}
                      <button 
                        onClick={() => {
                          navigateTo('collections');
                          setIsSearchOpen(false);
                        }}
                        className="w-full p-3 text-[9px] uppercase tracking-[0.2em] text-center text-mahogany font-bold hover:bg-mahogany/5 transition-colors border-t border-gray-50 mt-1"
                      >
                        View all results
                      </button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
