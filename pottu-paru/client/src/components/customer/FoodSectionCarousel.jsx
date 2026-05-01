import React, { useRef } from 'react';

const FoodSectionCarousel = ({ 
  title, 
  subtitle, 
  icon, 
  badge,
  badgeColor,
  children, 
  onViewAll,
  cardWidth = 220,
}) => {
  const scrollRef = useRef(null);

  const scroll = (direction) => {
    if (scrollRef.current) {
      const scrollAmount = cardWidth * 2;
      scrollRef.current.scrollBy({
        left: direction === 'left' ? -scrollAmount : scrollAmount,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section style={{ marginBottom: '36px' }}>
      {/* Section header */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '16px',
        paddingRight: '4px',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
          {icon && (
            <span style={{ fontSize: '1.3rem' }}>{icon}</span>
          )}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h2 style={{
                fontSize: '1.25rem',
                fontWeight: 700,
                color: '#1A1208',
                margin: 0,
              }}>{title}</h2>
              {badge && (
                <span className={badgeColor === 'flash' ? 'flash-badge' : ''} style={{
                  ...(!badgeColor || badgeColor !== 'flash' ? {
                    padding: '2px 8px',
                    borderRadius: '9999px',
                    fontSize: '0.6rem',
                    fontWeight: 700,
                    backgroundColor: '#FFF0E6',
                    color: '#E8640C',
                    textTransform: 'uppercase',
                  } : {}),
                }}>
                  {badge}
                </span>
              )}
            </div>
            {subtitle && (
              <p style={{
                fontSize: '0.8rem',
                color: '#9C9189',
                margin: '2px 0 0',
              }}>{subtitle}</p>
            )}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          {/* Scroll arrows */}
          <button
            onClick={() => scroll('left')}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '1.5px solid #EDE8E0',
              background: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              color: '#5C5249',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#E8640C';
              e.currentTarget.style.color = '#E8640C';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#EDE8E0';
              e.currentTarget.style.color = '#5C5249';
            }}
          >←</button>
          <button
            onClick={() => scroll('right')}
            style={{
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              border: '1.5px solid #EDE8E0',
              background: 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.75rem',
              color: '#5C5249',
              transition: 'all 0.15s',
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = '#E8640C';
              e.currentTarget.style.color = '#E8640C';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = '#EDE8E0';
              e.currentTarget.style.color = '#5C5249';
            }}
          >→</button>

          {onViewAll && (
            <button
              onClick={onViewAll}
              style={{
                fontSize: '0.8rem',
                fontWeight: 600,
                color: '#E8640C',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                padding: '4px 0',
              }}
            >
              View all →
            </button>
          )}
        </div>
      </div>

      {/* Scrollable carousel */}
      <div
        ref={scrollRef}
        className="section-carousel"
        style={{ paddingLeft: '2px', paddingRight: '2px' }}
      >
        {children}
      </div>
    </section>
  );
};

export default FoodSectionCarousel;
