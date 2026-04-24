import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import RestaurantCard from '../../../components/shared/RestaurantCard';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import api from '../../../utils/api';
import { collection, query, limit, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const cuisines = ['All', 'South Indian', 'North Indian', 'Chinese', 'Biryani', 'Pizza', 'Healthy', 'Desserts'];

const HomePage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [featured, setFeatured] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        setLoading(true);
        // Simulated network delay
        await new Promise(resolve => setTimeout(resolve, 500));
        // Fetch directly from Firestore (Phase 2 Migration)
        const q = query(collection(db, 'restaurants'), limit(6));
        const querySnapshot = await getDocs(q);
        const docs = [];
        querySnapshot.forEach((doc) => {
          docs.push({ _id: doc.id, ...doc.data() }); // Use _id for compatibility
        });
        setFeatured(docs);
      } catch (err) {
        setError('Could not load restaurants. Please try again later.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      navigate(`/restaurants?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCuisineClick = (cuisine) => {
    if (cuisine === 'All') {
      navigate('/restaurants');
    } else {
      navigate(`/restaurants?cuisine=${encodeURIComponent(cuisine)}`);
    }
  };

  return (
    <div className="flex flex-col flex-grow">
      {/* SECTION B - Hero */}
      <section className="bg-gradient-to-br from-orange-50 to-orange-100 py-20 px-4 sm:px-6 lg:px-8 flex-shrink-0">
        <div className="max-w-4xl mx-auto text-center">
          <h1 className="text-4xl md:text-5xl lg:text-6xl font-extrabold text-gray-900 tracking-tight mb-4">
            See Before You <span className="text-brand-primary">Eat</span>
          </h1>
          <p className="text-lg md:text-xl text-gray-600 mb-8 max-w-2xl mx-auto">
            Real restaurant prices. No hidden markup. Order together with friends.
          </p>
          
          <form onSubmit={handleSearch} className="max-w-2xl mx-auto relative flex items-center">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M8 4a4 4 0 100 8 4 4 0 000-8zM2 8a6 6 0 1110.89 3.476l4.817 4.817a1 1 0 01-1.414 1.414l-4.816-4.816A6 6 0 012 8z" clipRule="evenodd" />
              </svg>
            </div>
            <input
              type="text"
              className="block w-full pl-11 pr-32 py-4 border-gray-300 rounded-full shadow-md focus:ring-brand-primary focus:border-brand-primary sm:text-lg"
              placeholder="Search for restaurants or dishes..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              type="submit"
              className="absolute right-2 top-2 bottom-2 px-6 bg-brand-primary hover:bg-brand-dark text-white font-medium rounded-full transition-colors"
            >
              Find Food
            </button>
          </form>
        </div>
      </section>

      {/* SECTION C - Cuisine Category Filter Strip */}
      <section className="bg-white py-6 border-b border-gray-100 shadow-sm sticky top-16 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-4 overflow-x-auto pb-2 scrollbar-hide -mx-4 px-4 sm:mx-0 sm:px-0">
            {cuisines.map((cuisine) => (
              <button
                key={cuisine}
                onClick={() => handleCuisineClick(cuisine)}
                className="whitespace-nowrap px-5 py-2 rounded-full border border-gray-200 bg-white text-gray-700 hover:border-brand-primary hover:text-brand-primary transition-colors font-medium text-sm shadow-sm"
              >
                {cuisine}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* SECTION D - Featured Restaurants */}
      <section className="py-12 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto w-full flex-grow">
        <div className="flex justify-between items-end mb-8">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 tracking-tight">Featured Restaurants</h2>
            <p className="text-gray-500 mt-1">Top rated spots loved by our community</p>
          </div>
        </div>

        {error ? (
          <div className="bg-red-50 text-red-600 p-6 rounded-lg text-center font-medium border border-red-100">
            {error}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {loading ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            ) : featured.length > 0 ? (
              featured.map((restaurant) => (
                <RestaurantCard key={restaurant._id} restaurant={restaurant} />
              ))
            ) : (
              <div className="col-span-full text-center py-12 text-gray-500">
                No featured restaurants available right now.
              </div>
            )}
          </div>
        )}
      </section>

      {/* SECTION E - How It Works */}
      <section className="bg-white py-16 border-t border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-2xl md:text-3xl font-bold text-center text-gray-900 mb-12 tracking-tight">How Pottu Paru Works</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10 text-center">
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-brand-light text-brand-primary rounded-full flex items-center justify-center text-2xl mb-4 shadow-sm">
                👁️
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Browse & See the Kitchen</h3>
              <p className="text-gray-600">Watch live kitchen streams of your favorite restaurants before you order.</p>
            </div>
            
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-brand-light text-brand-primary rounded-full flex items-center justify-center text-2xl mb-4 shadow-sm">
                💰
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Order at Real Prices</h3>
              <p className="text-gray-600">No inflated menu prices. Pay exactly what you would if you dined in.</p>
            </div>
            
            <div className="flex flex-col items-center">
              <div className="w-16 h-16 bg-brand-light text-brand-primary rounded-full flex items-center justify-center text-2xl mb-4 shadow-sm">
                🚴
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-2">Restaurant Delivers Directly</h3>
              <p className="text-gray-600">Supported by our efficient fleet, ensuring food arrives hot and fresh.</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default HomePage;
