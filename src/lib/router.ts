import { View, Product } from '../types';
import { toSlug } from './slug';

export interface RouteState {
  view: View;
  productId?: string;
  productSlug?: string;
  gender?: 'Male' | 'Female' | 'Unisex' | 'All';
  category?: string;
}

/**
 * Convert a pathname + query string into RouteState
 */
export function parsePath(pathname: string, search: string = ''): RouteState {
  const cleanPath = pathname.replace(/\/+$/, '') || '/';
  const searchParams = new URLSearchParams(search);

  // Home / Landing
  if (cleanPath === '/' || cleanPath === '') {
    return { view: 'landing' };
  }
  if (cleanPath === '/home') {
    return { view: 'home' };
  }

  // Product View: /product/:id or /product/:slug-or-id
  if (cleanPath.startsWith('/product/')) {
    const rawIdOrSlug = decodeURIComponent(cleanPath.replace('/product/', ''));
    return {
      view: 'product',
      productId: rawIdOrSlug,
      productSlug: rawIdOrSlug
    };
  }

  // Collections View: /collections, /collections/:category, /collections/:gender
  if (cleanPath === '/collections' || cleanPath.startsWith('/collections/')) {
    const sub = decodeURIComponent(cleanPath.replace('/collections', '').replace(/^\//, '')).trim();
    let gender: 'Male' | 'Female' | 'Unisex' | 'All' = (searchParams.get('gender') as any) || 'All';
    let category: string = searchParams.get('category') || 'All';

    if (sub) {
      const lower = sub.toLowerCase();
      if (lower === 'male' || lower === 'female' || lower === 'unisex' || lower === 'all') {
        gender = (sub.charAt(0).toUpperCase() + sub.slice(1).toLowerCase()) as any;
      } else {
        // Assume category
        category = sub;
      }
    }

    return {
      view: 'collections',
      gender,
      category
    };
  }

  // Standard static views
  const staticViews: Record<string, View> = {
    '/cart': 'cart',
    '/checkout': 'checkout',
    '/about': 'about',
    '/admin': 'admin',
    '/best-sellers': 'best-sellers',
    '/gift-sets': 'gift-sets',
    '/customize': 'customize',
    '/tracking': 'tracking',
    '/shipping': 'shipping',
    '/returns': 'returns',
    '/faq': 'faq',
    '/contact': 'contact',
  };

  if (staticViews[cleanPath]) {
    return { view: staticViews[cleanPath] };
  }

  // Fallback
  return { view: 'landing' };
}

/**
 * Generate a canonical pathname + search for a given view, product, gender, category
 */
export function buildPath(
  view: View,
  product?: Product | null,
  gender?: 'Male' | 'Female' | 'Unisex' | 'All',
  category?: string
): string {
  if (view === 'landing') return '/';
  if (view === 'home') return '/home';

  if (view === 'product') {
    if (product) {
      const slug = toSlug(product.name);
      const mbSlug = slug ? (slug.startsWith('mb-') ? slug : `mb-${slug}`) : product.id;
      return `/product/${mbSlug}`;
    }
    return '/collections';
  }

  if (view === 'collections') {
    const params = new URLSearchParams();
    if (category && category !== 'All') {
      return `/collections/${encodeURIComponent(toSlug(category))}${gender && gender !== 'All' ? `?gender=${gender}` : ''}`;
    }
    if (gender && gender !== 'All') {
      return `/collections/${gender.toLowerCase()}`;
    }
    return '/collections';
  }

  return `/${view}`;
}
