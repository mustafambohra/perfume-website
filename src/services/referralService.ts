import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, query, where, getDocs, setDoc, updateDoc, doc, increment, limit, getDoc } from 'firebase/firestore';

export interface ReferralCode {
  id?: string;
  code: string;
  ownerId: string;
  ownerEmail?: string;
  usageCount: number;
  active: boolean;
}

export const referralService = {
  async getReferralCodeByCode(code: string) {
    const uppercaseCode = code.toUpperCase();
    const path = `referralCodes/${uppercaseCode}`;
    try {
      const docRef = doc(db, 'referralCodes', uppercaseCode);
      const docSnap = await getDoc(docRef);
      if (docSnap.exists()) {
        const data = docSnap.data() as ReferralCode;
        if (data.active) {
          return { id: docSnap.id, ...data } as ReferralCode;
        }
      }
      return null;
    } catch (error) {
       return handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async getReferralCodeByUserId(userId: string) {
    const path = 'referralCodes';
    try {
      const q = query(
        collection(db, path),
        where('ownerId', '==', userId),
        limit(1)
      );
      const querySnapshot = await getDocs(q);
      if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as ReferralCode;
      }
      return null;
    } catch (error) {
       return handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async createReferralCode(userId: string, email: string) {
    const path = 'referralCodes';
    try {
      // Check if already exists
      const existing = await this.getReferralCodeByUserId(userId);
      if (existing) return existing;

      // Generate a simple code: 4 chars of email + 4 random
      const cleanEmail = email.split('@')[0].replace(/[^a-zA-Z0-9]/g, '').slice(0, 4).toUpperCase();
      const random = Math.random().toString(36).substring(2, 6).toUpperCase();
      const code = `${cleanEmail}${random}`;

      const docRef = doc(db, 'referralCodes', code);
      await setDoc(docRef, {
        code,
        ownerId: userId,
        ownerEmail: email,
        usageCount: 0,
        active: true
      });

      return { id: code, code, ownerId: userId, usageCount: 0, active: true } as ReferralCode;
    } catch (error) {
       return handleFirestoreError(error, OperationType.WRITE, `${path}/${userId}`);
    }
  },

  async incrementUsage(codeId: string) {
    const path = `referralCodes/${codeId}`;
    try {
      const docRef = doc(db, 'referralCodes', codeId);
      await updateDoc(docRef, {
        usageCount: increment(1)
      });
    } catch (error) {
       return handleFirestoreError(error, OperationType.UPDATE, path);
    }
  },

  async decrementUsage(codeId: string) {
    const path = `referralCodes/${codeId}`;
    try {
      const docRef = doc(db, 'referralCodes', codeId);
      await updateDoc(docRef, {
        usageCount: increment(-1)
      });
    } catch (error) {
       return handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
};
