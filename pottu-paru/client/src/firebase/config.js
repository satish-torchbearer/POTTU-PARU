import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";
import { getDatabase } from "firebase/database";
import { getStorage } from "firebase/storage";
import { getAnalytics } from "firebase/analytics";

const firebaseConfig = {
  apiKey: "AIzaSyAf20sEf5q6wqS6ozmM3mEubolnK99wO-8",
  authDomain: "pottu-paru-c1cd9.firebaseapp.com",
  databaseURL: "https://pottu-paru-c1cd9-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "pottu-paru-c1cd9",
  storageBucket: "pottu-paru-c1cd9.firebasestorage.app",
  messagingSenderId: "898698952313",
  appId: "1:898698952313:web:738ff46b3073c258ef5ea8",
  measurementId: "G-0HC20PFQFJ"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const auth = getAuth(app);
export const db = getFirestore(app);
export const rtdb = getDatabase(app);
export const storage = getStorage(app);

// Initialize Analytics safely (only in browser environment)
export const analytics = typeof window !== "undefined" ? getAnalytics(app) : null;
