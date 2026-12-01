import { ChevronLeft, ChevronRight, MessageSquare, Filter, X, SlidersHorizontal, Search } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { useState, useEffect } from 'react';
import { ProductCard } from '../ui/ProductCard';
import { ProductCardSkeleton, Skeleton } from '../ui/Skeleton';
import { OptimizedImage } from '../ui/OptimizedImage';
import { SEO } from '../SEO';
import { Product, View, SelectedVariant } from '../../types';
import { cn } from '../../lib/utils';

interface CollectionsViewProps {
  genderFilter: 'Male' | 'Female' | 'Unisex' | 'All';
  setGenderFilter: (gender: 'Male' | 'Female' | 'Unisex' | 'All') => void;
  categoryFilter: string;
  setCategoryFilter: (category: string) => void;
  categories: string[];
  searchQuery: string;
  setSearchQuery: (query: string) => void;
  filteredProducts: Product[];
  paginatedProducts: Product[];
  currentPage: number;
  setCurrentPage: (page: number | ((prev: number) => number)) => void;
  totalPages: number;
  isLoading?: boolean;
  navigateTo: (view: View, product?: Product, gender?: 'Male' | 'Female' | 'Unisex' | 'All') => void;
  addToCart: (product: Product, variant: SelectedVariant) => void;
  formatPrice: (price: number) => string;
}

export function CollectionsView({
  genderFilter,
  setGenderFilter,
  categoryFilter,
  setCategoryFilter,
  categories,
  searchQuery,
  setSearchQuery,
  filteredProducts,
  paginatedProducts,
  currentPage,
  setCurrentPage,
  totalPages,
  isLoading,
  navigateTo,
  addToCart,
  formatPrice,
  businessMode = false
}: CollectionsViewProps & { businessMode?: boolean }) {
  const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
  const [showNewArrivalsOnly, setShowNewArrivalsOnly] = useState(false);

  // Close drawer when filters change on mobile
  useEffect(() => {
    setIsFilterDrawerOpen(false);
  }, [genderFilter, categoryFilter, showNewArrivalsOnly]);

  const finalProducts = showNewArrivalsOnly 
    ? paginatedProducts.filter(p => p.isNewArrival)
    : paginatedProducts;

  const collectionTitle = categoryFilter !== 'All' ? `${categoryFilter} Collection` : (genderFilter !== 'All' ? `Perfumes for ${genderFilter}` : 'Luxury Perfume Collections');
  const collectionDesc = categoryFilter !== 'All' 
    ? `Explore our exclusive ${categoryFilter} collection at Maison Al Mubaraka. Handcrafted scents for the discerning individual.` 
    : `Discover Maison Al Mubaraka's luxury perfume collections. From rare oils to sophisticated sprays, find your signature scent in Dubai.`;

  return (
    <section className="pt-24 md:pt-36 pb-12 max-w-7xl mx-auto px-4 min-h-[70vh]">
      <SEO 
        title={`${collectionTitle} - Maison Al Mubaraka`}
        description={collectionDesc}
      />

      {/* Mobile Filter Trigger & Quick Categories */}
      <div className="md:hidden flex flex-col gap-4 mb-8">
        <div className="flex items-center gap-2">
          <button 
            onClick={() => setIsFilterDrawerOpen(true)}
            className="flex-1 flex items-center justify-center gap-2 bg-black text-white py-3 rounded-none text-[9px] font-sans font-normal uppercase tracking-[0.2em]"
          >
            <SlidersHorizontal size={12} />
            Filters
          </button>
          
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={12} />
            <input 
              type="text" 
              placeholder="Search..." 
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-gray-50 border-none rounded-none pl-9 pr-4 py-3 text-[9px] font-sans font-light uppercase tracking-widest focus:ring-1 focus:ring-black/10"
            />
          </div>
        </div>

        {/* Quick Gender Chips */}
        <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-none">
          {['All', 'Male', 'Female', 'Unisex'].map((gender) => (
            <button
              key={gender}
              onClick={() => {
                setGenderFilter(gender as any);
                setCurrentPage(1);
              }}
              className={cn(
                "whitespace-nowrap px-6 py-2 rounded-none text-[9px] font-sans font-normal uppercase tracking-[0.2em] transition-all border",
                genderFilter === gender 
                  ? "bg-black text-white border-black" 
                  : "bg-white text-gray-400 border-gray-100"
              )}
            >
              {gender}
            </button>
          ))}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-12">
        {/* Desktop Sidebar Filters */}
        <aside className="hidden md:block w-64 flex-shrink-0">
          <div className="sticky top-32">
            <div className="mb-10">
              <h3 className="text-[10px] font-sans font-normal uppercase tracking-[0.3em] text-black mb-6">Gender</h3>
              <div className="space-y-3">
                {['All', 'Male', 'Female', 'Unisex'].map((gender) => (
                  <button
                    key={gender}
                    onClick={() => setGenderFilter(gender as any)}
                    className={cn(
                      "block w-full text-left text-[11px] py-1 transition-colors uppercase tracking-tight",
                      genderFilter === gender ? "text-black font-normal border-b border-black/10 self-start pb-0.5" : "text-gray-400 font-light hover:text-black"
                    )}
                  >
                    {gender}
                  </button>
                ))}
              </div>
            </div>

            <div className="mb-10">
              <h3 className="text-[10px] font-sans font-normal uppercase tracking-[0.3em] text-black mb-6">Status</h3>
              <div className="space-y-3">
                <button
                  onClick={() => setShowNewArrivalsOnly(!showNewArrivalsOnly)}
                  className={cn(
                    "flex items-center gap-3 text-[11px] py-1 transition-colors uppercase tracking-tight",
                    showNewArrivalsOnly ? "text-black font-normal" : "text-gray-400 font-light hover:text-black"
                  )}
                >
                  <div className={cn(
                    "w-3 h-3 border border-gray-200 transition-colors flex items-center justify-center",
                    showNewArrivalsOnly && "bg-black border-black"
                  )}>
                    {showNewArrivalsOnly && <div className="w-1 h-1 bg-white" />}
                  </div>
                  New Arrivals
                </button>
              </div>
            </div>

            <div className="mb-10">
              <h3 className="text-[10px] font-sans font-normal uppercase tracking-[0.3em] text-black mb-6">Category</h3>
              <div className="space-y-3">
                {isLoading ? (
                  Array(5).fill(0).map((_, i) => (
                    <Skeleton key={i} className="h-4 w-24" />
                  ))
                ) : (
                  categories.map((cat) => (
                    <button
                      key={cat}
                      onClick={() => setCategoryFilter(cat)}
                      className={cn(
                        "block w-full text-left text-[11px] py-1 transition-colors uppercase tracking-tight",
                        categoryFilter === cat ? "text-black font-normal border-b border-black/10 self-start pb-0.5" : "text-gray-400 font-light hover:text-black"
                      )}
                    >
                      {cat}
                    </button>
                  ))
                )}
              </div>
            </div>

            <button 
              onClick={() => {
                setGenderFilter('All');
                setCategoryFilter('All');
                setSearchQuery('');
              }}
              className="text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 border-b border-gray-100 hover:text-black hover:border-black transition-colors"
            >
              Reset Filters
            </button>
          </div>
        </aside>

        {/* Product Grid */}
        <div className="flex-1">
          <div className="flex items-center justify-between mb-8">
            <div className="flex flex-col space-y-1">
              <h1 className="text-[14px] md:text-[18px] font-sans font-bold uppercase tracking-tight text-black">
                {genderFilter !== 'All' ? `For ${genderFilter}` : 'All Collections'}
              </h1>
              {categoryFilter !== 'All' && (
                <p className="text-[9px] md:text-[10px] font-sans font-normal text-gray-400 uppercase tracking-[0.2em]">
                  {categoryFilter}
                </p>
              )}
            </div>
            <p className="text-[9px] md:text-[11px] font-sans font-light uppercase tracking-widest text-gray-400">
              {filteredProducts.length} Results
            </p>
          </div>
          
          <div className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-8 mb-12">
            {isLoading ? (
              Array(6).fill(0).map((_, i) => <ProductCardSkeleton key={i} />)
            ) : (
              finalProducts.map((product) => (
                <ProductCard 
                  key={product.id} 
                  product={product} 
                  formatPrice={formatPrice}
                  onClick={() => navigateTo('product', product)} 
                  businessMode={businessMode}
                  nameColor="text-[#B49960]"
                />
              ))
            )}
          </div>

          {totalPages > 1 && !isLoading && (
            <div className="flex justify-center items-center gap-2 md:gap-4 mt-8 md:mt-12">
              <button
                onClick={() => {
                  setCurrentPage(prev => Math.max(1, prev - 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={currentPage === 1}
                className={cn(
                  "p-2 rounded-full border transition-all",
                  currentPage === 1 
                    ? "border-gray-50 text-gray-200 cursor-not-allowed" 
                    : "border-gray-200 text-gray-600 hover:border-mahogany hover:text-mahogany"
                )}
              >
                <ChevronLeft size={16} className="md:w-5 md:h-5" />
              </button>
              
              <div className="flex gap-1 md:gap-2">
                {[...Array(totalPages)].map((_, i) => {
                  const pageNum = i + 1;
                  if (
                    totalPages > 5 && 
                    pageNum !== 1 && 
                    pageNum !== totalPages && 
                    Math.abs(pageNum - currentPage) > 0
                  ) {
                    if (Math.abs(pageNum - currentPage) === 1 && totalPages > 5) {
                      // Show dots if needed
                      // return <span key={pageNum} className="px-1 text-gray-300">.</span>;
                    }
                    if (pageNum !== currentPage) return null;
                  }
                  
                  return (
                    <button
                      key={pageNum}
                      onClick={() => {
                        setCurrentPage(pageNum);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                      }}
                      className={cn(
                        "w-8 h-8 rounded-none text-[10px] font-sans font-normal transition-all flex items-center justify-center",
                        currentPage === pageNum
                          ? "bg-black text-white"
                          : "text-gray-400 hover:bg-gray-50"
                      )}
                    >
                      {pageNum}
                    </button>
                  );
                })}
              </div>

              <button
                onClick={() => {
                  setCurrentPage(prev => Math.min(totalPages, prev + 1));
                  window.scrollTo({ top: 0, behavior: 'smooth' });
                }}
                disabled={currentPage === totalPages}
                className={cn(
                  "p-2 rounded-full border transition-all",
                  currentPage === totalPages 
                    ? "border-gray-50 text-gray-200 cursor-not-allowed" 
                    : "border-gray-200 text-gray-600 hover:border-mahogany hover:text-mahogany"
                )}
              >
                <ChevronRight size={16} className="md:w-5 md:h-5" />
              </button>
            </div>
          )}

          {!isLoading && filteredProducts.length === 0 && (
            <motion.div 
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-16 md:py-24 bg-gray-50/50 rounded-none border border-dashed border-gray-200 px-6"
            >
              <h3 className="text-[14px] md:text-[18px] font-sans font-bold uppercase tracking-tight mb-4">No results found</h3>
              <p className="text-[11px] text-gray-400 font-sans font-light max-w-xs md:max-w-md mx-auto mb-8 md:mb-12">
                We couldn't find any perfumes matching your current filters. Try refining your selection.
              </p>
              
              <div className="space-y-6">
                <button 
                  onClick={() => {
                    const message = encodeURIComponent(`Hello! I am interested in "${searchQuery || 'a product'}". Do you have it available?`);
                    window.open(`https://wa.me/971544029088?text=${message}`, '_blank');
                  }}
                  className="inline-flex items-center gap-3 bg-black text-white px-8 md:px-10 py-3 rounded-none font-sans font-normal uppercase tracking-[0.2em] text-[9px] hover:bg-black/80 transition-all"
                >
                  <MessageSquare size={14} />
                  Request Assistance
                </button>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      <AnimatePresence>
        {isFilterDrawerOpen && (
          <>
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsFilterDrawerOpen(false)}
              className="fixed inset-0 bg-black/60 z-[100] backdrop-blur-sm"
            />
            <motion.div 
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 200 }}
              className="fixed right-0 top-0 bottom-0 w-[85%] max-w-sm bg-white z-[101] shadow-2xl flex flex-col"
            >
              <div className="p-6 border-b flex items-center justify-between bg-gray-50/50">
                <h3 className="text-[10px] font-sans font-normal uppercase tracking-[0.2em]">Filters</h3>
                <button 
                  onClick={() => setIsFilterDrawerOpen(false)}
                  className="p-2 hover:bg-black/5 rounded-full transition-colors"
                >
                  <X size={16} />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-8 space-y-12">
                <div>
                  <h4 className="text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 mb-6">Gender</h4>
                  <div className="grid grid-cols-2 gap-3">
                    {['All', 'Male', 'Female', 'Unisex'].map((gender) => (
                      <button
                        key={gender}
                        onClick={() => {
                          setGenderFilter(gender as any);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "py-3 rounded-none text-[9px] font-sans font-normal uppercase tracking-[0.2em] border transition-all text-center",
                          genderFilter === gender 
                            ? "bg-black text-white border-black" 
                            : "bg-white text-gray-400 border-gray-100"
                        )}
                      >
                        {gender}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <h4 className="text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 mb-6">Categories</h4>
                  <div className="flex flex-col gap-2">
                    {categories.map((cat) => (
                      <button
                        key={cat}
                        onClick={() => {
                          setCategoryFilter(cat);
                          setCurrentPage(1);
                        }}
                        className={cn(
                          "w-full text-left py-3 px-6 rounded-none text-[9px] font-sans font-normal uppercase tracking-[0.2em] border transition-all flex items-center justify-between",
                          categoryFilter === cat 
                            ? "bg-gray-50 text-black border-black" 
                            : "bg-white text-gray-400 border-gray-100"
                        )}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div className="p-6 border-t bg-gray-50/20">
                <button 
                  onClick={() => {
                    setGenderFilter('All');
                    setCategoryFilter('All');
                    setSearchQuery('');
                    setIsFilterDrawerOpen(false);
                  }}
                  className="w-full py-4 text-[9px] font-sans font-normal uppercase tracking-[0.3em] text-gray-400 border border-gray-100 rounded-none hover:bg-black hover:text-white hover:border-black transition-all"
                >
                  Reset All
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </section>
  );
}
