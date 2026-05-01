import { useState, useCallback } from 'react';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';

const useRestaurants = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchRestaurants = useCallback(async (filters = {}, pageNum = 1, append = false) => {
    try {
      setLoading(true);
      setError(null);

      // ═══ FETCH APPROVED + ACTIVE RESTAURANTS ═══
      // Only show restaurants that are:
      // 1. Approved by admin
      // 2. Active (not disabled)
      // 3. Have valid subscription (not expired)
      const constraints = [
        where('approvalStatus', '==', 'approved'),
        where('isActive', '==', true)
      ];

      const q = query(collection(db, 'restaurants'), ...constraints);
      const snap = await getDocs(q);

      let allRestaurants = [];
      snap.forEach((docSnap) => {
        const data = docSnap.data();
        // Additional client-side filter: skip if subscription expired and admin disabled
        if (data.subscriptionStatus === 'expired' && data.adminDisabled) return;
        allRestaurants.push({ id: docSnap.id, _id: docSnap.id, ...data });
      });

      // ═══ CLIENT-SIDE FILTERS ═══
      let filtered = [...allRestaurants];

      // Search filter (restaurant name + cuisines)
      if (filters.search) {
        const terms = filters.search.toLowerCase().split(/\s+/).filter(Boolean);
        filtered = filtered.filter(r => {
          const name = (r.restaurantName || r.name || '').toLowerCase();
          const cuisines = (r.cuisines || []).join(' ').toLowerCase();
          const desc = (r.description || '').toLowerCase();
          return terms.some(t => name.includes(t) || cuisines.includes(t) || desc.includes(t));
        });
      }

      // Cuisine filter
      if (filters.cuisine && filters.cuisine !== 'All') {
        filtered = filtered.filter(r => (r.cuisines || []).includes(filters.cuisine));
      }

      // Rating filter
      if (filters.rating > 0) {
        filtered = filtered.filter(r => (r.rating || 0) >= filters.rating);
      }

      // Open now filter (basic: check if restaurant has isOpen flag)
      if (filters.isOpen) {
        filtered = filtered.filter(r => r.isOpen !== false);
      }

      // ═══ SORTING ═══
      if (filters.sortBy === 'rating') {
        filtered.sort((a, b) => (b.rating || 0) - (a.rating || 0));
      } else if (filters.sortBy === 'deliveryTime') {
        filtered.sort((a, b) => (a.deliveryTime || 30) - (b.deliveryTime || 30));
      } else if (filters.sortBy === 'newest') {
        filtered.sort((a, b) => {
          const aTime = a.createdAt?.toMillis?.() || a.createdAt?.seconds * 1000 || 0;
          const bTime = b.createdAt?.toMillis?.() || b.createdAt?.seconds * 1000 || 0;
          return bTime - aTime;
        });
      }

      // ═══ PAGINATION ═══
      const limit = 12;
      const startIdx = (pageNum - 1) * limit;
      const paginated = filtered.slice(startIdx, startIdx + limit);

      if (append) {
        setRestaurants(prev => [...prev, ...paginated]);
      } else {
        setRestaurants(paginated);
      }

      setHasMore(startIdx + limit < filtered.length);
      setTotalCount(filtered.length);
      setPage(pageNum);

      // ═══ FOOD-FIRST SEARCH ═══
      // When user searches, also fetch matching food items from global menuItems collection
      if (filters.search && !append) {
        try {
          const terms = filters.search.toLowerCase().split(/\s+/).filter(Boolean);

          const menuQ = query(
            collection(db, 'menuItems'),
            where('isAvailable', '==', true)
          );
          const menuSnap = await getDocs(menuQ);
          let allFood = [];
          menuSnap.forEach(d => allFood.push({ id: d.id, ...d.data() }));

          // Smart ranking algorithm
          const scored = allFood.map(food => {
            const foodName = (food.name || '').toLowerCase();
            const category = (food.category || '').toLowerCase();
            const tags = (food.searchTags || food.tags || []).map(t => t.toLowerCase());
            const restName = (food.restaurantName || '').toLowerCase();

            let score = 0;

            for (const term of terms) {
              // 1. Exact food name match (highest priority)
              if (foodName === term) score += 100;
              else if (foodName.includes(term)) score += 60;

              // 2. Tag match
              if (tags.some(t => t === term)) score += 50;
              else if (tags.some(t => t.includes(term))) score += 30;

              // 3. Category match
              if (category === term) score += 40;
              else if (category.includes(term)) score += 25;

              // 4. Restaurant name match
              if (restName.includes(term)) score += 15;
            }

            // 5. Bestseller / recommended boost
            if (food.isBestSeller) score += 20;
            if (food.isRecommended) score += 15;
            if (food.isTodaySpecial) score += 10;
            if (food.isSignatureDish) score += 10;

            return { ...food, _score: score };
          });

          // Filter out zero-score items, sort by score descending
          const matched = scored
            .filter(f => f._score > 0)
            .sort((a, b) => b._score - a._score)
            .slice(0, 24);

          setMenuItems(matched);
        } catch (menuErr) {
          console.error('Food search failed:', menuErr);
          setMenuItems([]);
        }
      } else if (!append) {
        setMenuItems([]);
      }

    } catch (err) {
      console.error('Error fetching restaurants:', err);
      setError(err.message || 'An error occurred');
      if (!append) {
        setRestaurants([]);
        setMenuItems([]);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  const loadMore = (filters) => {
    if (!loading && hasMore) {
      fetchRestaurants(filters, page + 1, true);
    }
  };

  return {
    restaurants,
    menuItems,
    loading,
    error,
    hasMore,
    totalCount,
    fetchRestaurants,
    loadMore
  };
};

export default useRestaurants;
