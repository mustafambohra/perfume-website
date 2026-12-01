export interface Product {
  id: string;
  name: string;
  description: string;
  image: string;
  category: string;
  gender: 'Male' | 'Female' | 'Unisex';
  inspiredBy?: string;
  // Prices for different concentrations and sizes
  edp_50ml?: number;
  edp_100ml?: number;
  parfum_50ml?: number;
  parfum_100ml?: number;
  oil_3ml?: number;
  oil_6ml?: number;
  oil_12ml?: number;
  oil_50ml?: number;
  oil_100ml?: number;
  oil_250ml?: number;
  oil_500ml?: number;
  oil_1000ml?: number;
  molecule_50g?: number;
  molecule_100g?: number;
  molecule_250g?: number;
  molecule_500g?: number;
  molecule_1000g?: number;
  notes: {
    top: string[];
    middle: string[];
    base: string[];
  };
  price?: number;
  variants?: string[];
  isNewArrival?: boolean;
  isBestSeller?: boolean;
}

export interface SelectedVariant {
  type: 'EDP' | 'Parfum' | 'Oil' | 'Molecule';
  size: string;
  price: number;
}

export interface CartItem extends Product {
  quantity: number;
  selectedVariant: SelectedVariant;
}

export type View = 'landing' | 'home' | 'collections' | 'product' | 'cart' | 'checkout' | 'about' | 'admin' | 'best-sellers' | 'gift-sets' | 'customize' | 'tracking' | 'shipping' | 'returns' | 'faq' | 'contact';
