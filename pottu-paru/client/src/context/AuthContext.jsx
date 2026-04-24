import { createContext, useState, useEffect, useCallback } from 'react';
import { auth, db } from '../firebase/config';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';

export const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const isAuthenticated = !!user;

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        try {
          const userDocRef = doc(db, 'users', firebaseUser.uid);
          const userDoc = await getDoc(userDocRef);
          
          if (userDoc.exists()) {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              ...userDoc.data()
            });
          } else {
            setUser({
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: firebaseUser.displayName,
              role: 'Customer' // Default fallback
            });
          }
        } catch (error) {
          console.error("Error fetching user data from Firestore:", error);
          setUser({ uid: firebaseUser.uid, email: firebaseUser.email, role: 'Customer' });
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email, password) => {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const userDocRef = doc(db, 'users', userCredential.user.uid);
      const userDoc = await getDoc(userDocRef);
      const userData = userDoc.exists() ? userDoc.data() : { role: 'Customer' };
      
      const fullUser = { uid: userCredential.user.uid, email, ...userData };
      setUser(fullUser);
      return { success: true, user: fullUser };
    } catch (error) {
      console.error("Login Error", error);
      return { success: false, message: error.message };
    }
  };

  const register = async (userData) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
      
      await updateProfile(userCredential.user, {
        displayName: userData.name
      });

      const newUserData = {
        name: userData.name,
        email: userData.email,
        phone: userData.phone || '',
        role: userData.role || 'Customer',
        createdAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), newUserData);

      const fullUser = { uid: userCredential.user.uid, ...newUserData };
      setUser(fullUser);
      return { success: true, user: fullUser };
    } catch (error) {
      console.error("Register Error", error);
      return { success: false, message: error.message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
    } catch (error) {
      console.error("Logout Error", error);
    }
  };

  const checkAuth = useCallback(async () => {
    // Handled automatically by onAuthStateChanged
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAuthenticated,
        login,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
