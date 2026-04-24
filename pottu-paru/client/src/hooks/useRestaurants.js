import { useState, useCallback } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';

const useRestaurants = (initialFilters = {}) => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);

  const fetchRestaurants = useCallback(async (filters, pageNum = 1, append = false) => {
    try {
      setLoading(true);
      setError(null);

      // Phase 2: Fetching directly from Firestore instead of Node API
      const q = query(collection(db, 'restaurants'));
      const querySnapshot = await getDocs(q);
      
      let allData = [];
      querySnapshot.forEach((doc) => {
        allData.push({ _id: doc.id, ...doc.data() });
      });

      // Filter local for complex OR/AND to avoid forcing the user to build multiple composite Firestore indexes
      let filteredData = allData.filter(r => r.status === 'active' || r.status === 'approved' || r.status === undefined);

      if (filters.search) {
        const lowerSearch = filters.search.toLowerCase();
        filteredData = filteredData.filter(r => 
          r.name?.toLowerCase().includes(lowerSearch) || 
          r.cuisine?.some(c => c.toLowerCase().includes(lowerSearch))
        );
      }
      
      if (filters.cuisine && filters.cuisine !== 'All') {
        filteredData = filteredData.filter(r => 
          r.cuisine?.includes(filters.cuisine)
        );
      }
      
      if (filters.pureVeg) {
        filteredData = filteredData.filter(r => r.isPureVeg);
      }
      
      if (filters.highRating) {
        filteredData = filteredData.filter(r => r.rating >= 4.0);
      }
      
      if (filters.fastDelivery) {
        filteredData = filteredData.filter(r => parseInt(r.deliveryTime) <= 30);
      }

      const limit = 6;
      const startIndex = (pageNum - 1) * limit;
      const paginatedData = filteredData.slice(startIndex, startIndex + limit);

      if (append) {
        setRestaurants(prev => [...prev, ...paginatedData]);
      } else {
        setRestaurants(paginatedData);
      }
      
      setHasMore(startIndex + limit < filteredData.length);
      setTotalCount(filteredData.length);
      setPage(pageNum);
      
    } catch (err) {
      console.error('Error fetching restaurants:', err);
      setError(err.message || 'An error occurred');
      if (!append) setRestaurants([]);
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
    loading,
    error,
    hasMore,
    totalCount,
    fetchRestaurants,
    loadMore
  };
};

export default useRestaurants;
