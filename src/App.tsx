/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useState, useEffect, useMemo } from 'react';
import { PRODUCTS as localProducts } from './constants';
import { Product, CartItem, View, SelectedVariant } from './types';
import { productService } from './services/productService';

// Layout Components
import { AnnouncementBar } from './components/layout/AnnouncementBar';
import { Header } from './components/layout/Header';
import { MobileMenu } from './components/layout/MobileMenu';
import { CartDrawer } from './components/layout/CartDrawer';
import { Footer } from './components/layout/Footer';
import { StoreLocatorModal } from './components/modals/StoreLocatorModal';

// View Components
import { HomeView } from './components/views/HomeView';
import { CollectionsView } from './components/views/CollectionsView';
import { ProductView } from './components/views/ProductView';
import { CheckoutView } from './components/views/CheckoutView';
import { AboutView } from './components/views/AboutView';
import { AdminDashboard } from './components/views/AdminDashboard';
import { CartView } from './components/views/CartView';
import { BestSellersView } from './components/views/BestSellersView';
import { GiftSetsView } from './components/views/GiftSetsView';
import { CustomizeView } from './components/views/CustomizeView';
import { TrackingView } from './components/views/TrackingView';
import { ShippingView } from './components/views/ShippingView';
import { ReturnsView } from './components/views/ReturnsView';
import { FAQView } from './components/views/FAQView';
import { ContactView } from './components/views/ContactView';
import { LandingView } from './components/views/LandingView';
import { CustomizationDrawer } from './components/ui/CustomizationDrawer';
import { ScentAssistant } from './components/ui/ScentAssistant';
import { SEO } from './components/SEO';
import { auth, googleProvider } from './lib/firebase';
import { onAuthStateChanged, signInWithPopup } from 'firebase/auth';
import { useAuth } from './context/AuthContext';
import { useCallback, useRef } from 'react';
import { parsePath, buildPath } from './lib/router';
import { toSlug } from './lib/slug';

export default function App() {
  const { user, userReferral } = useAuth();
  const [currentView, setCurrentView] = useState<View>('landing');
  const [businessMode, setBusinessMode] = useState(false);
  const [products, setProducts] = useState<Product[]>(localProducts);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isLoadingProducts, setIsLoadingProducts] = useState(true);
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isStoreLocatorOpen, setIsStoreLocatorOpen] = useState(false);
  const [isCustomizationOpen, setIsCustomizationOpen] = useState(false);

  useEffect(() => {
    // Wake up the Render backend immediately on app load
    const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || window.location.origin).replace(/\/$/, '');
    fetch(`${apiBaseUrl}/api/health`)
      .then(r => r.json())
      .then(data => console.log('Backend initialized:', data.status))
      .catch(e => console.warn('Backend wake-up ping failed (expected if local or spin-down):', e));
  }, []);

  useEffect(() => {
    const handleOpenStoreLocator = () => setIsStoreLocatorOpen(true);
    window.addEventListener('open-store-locator', handleOpenStoreLocator);
    return () => window.removeEventListener('open-store-locator', handleOpenStoreLocator);
  }, []);

  useEffect(() => {
    const unsubscribe = productService.subscribeToProducts((cloudProducts) => {
      setProducts(cloudProducts);
      setIsLoadingProducts(false);
      
      // Smart seeding: ensure all local products exist in the database (case-insensitive check)
      const cloudProductNames = new Set(cloudProducts.map(p => (p.name || '').trim().toLowerCase()));
      const missingProducts = localProducts.filter(p => !cloudProductNames.has((p.name || '').trim().toLowerCase()));

      if (missingProducts.length > 0) {
        console.log(`Syncing ${missingProducts.length} missing products to database...`);
        productService.addProductsBatch(missingProducts.map(({ id, ...rest }) => rest))
          .then(() => console.log('Sync successful'))
          .catch(err => console.error('Sync failed:', err));
      }
    });

    return () => unsubscribe();
  }, []);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedType, setSelectedType] = useState<'Oil' | 'Spray' | 'Molecule' | null>(null);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [selectedConcentration, setSelectedConcentration] = useState<'Eau de Parfum' | 'Parfum' | null>(null);
  const [genderFilter, setGenderFilter] = useState<'Male' | 'Female' | 'Unisex' | 'All'>('All');
  const [categoryFilter, setCategoryFilter] = useState<string | 'All'>('All');
  const [currentPage, setCurrentPage] = useState(1);

  const [isSigningIn, setIsSigningIn] = useState(false);

  const handleSignIn = useCallback(async () => {
    if (isSigningIn || user) return;
    
    if (!navigator.onLine) {
      console.warn('Cannot sign in: You are currently offline.');
      return;
    }

    setIsSigningIn(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (error: any) {
      const errorCode = error?.code || '';
      if (
        errorCode === 'auth/cancelled-popup-request' || 
        errorCode === 'auth/popup-blocked' ||
        errorCode === 'auth/popup-closed-by-user'
      ) {
        console.debug('Login popup intent handled or cancelled by user/browser:', errorCode);
      } else {
        console.error('Login error:', error);
      }
    } finally {
      setTimeout(() => {
        setIsSigningIn(false);
      }, 500);
    }
  }, [isSigningIn, user]);

  const handleSelectRole = (role: 'consumer' | 'business') => {
    if (role === 'business') {
      setBusinessMode(true);
      setSelectedType('Oil' as any);
      setSelectedSize('250 mL');
    } else {
      setBusinessMode(false);
      setSelectedType('Spray' as any);
      setSelectedSize('50 mL');
    }
    setCurrentView('home');
  };

  const [currency, setCurrency] = useState<'AED' | 'USD' | 'GBP' | 'EUR' | 'SAR' | 'KWD' | 'QAR'>('AED');
  const itemsPerPage = 12;

  const currencies = {
    AED: { symbol: 'AED ', name: 'UAE Dirham', code: 'ae', rate: 1 },
    USD: { symbol: '$', name: 'US Dollar', code: 'us', rate: 0.27 },
    GBP: { symbol: '£', name: 'British Pound', code: 'gb', rate: 0.21 },
    EUR: { symbol: '€', name: 'Euro', code: 'eu', rate: 0.25 },
    SAR: { symbol: 'SAR ', name: 'Saudi Riyal', code: 'sa', rate: 1.01 },
    KWD: { symbol: 'KWD ', name: 'Kuwaiti Dinar', code: 'kw', rate: 0.083 },
    QAR: { symbol: 'QAR ', name: 'Qatari Riyal', code: 'qa', rate: 0.98 }
  };

  const formatPrice = (priceInAED: number) => {
    const curr = currencies[currency as keyof typeof currencies];
    const converted = priceInAED * curr.rate;
    return `${converted.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} ${curr.symbol.trim()}`;
  };

  useEffect(() => {
    setCurrentPage(1);
    if (searchQuery && currentView !== 'collections' && currentView !== 'product' && currentView !== 'admin' && currentView !== 'checkout') {
      setCurrentView('collections');
    }
  }, [genderFilter, categoryFilter, searchQuery]);

  const OIL_SIZES = ['6 mL', '12 mL', '50 mL', '100 mL', '250 mL', '500 mL', '1000 mL'];
  const SPRAY_SIZES = ['50 mL', '100 mL'];
  const SPRAY_CONCENTRATIONS = ['Eau de Parfum', 'Parfum'];
  const MOLECULE_SIZES = ['50 g', '100 g', '250 g', '500 g', '1000 g'];

  const getPrice = (product: Product, type: 'Oil' | 'Spray' | 'Molecule' | null, size: string | null, concentration: string | null) => {
    if (type === 'Molecule') {
      const s = size?.toLowerCase() || '';
      if (s.includes('1000')) return product.molecule_1000g || 0;
      if (s.includes('500')) return product.molecule_500g || 0;
      if (s.includes('250')) return product.molecule_250g || 0;
      if (s.includes('100')) return product.molecule_100g || 0;
      if (s.includes('50')) return product.molecule_50g || 0;
      return 0;
    }
    if (type === 'Oil') {
      const s = size?.toLowerCase() || '';
      if (s.includes('1000')) return product.oil_1000ml || 0;
      if (s.includes('500')) return product.oil_500ml || 0;
      if (s.includes('250')) return product.oil_250ml || 0;
      if (s.includes('100')) return product.oil_100ml || 0;
      if (s.includes('50')) return product.oil_50ml || 0;
      if (s.includes('12')) return product.oil_12ml || 0;
      if (s.includes('6')) return product.oil_6ml || 0;
      if (s.includes('3')) return product.oil_3ml || 0;
      
      // Fallback: return the first available price starting from the smallest common size or the specific size requested
      return product.oil_6ml || product.oil_12ml || product.oil_3ml || 0;
    }
    if (type === 'Spray') {
      const is50 = size?.includes('50');
      const is100 = size?.includes('100');
      if (is50) {
        return concentration === 'Parfum' ? (product.parfum_50ml || 0) : (product.edp_50ml || 0);
      }
      if (is100) {
        return concentration === 'Parfum' ? (product.parfum_100ml || 0) : (product.edp_100ml || 0);
      }
    }
    return 0;
  };

  // Cart Logic
  const addToCart = (product: Product, variant: SelectedVariant, overrideImage?: string) => {
    setCart(prev => {
      const existing = prev.find(item => 
        item.id === product.id && 
        item.selectedVariant.type === variant.type && 
        item.selectedVariant.size === variant.size
      );
      if (existing) {
        return prev.map(item => 
          item.id === product.id && 
          item.selectedVariant.type === variant.type && 
          item.selectedVariant.size === variant.size
            ? { ...item, quantity: item.quantity + 1, image: overrideImage || item.image } 
            : item
        );
      }
      return [...prev, { ...product, quantity: 1, selectedVariant: variant, image: overrideImage || product.image }];
    });
    setIsCartOpen(true);
  };

  const removeFromCart = (id: string, variant: SelectedVariant) => {
    setCart(prev => prev.filter(item => !(item.id === id && 
      item.selectedVariant.type === variant.type && 
      item.selectedVariant.size === variant.size)));
  };

  const updateQuantity = (id: string, variant: SelectedVariant, delta: number) => {
    setCart(prev => prev.map(item => {
      if (item.id === id && 
          item.selectedVariant.type === variant.type && 
          item.selectedVariant.size === variant.size) {
        const newQty = Math.max(1, item.quantity + delta);
        return { ...item, quantity: newQty };
      }
      return item;
    }));
  };

  const cartTotal = useMemo(() => cart.reduce((sum, item) => sum + item.selectedVariant.price * item.quantity, 0), [cart]);
  const cartCount = useMemo(() => cart.reduce((sum, item) => sum + item.quantity, 0), [cart]);

  // Navigation
  const navigateTo = (
    view: View, 
    product?: Product, 
    gender?: 'Male' | 'Female' | 'Unisex' | 'All', 
    category?: string,
    options?: { replace?: boolean; skipHistory?: boolean }
  ) => {
    setCurrentView(view);
    if (product) {
      setSelectedProduct(product);
      if (product.category === 'Perfumery') {
        setSelectedType('Molecule' as any);
        setSelectedSize('100 g');
        setSelectedConcentration(null as any);
      } else if (businessMode) {
        setSelectedType('Oil' as any);
        setSelectedSize('250 mL');
        setSelectedConcentration(null as any);
      } else {
        setSelectedType('Spray');
        setSelectedSize('50 mL');
        setSelectedConcentration('Parfum');
      }
    }
    if (gender) {
      setGenderFilter(gender);
    }
    if (category) {
      setCategoryFilter(category);
      setSearchQuery(''); // Clear search when navigating to a specific category
    }
    setCurrentPage(1); // Always reset to page 1 on navigation
    window.scrollTo(0, 0);
    setIsMenuOpen(false);

    // Update HTML5 URL history if requested
    if (!options?.skipHistory && typeof window !== 'undefined') {
      const targetUrl = buildPath(view, product, gender, category);
      if (window.location.pathname + window.location.search !== targetUrl) {
        if (options?.replace) {
          window.history.replaceState({ view, productId: product?.id, gender, category }, '', targetUrl);
        } else {
          window.history.pushState({ view, productId: product?.id, gender, category }, '', targetUrl);
        }
      }
    }
  };

  // Synchronize initial URL and browser popstate (back/forward navigation)
  useEffect(() => {
    const applyRoute = (isInitial: boolean = false) => {
      const route = parsePath(window.location.pathname, window.location.search);
      
      let matchedProduct: Product | undefined;
      if (route.view === 'product' && route.productId) {
        const idOrSlug = route.productId.toLowerCase();
        const normalizedSlug = idOrSlug.startsWith('mb-') ? idOrSlug.slice(3) : idOrSlug;
        const matchesProduct = (p: Product) =>
          (p.id && p.id.toLowerCase() === idOrSlug) ||
          (p.id && p.id.toLowerCase() === idOrSlug.split('-')[0]) ||
          (p.name && (toSlug(p.name) === idOrSlug || toSlug(p.name) === normalizedSlug)) ||
          (p.id && p.name && `${p.id.toLowerCase()}-${toSlug(p.name)}` === idOrSlug);

        matchedProduct = products.find(matchesProduct);

        // If not found in current products, check local fallback products immediately
        if (!matchedProduct && localProducts.length > 0) {
          matchedProduct = localProducts.find(matchesProduct);
        }
      }

      navigateTo(route.view, matchedProduct, route.gender, route.category, {
        skipHistory: true
      });
    };

    applyRoute(true);

    const handlePopState = () => {
      applyRoute(false);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [products]);

  // Always guarantee completely unique products by name on the front-side customer shop
  const uniqueProducts = useMemo(() => {
    const seen = new Set<string>();
    const out: Product[] = [];
    for (const p of products) {
      const key = (p.name || '').trim().toLowerCase();
      if (!key || seen.has(key)) continue;
      seen.add(key);
      out.push(p);
    }
    return out;
  }, [products]);

  const filteredProducts = useMemo(() => {
    return uniqueProducts.filter(p => {
      const matchesSearch = p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
                           (p.inspiredBy && p.inspiredBy.toLowerCase().includes(searchQuery.toLowerCase()));
      
      let matchesGender = true;
      if (genderFilter !== 'All') {
        if (genderFilter === 'Male') {
          matchesGender = p.gender === 'Male' || p.gender === 'Unisex';
        } else if (genderFilter === 'Female') {
          matchesGender = p.gender === 'Female' || p.gender === 'Unisex';
        } else {
          matchesGender = p.gender === genderFilter;
        }
      }
      
      const matchesCategory = categoryFilter === 'All' || p.category === categoryFilter;
      return matchesSearch && matchesGender && matchesCategory;
    });
  }, [uniqueProducts, searchQuery, genderFilter, categoryFilter]);

  const categories = useMemo(() => {
    const rawCategories = uniqueProducts.map(p => p.category);
    const uniqueCategories = Array.from(new Set(rawCategories));
    
    // Custom sort order: All first, then Perfumery, then others alphabetically
    return ['All', ...uniqueCategories.sort((a, b) => {
      if (a === 'Perfumery') return -1;
      if (b === 'Perfumery') return 1;
      return a.localeCompare(b);
    })];
  }, [uniqueProducts]);

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);
  const paginatedProducts = filteredProducts.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const currentPath = typeof window !== 'undefined' ? window.location.pathname : '/';
  const canonicalUrl = `https://www.almubarakaperfumes.com${currentPath === '/' ? '' : currentPath}`;
  const seoProps =
    currentView === 'product' && selectedProduct
      ? {
          title: `MB ${selectedProduct.name} | Maison Al Mubaraka`,
          description:
            selectedProduct.description ||
            `Discover MB ${selectedProduct.name}, a luxury fragrance by Maison Al Mubaraka.`,
          image: selectedProduct.image || '/og-image.jpg',
          url: canonicalUrl,
        }
      : {
          url: canonicalUrl,
        };

  return (
    <div className="min-h-screen bg-cream text-gray-900 font-sans selection:bg-mahogany/20 selection:text-mahogany">
      <SEO {...seoProps} />
      {currentView !== 'product' && currentView !== 'checkout' && <AnnouncementBar currentView={currentView} />}

      {currentView !== 'checkout' && (
        <Header 
          currentView={currentView}
          currency={currency}
          currencies={currencies}
          setCurrency={setCurrency}
          cartCount={cartCount}
          isSearchOpen={isSearchOpen}
          setIsSearchOpen={setIsSearchOpen}
          searchQuery={searchQuery}
          setSearchQuery={setSearchQuery}
          setIsMenuOpen={setIsMenuOpen}
          setIsCartOpen={setIsCartOpen}
          navigateTo={navigateTo}
          userReferral={userReferral}
          products={uniqueProducts}
          onSignIn={handleSignIn}
        />
      )}

      <MobileMenu 
        isOpen={isMenuOpen} 
        setIsOpen={setIsMenuOpen} 
        navigateTo={navigateTo}
        currency={currency}
        currencies={currencies}
        setCurrency={setCurrency}
        onSignIn={handleSignIn}
      />

      <CartDrawer 
        isOpen={isCartOpen}
        setIsOpen={setIsCartOpen}
        cart={cart}
        updateQuantity={updateQuantity}
        removeFromCart={removeFromCart}
        formatPrice={formatPrice}
        cartTotal={cartTotal}
        navigateTo={navigateTo}
      />

      {/* Main Content */}
      <main className={`${currentView === 'home' || currentView === 'product' || currentView === 'landing' || currentView === 'checkout' ? '' : 'pt-32 md:pt-36'}`}>
        {currentView === 'landing' && (
          <LandingView onSelectRole={handleSelectRole} navigateTo={navigateTo} />
        )}

        {currentView === 'home' && (
          <HomeView 
            products={uniqueProducts}
            isLoading={isLoadingProducts}
            navigateTo={navigateTo}
            formatPrice={formatPrice}
            addToCart={addToCart}
            businessMode={businessMode}
          />
        )}

        {currentView === 'collections' && (
          <CollectionsView 
            genderFilter={genderFilter}
            setGenderFilter={setGenderFilter}
            categoryFilter={categoryFilter}
            setCategoryFilter={setCategoryFilter}
            categories={categories}
            searchQuery={searchQuery}
            setSearchQuery={setSearchQuery}
            filteredProducts={filteredProducts}
            paginatedProducts={paginatedProducts}
            currentPage={currentPage}
            setCurrentPage={setCurrentPage}
            totalPages={totalPages}
            isLoading={isLoadingProducts}
            navigateTo={navigateTo}
            addToCart={addToCart}
            formatPrice={formatPrice}
            businessMode={businessMode}
          />
        )}

        {currentView === 'cart' && (
          <CartView 
            cart={cart}
            updateQuantity={updateQuantity}
            removeFromCart={removeFromCart}
            formatPrice={formatPrice}
            cartTotal={cartTotal}
            navigateTo={navigateTo}
          />
        )}

        {currentView === 'product' && (
          selectedProduct ? (
            <ProductView 
              selectedProduct={selectedProduct}
              selectedType={selectedType}
              setSelectedType={setSelectedType}
              selectedSize={selectedSize}
              setSelectedSize={setSelectedSize}
              selectedConcentration={selectedConcentration}
              setSelectedConcentration={setSelectedConcentration}
              OIL_SIZES={OIL_SIZES}
              SPRAY_SIZES={SPRAY_SIZES}
              SPRAY_CONCENTRATIONS={SPRAY_CONCENTRATIONS}
              MOLECULE_SIZES={MOLECULE_SIZES}
              getPrice={getPrice}
              addToCart={addToCart}
              formatPrice={formatPrice}
              navigateTo={navigateTo}
              setCurrentView={setCurrentView}
            />
          ) : isLoadingProducts ? (
            <div className="min-h-[70vh] flex flex-col items-center justify-center py-24 px-4 text-center">
              <div className="w-8 h-8 border-2 border-black/20 border-t-black rounded-full animate-spin mb-4" />
              <p className="text-[11px] font-sans tracking-[0.25em] uppercase text-gray-400">
                Loading fragrance details...
              </p>
            </div>
          ) : (
            <div className="min-h-[50vh] flex flex-col items-center justify-center py-20 px-4 text-center">
              <p className="text-sm font-sans tracking-widest uppercase text-gray-500 mb-6">Product not found</p>
              <button 
                onClick={() => navigateTo('collections')}
                className="px-6 py-3 bg-black text-white text-[10px] uppercase tracking-[0.2em] hover:bg-black/80 transition-colors"
              >
                Browse Collections
              </button>
            </div>
          )
        )}

        {currentView === 'checkout' && (
          <CheckoutView 
            formatPrice={formatPrice}
            cartTotal={cartTotal}
            cart={cart}
            setCart={setCart}
            navigateTo={navigateTo}
            userReferral={userReferral}
          />
        )}

        {currentView === 'best-sellers' && (
          <BestSellersView 
            products={uniqueProducts}
            isLoading={isLoadingProducts}
            navigateTo={navigateTo}
            addToCart={addToCart}
            formatPrice={formatPrice}
          />
        )}

        {currentView === 'gift-sets' && (
          <GiftSetsView 
            products={uniqueProducts}
            isLoading={isLoadingProducts}
            navigateTo={navigateTo}
            addToCart={addToCart}
            formatPrice={formatPrice}
          />
        )}

        {currentView === 'customize' && (
          <CustomizeView 
            onOpenStudio={() => setIsCustomizationOpen(true)}
            navigateTo={navigateTo}
          />
        )}

        {currentView === 'about' && (
          <AboutView />
        )}

        {currentView === 'tracking' && (
          <TrackingView />
        )}

        {currentView === 'shipping' && (
          <ShippingView />
        )}

        {currentView === 'returns' && (
          <ReturnsView />
        )}

        {currentView === 'faq' && (
          <FAQView />
        )}

        {currentView === 'contact' && (
          <ContactView />
        )}

        {currentView === 'admin' && (
          <AdminDashboard 
            products={products}
            onProductsChange={() => {
              // Now handled by real-time subscription
            }}
            navigateTo={navigateTo}
            formatPrice={formatPrice}
          />
        )}
      </main>

      {currentView !== 'checkout' && <Footer navigateTo={navigateTo} />}
      <StoreLocatorModal 
        isOpen={isStoreLocatorOpen} 
        onClose={() => setIsStoreLocatorOpen(false)} 
      />

      <CustomizationDrawer 
        isOpen={isCustomizationOpen}
        onClose={() => setIsCustomizationOpen(false)}
        type="Spray"
        size="100 mL"
        currentCustomization={null}
        onConfirm={(customization) => {
          const customProduct: Product = {
            id: `custom-${Date.now()}`,
            name: `Signature: ${customization.bottle}`,
            description: `A custom creation with ${customization.cap} cap and ${customization.concentration} intensity.`,
            image: customization.image,
            category: 'Custom Signature',
            gender: 'Unisex',
            notes: { top: [], middle: [], base: [] }
          };
          addToCart(customProduct, { 
            type: customization.concentration as any, 
            size: '100 mL', 
            price: 450 // Base price for custom
          });
        }}
      />

      <ScentAssistant 
        products={products} 
        navigateTo={navigateTo} 
      />
    </div>
  );
}
