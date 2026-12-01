import { collection, getDocs, doc, getDoc, query, where, limit, setDoc, deleteDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { Product } from '../types';

const PRODUCTS_COLLECTION = 'products';

export const productService = {
  subscribeToProducts(callback: (products: Product[]) => void) {
    const path = PRODUCTS_COLLECTION;
    const q = query(collection(db, path));
    
    return onSnapshot(q, (snapshot) => {
      const products = snapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Product[];
      callback(products);
    }, (error) => {
      handleFirestoreError(error, OperationType.LIST, path);
    });
  },

  async getAllProducts(): Promise<Product[]> {
    const path = PRODUCTS_COLLECTION;
    try {
      const querySnapshot = await getDocs(collection(db, path));
      return querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Product[];
    } catch (error) {
      return handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getProductById(id: string): Promise<Product | null> {
    const path = `${PRODUCTS_COLLECTION}/${id}`;
    try {
      const docRef = doc(db, PRODUCTS_COLLECTION, id);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        return { ...docSnap.data(), id: docSnap.id } as Product;
      }
      return null;
    } catch (error) {
      return handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async addProduct(product: Omit<Product, 'id'>): Promise<string> {
    const path = PRODUCTS_COLLECTION;
    try {
      const newDocRef = doc(collection(db, path));
      const id = newDocRef.id;
      await setDoc(newDocRef, { ...product, id });
      return id;
    } catch (error) {
      return handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async updateProduct(id: string, product: Partial<Product>): Promise<void> {
    const path = `${PRODUCTS_COLLECTION}/${id}`;
    try {
      const docRef = doc(db, PRODUCTS_COLLECTION, id);
      await updateDoc(docRef, product);
    } catch (error) {
      return handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async deleteProduct(id: string): Promise<void> {
    const path = `${PRODUCTS_COLLECTION}/${id}`;
    try {
      const docRef = doc(db, PRODUCTS_COLLECTION, id);
      await deleteDoc(docRef);
    } catch (error) {
      return handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async deleteAllProducts(): Promise<void> {
    const path = PRODUCTS_COLLECTION;
    try {
      const querySnapshot = await getDocs(collection(db, path));
      if (querySnapshot.empty) return;

      const { writeBatch } = await import('firebase/firestore');
      const docs = querySnapshot.docs;
      
      // Firestore batches are limited to 500 operations
      for (let i = 0; i < docs.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = docs.slice(i, i + 500);
        chunk.forEach((doc) => {
          batch.delete(doc.ref);
        });
        await batch.commit();
      }
    } catch (error) {
      return handleFirestoreError(error, OperationType.DELETE, path);
    }
  },

  async addProductsBatch(products: Omit<Product, 'id'>[]): Promise<void> {
    const path = PRODUCTS_COLLECTION;
    try {
      const { writeBatch, doc, collection } = await import('firebase/firestore');
      
      // Firestore batches are limited to 500 operations
      for (let i = 0; i < products.length; i += 500) {
        const batch = writeBatch(db);
        const chunk = products.slice(i, i + 500);
        chunk.forEach((p) => {
          const docRef = doc(collection(db, path));
          batch.set(docRef, { ...p, id: docRef.id });
        });
        await batch.commit();
      }
    } catch (error) {
      return handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async getFeaturedProducts(count = 4): Promise<Product[]> {
    const path = PRODUCTS_COLLECTION;
    try {
      const q = query(collection(db, path), limit(count));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        ...doc.data(),
        id: doc.id
      })) as Product[];
    } catch (error) {
      return handleFirestoreError(error, OperationType.LIST, path);
    }
  }
};
