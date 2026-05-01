import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import useAuth from '../../../hooks/useAuth';
import api from '../../../utils/api';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const CartPage = () => {
  const { cart, updateQuantity, removeItem, getSubtotal } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [promoCode, setPromoCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  const [itemStatuses, setItemStatuses] = useState({});
  const [validating, setValidating] = useState(true);

  // 100% Charge-Free Delivery Platform
  const deliveryFee = 0; 
  const subtotal = getSubtotal();
  
  // Calculate total Carbon Footprint
  const calculateCarbon = () => {
    return cart.items.reduce((acc, item) => acc + (15 * item.quantity), 0);
  };

  // Check item availability on load
  useEffect(() => {
    const checkAvailability = async () => {
      if (cart.items.length === 0) {
        setValidating(false);
        return;
      }
      try {
        const statuses = {};
        const now = new Date();
        for (const item of cart.items) {
          // CRITICAL FIX: Menu items are stored as subcollections under restaurants
          // Correct path: restaurants/{restaurantId}/menuItems/{itemId}
          let itemDoc;
          
          if (cart.restaurantId) {
            // Primary path — subcollection under restaurant (correct path)
            itemDoc = await getDoc(doc(db, 'restaurants', cart.restaurantId, 'menuItems', item.menuItemId));
          }
          
          // Fallback: try top-level collection if subcollection lookup failed
          if (!itemDoc?.exists()) {
            try {
              itemDoc = await getDoc(doc(db, 'menuItems', item.menuItemId));
            } catch (e) {
              // Ignore fallback errors
            }
          }
          
          if (itemDoc?.exists()) {
            const data = itemDoc.data();
            const scheduledDate = data.availableAfterTime ? new Date(data.availableAfterTime) : null;
            const isScheduledAvailable = scheduledDate && !isNaN(scheduledDate.getTime()) ? scheduledDate <= now : true;
            const isStatusAvailable = !data.availabilityStatus || data.availabilityStatus === 'Available' || data.availabilityStatus === 'Active';
            const isItemActive = data.isAvailable !== false && data.isActive !== false && data.isDeleted !== true;
            const isAvailable = isItemActive && isStatusAvailable && isScheduledAvailable;
            
            statuses[item.menuItemId] = {
              available: isAvailable,
              status: !isAvailable 
                ? (data.availabilityStatus || (data.isDeleted ? 'Removed from menu' : 'Currently Unavailable'))
                : 'Available'
            };
          } else {
            // Item not found in any collection — still allow checkout
            // (may be a Firestore permissions issue rather than truly unavailable)
            statuses[item.menuItemId] = { available: true, status: 'Available' };
          }
        }
        setItemStatuses(statuses);
      } catch (err) {
        console.error("Failed to check cart availability", err);
        // On error, don't block checkout — allow user to proceed
        const fallbackStatuses = {};
        cart.items.forEach(item => {
          fallbackStatuses[item.menuItemId] = { available: true, status: 'Available' };
        });
        setItemStatuses(fallbackStatuses);
      } finally {
        setValidating(false);
      }
    };
    checkAvailability();
  }, [cart.items, cart.restaurantId]);

  const hasUnavailableItems = Object.values(itemStatuses).some(s => !s.available);

  const handleApplyPromo = async () => {
    if (!promoCode) return;
    setPromoLoading(true);
    setPromoResult(null);

    try {
      const codeToApply = promoCode.trim().toUpperCase();
      
      // 1. Check Admin Promos
      const promosQ = query(collection(db, 'promos'), where('code', '==', codeToApply));
      let promosSnap = await getDocs(promosQ);
      
      // Fallback: Some versions might use 'promoCode'
      if (promosSnap.empty) {
        const promosFallbackQ = query(collection(db, 'promos'), where('promoCode', '==', codeToApply));
        promosSnap = await getDocs(promosFallbackQ);
      }

      let promoData = null;
      let promoId = null;
      let promoSource = null;

      if (!promosSnap.empty) {
        promoData = promosSnap.docs[0].data();
        promoId = promosSnap.docs[0].id;
        promoSource = 'admin';
      } else {
        // 2. Check Restaurant Offers
        const offersQ = query(collection(db, 'offers'), where('offerCode', '==', codeToApply));
        let offersSnap = await getDocs(offersQ);
        
        // Fallback: Support 'code' or 'promoCode' in offers too
        if (offersSnap.empty) {
          const offersFallback1Q = query(collection(db, 'offers'), where('code', '==', codeToApply));
          offersSnap = await getDocs(offersFallback1Q);
        }
        if (offersSnap.empty) {
          const offersFallback2Q = query(collection(db, 'offers'), where('promoCode', '==', codeToApply));
          offersSnap = await getDocs(offersFallback2Q);
        }

        if (!offersSnap.empty) {
          promoData = offersSnap.docs[0].data();
          promoId = offersSnap.docs[0].id;
          promoSource = 'restaurant';
        }
      }

      if (promoData) {
        const now = new Date();
        const validUntil = promoData.validTo ? new Date(promoData.validTo) : new Date('2099-12-31');
        const validFrom = promoData.validFrom ? new Date(promoData.validFrom) : new Date('2000-01-01');

        if (promoData.isActive === false || (promoSource === 'restaurant' && promoData.approvalStatus !== 'approved')) {
          setPromoResult({ success: false, message: 'This promo code is currently inactive.' });
          return;
        }

        if (now < validFrom) {
          setPromoResult({ success: false, message: 'This promo code is not active yet.' });
          return;
        }

        if (promoData.validTo && now > validUntil) {
          setPromoResult({ success: false, message: 'This promo code has expired.' });
          return;
        }

        const minOrder = promoData.minOrderValue || 0;
        if (subtotal < minOrder) {
          setPromoResult({ success: false, message: `Minimum order of ₹${minOrder} required for this promo.` });
          return;
        }

        if (promoData.maxUses && (promoData.usedCount || 0) >= promoData.maxUses) {
          setPromoResult({ success: false, message: 'This promo code has reached its usage limit.' });
          return;
        }

        if (promoSource === 'admin' && promoData.applicableTo === 'restaurant' && promoData.restaurantId !== cart.restaurantId) {
          setPromoResult({ success: false, message: 'This promo code is not valid for this restaurant.' });
          return;
        }

        if (promoSource === 'restaurant' && promoData.restaurantId !== cart.restaurantId) {
          setPromoResult({ success: false, message: 'This promo code is only valid for a specific restaurant.' });
          return;
        }

        let discountAmount = 0;
        const discountType = promoData.discountType || (promoData.offerType === 'Percentage' ? 'percent' : 'flat');
        const discountValue = promoData.discountValue || promoData.offerValue || 0;

        if (discountType === 'percent' || discountType === 'Percentage') {
          discountAmount = (subtotal * discountValue) / 100;
          const maxDiscount = promoData.maxDiscountLimit || promoData.maxDiscount;
          if (maxDiscount) {
            discountAmount = Math.min(discountAmount, maxDiscount);
          }
        } else {
          discountAmount = discountValue;
        }

        setPromoResult({ success: true, discount: Math.floor(discountAmount), message: 'Promo code applied successfully!', promoId, promoSource, code: codeToApply });
      } else {
        setPromoResult({ success: false, message: 'Invalid promo code. Please try another one.' });
      }
    } catch (err) {
      console.error(err);
      setPromoResult({ success: false, message: 'Error validating promo code' });
    } finally {
      setPromoLoading(false);
    }
  };

  const handleCheckout = () => {
    if (!isAuthenticated) {
      navigate('/login?redirect=/checkout');
    } else {
      navigate('/checkout', { state: { promo: promoResult?.success ? promoResult : null } });
    }
  };

  if (cart.items.length === 0) {
    return (
      <div style={{
        maxWidth: '600px',
        margin: '0 auto',
        padding: '80px 16px',
        textAlign: 'center',
      }}>
        <div style={{ fontSize: 72, marginBottom: 24 }}>🛒</div>
        <h2 style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: 8 }}>
          Your cart is empty
        </h2>
        <p style={{ color: 'var(--text-secondary)', marginBottom: 32, fontSize: '0.9375rem', lineHeight: 1.6 }}>
          Looks like you haven't added anything to your cart yet.
        </p>
        <Link to="/restaurants" style={{
          display: 'inline-block',
          padding: '14px 28px',
          backgroundColor: '#E8640C',
          color: '#fff',
          borderRadius: '12px',
          fontWeight: 600,
          textDecoration: 'none',
          fontSize: '0.9375rem',
          boxShadow: '0 4px 12px rgba(232,100,12,0.25)',
          transition: 'all 0.2s',
        }}>
          Browse Restaurants
        </Link>
      </div>
    );
  }

  const discount = promoResult?.success ? promoResult.discount : 0;
  const total = subtotal + deliveryFee - discount;
  const coinsEarned = Math.floor(total / 10);

  return (
    <div style={{
      maxWidth: '900px',
      margin: '0 auto',
      padding: '24px 16px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      <h1 style={{
        fontSize: '1.75rem',
        fontWeight: 800,
        color: 'var(--text-primary)',
        marginBottom: '24px',
      }}>Review Cart</h1>

      <div style={{
        display: 'grid',
        gridTemplateColumns: window.innerWidth < 768 ? '1fr' : '1fr 340px',
        gap: '20px',
        alignItems: 'start',
      }}>

        {/* LEFT: Cart items */}
        <div style={{
          backgroundColor: 'var(--bg-secondary)',
          borderRadius: '16px',
          border: '1px solid var(--border-color)',
          overflow: 'hidden',
        }}>
          {/* Restaurant header */}
          <div style={{
            padding: '14px 18px',
            borderBottom: '1px solid #F0EDE8',
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
          }}>
            <span style={{ fontSize: '1.25rem' }}>🍽️</span>
            <Link to={`/restaurants/${cart.restaurantId}`} style={{
              fontWeight: 700,
              fontSize: '0.9375rem',
              color: 'var(--text-primary)',
              textDecoration: 'none',
            }}>
              {cart.restaurantName || 'Restaurant'}
            </Link>
          </div>

          {/* Cart items */}
          {cart.items.map(item => (
            <div key={item.menuItemId} style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '14px 18px',
              borderBottom: '1px solid var(--border-light)',
              opacity: itemStatuses[item.menuItemId]?.available === false ? 0.6 : 1,
              backgroundColor: itemStatuses[item.menuItemId]?.available === false ? 'rgba(214, 40, 40, 0.05)' : 'transparent',
            }}>
              {/* Image */}
              <div style={{
                width: '48px',
                height: '48px',
                borderRadius: '10px',
                backgroundColor: '#F8F5F0',
                overflow: 'hidden',
                flexShrink: 0,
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
                  <span style={{ fontSize: '1.25rem' }}>🍱</span>
                )}
                {itemStatuses[item.menuItemId]?.available === false && (
                  <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(255,0,0,0.2)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.6rem', color: 'white', fontWeight: 800 }}>OUT</div>
                )}
              </div>

              {/* Info */}
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{
                    fontWeight: 600,
                    fontSize: '0.875rem',
                    color: itemStatuses[item.menuItemId]?.available === false ? '#DC2626' : 'var(--text-primary)',
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                  }}>
                    {item.name}
                    {itemStatuses[item.menuItemId]?.available === false && (
                      <span style={{ marginLeft: '8px', fontSize: '0.65rem', backgroundColor: '#FEE2E2', color: '#DC2626', padding: '2px 6px', borderRadius: '4px' }}>
                        {itemStatuses[item.menuItemId]?.status}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                    {item.originalPrice && item.originalPrice > item.price && (
                      <span style={{ textDecoration: 'line-through', color: 'var(--text-muted)' }}>₹{item.originalPrice}</span>
                    )}
                    <span style={{ fontWeight: 700, color: item.originalPrice > item.price ? '#059669' : 'var(--text-secondary)' }}>₹{item.price} each</span>
                  </div>
                </div>

              {/* Quantity controls */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <button
                  onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    border: '1.5px solid var(--border-color)',
                    backgroundColor: 'var(--bg-secondary)',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'var(--text-secondary)',
                    fontFamily: 'inherit',
                  }}>−</button>
                <span style={{
                  fontWeight: 700,
                  fontSize: '0.9375rem',
                  color: 'var(--text-primary)',
                  minWidth: '20px',
                  textAlign: 'center',
                }}>{item.quantity}</span>
                <button
                  onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)}
                  style={{
                    width: '28px',
                    height: '28px',
                    borderRadius: '8px',
                    border: 'none',
                    backgroundColor: '#E8640C',
                    color: 'white',
                    cursor: 'pointer',
                    fontSize: '1rem',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontFamily: 'inherit',
                  }}>+</button>
              </div>

              {/* Price */}
              <div style={{
                fontWeight: 700,
                fontSize: '0.9375rem',
                color: itemStatuses[item.menuItemId]?.available === false ? 'var(--text-muted)' : 'var(--text-primary)',
                minWidth: '52px',
                textAlign: 'right',
                textDecoration: itemStatuses[item.menuItemId]?.available === false ? 'line-through' : 'none',
              }}>₹{item.price * item.quantity}</div>

              {/* Remove */}
              <button
                onClick={() => removeItem(item.menuItemId)}
                style={{
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: '#9C9189',
                  fontSize: '1rem',
                  padding: '4px',
                  transition: 'color 0.15s',
                }}
                title="Remove item"
              >🗑️</button>
            </div>
          ))}

          {/* Add more */}
          <div style={{ padding: '14px 18px' }}>
            <Link to={`/restaurants/${cart.restaurantId}`} style={{
              fontSize: '0.875rem',
              fontWeight: 600,
              color: '#E8640C',
              textDecoration: 'none',
            }}>+ Add more items</Link>
          </div>
        </div>

        {/* RIGHT: Order summary */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          padding: '20px',
          border: '1px solid #EDE8E0',
          position: window.innerWidth < 768 ? 'static' : 'sticky',
          top: '100px',
        }}>
          <h3 style={{
            fontSize: '1rem',
            fontWeight: 700,
            color: 'var(--text-primary)',
            marginBottom: '16px',
          }}>Order Summary</h3>

          {/* Promo code */}
          <div style={{ display: 'flex', gap: '8px', marginBottom: '16px' }}>
            <input
              type="text"
              placeholder="Promo code"
              value={promoCode}
              onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
              style={{
                flex: 1,
                padding: '10px 12px',
                backgroundColor: 'var(--bg-primary)',
                border: '1.5px solid var(--border-color)',
                borderRadius: '10px',
                fontSize: '0.875rem',
                outline: 'none',
                fontFamily: 'inherit',
                textTransform: 'uppercase',
                boxSizing: 'border-box',
                color: 'var(--text-primary)',
              }}
            />
            <button
              onClick={handleApplyPromo}
              disabled={!promoCode || promoLoading}
              style={{
                padding: '10px 16px',
                backgroundColor: '#E8640C',
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: !promoCode || promoLoading ? 'not-allowed' : 'pointer',
                fontSize: '0.875rem',
                fontWeight: 600,
                fontFamily: 'inherit',
                opacity: !promoCode || promoLoading ? 0.5 : 1,
              }}
            >{promoLoading ? '...' : 'Apply'}</button>
          </div>
          {promoResult && !promoResult.success && (
            <p style={{ color: '#D62828', fontSize: '0.75rem', marginBottom: '12px' }}>{promoResult.message}</p>
          )}

          {/* Totals */}
          <div style={{ marginBottom: '12px' }}>
            {(() => {
              const totalOriginal = cart.items.reduce((acc, i) => acc + ((i.originalPrice || i.price) * i.quantity), 0);
              const totalSavings = totalOriginal - subtotal + discount;
              return (
                <>
                  {totalOriginal > subtotal && (
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', marginBottom: '8px',
                      fontSize: '0.875rem', color: '#9C9189',
                    }}>
                      <span>Original Total</span>
                      <span style={{ textDecoration: 'line-through' }}>₹{totalOriginal}</span>
                    </div>
                  )}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', marginBottom: '8px',
                    fontSize: '0.875rem', color: '#5C5249',
                  }}>
                    <span>Item Total</span>
                    <span>₹{subtotal}</span>
                  </div>
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', marginBottom: '8px',
                    fontSize: '0.875rem',
                  }}>
                    <span style={{ color: '#5C5249' }}>Delivery Fee</span>
                    <span style={{ color: '#2D6A4F', fontWeight: 600 }}>FREE</span>
                  </div>
                  {promoResult?.success && (
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', marginBottom: '8px',
                      fontSize: '0.875rem', color: '#2D6A4F', fontWeight: 600,
                    }}>
                      <span>Promo Discount</span>
                      <span>-₹{promoResult.discount}</span>
                    </div>
                  )}
                  {totalSavings > 0 && (
                    <div style={{
                      display: 'flex', justifyContent: 'space-between', marginBottom: '8px',
                      fontSize: '0.8rem', color: '#059669', fontWeight: 700,
                      backgroundColor: '#ECFDF5', padding: '6px 10px', borderRadius: '8px',
                    }}>
                      <span>🎉 You Save</span>
                      <span>₹{totalSavings}</span>
                    </div>
                  )}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', paddingTop: '10px',
                    borderTop: '1.5px solid var(--border-color)',
                    fontSize: '1rem', fontWeight: 700, color: 'var(--text-primary)',
                  }}>
                    <span>To Pay</span>
                    <span style={{ color: 'var(--color-brand-primary)', fontSize: '1.1rem' }}>₹{total}</span>
                  </div>
                </>
              );
            })()}
          </div>

          {/* CO2 + coins info */}
          <div style={{
            backgroundColor: 'var(--bg-primary)',
            borderRadius: '10px',
            padding: '10px 12px',
            marginBottom: '14px',
            fontSize: '0.75rem',
            color: 'var(--text-secondary)',
          }}>
            <div style={{ display: 'flex', gap: '6px', marginBottom: '4px', alignItems: 'center' }}>
              🌿 Estimated {calculateCarbon()}g CO₂ for this order
            </div>
            {isAuthenticated && (
              <div style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                🪙 You'll earn {coinsEarned} loyalty coins
              </div>
            )}
          </div>

          <button
            onClick={handleCheckout}
            disabled={hasUnavailableItems || validating}
            style={{
              width: '100%',
              padding: '14px',
              backgroundColor: hasUnavailableItems ? '#9CA3AF' : '#E8640C',
              color: 'white',
              border: 'none',
              borderRadius: '12px',
              cursor: hasUnavailableItems || validating ? 'not-allowed' : 'pointer',
              fontSize: '0.9375rem',
              fontWeight: 700,
              fontFamily: 'inherit',
              transition: 'background 0.2s',
              boxShadow: hasUnavailableItems ? 'none' : '0 4px 12px rgba(232,100,12,0.2)',
            }}
          >
            {validating ? 'Checking availability...' : 
             hasUnavailableItems ? 'Remove unavailable items to proceed' : 
             isAuthenticated ? 'Proceed to Checkout →' : 'Login to Checkout'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartPage;
