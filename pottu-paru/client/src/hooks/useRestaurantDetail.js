import { useState, useEffect } from 'react';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../firebase/config';

const useRestaurantDetail = (id) => {
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchRestaurant = async () => {
      if (!id) return;
      
      try {
        setLoading(true);
        setError(null);
        
        const docRef = doc(db, 'restaurants', id);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          setRestaurant({ id: docSnap.id, _id: docSnap.id, ...docSnap.data() });
        } else {
          setError('Restaurant not found');
        }
      } catch (err) {
        console.error("Error fetching restaurant:", err);
        setError('Failed to load restaurant details');
      } finally {
        setLoading(false);
      }
    };

    fetchRestaurant();
  }, [id]);

  return { restaurant, loading, error };
};

export default useRestaurantDetail;
