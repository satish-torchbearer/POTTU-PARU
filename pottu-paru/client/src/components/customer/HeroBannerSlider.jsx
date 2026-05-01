import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { collection, query, orderBy, limit, getDocs } from 'firebase/firestore';
import { db } from '../../firebase/config';

/* ─── Built-in promotional banners (fallback + always-present) ─── */
const HeroBannerSlider = () => {
  const [banners, setBanners] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isMobile, setIsMobile] = useState(false);
  const intervalRef = useRef(null);
  const touchStartRef = useRef(null);
  const navigate = useNavigate();

  // Responsive detection via state (reactive to resize)
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 640);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Fetch banners from Firestore (Only admin controlled homepage_banners)
  useEffect(() => {
    const fetchBanners = async () => {
      try {
        setLoading(true);
        const q = query(
          collection(db, 'homepage_banners'),
          orderBy('priority', 'asc'), // As requested: sort by priority
          limit(10)
        );
        const snapshot = await getDocs(q);
        
        if (!snapshot.empty) {
          const bannerData = snapshot.docs
            .map(doc => ({ id: doc.id, ...doc.data() }))
            .filter(item => {
              // Only active banners
              if (item.isActive === false) return false;
              
              // Expiry check if applicable
              if (item.expiryDate) {
                const expiry = item.expiryDate?.toDate ? item.expiryDate.toDate() : new Date(item.expiryDate);
                return expiry > new Date();
              }
              return true;
            });
          
          setBanners(bannerData);
        } else {
          setBanners([]);
        }
      } catch (err) {
        console.error('Failed to fetch banners:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchBanners();
  }, []);

  // Auto-scroll
  const startAutoScroll = useCallback(() => {
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCurrentIndex(prev => (prev + 1) % banners.length);
    }, 4000);
  }, [banners.length]);

  useEffect(() => {
    if (!isHovered && banners.length > 1) {
      startAutoScroll();
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
  }, [isHovered, banners.length, startAutoScroll]);

  const goToSlide = (index) => {
    setCurrentIndex(index);
    startAutoScroll();
  };

  const handleBannerClick = (banner) => {
    if (banner.link) {
      navigate(banner.link);
    }
  };

  // Touch swipe handlers for mobile
  const handleTouchStart = (e) => {
    touchStartRef.current = e.touches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    if (!touchStartRef.current) return;
    const diff = touchStartRef.current - e.changedTouches[0].clientX;
    const threshold = 50;
    if (diff > threshold) {
      // Swiped left → next
      goToSlide((currentIndex + 1) % banners.length);
    } else if (diff < -threshold) {
      // Swiped right → prev
      goToSlide((currentIndex - 1 + banners.length) % banners.length);
    }
    touchStartRef.current = null;
  };

  if (loading) {
    return (
      <div style={{ 
        height: isMobile ? '180px' : '240px', width: '100%', borderRadius: isMobile ? '12px' : '20px', 
        backgroundColor: 'var(--bg-secondary)', display: 'flex', alignItems: 'center', 
        justifyContent: 'center', border: '1px solid var(--border-color)'
      }}>
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div style={{ width: '40px', height: '40px', borderRadius: '50%', border: '3px solid var(--border-color)', borderTopColor: '#E8640C', animation: 'spin 0.8s linear infinite' }} />
          <span style={{ fontSize: '0.875rem', color: 'var(--text-muted)', fontWeight: 600 }}>Loading banners...</span>
        </div>
      </div>
    );
  }

  if (banners.length === 0) {
    return (
      <div style={{ 
        height: isMobile ? '180px' : '240px', width: '100%', borderRadius: isMobile ? '12px' : '20px', 
        backgroundColor: 'var(--bg-secondary)', border: '2px dashed var(--border-color)',
        display: 'flex', flexDirection: 'column', alignItems: 'center', 
        justifyContent: 'center', gap: '12px'
      }}>
        <div style={{ fontSize: '2.5rem', opacity: 0.5 }}>🖼️</div>
        <p style={{ color: 'var(--text-muted)', fontSize: '1rem', fontWeight: 700 }}>No banners available</p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem' }}>Check back later for exciting offers!</p>
      </div>
    );
  }

  return (
    <div
      className="banner-slider"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      style={{ 
        maxWidth: '1200px', 
        margin: '0 auto',
        padding: isMobile ? '0 12px' : '0',
      }}
    >
      {/* Track */}
      <div
        className="banner-track"
        style={{ transform: `translateX(-${currentIndex * 100}%)` }}
      >
        {banners.map((banner, idx) => (
          <div
            key={banner.id}
            className="banner-slide"
            onClick={() => handleBannerClick(banner)}
            style={{ 
              cursor: banner.link ? 'pointer' : 'default',
              padding: isMobile ? '0 2px' : '0',
            }}
          >
            {/* If banner has an image */}
            {banner.image ? (
              <div style={{
                position: 'relative',
                width: '100%',
                height: isMobile ? 'auto' : '320px',
                aspectRatio: isMobile ? '16/9' : 'auto',
                borderRadius: isMobile ? '12px' : '24px',
                overflow: 'hidden',
                boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
                backgroundColor: 'var(--bg-secondary)',
              }}>
                <img
                  src={banner.image}
                  alt={banner.title || 'Promotional banner'}
                  width={1200}
                  height={isMobile ? 480 : 320}
                  loading={idx === 0 ? 'eager' : 'lazy'}
                  fetchPriority={idx === 0 ? 'high' : 'auto'}
                  decoding={idx === 0 ? 'sync' : 'async'}
                  style={{
                    width: '100%',
                    height: '100%',
                    objectFit: isMobile ? 'contain' : 'cover',
                    backgroundColor: isMobile ? '#1A1208' : 'transparent',
                  }}
                  onError={(e) => { e.target.style.display = 'none'; }}
                />
                {/* Overlay text - only show if there's actual text provided, or use as a fallback */}
                {(banner.title || banner.subtitle) && (
                  <div style={{
                    position: 'absolute',
                    bottom: 0,
                    left: 0,
                    right: 0,
                    padding: isMobile ? '24px 20px 16px' : '60px 40px 32px',
                    background: 'linear-gradient(transparent, rgba(0,0,0,0.85))',
                    color: 'white',
                    textAlign: isMobile ? 'center' : 'left',
                  }}>
                    <h2 style={{ 
                      fontSize: isMobile ? '1.25rem' : '2.25rem', 
                      fontWeight: 800, 
                      marginBottom: '4px',
                      lineHeight: 1.2
                    }}>
                      {banner.title}
                    </h2>
                    <p style={{ 
                      fontSize: isMobile ? '0.75rem' : '1rem', 
                      opacity: 0.9,
                      maxWidth: isMobile ? '100%' : '600px',
                      margin: isMobile ? '0 auto' : '0',
                    }}>
                      {banner.subtitle}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              /* Gradient-based banner */
              <div style={{
                background: banner.gradient || 'linear-gradient(135deg, #E8640C, #C4500A)',
                borderRadius: isMobile ? '12px' : '24px',
                padding: isMobile ? '32px 24px' : '48px 48px',
                minHeight: isMobile ? '180px' : '320px',
                display: 'flex',
                flexDirection: isMobile ? 'column' : 'row',
                alignItems: isMobile ? 'center' : 'center',
                justifyContent: isMobile ? 'center' : 'space-between',
                gap: isMobile ? '16px' : '40px',
                position: 'relative',
                overflow: 'hidden',
                textAlign: isMobile ? 'center' : 'left',
              }}>
                {/* Decorative circles */}
                <div style={{
                  position: 'absolute',
                  top: '-30px',
                  right: '-30px',
                  width: '160px',
                  height: '160px',
                  borderRadius: '50%',
                  background: 'rgba(255,255,255,0.08)',
                }} />

                <div style={{ position: 'relative', zIndex: 1, flex: 1 }}>
                  {banner.type && (
                    <span style={{
                      display: 'inline-block',
                      padding: '4px 12px',
                      borderRadius: '9999px',
                      backgroundColor: 'rgba(255,255,255,0.2)',
                      color: 'white',
                      fontSize: '0.6rem',
                      fontWeight: 800,
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      marginBottom: '12px',
                    }}>
                      {banner.type === 'offer' ? '🎁 Limited Offer' :
                       banner.type === 'sponsored' ? '⭐ Sponsored' :
                       banner.type === 'festival' ? '🎊 Festival Special' :
                       '✨ Featured'}
                    </span>
                  )}
                  <h2 style={{
                    fontSize: isMobile ? '1.5rem' : '2.5rem',
                    fontWeight: 900,
                    color: 'white',
                    lineHeight: 1.1,
                    marginBottom: '8px',
                    letterSpacing: '-0.02em',
                  }}>
                    {banner.title}
                  </h2>
                  <p style={{
                    fontSize: isMobile ? '0.85rem' : '1.1rem',
                    color: 'rgba(255,255,255,0.9)',
                    lineHeight: 1.5,
                    marginBottom: isMobile ? '20px' : '24px',
                    maxWidth: '500px',
                    margin: isMobile ? '0 auto 20px' : '0 0 24px',
                  }}>
                    {banner.subtitle}
                  </p>
                  {banner.cta && (
                    <button style={{
                      padding: isMobile ? '10px 20px' : '12px 32px',
                      backgroundColor: 'white',
                      color: '#E8640C',
                      border: 'none',
                      borderRadius: '12px',
                      fontWeight: 800,
                      fontSize: '0.875rem',
                      cursor: 'pointer',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s ease',
                      boxShadow: '0 8px 20px rgba(0,0,0,0.15)',
                    }}
                    onMouseEnter={(e) => { e.target.style.transform = 'scale(1.05)'; e.target.style.boxShadow = '0 12px 24px rgba(0,0,0,0.2)'; }}
                    onMouseLeave={(e) => { e.target.style.transform = 'scale(1)'; e.target.style.boxShadow = '0 8px 20px rgba(0,0,0,0.15)'; }}
                    >
                      {banner.cta}
                    </button>
                  )}
                </div>

                {/* Emoji decoration */}
                <div style={{
                  fontSize: isMobile ? '4rem' : '6rem',
                  position: 'relative',
                  zIndex: 1,
                  flexShrink: 0,
                  filter: 'drop-shadow(0 10px 20px rgba(0,0,0,0.2))',
                  animation: 'floatUp 3s ease-in-out infinite',
                }}>
                  {banner.emoji || '🍽️'}
                </div>
              </div>
            )}
          </div>
        ))}
      </div>

      {/* Dots — clean small indicators */}
      {banners.length > 1 && (
        <div className="banner-dots" style={{
          display: 'flex',
          gap: isMobile ? '6px' : '8px',
          justifyContent: 'center',
          padding: isMobile ? '8px 0' : '12px 0',
          marginTop: isMobile ? '6px' : '0',
        }}>
          {banners.map((_, idx) => (
            <button
              key={idx}
              className={`banner-dot ${idx === currentIndex ? 'active' : ''}`}
              onClick={() => goToSlide(idx)}
              aria-label={`Go to banner ${idx + 1}`}
              style={{
                width: idx === currentIndex ? (isMobile ? '16px' : '24px') : (isMobile ? '6px' : '8px'),
                height: isMobile ? '6px' : '8px',
                borderRadius: '9999px',
                border: 'none',
                padding: 0,
                cursor: 'pointer',
                transition: 'all 0.3s ease',
                background: idx === currentIndex ? '#E8640C' : 'rgba(26,18,8,0.2)',
                flexShrink: 0,
              }}
            />
          ))}
        </div>
      )}

      {/* Navigation arrows — always perfect circles */}
      {banners.length > 1 && (
        <>
          <button
            onClick={() => goToSlide((currentIndex - 1 + banners.length) % banners.length)}
            className="banner-arrow banner-arrow-left"
            style={{
              position: 'absolute',
              top: '50%',
              left: isMobile ? '16px' : '12px',
              transform: 'translateY(-60%)',
              width: isMobile ? '28px' : '40px',
              height: isMobile ? '28px' : '40px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.95)',
              border: 'none',
              cursor: 'pointer',
              fontSize: isMobile ? '0.7rem' : '1.1rem',
              fontWeight: 700,
              color: '#1A1208',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isHovered || isMobile ? 0.9 : 0,
              zIndex: 10,
              lineHeight: 1,
              padding: 0,
            }}
            aria-label="Previous banner"
          >←</button>
          <button
            onClick={() => goToSlide((currentIndex + 1) % banners.length)}
            className="banner-arrow banner-arrow-right"
            style={{
              position: 'absolute',
              top: '50%',
              right: isMobile ? '16px' : '12px',
              transform: 'translateY(-60%)',
              width: isMobile ? '28px' : '40px',
              height: isMobile ? '28px' : '40px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.95)',
              border: 'none',
              cursor: 'pointer',
              fontSize: isMobile ? '0.7rem' : '1.1rem',
              fontWeight: 700,
              color: '#1A1208',
              boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              opacity: isHovered || isMobile ? 0.9 : 0,
              zIndex: 10,
              lineHeight: 1,
              padding: 0,
            }}
            aria-label="Next banner"
          >→</button>
        </>
      )}
    </div>
  );
};

export default HeroBannerSlider;
