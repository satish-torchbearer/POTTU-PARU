import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, limit, getDocs, orderBy, where } from 'firebase/firestore';
import { db, auth } from '../../../firebase/config';
import RestaurantCard from '../../../components/shared/RestaurantCard';
import SkeletonCard from '../../../components/shared/SkeletonCard';
import ErrorState from '../../../components/shared/ErrorState';
import HeroBannerSlider from '../../../components/customer/HeroBannerSlider';
import FoodItemCard from '../../../components/customer/FoodItemCard';
import FoodSectionCarousel from '../../../components/customer/FoodSectionCarousel';
import SmartReEngagement from '../../../components/customer/SmartReEngagement';
import useUserPreferences from '../../../hooks/useUserPreferences';

const foodCategories = [
  { name: 'All', emoji: '🍽️' },
  { name: 'Biryani', emoji: '🍚' },
  { name: 'Pizza', emoji: '🍕' },
  { name: 'Dosa', emoji: '🥘' },
  { name: 'Burger', emoji: '🍔' },
  { name: 'Meals', emoji: '🍛' },
  { name: 'Cakes', emoji: '🎂' },
  { name: 'Chinese', emoji: '🥡' },
  { name: 'Healthy', emoji: '🥗' },
  { name: 'Desserts', emoji: '🍰' },
  { name: 'Snacks', emoji: '🍟' },
  { name: 'Juice', emoji: '🧃' },
];

const specialSections = [
  { key: 'flash', title: "⚡ Flash Sale", subtitle: "Ends in 2 hours!", badge: "LIVE", badgeColor: "flash", gradient: "linear-gradient(135deg,#FF6B35,#E8640C)" },
  { key: 'today', title: "🍳 Today's Specials", subtitle: "Chef-curated picks for today" },
  { key: 'combo', title: "🎁 Combo Offers", subtitle: "More food, less money" },
  { key: 'midnight', title: "🌙 Midnight Cravings", subtitle: "Late night favorites" },
  { key: 'healthy', title: "🥗 Healthy Picks", subtitle: "Under 400 calories" },
  { key: 'budget', title: "💰 Budget Meals", subtitle: "Under ₹149" },
];

const HomePage = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('All');
  const [featured, setFeatured] = useState([]);
  const [allMenuItems, setAllMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [menuLoading, setMenuLoading] = useState(true);
  const [error, setError] = useState(null);
  const navigate = useNavigate();
  const { prefs, addSearchHistory, toggleFavorite, isFavorite } = useUserPreferences();

  // Fetch restaurants
  useEffect(() => {
    const fetchFeatured = async () => {
      try {
        setLoading(true);
        const q = query(
          collection(db, 'restaurants'),
          where('approvalStatus', '==', 'approved'),
          where('isActive', '==', true),
          limit(8)
        );
        const snap = await getDocs(q);
        setFeatured(snap.docs.map(d => ({ _id: d.id, ...d.data() })));
      } catch (err) {
        setError('Could not load restaurants.');
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchFeatured();
  }, []);

  // Fetch menu items across all restaurants
  useEffect(() => {
    const fetchMenuItems = async () => {
      try {
        setMenuLoading(true);
        const q = query(
          collection(db, 'menuItems'),
          where('isAvailable', '==', true),
          limit(60)
        );
        const snap = await getDocs(q);
        const items = snap.docs.map(d => ({ id: d.id, ...d.data() }));

        // Enrich with restaurant names from featured list cache
        const restaurantMap = {};
        featured.forEach(r => { restaurantMap[r._id] = r.restaurantName || r.name || 'Restaurant'; });

        const enriched = items.map(item => ({
          ...item,
          restaurantName: item.restaurantName || restaurantMap[item.restaurantId] || '',
        }));

        setAllMenuItems(enriched);
      } catch (err) {
        console.error('Failed to load menu items:', err);
      } finally {
        setMenuLoading(false);
      }
    };
    if (featured.length > 0 || !loading) {
      fetchMenuItems();
    }
  }, [featured, loading]);

  // Derived food sections
  const { trendingFoods, bestSellers, recentlyOrdered, categoryFoods, budgetMeals, healthyPicks } = useMemo(() => {
    const shuffled = [...allMenuItems].sort(() => Math.random() - 0.5);
    const byPrice = [...allMenuItems].sort((a, b) => (a.price || 0) - (b.price || 0));
    const healthy = allMenuItems.filter(i => i.dietaryTags?.some(t => ['vegan', 'gluten-free', 'keto', 'low-sodium'].includes(t)));

    // Recently ordered from prefs
    const recentIds = new Set(prefs.lastOrderedItems.map(i => i.id));
    const recent = allMenuItems.filter(i => recentIds.has(i.id)).slice(0, 10);

    // Category filter
    const catFiltered = activeCategory === 'All'
      ? allMenuItems
      : allMenuItems.filter(i =>
          (i.category || '').toLowerCase().includes(activeCategory.toLowerCase()) ||
          (i.name || '').toLowerCase().includes(activeCategory.toLowerCase())
        );

    return {
      trendingFoods: shuffled.slice(0, 12),
      bestSellers: shuffled.slice(12, 24),
      recentlyOrdered: recent.length > 0 ? recent : prefs.lastOrderedItems.slice(0, 8),
      categoryFoods: catFiltered.slice(0, 20),
      budgetMeals: byPrice.filter(i => (i.price || 999) < 150).slice(0, 12),
      healthyPicks: healthy.slice(0, 12),
    };
  }, [allMenuItems, activeCategory, prefs.lastOrderedItems]);

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      addSearchHistory(searchQuery.trim());
      navigate(`/restaurants?search=${encodeURIComponent(searchQuery.trim())}`);
    }
  };

  const handleCategoryClick = (name) => {
    setActiveCategory(name);
    if (name !== 'All') {
      addSearchHistory(name);
    }
  };

  const renderFoodCards = (items, width = 210) =>
    items.map(item => (
      <div key={item.id || item.name + Math.random()} style={{ width: `${width}px` }}>
        <FoodItemCard
          item={item}
          onFavoriteToggle={toggleFavorite}
          isFavorite={isFavorite(item.id)}
        />
      </div>
    ));

  const renderSkeletons = (count = 6, width = 210) =>
    Array.from({ length: count }).map((_, i) => (
      <div key={i} style={{ width: `${width}px`, flexShrink: 0 }}>
        <div className="animate-shimmer" style={{ height: '160px', borderRadius: '16px 16px 0 0' }} />
        <div style={{ padding: '12px' }}>
          <div className="animate-shimmer" style={{ height: '14px', width: '60%', borderRadius: '6px', marginBottom: '8px' }} />
          <div className="animate-shimmer" style={{ height: '12px', width: '40%', borderRadius: '6px' }} />
        </div>
      </div>
    ));

  return (
    <div style={{ width: '100%', overflowX: 'hidden', backgroundColor: 'var(--bg-primary)' }}>

      {/* ═══ HERO BANNER SLIDER ═══ */}
      <section style={{ padding: '16px 16px 0' }}>
        <HeroBannerSlider />
      </section>

      {/* ═══ SEARCH BAR ═══ */}
      <section style={{ padding: '20px 16px 0', maxWidth: '720px', margin: '0 auto' }}>
        <form onSubmit={handleSearch}>
          <div style={{
            display: 'flex',
            backgroundColor: 'var(--bg-secondary)',
            borderRadius: '16px',
            boxShadow: 'var(--shadow-main)',
            overflow: 'hidden',
            border: '2px solid var(--border-color)',
            transition: 'border-color 0.2s',
          }}
          onFocus={(e) => { e.currentTarget.style.borderColor = '#E8640C40'; }}
          onBlur={(e) => { e.currentTarget.style.borderColor = 'transparent'; }}
          >
            <div style={{ display: 'flex', alignItems: 'center', padding: '0 16px', color: '#9C9189', fontSize: '1.1rem' }}>🔍</div>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search biryani, pizza, burger, dosa..."
              style={{
                flex: 1, padding: '16px 0', border: 'none', outline: 'none',
                fontSize: '0.9375rem', color: '#1A1208', backgroundColor: 'transparent', fontFamily: 'inherit',
              }}
            />
            <button type="submit" style={{
              padding: '12px 24px', margin: '8px', backgroundColor: '#E8640C', color: 'white',
              border: 'none', borderRadius: '10px', cursor: 'pointer', fontSize: '0.875rem',
              fontWeight: 700, whiteSpace: 'nowrap', fontFamily: 'inherit', transition: 'background 0.2s',
            }}>
              Find Food
            </button>
          </div>
        </form>

        {/* Quick search chips */}
        <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', flexWrap: 'wrap', marginTop: '12px' }}>
          {prefs.searchHistory.slice(0, 4).map(term => (
            <button
              key={term}
              onClick={() => { setSearchQuery(term); navigate(`/restaurants?search=${encodeURIComponent(term)}`); }}
              style={{
                padding: '5px 12px', backgroundColor: 'var(--bg-secondary)', border: '1.5px solid var(--border-color)',
                borderRadius: '9999px', fontSize: '0.75rem', color: 'var(--text-secondary)', cursor: 'pointer',
                fontWeight: 500, fontFamily: 'inherit', transition: 'all 0.15s',
              }}
            >
              🕐 {term}
            </button>
          ))}
          {prefs.searchHistory.length === 0 && ['🌶️ Spicy', '🍚 Biryani', '🍕 Pizza', '🍔 Burger'].map(chip => (
            <button
              key={chip}
              onClick={() => { const t = chip.split(' ').slice(1).join(' '); navigate(`/restaurants?search=${encodeURIComponent(t)}`); }}
              style={{
                padding: '5px 12px', backgroundColor: 'white', border: '1.5px solid #EDE8E0',
                borderRadius: '9999px', fontSize: '0.75rem', color: '#5C5249', cursor: 'pointer',
                fontWeight: 500, fontFamily: 'inherit',
              }}
            >{chip}</button>
          ))}
        </div>
      </section>

      {/* ═══ FOOD CATEGORY PILLS ═══ */}
      <section style={{
        backgroundColor: 'var(--bg-secondary)', borderBottom: '1px solid var(--border-color)',
        position: 'sticky', top: '64px', zIndex: 90, marginTop: '20px',
      }}>
        <div style={{
          maxWidth: '1200px', margin: '0 auto', padding: '12px 16px',
          display: 'flex', gap: '10px', overflowX: 'auto', scrollbarWidth: 'none',
        }}>
          {foodCategories.map(c => (
            <button
              key={c.name}
              onClick={() => handleCategoryClick(c.name)}
              className={`category-pill ${activeCategory === c.name ? 'active' : ''}`}
              style={{ flexShrink: 0 }}
            >
              <span style={{ fontSize: '1.4rem' }}>{c.emoji}</span>
              <span style={{ fontSize: '0.72rem', fontWeight: 600 }}>{c.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* ═══ MAIN CONTENT ═══ */}
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '24px 16px' }}>

        {/* Smart Re-Engagement */}
        <SmartReEngagement lastOrderedItems={prefs.lastOrderedItems} />

        {/* Recently Ordered */}
        {recentlyOrdered.length > 0 && (
          <FoodSectionCarousel title="Order Again" subtitle="Your recent favorites" icon="🔄">
            {renderFoodCards(recentlyOrdered)}
          </FoodSectionCarousel>
        )}

        {/* Recently Viewed */}
        {prefs.recentlyViewed.length > 0 && (
          <FoodSectionCarousel title="Recently Viewed" subtitle="Continue where you left off" icon="👁️">
            {renderFoodCards(prefs.recentlyViewed.slice(0, 10))}
          </FoodSectionCarousel>
        )}

        {/* Trending Food Items */}
        <FoodSectionCarousel
          title="Trending Now"
          subtitle="Most ordered right now"
          icon="🔥"
          badge="HOT"
          badgeColor="flash"
          onViewAll={() => navigate('/restaurants')}
        >
          {menuLoading ? renderSkeletons() : renderFoodCards(trendingFoods)}
        </FoodSectionCarousel>

        {/* Best Selling Dishes */}
        {bestSellers.length > 0 && (
          <FoodSectionCarousel title="Best Sellers" subtitle="All-time customer favorites" icon="⭐">
            {renderFoodCards(bestSellers)}
          </FoodSectionCarousel>
        )}

        {/* Budget Meals */}
        {budgetMeals.length > 0 && (
          <FoodSectionCarousel title="Budget Meals" subtitle="Delicious food under ₹149" icon="💰" badge="SAVE">
            {renderFoodCards(budgetMeals)}
          </FoodSectionCarousel>
        )}

        {/* Healthy Picks */}
        {healthyPicks.length > 0 && (
          <FoodSectionCarousel title="Healthy Picks" subtitle="Light & nutritious choices" icon="🥗">
            {renderFoodCards(healthyPicks)}
          </FoodSectionCarousel>
        )}

        {/* Category Filtered Grid */}
        {activeCategory !== 'All' && (
          <section style={{ marginBottom: '36px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208', marginBottom: '16px' }}>
              {activeCategory} Dishes
            </h2>
            <div style={{
              display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: '16px',
            }}>
              {menuLoading
                ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
                : categoryFoods.length > 0
                  ? categoryFoods.map(item => (
                      <FoodItemCard key={item.id} item={item} onFavoriteToggle={toggleFavorite} isFavorite={isFavorite(item.id)} />
                    ))
                  : (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '40px' }}>
                      <div style={{ fontSize: 48, marginBottom: 12 }}>🔍</div>
                      <p style={{ color: '#9C9189' }}>No {activeCategory} dishes found</p>
                    </div>
                  )
              }
            </div>
          </section>
        )}

        {/* ═══ PREMIUM FEATURES ZONE (INFINITE MARQUEE) ═══ */}
        <section style={{ marginBottom: '64px', overflow: 'hidden' }}>
          <div style={{ marginBottom: '32px', padding: '0 24px' }}>
            <h2 style={{ fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
              Experience More Than Just Food
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.95rem', lineHeight: 1.5, maxWidth: '600px' }}>
              Dining, scheduling, live kitchen, group ordering and premium rewards — all in one platform.
            </p>
          </div>

          {/* Marquee Container */}
          <div className="marquee-outer" style={{ 
            position: 'relative',
            width: '100%',
            overflow: 'hidden',
            padding: '10px 0'
          }}>
            <style>{`
              @keyframes marquee {
                0% { transform: translateX(0); }
                100% { transform: translateX(-50%); }
              }
              .marquee-inner {
                display: flex;
                gap: 20px;
                width: max-content;
                animation: marquee 45s linear infinite;
                padding: 10px 24px;
              }
              .marquee-outer:hover .marquee-inner {
                animation-play-state: paused;
              }
              .feature-card-premium {
                min-width: 300px;
                background-color: var(--bg-secondary);
                border-radius: 24px;
                padding: 28px;
                border: 1.5px solid var(--border-color);
                cursor: pointer;
                transition: all 0.4s cubic-bezier(0.4, 0, 0.2, 1);
                display: flex;
                flex-direction: column;
                justify-content: space-between;
                position: relative;
                overflow: hidden;
              }
              .feature-card-premium:hover {
                transform: translateY(-8px) scale(1.02);
                border-color: #E8640C60;
                box-shadow: 0 20px 40px rgba(232,100,12,0.15);
                background-color: var(--bg-primary);
              }
              .feature-card-premium:hover .cta-glow {
                color: #E8640C;
                text-shadow: 0 0 10px rgba(232,100,12,0.4);
              }
              .icon-container {
                width: 56px;
                height: 56px;
                background-color: var(--bg-primary);
                border-radius: 16px;
                display: flex;
                alignItems: center;
                justifyContent: center;
                fontSize: 1.8rem;
                marginBottom: 20px;
                boxShadow: 0 8px 16px rgba(0,0,0,0.04);
                transition: transform 0.3s ease;
              }
              .feature-card-premium:hover .icon-container {
                transform: rotate(5deg) scale(1.1);
              }
              @media (max-width: 768px) {
                .marquee-inner { animation-duration: 35s; }
                .feature-card-premium { min-width: 260px; padding: 20px; }
              }
            `}</style>
            
            <div className="marquee-inner">
              {[
                { id: 'dining', icon: '🍽️', title: 'Book Dining', desc: 'Reserve tables for birthdays, events & celebrations', route: '/restaurants', cta: 'Book Table', badge: 'Premium' },
                { id: 'schedule', icon: '⏰', title: 'Scheduled Delivery', desc: 'Choose exact delivery time for office or meetings', route: '/cart', cta: 'Schedule Now', badge: 'Most Used', badgeColor: '#E8640C' },
                { id: 'group', icon: '👥', title: 'Group Orders', desc: 'Friends order together with one shared checkout', route: '/group-order', cta: 'Start Group', badge: 'Social' },
                { id: 'cam', icon: '🎥', title: 'Live Kitchen Cam', desc: 'See food preparation live before ordering', route: '/restaurants', cta: 'Watch Live', badge: 'Trusted' },
                { id: 'offers', icon: '🎁', title: 'Smart Promo Offers', desc: 'Exclusive promo deals and reward discounts', route: '/offers', cta: 'Claim Offer' },
                { id: 'safe', icon: '🛡️', title: 'Safe Food Filter', desc: 'Filter by hygiene ratings and safety standards', route: '/restaurants', cta: 'Filter Now' },
                { id: 'carbon', icon: '🌱', title: 'Carbon Badges', desc: 'Support eco-friendly restaurants with low footprint', route: '/carbon-neutral', cta: 'Go Green' },
                { id: 'meal', icon: '🍱', title: 'Meal Plans', desc: 'Weekly and monthly subscription food plans', route: '/meal-plans', cta: 'View Plans' },
                { id: 'coins', icon: '🪙', title: 'Loyalty Coins', desc: 'Earn coins on every order and redeem for cash', route: '/loyalty', cta: 'My Rewards' },
                { id: 'chef', icon: '👨‍🍳', title: 'Chef Specials', desc: 'Discover exclusive dishes by top chefs', route: '/chef-specials', cta: 'Discover' }
              ].concat([
                { id: 'dining2', icon: '🍽️', title: 'Book Dining', desc: 'Reserve tables for birthdays, events & celebrations', route: '/restaurants', cta: 'Book Table', badge: 'Premium' },
                { id: 'schedule2', icon: '⏰', title: 'Scheduled Delivery', desc: 'Choose exact delivery time for office or meetings', route: '/cart', cta: 'Schedule Now', badge: 'Most Used', badgeColor: '#E8640C' },
                { id: 'group2', icon: '👥', title: 'Group Orders', desc: 'Friends order together with one shared checkout', route: '/group-order', cta: 'Start Group', badge: 'Social' },
                { id: 'cam2', icon: '🎥', title: 'Live Kitchen Cam', desc: 'See food preparation live before ordering', route: '/restaurants', cta: 'Watch Live', badge: 'Trusted' },
                { id: 'offers2', icon: '🎁', title: 'Smart Promo Offers', desc: 'Exclusive promo deals and reward discounts', route: '/offers', cta: 'Claim Offer' },
                { id: 'safe2', icon: '🛡️', title: 'Safe Food Filter', desc: 'Filter by hygiene ratings and safety standards', route: '/restaurants', cta: 'Filter Now' },
                { id: 'carbon2', icon: '🌱', title: 'Carbon Badges', desc: 'Support eco-friendly restaurants with low footprint', route: '/carbon-neutral', cta: 'Go Green' },
                { id: 'meal2', icon: '🍱', title: 'Meal Plans', desc: 'Weekly and monthly subscription food plans', route: '/meal-plans', cta: 'View Plans' },
                { id: 'coins2', icon: '🪙', title: 'Loyalty Coins', desc: 'Earn coins on every order and redeem for cash', route: '/loyalty', cta: 'My Rewards' },
                { id: 'chef2', icon: '👨‍🍳', title: 'Chef Specials', desc: 'Discover exclusive dishes by top chefs', route: '/chef-specials', cta: 'Discover' }
              ]).map((feature, idx) => (
                <div 
                  key={feature.id + idx}
                  className="feature-card-premium"
                  onClick={() => navigate(feature.route)}
                >
                  {feature.badge && (
                    <div style={{
                      position: 'absolute', top: '16px', right: '16px',
                      backgroundColor: feature.badgeColor || '#1A1208',
                      color: 'white', padding: '4px 10px', borderRadius: '8px',
                      fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em'
                    }}>
                      {feature.badge}
                    </div>
                  )}
                  <div>
                    <div className="icon-container">
                      {feature.icon}
                    </div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>
                      {feature.title}
                    </h3>
                    <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem', lineHeight: 1.5, marginBottom: '24px' }}>
                      {feature.desc}
                    </p>
                  </div>
                  <div className="cta-glow" style={{ 
                    fontSize: '0.9rem', fontWeight: 700, color: '#E8640C', 
                    display: 'flex', alignItems: 'center', gap: '8px',
                    transition: 'all 0.3s ease'
                  }}>
                    {feature.cta} <span style={{ transition: 'transform 0.3s ease' }}>→</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ═══ FEATURED RESTAURANTS ═══ */}
        <section style={{ marginBottom: '36px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <div>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', margin: '0 0 4px' }}>Featured Restaurants</h2>
              <p style={{ fontSize: '0.8rem', color: '#9C9189', margin: 0 }}>Top rated spots loved by our community</p>
            </div>
            <button onClick={() => navigate('/restaurants')} style={{
              fontSize: '0.8rem', fontWeight: 600, color: '#E8640C', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            }}>View all →</button>
          </div>
          {error ? (
            <ErrorState title="Failed to load restaurants" message={error} onRetry={() => window.location.reload()} />
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '20px' }}>
              {loading
                ? Array.from({ length: 6 }).map((_, i) => <SkeletonCard key={i} />)
                : featured.length > 0
                  ? featured.map(r => <RestaurantCard key={r._id} restaurant={r} />)
                  : (
                    <div style={{ gridColumn: '1/-1', textAlign: 'center', padding: '80px 16px' }}>
                      <div style={{ fontSize: 64, marginBottom: 20 }}>🍽️</div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1A1208', marginBottom: 8 }}>No restaurants found</h3>
                      <p style={{ color: '#5C5249', fontSize: '0.875rem' }}>We couldn't find any featured restaurants right now.</p>
                    </div>
                  )
              }
            </div>
          )}
        </section>

        {/* ═══ HOW IT WORKS ═══ */}
        <section style={{ backgroundColor: 'var(--bg-secondary)', padding: '60px 24px', borderRadius: '24px', border: '1px solid var(--border-color)', marginBottom: '36px' }}>
          <div style={{ textAlign: 'center' }}>
            <h2 style={{ fontSize: 'clamp(1.5rem, 3vw, 2rem)', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>
              How Pottu Paru Works
            </h2>
            <p style={{ color: '#9C9189', marginBottom: '48px', fontSize: '0.875rem' }}>
              Fresh food, transparent pricing, delivered with care
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '40px' }}>
              {[
                { icon: '👁️', title: 'Browse & See the Kitchen', desc: 'Watch live kitchen streams before you order.' },
                { icon: '💰', title: 'Order at Real Prices', desc: 'No inflated prices. Pay exactly what you would dine-in.' },
                { icon: '🚴', title: 'Fast Direct Delivery', desc: 'Our fleet ensures food arrives hot and fresh.' },
              ].map((step, i) => (
                <div key={i} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{
                    width: 64, height: 64, borderRadius: 16,
                    background: 'linear-gradient(135deg, #FFF0E6, #FEE8CC)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 28, marginBottom: 16, boxShadow: '0 4px 12px rgba(232,100,12,0.1)',
                  }}>{step.icon}</div>
                  <h3 style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6 }}>{step.title}</h3>
                  <p style={{ color: 'var(--text-secondary)', fontSize: '0.8rem', lineHeight: 1.6, maxWidth: 260 }}>{step.desc}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      </div>

    </div>
  );
};

export default HomePage;
