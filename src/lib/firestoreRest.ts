import { initializeApp, getApps, getApp } from 'firebase/app';
import { getFirestore, collection, getDocs, doc, getDoc } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { Product } from '../types';

function getServerDb() {
  const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  return getFirestore(app, firebaseConfig.firestoreDatabaseId || '(default)');
}

let cachedProducts: Product[] | null = null;
let lastCacheTime = 0;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour cache

/**
 * Fetch all products from Firestore via the Firebase SDK.
 */
export async function fetchAllProductsServer(): Promise<Product[]> {
  const now = Date.now();
  if (cachedProducts && now - lastCacheTime < CACHE_DURATION_MS) {
    return cachedProducts;
  }

  try {
    const db = getServerDb();
    const snapshot = await getDocs(collection(db, 'products'));
    const allProducts: Product[] = snapshot.docs.map((d) => ({
      id: d.id,
      ...(d.data() as Omit<Product, 'id'>),
    })) as Product[];

    if (allProducts.length > 0) {
      cachedProducts = allProducts;
      lastCacheTime = now;
      console.log(`[Firestore SDK] Successfully loaded and cached ${allProducts.length} products`);
      return allProducts;
    }
  } catch (err: any) {
    console.error('[Firestore SDK] Error fetching products:', err.message);
  }

  return cachedProducts || [];
}

/**
 * Fetch a single product by its Firestore document ID.
 */
export async function fetchProductByIdServer(id: string): Promise<Product | null> {
  if (!id) return null;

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
    return null;
  }
}
