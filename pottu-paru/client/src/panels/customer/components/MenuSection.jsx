import React, { useState } from 'react';
import { useCart } from '../../../context/CartContext';

const DIETARY_FILTERS = ['All', 'Veg', 'Non-Veg', 'Jain', 'Vegan'];

const MenuSection = ({ menuByCategory, restaurantId, restaurantName, activeDietary, onDietaryChange, isRestaurantOpen }) => {
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const [activeTab, setActiveTab] = useState(menuByCategory[0]?.category || '');
  const [showSafeOnly, setShowSafeOnly] = useState(false);

  const scrollToCategory = (category) => {
    setActiveTab(category);
    const element = document.getElementById(`category-${category}`);
    if (element) {
      // Offset for sticky headers
      const yOffset = -140; 
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const getDietaryIcon = (tags = []) => {
    if (tags.includes('veg') || tags.includes('jain') || tags.includes('vegan')) {
      return (
        <div style={{
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          border: '1.5px solid #2D6A4F',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            width: '7px',
            height: '7px',
            backgroundColor: '#2D6A4F',
            borderRadius: '50%',
          }} />
        </div>
      );
    }
    if (tags.includes('non-veg')) {
      return (
        <div style={{
          width: '14px',
          height: '14px',
          borderRadius: '50%',
          border: '1.5px solid #D62828',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <div style={{
            width: '7px',
            height: '7px',
            backgroundColor: '#D62828',
            borderRadius: '50%',
          }} />
        </div>
      );
    }
    return null;
  };

  if (!menuByCategory || menuByCategory.length === 0) {
    return (
      <div style={{
        padding: '48px 16px',
        textAlign: 'center',
        color: '#9C9189',
        fontSize: '0.9375rem',
      }}>
        No menu items found for this filter.
      </div>
    );
  }

  return (
    <div style={{ marginTop: '24px' }}>
      {/* Dietary Filter Pills */}
      <div style={{
        display: 'flex',
        gap: '8px',
        overflowX: 'auto',
        paddingBottom: '12px',
        marginBottom: '8px',
        scrollbarWidth: 'none',
      }}>
        {DIETARY_FILTERS.map((filter, idx) => (
          <button
            key={`dietary-${filter}-${idx}`}
            onClick={() => onDietaryChange(filter)}
            style={{
              whiteSpace: 'nowrap',
              padding: '6px 16px',
              borderRadius: '9999px',
              fontSize: '0.875rem',
              fontWeight: activeDietary === filter ? 600 : 400,
              border: activeDietary === filter ? 'none' : '1.5px solid #EDE8E0',
              backgroundColor: activeDietary === filter ? '#E8640C' : 'white',
              color: activeDietary === filter ? 'white' : '#5C5249',
              cursor: 'pointer',
              fontFamily: 'inherit',
              transition: 'all 0.15s ease',
              flexShrink: 0,
              boxShadow: activeDietary === filter ? '0 2px 8px rgba(232,100,12,0.25)' : 'none',
            }}
          >
            {filter}
          </button>
        ))}
      </div>

      {/* Safe items toggle */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '8px',
        marginBottom: '16px',
      }}>
        <label style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          fontSize: '0.85rem',
          fontWeight: 600,
          color: '#5C5249',
          cursor: 'pointer',
        }}>
          <input
            type="checkbox"
            checked={showSafeOnly}
            onChange={(e) => setShowSafeOnly(e.target.checked)}
            style={{ accentColor: '#E8640C', width: '16px', height: '16px' }}
          />
          🛡️ Show safe items only
        </label>
      </div>

      {/* Category Tabs */}
      <div style={{
        position: 'sticky',
        top: '64px',
        zIndex: 30,
        backgroundColor: '#FAFAF8',
        padding: '12px 0',
        borderBottom: '1px solid #EDE8E0',
        marginBottom: '24px',
      }}>
        <div style={{
          display: 'flex',
          gap: '24px',
          overflowX: 'auto',
          scrollbarWidth: 'none',
        }}>
          {menuByCategory.map(({ category }, idx) => (
            <button
              key={`cat-tab-${category}-${idx}`}
              onClick={() => scrollToCategory(category)}
              style={{
                whiteSpace: 'nowrap',
                paddingBottom: '8px',
                fontWeight: activeTab === category ? 700 : 500,
                fontSize: '1rem',
                color: activeTab === category ? '#E8640C' : '#9C9189',
                borderBottom: activeTab === category ? '2px solid #E8640C' : '2px solid transparent',
                background: 'none',
                border: 'none',
                borderBottomWidth: '2px',
                borderBottomStyle: 'solid',
                borderBottomColor: activeTab === category ? '#E8640C' : 'transparent',
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.15s',
                flexShrink: 0,
              }}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* Menu Items by Category */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '48px', paddingBottom: '80px' }}>
        {menuByCategory.map(({ category, items }, idx) => (
          <div key={`section-${category}-${idx}`} id={`category-${category}`}>
            <h3 style={{
              fontSize: '1.375rem',
              fontWeight: 800,
              color: '#1A1208',
              marginBottom: '20px',
            }}>{category}</h3>

            <div style={{
              display: 'grid',
              gridTemplateColumns: window.innerWidth >= 768 ? '1fr 1fr' : '1fr',
              gap: '12px',
            }}>
              {items.filter(item => !showSafeOnly || item.isSafeForCustomer !== false).map(item => {
                const itemId = item.id || item._id;
                const qty = getItemQuantity(itemId);
                const isUnsafe = item.isSafeForCustomer === false;
                
                // Strict Availability Logic
                const now = new Date();
                const scheduledDate = item.availableAfterTime ? new Date(item.availableAfterTime) : null;
                const isScheduledAvailable = scheduledDate && !isNaN(scheduledDate.getTime()) ? scheduledDate <= now : true;
                const isStatusAvailable = !item.availabilityStatus || item.availabilityStatus === 'Available' || item.availabilityStatus === 'Active';
                const isItemAvailable = (item.isAvailable !== false) && isStatusAvailable && isScheduledAvailable;
                const isAvailable = isItemAvailable;
                
                const availabilityText = !isItemAvailable 
                  ? (item.availabilityStatus === 'Available' || item.availabilityStatus === 'Active' ? 'Currently Unavailable' : (item.availabilityStatus || 'Currently Unavailable')) 
                  : null;

                return (
                  <div key={item._id} style={{
                    backgroundColor: 'white',
                    borderRadius: '14px',
                    border: isUnsafe ? '1px solid #FECACA' : '1px solid #F0EDE8',
                    overflow: 'hidden',
                    opacity: isUnsafe || !isAvailable ? 0.7 : 1,
                    filter: !isAvailable ? 'grayscale(0.4)' : 'none',
                    transition: 'box-shadow 0.2s, transform 0.2s',
                    display: 'flex',
                    flexDirection: 'row',
                    position: 'relative',
                  }}
                    onMouseEnter={(e) => {
                      if (!isUnsafe) {
                        e.currentTarget.style.boxShadow = '0 4px 16px rgba(26,18,8,0.1)';
                        e.currentTarget.style.transform = 'translateY(-1px)';
                      }
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.boxShadow = 'none';
                      e.currentTarget.style.transform = 'translateY(0)';
                    }}
                  >
                    {/* Unavailable Overlay */}
                    {!isAvailable && (
                      <div style={{
                        position: 'absolute',
                        inset: 0,
                        backgroundColor: 'rgba(255,255,255,0.4)',
                        zIndex: 5,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        pointerEvents: 'none',
                      }}>
                        <div style={{
                          backgroundColor: '#1A1208',
                          color: '#FFF',
                          padding: '6px 12px',
                          borderRadius: '8px',
                          fontSize: '0.75rem',
                          fontWeight: 800,
                          boxShadow: '0 4px 12px rgba(0,0,0,0.2)',
                          textTransform: 'uppercase',
                        }}>
                          {availabilityText}
                        </div>
                      </div>
                    )}
                    {/* Content Area (Left side) */}
                    <div style={{
                      flex: 1,
                      padding: '14px 16px',
                      display: 'flex',
                      flexDirection: 'column',
                      minWidth: 0,
                    }}>
                      {/* Smart Promotional Labels */}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '6px', flexWrap: 'wrap' }}>
                        {getDietaryIcon(item.dietaryTags)}
                        {item.isSignatureDish && (
                          <span style={{
                            backgroundColor: '#FFF7ED',
                            color: '#92400E',
                            fontSize: '0.6rem',
                            fontWeight: 700,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                          }}>⭐ Chef's Special</span>
                        )}
                        {item.isBestSeller && (
                          <span style={{
                            backgroundColor: '#FEF3C7',
                            color: '#92400E',
                            fontSize: '0.6rem',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                          }}>🔥 Best Seller</span>
                        )}
                        {item.isStudentFavorite && (
                          <span style={{
                            backgroundColor: '#E0E7FF',
                            color: '#3730A3',
                            fontSize: '0.6rem',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                          }}>🎓 Student Pick</span>
                        )}
                        {item.specialTag && (
                          <span style={{
                            backgroundColor: '#FCE7F3',
                            color: '#9D174D',
                            fontSize: '0.6rem',
                            fontWeight: 800,
                            padding: '2px 6px',
                            borderRadius: '4px',
                            textTransform: 'uppercase',
                          }}>{item.specialTag}</span>
                        )}
                      </div>

                      <h4 style={{
                        fontWeight: 700,
                        color: '#1A1208',
                        fontSize: '0.9375rem',
                        lineHeight: 1.3,
                        marginBottom: '4px',
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}>{item.name}</h4>

                      <p style={{
                        fontSize: '0.75rem',
                        color: '#9C9189',
                        lineHeight: 1.5,
                        marginBottom: '10px',
                        flex: 1,
                        display: '-webkit-box',
                        WebkitLineClamp: 2,
                        WebkitBoxOrient: 'vertical',
                        overflow: 'hidden',
                      }}>{item.description}</p>

                      {/* Premium Psychological Pricing */}
                      <div style={{ marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{
                            fontWeight: 900,
                            color: '#E8640C',
                            fontSize: '1.15rem',
                            letterSpacing: '-0.01em',
                          }}>₹{item.offerPrice && item.offerPrice < item.price ? item.offerPrice : item.price}</span>
                          
                          {item.offerPrice && item.offerPrice < item.price && (
                            <>
                              <span style={{
                                textDecoration: 'line-through',
                                color: '#B0A99F',
                                fontSize: '0.8rem',
                                fontWeight: 500
                              }}>₹{item.price}</span>
                              <span style={{
                                background: 'linear-gradient(135deg, #059669, #047857)',
                                color: '#fff',
                                fontSize: '0.6rem',
                                fontWeight: 800,
                                padding: '2px 8px',
                                borderRadius: '6px',
                                textTransform: 'uppercase',
                                letterSpacing: '0.02em',
                              }}>
                                {Math.round(((item.price - item.offerPrice) / item.price) * 100)}% OFF
                              </span>
                            </>
                          )}
                        </div>

                        {/* Savings callout */}
                        {item.offerPrice && item.offerPrice < item.price && (
                          <span style={{
                            fontSize: '0.65rem',
                            color: '#059669',
                            fontWeight: 700,
                          }}>💰 You save ₹{item.price - item.offerPrice}</span>
                        )}

                        {/* Urgency message */}
                        {item.urgencyMessage && (
                          <span style={{
                            fontSize: '0.6rem',
                            color: '#DC2626',
                            fontWeight: 700,
                            animation: 'pulse 2s ease-in-out infinite',
                          }}>🔥 {item.urgencyMessage}</span>
                        )}
                      </div>
                    </div>

                    {/* Image & Action Area (Right side) */}
                    <div style={{
                      width: '120px',
                      padding: '12px',
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: '8px',
                      flexShrink: 0,
                    }}>
                      <div style={{
                        width: '88px',
                        height: '88px',
                        backgroundColor: '#F8F5F0',
                        borderRadius: '12px',
                        overflow: 'hidden',
                        border: '1px solid #F0EDE8',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        position: 'relative',
                      }}>
                        {item.image ? (
                          <img src={item.image} alt={item.name} style={{
                            width: '100%',
                            height: '100%',
                            objectFit: 'cover',
                          }} />
                        ) : (
                          <span style={{ fontSize: '2rem' }}>🍲</span>
                        )}
                        {/* Discount overlay on image */}
                        {item.offerPrice && item.offerPrice < item.price && (
                          <div style={{
                            position: 'absolute',
                            bottom: 0,
                            left: 0,
                            right: 0,
                            background: 'linear-gradient(135deg, #059669, #047857)',
                            color: '#fff',
                            fontSize: '0.6rem',
                            fontWeight: 800,
                            textAlign: 'center',
                            padding: '3px 0',
                            textTransform: 'uppercase',
                          }}>
                            {Math.round(((item.price - item.offerPrice) / item.price) * 100)}% OFF
                          </div>
                        )}
                      </div>

                      <div style={{ width: '100%' }}>
                        {qty > 0 && isAvailable ? (
                          <div style={{
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'space-between',
                            backgroundColor: '#FFF0E6',
                            border: '1.5px solid #E8640C',
                            borderRadius: '8px',
                            height: '32px',
                            overflow: 'hidden',
                          }}>
                            <button
                              onClick={() => updateQuantity(item._id, qty - 1)}
                              style={{
                                width: '28px',
                                height: '100%',
                                border: 'none',
                                backgroundColor: 'transparent',
                                color: '#E8640C',
                                fontWeight: 700,
                                fontSize: '1rem',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                              }}
                            >−</button>
                            <span style={{
                              fontWeight: 700,
                              color: '#E8640C',
                              fontSize: '0.85rem',
                            }}>{qty}</span>
                            <button
                              onClick={() => updateQuantity(item._id, qty + 1)}
                              style={{
                                width: '28px',
                                height: '100%',
                                border: 'none',
                                backgroundColor: 'transparent',
                                color: '#E8640C',
                                fontWeight: 700,
                                fontSize: '1rem',
                                cursor: 'pointer',
                                fontFamily: 'inherit',
                              }}
                            >+</button>
                          </div>
                        ) : (
                          <button
                            onClick={() => isAvailable && addItem(item, restaurantId, restaurantName)}
                            disabled={!isAvailable}
                            style={{
                              width: '100%',
                              height: '34px',
                              backgroundColor: isAvailable ? '#E8640C' : '#9CA3AF',
                              color: 'white',
                              fontWeight: 800,
                              borderRadius: '8px',
                              border: 'none',
                              cursor: isAvailable ? 'pointer' : 'not-allowed',
                              fontSize: '0.7rem',
                              textTransform: 'uppercase',
                              letterSpacing: '0.08em',
                              fontFamily: 'inherit',
                              boxShadow: isAvailable ? '0 2px 8px rgba(232,100,12,0.25)' : 'none',
                              transition: 'all 0.15s',
                            }}
                          >{!isRestaurantOpen ? 'Pre-order' : (isAvailable ? 'Order Now' : 'Out')}</button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MenuSection;
