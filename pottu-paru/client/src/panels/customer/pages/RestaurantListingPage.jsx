import React, { useState, useEffect, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import RestaurantCard from '../../../components/shared/RestaurantCard';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import FoodItemCard from '../../../components/customer/FoodItemCard';
import FoodSectionCarousel from '../../../components/customer/FoodSectionCarousel';
import useRestaurants from '../../../hooks/useRestaurants';
import useUserPreferences from '../../../hooks/useUserPreferences';
import ErrorState from '../../../components/shared/ErrorState';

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
    menuItems,
    loading,
    error,
    hasMore,
    totalCount,
    fetchRestaurants,
    loadMore
  } = useRestaurants();

  const { toggleFavorite, isFavorite } = useUserPreferences();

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
    updateUrlParams({ ...filters });
  };

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '24px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      {/* Mobile Filter Toggle */}
      <div className="md:hidden" style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
      }}>
        <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208' }}>Restaurants</h1>
        <button
          onClick={() => setIsMobileFiltersOpen(true)}
          style={{
            padding: '8px 16px',
            backgroundColor: 'white',
            border: '1.5px solid #EDE8E0',
            borderRadius: '10px',
            fontSize: '0.875rem',
            fontWeight: 500,
            color: '#5C5249',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          ⚙️ Filters
        </button>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: window.innerWidth >= 768 ? '240px 1fr' : '1fr',
        gap: '24px',
        alignItems: 'start',
      }}>

        {/* LEFT SIDEBAR - Filters Panel */}
        {/* Mobile overlay */}
        {isMobileFiltersOpen && (
          <div
            style={{
              position: 'fixed',
              inset: 0,
              backgroundColor: 'rgba(0,0,0,0.4)',
              zIndex: 50,
            }}
            onClick={() => setIsMobileFiltersOpen(false)}
          />
        )}

        <aside style={{
          ...(isMobileFiltersOpen ? {
            position: 'fixed',
            top: 0,
            left: 0,
            bottom: 0,
            width: '300px',
            zIndex: 51,
            overflow: 'auto',
            padding: '24px',
            borderRadius: 0,
          } : {
            position: 'sticky',
            top: '130px',
            display: window.innerWidth >= 768 ? 'block' : 'none',
            padding: '20px',
            borderRadius: '16px',
          }),
          backgroundColor: 'white',
          border: isMobileFiltersOpen ? 'none' : '1px solid #EDE8E0',
        }}>
          {/* Mobile close button */}
          {isMobileFiltersOpen && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '24px',
              paddingBottom: '16px',
              borderBottom: '1px solid #EDE8E0',
            }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208' }}>Filters</h2>
              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                style={{
                  width: '32px',
                  height: '32px',
                  borderRadius: '50%',
                  backgroundColor: '#F8F5F0',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '1rem',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >✕</button>
            </div>
          )}

          {/* Desktop filters header */}
          {!isMobileFiltersOpen && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px',
            }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208' }}>Filters</h3>
              <button
                onClick={clearFilters}
                style={{
                  fontSize: '0.8rem',
                  color: '#E8640C',
                  fontWeight: 500,
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >Clear All</button>
            </div>
          )}

          {/* Open Now Toggle */}
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '20px',
            paddingBottom: '20px',
            borderBottom: '1px solid #F0EDE8',
          }}>
            <span style={{ fontSize: '0.875rem', fontWeight: 500, color: '#1A1208' }}>Open Now</span>
            <div
              onClick={() => handleFilterChange('isOpen', !filters.isOpen)}
              style={{
                width: '44px',
                height: '24px',
                borderRadius: '12px',
                backgroundColor: filters.isOpen ? '#E8640C' : '#EDE8E0',
                cursor: 'pointer',
                position: 'relative',
                transition: 'background 0.2s',
              }}
            >
              <div style={{
                position: 'absolute',
                top: '3px',
                left: filters.isOpen ? '23px' : '3px',
                width: '18px',
                height: '18px',
                borderRadius: '50%',
                backgroundColor: 'white',
                transition: 'left 0.2s',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              }} />
            </div>
          </div>

          {/* Rating */}
          <div style={{ marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #F0EDE8' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '8px',
            }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
                Min Rating
              </span>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: '#E8640C' }}>
                {filters.rating > 0 ? `${filters.rating} ★` : 'Any'}
              </span>
            </div>
            <input
              type="range"
              min="0"
              max="5"
              step="0.5"
              value={filters.rating}
              onChange={(e) => handleFilterChange('rating', parseFloat(e.target.value))}
              style={{
                width: '100%',
                accentColor: '#E8640C',
                cursor: 'pointer',
              }}
            />
          </div>

          {/* Cuisine filter */}
          <div style={{ marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #F0EDE8' }}>
            <p style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#9C9189',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '10px',
            }}>Cuisine</p>
            <label style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '6px 0',
              cursor: 'pointer',
              fontSize: '0.875rem',
              color: filters.cuisine === 'All' ? '#E8640C' : '#5C5249',
              fontWeight: filters.cuisine === 'All' ? 600 : 400,
            }}>
              <input
                type="radio"
                name="cuisine"
                checked={filters.cuisine === 'All'}
                onChange={() => handleFilterChange('cuisine', 'All')}
                style={{ accentColor: '#E8640C' }}
              />
              All Cuisines
            </label>
            {CUISINES.map(c => (
              <label key={c} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 0',
                cursor: 'pointer',
                fontSize: '0.875rem',
                color: filters.cuisine === c ? '#E8640C' : '#5C5249',
                fontWeight: filters.cuisine === c ? 600 : 400,
              }}>
                <input
                  type="radio"
                  name="cuisine"
                  checked={filters.cuisine === c}
                  onChange={() => handleFilterChange('cuisine', c)}
                  style={{ accentColor: '#E8640C' }}
                />
                {c}
              </label>
            ))}
          </div>

          {/* Dietary filter */}
          <div>
            <p style={{
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#9C9189',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '10px',
            }}>Dietary</p>
            {['Veg Only', 'Jain', 'Vegan'].map(d => (
              <label key={d} style={{
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                padding: '6px 0',
                cursor: 'pointer',
                fontSize: '0.875rem',
                color: '#5C5249',
              }}>
                <input
                  type="checkbox"
                  checked={filters.dietary.includes(d)}
                  onChange={() => handleDietaryToggle(d)}
                  style={{ accentColor: '#E8640C' }}
                />
                {d}
              </label>
            ))}
          </div>

          {/* Mobile buttons */}
          {isMobileFiltersOpen && (
            <div style={{ marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <button
                onClick={() => setIsMobileFiltersOpen(false)}
                style={{
                  width: '100%',
                  padding: '12px',
                  backgroundColor: '#E8640C',
                  color: 'white',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >Show Results</button>
              <button
                onClick={() => { clearFilters(); setIsMobileFiltersOpen(false); }}
                style={{
                  width: '100%',
                  padding: '12px',
                  backgroundColor: '#F8F5F0',
                  color: '#5C5249',
                  border: 'none',
                  borderRadius: '12px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >Clear Filters</button>
            </div>
          )}
        </aside>

        {/* RIGHT SIDE - Results */}
        <div>
          {/* Search + Sort bar */}
          <div style={{
            backgroundColor: 'white',
            padding: '14px 16px',
            borderRadius: '14px',
            border: '1px solid #EDE8E0',
            marginBottom: '20px',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '12px',
          }}>
            <form onSubmit={handleSearchSubmit} style={{ flex: '1 1 280px', position: 'relative' }}>
              <span style={{
                position: 'absolute',
                left: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                color: '#9C9189',
                fontSize: '1rem',
              }}>🔍</span>
              <input
                type="text"
                placeholder="Search restaurants..."
                value={filters.search}
                onChange={(e) => setFilters(prev => ({ ...prev, search: e.target.value }))}
                onBlur={() => handleFilterChange('search', filters.search)}
                style={{
                  width: '100%',
                  padding: '10px 12px 10px 38px',
                  border: '1.5px solid #EDE8E0',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  outline: 'none',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                }}
              />
            </form>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '0.8rem', color: '#9C9189', whiteSpace: 'nowrap' }}>Sort:</span>
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                style={{
                  padding: '8px 14px',
                  border: '1.5px solid #EDE8E0',
                  borderRadius: '10px',
                  fontSize: '0.875rem',
                  color: '#1A1208',
                  backgroundColor: 'white',
                  outline: 'none',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >
                <option value="relevance">Relevance</option>
                <option value="rating">Top Rated</option>
                <option value="deliveryTime">Fastest</option>
                <option value="newest">Newest</option>
              </select>
            </div>
          </div>

          {/* Food Results (Only show when searching) */}
          {filters.search && menuItems.length > 0 && !loading && (
            <div style={{ marginBottom: '36px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', margin: 0 }}>
                  Dishes matching "{filters.search}"
                </h3>
              </div>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))',
                gap: '16px',
              }}>
                {menuItems.map(item => (
                  <FoodItemCard
                    key={item.id}
                    item={item}
                    onFavoriteToggle={toggleFavorite}
                    isFavorite={isFavorite(item.id)}
                  />
                ))}
              </div>
            </div>
          )}

          {/* Restaurants Results */}
          {!loading && (
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', margin: 0 }}>
                {filters.search ? 'Restaurants' : 'All Restaurants'}
              </h3>
              <p style={{
                fontSize: '0.875rem',
                color: '#9C9189',
                fontWeight: 500,
                margin: 0
              }}>
                Showing {restaurants.length} of {totalCount} restaurants
              </p>
            </div>
          )}

          {/* Error */}
          {error && (
            <ErrorState
              title="Unable to load restaurants"
              message={error}
              onRetry={() => fetchRestaurants(filters)}
            />
          )}

          {/* Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))',
            gap: '16px',
          }}>
            {loading && restaurants.length === 0 ? (
              Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
            ) : restaurants.length > 0 ? (
              restaurants.map(restaurant => (
                <RestaurantCard key={restaurant._id} restaurant={restaurant} />
              ))
            ) : !loading ? (
              <div style={{
                gridColumn: '1 / -1',
                padding: '80px 16px',
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: 'white',
                borderRadius: '16px',
                border: '1px dashed #EDE8E0',
              }}>
                <div style={{ fontSize: '3rem', marginBottom: 16 }}>🍽️</div>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', marginBottom: 8 }}>
                  No restaurants found
                </h3>
                <p style={{ color: '#9C9189', textAlign: 'center', maxWidth: 360, marginBottom: 20, fontSize: '0.875rem' }}>
                  Try adjusting your filters or search term.
                </p>
                <button
                  onClick={clearFilters}
                  style={{
                    padding: '10px 20px',
                    backgroundColor: '#E8640C',
                    color: 'white',
                    border: 'none',
                    borderRadius: '10px',
                    fontWeight: 600,
                    cursor: 'pointer',
                    fontFamily: 'inherit',
                  }}
                >Clear Filters</button>
              </div>
            ) : null}
          </div>

          {/* Load More */}
          {hasMore && (
            <div style={{
              marginTop: '40px',
              display: 'flex',
              justifyContent: 'center',
              paddingBottom: '40px',
            }}>
              <button
                onClick={() => loadMore(filters)}
                disabled={loading}
                style={{
                  padding: '12px 32px',
                  backgroundColor: 'white',
                  border: '1.5px solid #EDE8E0',
                  color: '#1A1208',
                  fontWeight: 600,
                  borderRadius: '12px',
                  cursor: loading ? 'not-allowed' : 'pointer',
                  fontFamily: 'inherit',
                  fontSize: '0.875rem',
                  opacity: loading ? 0.5 : 1,
                  transition: 'all 0.15s',
                }}
              >
                {loading ? 'Loading...' : 'Load More'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantListingPage;
