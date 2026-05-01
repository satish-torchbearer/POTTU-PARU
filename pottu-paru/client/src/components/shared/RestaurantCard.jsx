import React from 'react';
import { useNavigate } from 'react-router-dom';

const RestaurantCard = ({ restaurant }) => {
  const navigate = useNavigate();
  const id = restaurant.id || restaurant._id;
  const name = restaurant.restaurantName || restaurant.name || 'Restaurant';
  const banner = restaurant.bannerImage || restaurant.restaurantBanner || restaurant.coverImage || restaurant.image;
  const logo = restaurant.logoUrl || restaurant.restaurantLogo;
  const cuisines = restaurant.cuisines || restaurant.cuisineTypes || [];
  const isOpen = restaurant.isActive !== false && restaurant.isOpen !== false;

  return (
    <div
      onClick={() => navigate(`/restaurants/${id}`)}
      className="fade-in-up"
      style={{
        backgroundColor: 'var(--bg-secondary)',
        borderRadius: '16px',
        overflow: 'hidden',
        cursor: 'pointer',
        boxShadow: 'var(--shadow-main)',
        transition: 'transform 0.2s ease, box-shadow 0.2s ease',
        border: '1px solid var(--border-color)',
      }}
      onMouseEnter={(e) => {
        e.currentTarget.style.transform = 'translateY(-4px)';
        e.currentTarget.style.boxShadow = '0 8px 24px rgba(232,100,12,0.15)';
      }}
      onMouseLeave={(e) => {
        e.currentTarget.style.transform = 'translateY(0)';
        e.currentTarget.style.boxShadow = '0 2px 8px rgba(26,18,8,0.08)';
      }}
    >
      {/* Image */}
      <div style={{
        height: '180px',
        position: 'relative',
        backgroundColor: '#1A1208',
        overflow: 'hidden',
      }}>
        {banner ? (
          <img
            src={banner}
            alt={name}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              transition: 'transform 0.5s ease',
              opacity: 0.9
            }}
          />
        ) : (
          <div style={{
            width: '100%',
            height: '100%',
            background: 'linear-gradient(135deg, #E8640C, #1A1208)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3.5rem',
          }}>🍽️</div>
        )}

        {/* Logo Overlay */}
        <div style={{
          position: 'absolute',
          bottom: '-20px',
          left: '16px',
          width: '50px',
          height: '50px',
          borderRadius: '12px',
          backgroundColor: 'white',
          padding: '3px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.15)',
          zIndex: 10,
          border: '1px solid #EDE8E0',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          overflow: 'hidden'
        }}>
          {logo ? (
            <img src={logo} alt="Logo" style={{ width: '100%', height: '100%', objectFit: 'cover', borderRadius: '10px' }} />
          ) : (
            <div style={{ fontSize: '1.5rem' }}>🍽️</div>
          )}
        </div>

        {/* Badges on image */}
        <div style={{
          position: 'absolute',
          top: '10px',
          left: '10px',
          display: 'flex',
          gap: '6px',
        }}>
          {restaurant.hasGreenBadge && (
            <span style={{
              backgroundColor: '#2D6A4F',
              color: 'white',
              fontSize: '0.65rem',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '9999px',
            }}>🌿 Eco</span>
          )}
          {restaurant.isLive && (
            <span style={{
              backgroundColor: '#D62828',
              color: 'white',
              fontSize: '0.65rem',
              fontWeight: 700,
              padding: '3px 8px',
              borderRadius: '9999px',
              display: 'flex',
              alignItems: 'center',
              gap: '3px',
            }}>
              <span style={{
                width: '5px',
                height: '5px',
                backgroundColor: 'white',
                borderRadius: '50%',
                animation: 'pulse 1s infinite',
              }}/>
              LIVE
            </span>
          )}
        </div>

        {/* Open/Closed pill */}
        <div style={{
          position: 'absolute',
          bottom: '10px',
          right: '10px',
        }}>
          <span style={{
            backgroundColor: isOpen ? '#2D6A4F' : '#5C5249',
            color: 'white',
            fontSize: '0.65rem',
            fontWeight: 700,
            padding: '3px 10px',
            borderRadius: '9999px',
          }}>
            {isOpen ? 'OPEN' : 'CLOSED'}
          </span>
        </div>
      </div>

      {/* Card content */}
      <div style={{ padding: '14px 16px' }}>
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start',
          marginBottom: '6px',
        }}>
          <h3 style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            margin: 0,
            flex: 1,
            marginRight: '8px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>{name}</h3>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '3px',
            flexShrink: 0,
          }}>
            <span style={{ color: '#F5A623', fontSize: '0.8rem' }}>⭐</span>
            <span style={{
              fontSize: '0.8rem',
              fontWeight: 600,
              color: 'var(--text-primary)',
            }}>
              {restaurant.rating ? restaurant.rating.toFixed(1) : 'New'}
            </span>
          </div>
        </div>

        <p style={{
          fontSize: '0.8rem',
          color: '#9C9189',
          margin: '0 0 10px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
        }}>
          {cuisines.join(' • ') || 'Multi-Cuisine'}
        </p>

        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          flexWrap: 'wrap',
        }}>
          {restaurant.chefProfile?.name && (
            <span style={{
              fontSize: '0.7rem',
              color: '#E8640C',
              fontWeight: 600,
              backgroundColor: '#FFF0E6',
              padding: '2px 8px',
              borderRadius: '9999px',
            }}>
              👨‍🍳 Chef-Led
            </span>
          )}
          {restaurant.deliveryTime && (
            <span style={{
              fontSize: '0.72rem',
              color: 'var(--text-secondary)',
              fontWeight: 500,
              backgroundColor: 'var(--bg-primary)',
              padding: '2px 8px',
              borderRadius: '9999px',
            }}>
              🕐 {restaurant.deliveryTime} min
            </span>
          )}
        </div>
      </div>
    </div>
  );
};

export default RestaurantCard;
