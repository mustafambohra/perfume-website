import { 
  collection, 
  setDoc, 
  doc, 
  getDocs, 
  query, 
  orderBy, 
  serverTimestamp 
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';

export interface NewsletterSubscription {
  email: string;
  subscribedAt: any;
}

export const newsletterService = {
  async subscribe(email: string) {
    const cleanEmail = email.toLowerCase().trim();
    const docRef = doc(db, 'newsletter', cleanEmail);
    
    try {
      await setDoc(docRef, {
        email: cleanEmail,
        subscribedAt: serverTimestamp()
      });
      return true;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `newsletter/${cleanEmail}`);
    }
  },

  async getSubscriptions() {
    const q = query(collection(db, 'newsletter'), orderBy('subscribedAt', 'desc'));
    try {
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => doc.data() as NewsletterSubscription);
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'newsletter');
    }
  }
};
