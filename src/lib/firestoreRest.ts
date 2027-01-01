import { cache } from 'react';
import { unstable_cache } from 'next/cache';
import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  getFirestore,
  collection,
  getDocs,
  doc,
  getDoc,
  query,
  limit,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Product } from '../types';

function getServerDb() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
}

let staleProductsFallback: Product[] | null = null;
const PRODUCTS_REVALIDATE_SECONDS = 3600; // 1 hour

export class FirestoreUnavailableError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FirestoreUnavailableError';
  }
}

export async function fetchAllProductsFromFirestore(): Promise<Product[]> {
  try {
    const db = getServerDb();
    const snapshot = await getDocs(collection(db, 'products'));
    const allProducts: Product[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    })) as Product[];

    if (allProducts.length > 0) {
      staleProductsFallback = allProducts;
    }
    return allProducts;
  } catch (err: any) {
    console.error('[Firestore SDK] Error fetching products:', err.message);
    if (staleProductsFallback && staleProductsFallback.length > 0) {
      return staleProductsFallback;
    }
    throw new FirestoreUnavailableError(`Failed to fetch products: ${err.message}`);
  }
}

const getCachedAllProducts = unstable_cache(
  fetchAllProductsFromFirestore,
  ['firestore-all-products'],
  { revalidate: PRODUCTS_REVALIDATE_SECONDS, tags: ['products'] }
);

/**
 * Fetch all products with persistent cross-request caching (1h)
 * and per-request deduplication via React.cache.
 */
export const fetchAllProductsServer = cache(async (): Promise<Product[]> => {
  return getCachedAllProducts();
});

/**
 * Fetch a bounded set of featured products for catalog/homepage SSR links
 * without scanning the entire collection.
 */
export const fetchFeaturedProductsServer = cache(
  async (count = 60): Promise<Product[]> => {
    const getCachedFeatured = unstable_cache(
      async () => {
        try {
          const db = getServerDb();
          const q = query(collection(db, 'products'), limit(count));
          const snapshot = await getDocs(q);
          return snapshot.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Product, 'id'>),
          })) as Product[];
        } catch (err: any) {
          console.error('[Firestore SDK] Error fetching featured products:', err.message);
          if (staleProductsFallback && staleProductsFallback.length > 0) {
            return staleProductsFallback.slice(0, count);
          }
          throw new FirestoreUnavailableError(`Failed to fetch featured products: ${err.message}`);
        }
      },
      ['firestore-featured-products', String(count)],
      { revalidate: PRODUCTS_REVALIDATE_SECONDS, tags: ['products'] }
    );
    return getCachedFeatured();
  }
);

/**
 * Fetch a single product by its Firestore document ID, with per-request
 * deduplication and cross-request caching.
 */
export const fetchProductByIdServer = cache(
  async (id: string): Promise<Product | null> => {
    if (!id) return null;

    const getCachedById = unstable_cache(
      async () => {
        try {
          const db = getServerDb();
          const snap = await getDoc(doc(db, 'products', id));
          if (!snap.exists()) return null;
          return {
            id: snap.id,
            ...(snap.data() as Omit<Product, 'id'>),
          } as Product;
        } catch (err: any) {
          console.error(`[Firestore SDK] Error fetching product ${id}:`, err.message);
          throw new FirestoreUnavailableError(`Failed to fetch product ${id}: ${err.message}`);
        }
      },
      ['firestore-product-by-id', id],
      { revalidate: PRODUCTS_REVALIDATE_SECONDS, tags: ['products', `product-${id}`] }
    );

    return getCachedById();
  }
);
