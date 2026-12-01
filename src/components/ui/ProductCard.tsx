import { MouseEvent } from 'react';
import { motion } from 'motion/react';
import { Plus, Mars, Venus, VenusAndMars } from 'lucide-react';
import { OptimizedImage } from './OptimizedImage';
import { Product } from '../../types';
import { toSlug } from '../../lib/slug';

interface ProductCardProps {
  product: Product;
  onClick: () => void;
  formatPrice: (price: number) => string;
  businessMode?: boolean;
  nameColor?: string;
}

export function ProductCard({ 
  product, 
  onClick, 
  formatPrice,
  businessMode = false,
  nameColor = 'text-black'
}: ProductCardProps) {
  const DEFAULT_IMAGE = 'https://ik.imagekit.io/fy8fm0juh/WhatsApp%20Image%202026-04-09%20at%206.59.30%20PM.png?updatedAt=1776066643017';
  const BUSINESS_IMAGE = 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110';
  const baseSlug = toSlug(product.name);
  const productUrl = `/product/${baseSlug ? (baseSlug.startsWith('mb-') ? baseSlug : `mb-${baseSlug}`) : product.id}`;

  const getStartingPrice = () => {
    if (businessMode) {
      if (product.category === 'Perfumery') {
        return product.molecule_100g || product.molecule_250g || product.molecule_500g || product.molecule_1000g || 0;
      }
      return product.oil_250ml || product.oil_100ml || 0;
    }
    // Specifically show 50ml Parfum price as the starting value as requested
    if (product.parfum_50ml) return product.parfum_50ml;
    if (product.molecule_50g) return product.molecule_50g;
    if (product.price) return product.price;

    const prices = [
      product.edp_50ml,
      product.edp_100ml,
      product.parfum_100ml,
      product.oil_3ml,
      product.oil_6ml,
      product.oil_12ml,
      product.molecule_100g,
      product.molecule_250g,
      product.molecule_500g,
      product.molecule_1000g
    ].filter((p): p is number => typeof p === 'number' && p > 0);
    
    return prices.length > 0 ? Math.min(...prices) : 0;
  };

  return (
    <motion.a 
      href={productUrl}
      className="group cursor-pointer relative block text-inherit no-underline"
      onClick={(e) => {
        // Allow middle click / ctrl+click / meta+click to open new tab naturally
        if (!e.ctrlKey && !e.metaKey && !e.shiftKey && e.button === 0) {
          e.preventDefault();
          onClick();
        }
      }}
    >
      <div className="aspect-square bg-gray-50 overflow-hidden relative w-full mb-4">
        {/* Status Tags */}
        <div className="absolute top-4 left-4 z-10 flex flex-col gap-1.5 transition-all duration-500">
          {product.isNewArrival && (
            <span className="text-[7px] md:text-[8px] font-sans font-bold uppercase tracking-[0.2em] bg-black text-white px-2 py-0.5 rounded-sm">
              NEW
            </span>
          )}
          {product.isBestSeller && (
            <span className="text-[7px] md:text-[8px] font-sans font-bold uppercase tracking-[0.2em] bg-[#B49960] text-white px-2 py-0.5 rounded-sm">
              BEST SELLER
            </span>
          )}
        </div>

        <OptimizedImage 
          src={businessMode ? BUSINESS_IMAGE : (product.image || DEFAULT_IMAGE)} 
          alt={product.name} 
          className="transition-transform duration-1000 ease-out"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.target as HTMLImageElement;
            target.src = businessMode ? BUSINESS_IMAGE : DEFAULT_IMAGE;
          }}
        />
      </div>

      <div className="flex flex-col items-center text-center space-y-1 px-0.5">
        {product.inspiredBy && (
          <span className="text-[8px] md:text-[9px] font-sans font-semibold tracking-[0.15em] text-[#B49960] uppercase">
            INSPIRED BY {product.inspiredBy}
          </span>
        )}
        <h3 className={`font-times font-normal text-[11px] md:text-[13px] tracking-tight uppercase ${nameColor} transition-colors duration-300`}>
          MB {product.name.toLowerCase()}
        </h3>
        <span className="font-sans font-normal text-[10px] md:text-[12px] text-black tracking-tight">
          {formatPrice(getStartingPrice())}
        </span>
      </div>
    </motion.a>
  );
}
