import React, { createContext, useContext, useEffect, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { auth, db, handleFirestoreError, OperationType } from '../lib/firebase';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { referralService, ReferralCode } from '../services/referralService';

interface AuthContextType {
  user: User | null;
  loading: boolean;
  isAdmin: boolean;
  userReferral: ReferralCode | null;
}

const AuthContext = createContext<AuthContextType>({ user: null, loading: true, isAdmin: false, userReferral: null });

export const useAuth = () => useContext(AuthContext);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [userReferral, setUserReferral] = useState<ReferralCode | null>(null);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      
      if (firebaseUser) {
        if (!navigator.onLine) {
          console.warn('Sync delayed: Browser is offline.');
          setLoading(false);
          return;
        }

        // Sync user to Firestore
        const userRef = doc(db, 'users', firebaseUser.uid);
        try {
          // Attempt to get doc. If offline, this may throw.
          const userDoc = await getDoc(userRef);
          let role = 'customer';
          
          if (!userDoc.exists()) {
            const isDefaultAdmin = firebaseUser.email === 'itsmangojamplays@gmail.com' || firebaseUser.email === 'almubarakaorders@gmail.com';
            role = isDefaultAdmin ? 'admin' : 'customer';
            
            try {
              await setDoc(userRef, {
                uid: firebaseUser.uid,
                email: firebaseUser.email,
                displayName: firebaseUser.displayName,
                photoURL: firebaseUser.photoURL,
                role,
                createdAt: serverTimestamp()
              });
              setIsAdmin(isDefaultAdmin);
            } catch (writeErr) {
              handleFirestoreError(writeErr, OperationType.WRITE, `users/${firebaseUser.uid}`);
            }
          } else {
            const data = userDoc.data();
            role = data?.role || 'customer';
            const isDefaultAdmin = firebaseUser.email === 'itsmangojamplays@gmail.com' || firebaseUser.email === 'almubarakaorders@gmail.com';
            setIsAdmin(role === 'admin' || isDefaultAdmin);
          }

          // Handle Referral Initialization
          try {
            const referral = await referralService.createReferralCode(firebaseUser.uid, firebaseUser.email || '');
            setUserReferral(referral);
          } catch (refError) {
            console.error('Referral init error:', refError);
          }

        } catch (error) {
          // If the error is not about being offline, handle it via standard error handler
          if (error instanceof Error && error.message.includes('offline')) {
            console.warn('Firestore is offline, syncing will resume when online.');
          } else {
            handleFirestoreError(error, OperationType.GET, `users/${firebaseUser.uid}`);
          }
        }
      } else {
        setIsAdmin(false);
        setUserReferral(null);
      }
      
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  return (
    <AuthContext.Provider value={{ user, loading, isAdmin, userReferral }}>
      {children}
    </AuthContext.Provider>
  );
};
