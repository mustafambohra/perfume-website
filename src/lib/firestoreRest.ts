import firebaseConfig from '../../firebase-applet-config.json';
import { Product } from '../types';

export function parseFirestoreFields(fields: Record<string, any>): any {
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(fields)) {
    if ('stringValue' in value) {
      result[key] = value.stringValue;
    } else if ('integerValue' in value) {
      result[key] = parseInt(value.integerValue, 10);
    } else if ('doubleValue' in value) {
      result[key] = parseFloat(value.doubleValue);
    } else if ('booleanValue' in value) {
      result[key] = value.booleanValue;
    } else if ('arrayValue' in value) {
      result[key] = (value.arrayValue?.values || []).map((v: any) => {
        if ('stringValue' in v) return v.stringValue;
        if ('integerValue' in v) return parseInt(v.integerValue, 10);
        if ('doubleValue' in v) return parseFloat(v.doubleValue);
        if ('mapValue' in v) return parseFirestoreFields(v.mapValue?.fields || {});
        return v;
      });
    } else if ('mapValue' in value) {
      result[key] = parseFirestoreFields(value.mapValue?.fields || {});
    } else if ('nullValue' in value) {
      result[key] = null;
    } else {
      result[key] = value;
    }
  }
  return result;
}

export function parseFirestoreDoc(doc: any): Product {
  const id = doc.name ? doc.name.split('/').pop() : '';
  const parsed = parseFirestoreFields(doc.fields || {});
  return {
    id,
    ...parsed
  } as Product;
}

let cachedProducts: Product[] | null = null;
let lastCacheTime = 0;
const CACHE_DURATION_MS = 60 * 60 * 1000; // 1 hour cache

/**
 * Fetch all products from Firestore via standard REST API
 * Handles pagination for 3,000+ items cleanly.
 */
export async function fetchAllProductsServer(): Promise<Product[]> {
  const now = Date.now();
  if (cachedProducts && (now - lastCacheTime < CACHE_DURATION_MS)) {
    return cachedProducts;
  }

  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  const databaseId = firestoreDatabaseId || '(default)';
  const baseUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/products`;

  const allProducts: Product[] = [];
  let pageToken: string | null = null;

  try {
    do {
      const url = new URL(baseUrl);
      url.searchParams.set('key', apiKey);
      url.searchParams.set('pageSize', '300'); // fetch up to 300 per page
      if (pageToken) {
        url.searchParams.set('pageToken', pageToken);
      }

      const res = await fetch(url.toString());
      if (!res.ok) {
        console.warn(`Firestore REST fetch failed: ${res.status} ${res.statusText}`);
        break;
      }

      const data = await res.json();
      if (data.documents && Array.isArray(data.documents)) {
        for (const doc of data.documents) {
          allProducts.push(parseFirestoreDoc(doc));
        }
      }

      pageToken = data.nextPageToken || null;
    } while (pageToken);

    if (allProducts.length > 0) {
      cachedProducts = allProducts;
      lastCacheTime = now;
      console.log(`[Firestore REST] Successfully loaded and cached ${allProducts.length} products`);
      return allProducts;
    }
  } catch (err: any) {
    console.error('[Firestore REST] Error fetching products:', err.message);
  }

  return cachedProducts || [];
}

/**
 * Fetch a single product by its Firestore document ID via REST API.
 */
export async function fetchProductByIdServer(id: string): Promise<Product | null> {
  if (!id) return null;
  const { projectId, firestoreDatabaseId, apiKey } = firebaseConfig;
  const databaseId = firestoreDatabaseId || '(default)';
  const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${databaseId}/documents/products/${encodeURIComponent(id)}?key=${apiKey}`;

  try {
    const res = await fetch(url, { next: { revalidate: 3600 } });
    if (!res.ok) return null;
    const doc = await res.json();
    if (!doc || !doc.fields) return null;
    return parseFirestoreDoc(doc);
  } catch (err: any) {
    console.error(`[Firestore REST] Error fetching product ${id}:`, err.message);
    return null;
  }
}
