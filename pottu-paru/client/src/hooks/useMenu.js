import { useState, useEffect } from 'react';
import { collection, query, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';

const useMenu = (restaurantId, dietaryFilter = 'All') => {
  const [menuByCategory, setMenuByCategory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchMenu = async () => {
      if (!restaurantId) return;

      try {
        setLoading(true);
        setError(null);
        
        const q = query(collection(db, 'restaurants', restaurantId, 'menuItems'));
        const querySnapshot = await getDocs(q);
        
        let allItems = [];
        querySnapshot.forEach((doc) => {
          allItems.push({ _id: doc.id, ...doc.data() });
        });

        // Apply dietary filter
        if (dietaryFilter && dietaryFilter !== 'All') {
          const filterLower = dietaryFilter.toLowerCase();
          allItems = allItems.filter(item => {
            if (!item.dietaryTags || !Array.isArray(item.dietaryTags)) return false;
            return item.dietaryTags.some(t => t.toLowerCase() === filterLower);
          });
        }

        // Group by category
        const grouped = allItems.reduce((acc, item) => {
          const cat = item.category || 'Uncategorized';
          if (!acc[cat]) {
            acc[cat] = [];
          }
          acc[cat].push(item);
          return acc;
        }, {});

        // Convert to array format expected by component: [{ _id: 'CategoryName', items: [...] }]
        const formattedMenu = Object.keys(grouped).map(catName => ({
          _id: catName,
          items: grouped[catName]
        }));

        setMenuByCategory(formattedMenu);
      } catch (err) {
        console.error("Error fetching menu items:", err);
        setError('Error fetching menu items');
      } finally {
        setLoading(false);
      }
    };

    fetchMenu();
  }, [restaurantId, dietaryFilter]);

  return { menuByCategory, loading, error };
};

export default useMenu;
