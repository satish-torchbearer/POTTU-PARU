import { useState, useEffect, useCallback } from 'react';
import { auth, db } from '../firebase/config';
import { doc, getDoc, setDoc } from 'firebase/firestore';

const STORAGE_KEY = 'pottu_paru_prefs';

const defaultPrefs = {
  searchHistory: [],
  recentlyViewed: [],
  favorites: [],
  lastOrderedItems: [],
  recentRestaurants: [],
};

/**
 * Persists user preferences to localStorage + optionally Firestore.
 * Tracks: search history, recently viewed foods, favorites, last ordered items.
 */
const useUserPreferences = () => {
  const [prefs, setPrefs] = useState(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? { ...defaultPrefs, ...JSON.parse(saved) } : defaultPrefs;
    } catch {
      return defaultPrefs;
    }
  });

  // Persist to localStorage on every change
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
  }, [prefs]);

  // Sync from Firestore on auth
  useEffect(() => {
    const syncFromFirestore = async () => {
      const user = auth.currentUser;
      if (!user) return;
      try {
        const prefDoc = await getDoc(doc(db, 'users', user.uid, 'preferences', 'data'));
        if (prefDoc.exists()) {
          const remote = prefDoc.data();
          setPrefs(prev => ({
            ...prev,
            ...remote,
            // Merge arrays (keep local + remote unique)
            favorites: [...new Set([...(prev.favorites || []), ...(remote.favorites || [])])],
            lastOrderedItems: remote.lastOrderedItems?.length > 0 ? remote.lastOrderedItems : prev.lastOrderedItems,
          }));
        }
      } catch (err) {
        console.error('Failed to sync preferences:', err);
      }
    };
    syncFromFirestore();
  }, []);

  const persistToFirestore = useCallback(async (newPrefs) => {
    const user = auth.currentUser;
    if (!user) return;
    try {
      await setDoc(doc(db, 'users', user.uid, 'preferences', 'data'), newPrefs, { merge: true });
    } catch (err) {
      console.error('Failed to persist preferences:', err);
    }
  }, []);

  const addSearchHistory = useCallback((term) => {
    if (!term?.trim()) return;
    setPrefs(prev => {
      const updated = [term.trim(), ...prev.searchHistory.filter(s => s !== term.trim())].slice(0, 20);
      return { ...prev, searchHistory: updated };
    });
  }, []);

  const addRecentlyViewed = useCallback((foodItem) => {
    if (!foodItem?.id) return;
    setPrefs(prev => {
      const filtered = prev.recentlyViewed.filter(f => f.id !== foodItem.id);
      const updated = [{ ...foodItem, viewedAt: Date.now() }, ...filtered].slice(0, 30);
      return { ...prev, recentlyViewed: updated };
    });
  }, []);

  const toggleFavorite = useCallback((foodId) => {
    setPrefs(prev => {
      const isFav = prev.favorites.includes(foodId);
      const updated = isFav ? prev.favorites.filter(f => f !== foodId) : [...prev.favorites, foodId];
      const newPrefs = { ...prev, favorites: updated };
      persistToFirestore({ favorites: updated });
      return newPrefs;
    });
  }, [persistToFirestore]);

  const isFavorite = useCallback((foodId) => {
    return prefs.favorites.includes(foodId);
  }, [prefs.favorites]);

  const addLastOrderedItems = useCallback((items, restaurantName) => {
    if (!items?.length) return;
    setPrefs(prev => {
      const newItems = items.map(item => ({
        id: item.menuItemId || item.id,
        name: item.name,
        price: item.price,
        image: item.image || '',
        restaurantName: restaurantName || '',
        orderedAt: Date.now(),
      }));
      const existingIds = new Set(newItems.map(i => i.id));
      const merged = [...newItems, ...prev.lastOrderedItems.filter(i => !existingIds.has(i.id))].slice(0, 50);
      const newPrefs = { ...prev, lastOrderedItems: merged };
      persistToFirestore({ lastOrderedItems: merged.slice(0, 20) });
      return newPrefs;
    });
  }, [persistToFirestore]);

  const addRecentRestaurant = useCallback((restaurant) => {
    if (!restaurant?.id) return;
    setPrefs(prev => {
      const filtered = prev.recentRestaurants.filter(r => r.id !== restaurant.id);
      const updated = [{ ...restaurant, visitedAt: Date.now() }, ...filtered].slice(0, 10);
      return { ...prev, recentRestaurants: updated };
    });
  }, []);

  return {
    prefs,
    addSearchHistory,
    addRecentlyViewed,
    toggleFavorite,
    isFavorite,
    addLastOrderedItems,
    addRecentRestaurant,
  };
};

export default useUserPreferences;
