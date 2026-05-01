import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

const FoodItemCard = ({ item, onFavoriteToggle, isFavorite, showQuickOrder = true }) => {
  const navigate = useNavigate();
  const { addItem, getItemQuantity, updateQuantity } = useCart();
  const [imgError, setImgError] = useState(false);
  const [isAdding, setIsAdding] = useState(false);

  const foodId = item.id || item._id;
  const foodName = item.name || item.itemName || 'Delicious Food';
  const originalPrice = Number(item.price || item.itemPrice || 0);
  const offerPrice = Number(item.offerPrice || item.discountPrice || 0);
  const price = (offerPrice > 0 && offerPrice < originalPrice) ? offerPrice : originalPrice;
  const image = item.image || item.itemImage || '';
  const restaurant = item.restaurantName || '';
  const restaurantId = item.restaurantId || '';
  const rating = item.rating || item.avgRating || null;
  const category = item.category || item.itemCategory || '';
  const discount = (offerPrice > 0 && offerPrice < originalPrice)
    ? Math.round(((originalPrice - offerPrice) / originalPrice) * 100)
    : 0;

  const qtyInCart = getItemQuantity(foodId);

  const handleAddToCart = async (e) => {
    e.stopPropagation();
    setIsAdding(true);
    await addItem(
      { 
        id: foodId, 
        name: foodName, 
        price: originalPrice, 
        offerPrice: offerPrice, 
        image, 
        category 
      },
      restaurantId,
      restaurant
    );
    setTimeout(() => setIsAdding(false), 400);
  };

  const handleQuantityChange = (e, delta) => {
    e.stopPropagation();
    updateQuantity(foodId, qtyInCart + delta);
  };

  const handleCardClick = () => {
    if (restaurantId) {
      navigate(`/restaurants/${restaurantId}`);
    }
  };

  return (
    <div className="food-card" onClick={handleCardClick} style={{ width: '100%' }}>
      {/* Image section */}
      <div style={{ position: 'relative', overflow: 'hidden' }}>
        {!imgError && image ? (
          <img
            src={image}
            alt={foodName}
            className="food-card-image"
            onError={() => setImgError(true)}
            loading="lazy"
          />
        ) : (
          <div style={{
            width: '100%',
            height: '160px',
            background: 'linear-gradient(135deg, #FFF0E6, #FEE8CC)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '3rem',
          }}>
            🍽️
          </div>
        )}

        {/* Discount badge */}
        {discount > 0 && (
          <span className="food-card-badge" style={{
            background: 'linear-gradient(135deg, #DC2626, #B91C1C)',
            color: 'white',
          }}>
            {discount}% OFF
          </span>
        )}

        {/* Promotional labels */}
        {!discount && item.isBestSeller && (
          <span className="food-card-badge" style={{
            background: 'linear-gradient(135deg, #F59E0B, #D97706)',
            color: 'white',
          }}>
            🔥 Best Seller
          </span>
        )}
        {!discount && !item.isBestSeller && item.isStudentFavorite && (
          <span className="food-card-badge" style={{
            background: 'linear-gradient(135deg, #6366F1, #4F46E5)',
            color: 'white',
          }}>
            🎓 Student Pick
          </span>
        )}
        {!discount && !item.isBestSeller && !item.isStudentFavorite && item.isTodaySpecial && (
          <span className="food-card-badge" style={{
            background: 'linear-gradient(135deg, #7C3AED, #6D28D9)',
            color: 'white',
          }}>
            🍳 Today Special
          </span>
        )}
        {!discount && item.specialTag && !item.isBestSeller && !item.isStudentFavorite && !item.isTodaySpecial && (
          <span className="food-card-badge" style={{
            background: 'linear-gradient(135deg, #EC4899, #DB2777)',
            color: 'white',
          }}>
            {item.specialTag}
          </span>
        )}

        {/* Favorite button */}
        {onFavoriteToggle && (
          <button
            onClick={(e) => { e.stopPropagation(); onFavoriteToggle(foodId); }}
            style={{
              position: 'absolute',
              top: '10px',
              right: '10px',
              width: '32px',
              height: '32px',
              borderRadius: '50%',
              background: 'rgba(255,255,255,0.9)',
              border: 'none',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem',
              transition: 'transform 0.2s ease',
              zIndex: 2,
              boxShadow: '0 2px 6px rgba(0,0,0,0.1)',
            }}
            onMouseEnter={(e) => { e.target.style.transform = 'scale(1.15)'; }}
            onMouseLeave={(e) => { e.target.style.transform = 'scale(1)'; }}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
          >
            {isFavorite ? '❤️' : '🤍'}
          </button>
        )}

        {/* Veg/Non-veg indicator */}
        {item.dietaryTags && item.dietaryTags.includes('vegan') && (
          <span style={{
            position: 'absolute',
            bottom: '10px',
            left: '10px',
            width: '18px',
            height: '18px',
            borderRadius: '3px',
            border: '2px solid #2D6A4F',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: 'white',
            zIndex: 2,
          }}>
            <span style={{
              width: '8px',
              height: '8px',
              borderRadius: '50%',
              backgroundColor: '#2D6A4F',
            }} />
          </span>
        )}
      </div>

      {/* Content */}
      <div style={{ padding: '12px 14px' }}>
        {/* Restaurant name */}
        {restaurant && (
          <p style={{
            fontSize: '0.68rem',
            color: '#E8640C',
            fontWeight: 600,
            textTransform: 'uppercase',
            letterSpacing: '0.05em',
            marginBottom: '3px',
            whiteSpace: 'nowrap',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
          }}>
            {restaurant}
          </p>
        )}

        {/* Food name */}
        <h3 style={{
          fontSize: '0.95rem',
          fontWeight: 700,
          color: '#1A1208',
          marginBottom: '4px',
          whiteSpace: 'nowrap',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          lineHeight: 1.3,
        }}>
          {foodName}
        </h3>

        {/* Rating + Category */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
          marginBottom: '8px',
          flexWrap: 'wrap',
        }}>
          {rating && (
            <span style={{
              display: 'flex',
              alignItems: 'center',
              gap: '2px',
              fontSize: '0.75rem',
              fontWeight: 600,
              color: '#1A1208',
              backgroundColor: '#FFF7ED',
              padding: '2px 6px',
              borderRadius: '6px',
            }}>
              ⭐ {typeof rating === 'number' ? rating.toFixed(1) : rating}
            </span>
          )}
          {category && (
            <span style={{
              fontSize: '0.72rem',
              color: '#9C9189',
              fontWeight: 500,
            }}>
              {category}
            </span>
          )}
        </div>

        {/* Price + Add to Cart */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
        }}>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
              <span style={{
                fontSize: '1.15rem',
                fontWeight: 900,
                color: '#E8640C',
              }}>
                ₹{price}
              </span>
              {originalPrice && originalPrice > price && (
                <span style={{
                  fontSize: '0.78rem',
                  color: '#B0A99F',
                  textDecoration: 'line-through',
                }}>
                  ₹{originalPrice}
                </span>
              )}
              {discount > 0 && (
                <span style={{
                  background: 'linear-gradient(135deg, #059669, #047857)',
                  color: '#fff',
                  fontSize: '0.6rem',
                  fontWeight: 800,
                  padding: '2px 6px',
                  borderRadius: '6px',
                  textTransform: 'uppercase',
                }}>
                  {discount}% OFF
                </span>
              )}
            </div>
            {discount > 0 && (
              <span style={{ fontSize: '0.65rem', color: '#059669', fontWeight: 700 }}>
                💰 You save ₹{originalPrice - price}
              </span>
            )}
            {item.urgencyMessage && (
              <span style={{ fontSize: '0.6rem', color: '#DC2626', fontWeight: 700 }}>
                🔥 {item.urgencyMessage}
              </span>
            )}
          </div>

          {/* Add/Qty button */}
          {qtyInCart > 0 ? (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0',
              backgroundColor: '#E8640C',
              borderRadius: '10px',
              overflow: 'hidden',
            }}>
              <button
                onClick={(e) => handleQuantityChange(e, -1)}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  background: 'transparent',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >−</button>
              <span style={{
                padding: '6px 4px',
                color: 'white',
                fontWeight: 800,
                fontSize: '0.85rem',
                minWidth: '20px',
                textAlign: 'center',
              }}>{qtyInCart}</span>
              <button
                onClick={(e) => handleQuantityChange(e, 1)}
                style={{
                  padding: '6px 12px',
                  border: 'none',
                  background: 'transparent',
                  color: 'white',
                  fontWeight: 800,
                  fontSize: '0.9rem',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                }}
              >+</button>
            </div>
          ) : (
            <button
              className="food-card-add-btn"
              onClick={handleAddToCart}
              style={{
                backgroundColor: isAdding ? '#C4500A' : (discount > 0 ? '#059669' : '#E8640C'),
                color: 'white',
                transform: isAdding ? 'scale(0.95)' : 'scale(1)',
              }}
            >
              {isAdding ? '✓' : 'Order Now'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default FoodItemCard;
