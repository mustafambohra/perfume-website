import { Product } from './types';

export const SPRAY_BOTTLES = [
  { 
    id: 'frosted', 
    name: 'Deep Sea Black', 
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_add-little-shadow-subtle-_2962758069.png',
    caps: [
      { id: 'dsb-black', name: 'Black Metallic', image: 'https://ik.imagekit.io/fy8fm0juh/magnific_add-little-shadow-subtle-_2962758069.png' },
      { id: 'dsb-chrome', name: 'Gold Crown', image: 'https://ik.imagekit.io/fy8fm0juh/WhatsApp%20Image%202026-04-09%20at%206.59.30%20PM%20(1).png' }
    ]
  },
  { 
    id: 'classic', 
    name: 'Golden Vow', 
    image: 'https://ik.imagekit.io/fy8fm0juh/1B619F4B-FF84-4D1D-BD36-D68DEFDBF042.png',
    caps: [
      { id: 'gv-gold', name: 'Golden Crown', image: 'https://ik.imagekit.io/fy8fm0juh/1B619F4B-FF84-4D1D-BD36-D68DEFDBF042.png' },
      { id: 'gv-silver', name: 'Silver Minimalist', image: 'https://ik.imagekit.io/fy8fm0juh/C849520C-0E79-4FA4-A749-CADC2150A7CB.png' }
    ]
  },
  { 
    id: 'golden', 
    name: 'Amber Mist', 
    image: 'https://ik.imagekit.io/fy8fm0juh/1F3EE4E6-E39A-4C94-9AC3-7C2831BADBFE.png',
    caps: [
      { id: 'dsb-black', name: 'Black Metallic', image: 'https://ik.imagekit.io/fy8fm0juh/1F3EE4E6-E39A-4C94-9AC3-7C2831BADBFE.png' },
      { id: 'dsb-chrome', name: 'Gold Crown', image: 'https://ik.imagekit.io/fy8fm0juh/1AC5A86D-209B-451F-873D-25C87F8FE57A.png' }
    ]
  },
];

export const OIL_BOTTLES: Record<string, { id: string; name: string; image: string }[]> = {
  '6 mL': [
    { id: 'oil-6-1', name: 'Crystal Classic', image: 'https://ik.imagekit.io/fy8fm0juh/freepik_change-the-background-of-_2802683374.png' },
    { id: 'oil-6-2', name: 'Golden Elegance', image: 'https://ik.imagekit.io/fy8fm0juh/image-Photoroom%20(8).png' },
    { id: 'oil-6-3', name: 'Royal Tola', image: 'https://ik.imagekit.io/fy8fm0juh/image-Photoroom%20(7).png' },
  ],
  '12 mL': [
    { id: 'oil-12-1', name: 'Garden Tola', image: 'https://ik.imagekit.io/fy8fm0juh/7D8C1034-745C-48CE-941F-84A4E9D3A503.png' },
    { id: 'oil-12-2', name: 'Golden Elegance', image: 'https://ik.imagekit.io/fy8fm0juh/image-Photoroom%20(8).png' },
    { id: 'oil-12-3', name: 'Majestic Tola', image: 'https://ik.imagekit.io/fy8fm0juh/Airbrush-image-extender%20(1).jpeg?updatedAt=1776521947636' },
    { id: 'oil-12-4', name: 'Kings Beginning', image: 'https://ik.imagekit.io/fy8fm0juh/freepik_change-the-background-of-_2827570851.png' }
  ],
  '50 mL': [
    { id: 'oil-50-1', name: 'Heavenly Drink', image: 'https://ik.imagekit.io/fy8fm0juh/F88EF33E-12D8-48BD-94F4-7B090F29D46F.png' },
  ],
  '100 mL': [
    { id: 'oil-100-1', name: 'Heavenly Drink', image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110' },
  ],
  '250 mL': [
    { id: 'oil-250-1', name: 'Heavenly Drink', image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110' },
  ],
  '500 mL': [
    { id: 'oil-500-1', name: 'Heavenly Drink', image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110' },
  ],
  '1000 mL': [
    { id: 'oil-1000-1', name: 'Heavenly Drink', image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110' },
  ]
};

export const PRODUCTS: Product[] = [
  {
    id: '51',
    name: 'Iso E Super',
    description: 'A smooth, woody-amber aroma with a soft cedar-like feel and a clean, airy finish. Great for adding diffusion, warmth, and a modern skin-scent effect.',
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110',
    category: 'Perfumery',
    gender: 'Unisex',
    molecule_50g: 50,
    molecule_100g: 65,
    molecule_250g: 125,
    molecule_500g: 220,
    molecule_1000g: 375,
    notes: {
      top: ['Woody'],
      middle: ['Amber'],
      base: ['Soft Cedar']
    }
  },
  {
    id: '52',
    name: 'Galaxolide',
    description: 'A clean, musky note with a subtle sweet-powdery character. Widely used to add softness, radiance, and long-lasting freshness.',
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110',
    category: 'Perfumery',
    gender: 'Unisex',
    molecule_50g: 50,
    molecule_100g: 55,
    molecule_250g: 95,
    molecule_500g: 160,
    molecule_1000g: 315,
    notes: {
      top: ['Musky'],
      middle: ['Sweet'],
      base: ['Powdery']
    }
  },
  {
    id: '53',
    name: 'Cashmeron',
    description: 'A rich, warm, woody-musky material with a cozy amber-like depth. Ideal for giving compositions a velvety, sensual, and slightly spicy-woody body.',
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110',
    category: 'Perfumery',
    gender: 'Unisex',
    molecule_50g: 80,
    molecule_100g: 110,
    molecule_250g: 260,
    molecule_500g: 500,
    molecule_1000g: 1000,
    notes: {
      top: ['Woody'],
      middle: ['Musky'],
      base: ['Amber']
    }
  },
  {
    id: '54',
    name: 'Hedione',
    description: 'A transparent jasmine-floral note with a fresh, luminous, and radiant quality. It helps lift blends, add elegance, and create a spacious airy floral effect.',
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110',
    category: 'Perfumery',
    gender: 'Unisex',
    molecule_100g: 40,
    molecule_250g: 95,
    molecule_500g: 180,
    molecule_1000g: 365,
    notes: {
      top: ['Floral'],
      middle: ['Jasmine'],
      base: ['Fresh']
    }
  },
  {
    id: '55',
    name: 'Ambroxan',
    description: 'A powerful ambergris-style note with woody, salty, and mineral facets. Known for strong longevity, projection, and a refined dry amber base.',
    image: 'https://ik.imagekit.io/fy8fm0juh/magnific_change-the-background-of-_2918053492.png?updatedAt=1777908687110',
    category: 'Perfumery',
    gender: 'Unisex',
    molecule_50g: 360,
    molecule_100g: 500,
    molecule_250g: 940,
    molecule_500g: 1820,
    molecule_1000g: 3625,
    notes: {
      top: ['Ambergris'],
      middle: ['Woody'],
      base: ['Mineral']
    }
  }
];
