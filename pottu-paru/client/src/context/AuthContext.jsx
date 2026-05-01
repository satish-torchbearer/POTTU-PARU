import { createContext, useState, useEffect, useCallback } from 'react';
import { auth, db } from '../firebase/config';
import { 
  onAuthStateChanged, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut,
  updateProfile
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';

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
            const userData = userDoc.data();

            if (userData.isSuspended || userData.status === 'suspended') {
              await signOut(auth);
              setUser(null);
              localStorage.removeItem('userRole');
              localStorage.removeItem('userId');
              setLoading(false);
              return;
            }

            const role = (userData.role || 'customer').toLowerCase();
            const fullUser = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              ...userData,
              role,
            };
            setUser(fullUser);
            // Keep localStorage in sync
            localStorage.setItem('userRole', role);
            localStorage.setItem('userId', firebaseUser.uid);
          } else {
            // No Firestore doc — default to customer
            const fallbackUser = {
              uid: firebaseUser.uid,
              email: firebaseUser.email,
              name: firebaseUser.displayName,
              role: 'customer',
            };
            setUser(fallbackUser);
            localStorage.setItem('userRole', 'customer');
            localStorage.setItem('userId', firebaseUser.uid);
          }
        } catch (error) {
          console.error("Error fetching user data from Firestore:", error);
          setUser({ uid: firebaseUser.uid, email: firebaseUser.email, role: 'customer' });
          localStorage.setItem('userRole', 'customer');
          localStorage.setItem('userId', firebaseUser.uid);
        }
      } else {
        setUser(null);
        localStorage.removeItem('userRole');
        localStorage.removeItem('userId');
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
      const userData = userDoc.exists() ? userDoc.data() : { role: 'customer' };
      
      if (userData.isSuspended || userData.status === 'suspended') {
        await signOut(auth);
        return { success: false, message: 'Account is suspended. Contact support.' };
      }

      const role = (userData.role || 'customer').toLowerCase();
      const fullUser = { uid: userCredential.user.uid, email, ...userData, role };
      setUser(fullUser);

      // Persist role to localStorage
      localStorage.setItem('userRole', role);
      localStorage.setItem('userId', userCredential.user.uid);

      return { success: true, user: fullUser };
    } catch (error) {
      console.error("Login Error", error);
      let message = 'Login failed. Please try again.';
      if (error.code === 'auth/user-not-found') message = 'No account found with this email.';
      else if (error.code === 'auth/wrong-password') message = 'Incorrect password.';
      else if (error.code === 'auth/invalid-credential') message = 'Invalid email or password.';
      else if (error.code === 'auth/too-many-requests') message = 'Too many attempts. Try again later.';
      return { success: false, message };
    }
  };

  const loginWithGoogle = async () => {
    try {
      const { GoogleAuthProvider, signInWithPopup } = await import('firebase/auth');
      const provider = new GoogleAuthProvider();
      const userCredential = await signInWithPopup(auth, provider);
      const firebaseUser = userCredential.user;

      const userDocRef = doc(db, 'users', firebaseUser.uid);
      const userDoc = await getDoc(userDocRef);
      
      let userData;
      if (userDoc.exists()) {
        userData = userDoc.data();
        if (userData.isSuspended || userData.status === 'suspended') {
          await signOut(auth);
          return { success: false, message: 'Account is suspended. Contact support.' };
        }
      } else {
        // Create default customer profile for new Google users
        userData = {
          name: firebaseUser.displayName || 'Google User',
          email: firebaseUser.email,
          phone: firebaseUser.phoneNumber || '',
          role: 'customer',
          createdAt: serverTimestamp(),
          isActive: true,
          loyaltyCoins: 0,
          authProvider: 'google'
        };
        await setDoc(userDocRef, userData);
      }

      const role = (userData.role || 'customer').toLowerCase();
      const fullUser = { uid: firebaseUser.uid, email: firebaseUser.email, ...userData, role };
      setUser(fullUser);

      localStorage.setItem('userRole', role);
      localStorage.setItem('userId', firebaseUser.uid);

      return { success: true, user: fullUser };
    } catch (error) {
      console.error("Google Login Error", error);
      return { success: false, message: error.message };
    }
  };

  const register = async (userData) => {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, userData.email, userData.password);
      
      await updateProfile(userCredential.user, {
        displayName: userData.name
      });

      const role = (userData.role || 'customer').toLowerCase();

      const newUserData = {
        name: userData.name,
        email: userData.email,
        phone: userData.phone || '',
        role,
        createdAt: serverTimestamp(),
        isActive: role === 'customer',
        loyaltyCoins: 0,
      };

      await setDoc(doc(db, 'users', userCredential.user.uid), newUserData);

      const fullUser = { uid: userCredential.user.uid, ...newUserData };
      setUser(fullUser);

      // Persist role to localStorage
      localStorage.setItem('userRole', role);
      localStorage.setItem('userId', userCredential.user.uid);

      return { success: true, user: fullUser };
    } catch (error) {
      console.error("Register Error", error);
      let message = 'Registration failed.';
      if (error.code === 'auth/email-already-in-use') message = 'This email is already registered.';
      else if (error.code === 'auth/weak-password') message = 'Password is too weak.';
      return { success: false, message };
    }
  };

  const logout = async () => {
    try {
      await signOut(auth);
      setUser(null);
      localStorage.removeItem('userRole');
      localStorage.removeItem('userId');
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
        loginWithGoogle,
        register,
        logout,
        checkAuth,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
