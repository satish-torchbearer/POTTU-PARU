import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import RestaurantCard from '../../../components/shared/RestaurantCard';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import useRestaurants from '../../../hooks/useRestaurants';

const CUISINES = ['South Indian', 'North Indian', 'Chinese', 'Biryani', 'Pizza', 'Healthy', 'Desserts'];

const RestaurantListingPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const initialMount = useRef(true);

  // Parse filters from URL
  const [filters, setFilters] = useState({
    search: searchParams.get('search') || '',
    cuisine: searchParams.get('cuisine') || 'All',
    rating: searchParams.get('rating') ? parseFloat(searchParams.get('rating')) : 0,
    isOpen: searchParams.get('isOpen') === 'true',
    sortBy: searchParams.get('sortBy') || 'relevance',
    dietary: searchParams.getAll('dietary') || [],
  });

  const [isMobileFiltersOpen, setIsMobileFiltersOpen] = useState(false);

  const {
    restaurants,
    loading,
    error,
    hasMore,
    totalCount,
    fetchRestaurants,
    loadMore
  } = useRestaurants();

  // Sync URL to Filters (Handling browser back/forward)
  useEffect(() => {
    if (initialMount.current) {
       initialMount.current = false;
       return;
    }
    setFilters({
      search: searchParams.get('search') || '',
      cuisine: searchParams.get('cuisine') || 'All',
      rating: searchParams.get('rating') ? parseFloat(searchParams.get('rating')) : 0,
      isOpen: searchParams.get('isOpen') === 'true',
      sortBy: searchParams.get('sortBy') || 'relevance',
      dietary: searchParams.getAll('dietary') || [],
    });
  }, [searchParams]);


  // Fetch when filters change
  useEffect(() => {
    fetchRestaurants({
      search: filters.search,
      cuisine: filters.cuisine,
      rating: filters.rating,
      isOpen: filters.isOpen,
      sortBy: filters.sortBy,
    }, 1);
  }, [filters, fetchRestaurants]);


  // Update URL params when filters change locally (initiated by user action)
  const updateUrlParams = (newFilters) => {
    const params = new URLSearchParams();
    if (newFilters.search) params.set('search', newFilters.search);
    if (newFilters.cuisine && newFilters.cuisine !== 'All') params.set('cuisine', newFilters.cuisine);
    if (newFilters.rating > 0) params.set('rating', newFilters.rating);
    if (newFilters.isOpen) params.set('isOpen', 'true');
    if (newFilters.sortBy && newFilters.sortBy !== 'relevance') params.set('sortBy', newFilters.sortBy);
    newFilters.dietary.forEach(d => params.append('dietary', d));
    
    setSearchParams(params, { replace: true });
    setFilters(newFilters);
  };


  const handleFilterChange = (key, value) => {
    updateUrlParams({ ...filters, [key]: value });
  };

  const handleDietaryToggle = (tag) => {
    const newDietary = filters.dietary.includes(tag)
      ? filters.dietary.filter(t => t !== tag)
      : [...filters.dietary, tag];
    updateUrlParams({ ...filters, dietary: newDietary });
  };

  const clearFilters = () => {
    updateUrlParams({
      search: '',
      cuisine: 'All',
      rating: 0,
      isOpen: false,
      sortBy: 'relevance',
      dietary: [],
    });
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    // The input value is already synced to filters state via onChange, 
    // but we can ensure URL is updated if they press enter
    updateUrlParams({ ...filters });
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row gap-8 w-full">
      
      {/* Mobile Filter Toggle */}
      <div className="md:hidden flex justify-between items-center mb-4">
        <h1 className="text-xl font-bold text-gray-900">Restaurants</h1>
        <button 
          onClick={() => setIsMobileFiltersOpen(true)}
          className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-200 rounded-lg shadow-sm text-sm font-medium text-gray-700"
        >
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12v2m0 4v2m0-6h3m-3 0H9m12 0a9 9 0 11-18 0 9 9 0 0118 0z"></path></svg>
          Filters
        </button>
      </div>

      {/* LEFT SIDEBAR - Filters Panel */}
      <aside className={`
        ${isMobileFiltersOpen ? 'fixed inset-0 z-50 bg-white overflow-y-auto p-4' : 'hidden'} 
        md:block md:w-64 flex-shrink-0 md:sticky md:top-24 md:self-start md:h-[calc(100vh-8rem)] md:overflow-y-auto pr-2
      `}>
        {/* Mobile close button */}
        {isMobileFiltersOpen && (
          <div className="flex justify-between items-center mb-6 border-b pb-4">
            <h2 className="text-xl font-bold">Filters</h2>
            <button onClick={() => setIsMobileFiltersOpen(false)} className="p-2 text-gray-500 hover:text-gray-900 bg-gray-100 rounded-full">
               <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"></path></svg>
            </button>
          </div>
        )}

        <div className="flex justify-between items-center mb-6 hidden md:flex">
          <h2 className="text-lg font-bold text-gray-900">Filters</h2>
          <button onClick={clearFilters} className="text-sm text-brand-primary hover:text-brand-dark font-medium">
            Clear All
          </button>
        </div>

        {/* Open Now Toggle */}
        <div className="mb-8">
          <label className="flex items-center cursor-pointer">
            <div className="relative">
              <input 
                type="checkbox" 
                className="sr-only" 
                checked={filters.isOpen}
                onChange={(e) => handleFilterChange('isOpen', e.target.checked)}
              />
              <div className={`block w-10 h-6 rounded-full transition-colors ${filters.isOpen ? 'bg-brand-primary' : 'bg-gray-300'}`}></div>
              <div className={`dot absolute left-1 top-1 bg-white w-4 h-4 rounded-full transition-transform ${filters.isOpen ? 'transform translate-x-4' : ''}`}></div>
            </div>
            <div className="ml-3 text-gray-700 font-medium">Open Now</div>
          </label>
        </div>

        {/* Rating Slider */}
        <div className="mb-8">
          <h3 className="font-semibold text-gray-900 mb-3 flex justify-between">
            <span>Minimum Rating</span>
            <span className="text-brand-primary">{filters.rating > 0 ? `${filters.rating} ★` : 'Any'}</span>
          </h3>
          <input 
            type="range" 
            min="0" max="5" step="0.5" 
            value={filters.rating}
            onChange={(e) => handleFilterChange('rating', parseFloat(e.target.value))}
            className="w-full h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-brand-primary"
          />
          <div className="flex justify-between text-xs text-gray-500 mt-2">
            <span>Any</span>
            <span>5.0</span>
          </div>
        </div>

        {/* Cuisines */}
        <div className="mb-8">
          <h3 className="font-semibold text-gray-900 mb-3">Cuisines</h3>
          <div className="space-y-2">
            <label className="flex items-center cursor-pointer">
              <input 
                type="radio" 
                name="cuisine"
                checked={filters.cuisine === 'All'}
                onChange={() => handleFilterChange('cuisine', 'All')}
                className="w-4 h-4 text-brand-primary border-gray-300 focus:ring-brand-primary"
              />
              <span className="ml-2 text-gray-700">All Cuisines</span>
            </label>
            {CUISINES.map(c => (
              <label key={c} className="flex items-center cursor-pointer">
                <input 
                  type="radio" 
                  name="cuisine"
                  checked={filters.cuisine === c}
                  onChange={() => handleFilterChange('cuisine', c)}
                  className="w-4 h-4 text-brand-primary border-gray-300 focus:ring-brand-primary"
                />
                <span className="ml-2 text-gray-700">{c}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Dietary Filters (Placeholder for Menu-level filtering in future) */}
        <div className="mb-8">
          <h3 className="font-semibold text-gray-900 mb-3">Dietary</h3>
          <div className="space-y-2">
            {['Veg Only', 'Jain', 'Vegan'].map(tag => (
              <label key={tag} className="flex items-center cursor-pointer">
                <input 
                  type="checkbox" 
                  checked={filters.dietary.includes(tag)}
                  onChange={() => handleDietaryToggle(tag)}
                  className="w-4 h-4 text-brand-primary border-gray-300 rounded focus:ring-brand-primary"
                />
                <span className="ml-2 text-gray-700">{tag}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Mobile View Results Button */}
        {isMobileFiltersOpen && (
          <div className="mt-8 pt-4 border-t border-gray-200 pb-8">
             <button 
               onClick={() => setIsMobileFiltersOpen(false)}
               className="w-full bg-brand-primary text-white py-3 rounded-lg font-bold"
             >
               Show Results
             </button>
             <button 
               onClick={clearFilters}
               className="w-full mt-3 bg-gray-100 text-gray-700 py-3 rounded-lg font-bold"
             >
               Clear Filters
             </button>
          </div>
        )}
      </aside>

      {/* RIGHT SIDE - Results */}
      <div className="flex-grow flex flex-col min-w-0">
        
        {/* TOP BAR - Search & Sort */}
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 mb-6 flex flex-col sm:flex-row justify-between items-center gap-4">
          <form onSubmit={handleSearchSubmit} className="relative w-full sm:w-96">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"></path></svg>
            </div>
            <input 
              type="text" 
              placeholder="Search restaurants..." 
              value={filters.search}
              onChange={(e) => setFilters(prev => ({...prev, search: e.target.value}))} // Update local state immediately for input typing
              onBlur={() => handleFilterChange('search', filters.search)} // Commit to URL on blur
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-brand-primary focus:border-brand-primary sm:text-sm"
            />
          </form>

          <div className="flex items-center gap-3 w-full sm:w-auto">
            <label className="text-sm text-gray-500 whitespace-nowrap hidden sm:block">Sort by:</label>
            <select 
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="block w-full sm:w-auto pl-3 pr-10 py-2 text-base border-gray-300 focus:outline-none focus:ring-brand-primary focus:border-brand-primary sm:text-sm rounded-lg"
            >
              <option value="relevance">Relevance</option>
              <option value="rating">Top Rated</option>
              <option value="deliveryTime">Fastest Delivery</option>
              <option value="newest">Newest</option>
            </select>
          </div>
        </div>

        {/* Results Header */}
        <div className="mb-4">
           {!loading && (
             <p className="text-gray-600 font-medium">
               Showing {restaurants.length} of {totalCount} restaurants
             </p>
           )}
        </div>

        {/* Error State */}
        {error && (
          <div className="bg-red-50 text-red-600 p-6 rounded-lg text-center font-medium border border-red-100 my-8">
            {error}
          </div>
        )}

        {/* GRID */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {loading && restaurants.length === 0 ? (
            Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
          ) : restaurants.length > 0 ? (
            restaurants.map(restaurant => (
              <RestaurantCard key={restaurant._id} restaurant={restaurant} />
            ))
          ) : !loading ? (
            <div className="col-span-full py-20 flex flex-col items-center justify-center bg-white rounded-xl border border-gray-100 border-dashed">
              <div className="text-4xl mb-4">🍽️</div>
              <h3 className="text-lg font-bold text-gray-900 mb-2">No restaurants found</h3>
              <p className="text-gray-500 text-center max-w-md">Try adjusting your filters or search term to find what you're looking for.</p>
              <button 
                onClick={clearFilters}
                className="mt-6 px-4 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-dark"
              >
                Clear Filters
              </button>
            </div>
          ) : null}
        </div>

        {/* Load More Pagination */}
        {hasMore && (
          <div className="mt-10 flex justify-center pb-10">
            <button
              onClick={() => loadMore(filters)}
              disabled={loading}
              className="px-8 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg shadow-sm hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-brand-primary disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {loading ? 'Loading...' : 'Load More'}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};

export default RestaurantListingPage;
