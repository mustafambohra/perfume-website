import { collection, doc, setDoc, writeBatch } from 'firebase/firestore';
import { db } from './firebase';
import { PRODUCTS } from '../constants';

export async function bootstrapProducts() {
  console.log('Starting product bootstrap...');
  const batch = writeBatch(db);
  
  PRODUCTS.forEach((product) => {
    const docRef = doc(collection(db, 'products'), product.id);
    batch.set(docRef, product);
  });

  try {
    await batch.commit();
    console.log('Successfully bootstrapped products to Firestore');
    return true;
  } catch (error) {
    console.error('Error bootstrapping products:', error);
    return false;
  }
}
