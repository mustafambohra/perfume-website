import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { collection, addDoc, serverTimestamp, query, where, getDocs, doc, getDoc, orderBy } from 'firebase/firestore';
import { CartItem } from '../types';

export interface OrderData {
  id?: string;
  items: CartItem[];
  total: number;
  shippingDetails: {
    firstName: string;
    lastName: string;
    email: string;
    phone: string;
    address: string;
    city: string;
    emirate: string;
    country: string;
    apartment?: string;
    state?: string;
    zip?: string;
  };
  paymentMethod: 'Cash on Delivery' | 'Credit Card';
  userId: string;
  status: 'pending' | 'processing' | 'shipped' | 'delivered';
  createdAt: any;
  referralCodeUsed?: string;
  discountAmount?: number;
  taxes?: number;
  shippingCost?: number;
}

export const orderService = {
  async createOrder(orderData: Omit<OrderData, 'createdAt'>) {
    const path = 'orders';
    try {
      const orderRef = collection(db, path);
      const docRef = await addDoc(orderRef, {
        ...orderData,
        createdAt: serverTimestamp()
      });

      // Notify backend to send order confirmation email
      try {
        const payload = JSON.stringify({
          orderId: docRef.id,
          ...orderData
        });

        const apiBaseUrl = (process.env.NEXT_PUBLIC_API_BASE_URL || window.location.origin).replace(/\/$/, '');

        // 1. Try configured Node backend endpoint (e.g. Render / local Node server)
        let emailSent = false;
        try {
          const nodeResponse = await fetch(`${apiBaseUrl}/api/notify-order`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: payload
          });
          if (nodeResponse.ok) {
            emailSent = true;
          }
        } catch (e) {
          console.warn('Node mail endpoint not reached, trying PHP endpoint...');
        }

        // 2. If not sent via Node server, fallback to PHP script on cPanel/Apache hosting
        if (!emailSent) {
          try {
            await fetch('/api/notify-order.php', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: payload
            });
          } catch (e) {
            console.warn('PHP mail endpoint also failed:', e);
          }
        }
      } catch (err) {
        console.warn('Backend email notification failed, but order saved to database.', err);
      }

      return docRef.id;
    } catch (error) {
      return handleFirestoreError(error, OperationType.CREATE, path);
    }
  },

  async getOrder(orderId: string) {
    const path = `orders/${orderId}`;
    try {
      const docRef = doc(db, 'orders', orderId);
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as OrderData;
      }
      return null;
    } catch (error) {
      return handleFirestoreError(error, OperationType.GET, path);
    }
  },

  async getUserOrders(userId: string) {
    const path = 'orders';
    try {
      const orderRef = collection(db, path);
      const q = query(
        orderRef, 
        where('userId', '==', userId),
        orderBy('createdAt', 'desc')
      );
      
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as OrderData[];
    } catch (error) {
      return handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async getAllOrders() {
    const path = 'orders';
    try {
      const orderRef = collection(db, path);
      const q = query(orderRef, orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      return querySnapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      })) as OrderData[];
    } catch (error) {
      return handleFirestoreError(error, OperationType.LIST, path);
    }
  },

  async updateOrderStatus(orderId: string, status: OrderData['status']) {
    const path = `orders/${orderId}`;
    try {
      const { updateDoc } = await import('firebase/firestore');
      const docRef = doc(db, 'orders', orderId);
      await updateDoc(docRef, { status });
    } catch (error) {
      return handleFirestoreError(error, OperationType.UPDATE, path);
    }
  }
};
