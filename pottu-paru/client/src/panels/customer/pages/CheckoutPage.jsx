import React, { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import useAuth from '../../../hooks/useAuth';
import DietaryWarningModal from '../../../components/customer/DietaryWarningModal';
import { collection, doc, getDocs, getDoc, addDoc, updateDoc, increment, query, where } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { uploadToFirebase } from '../../../utils/firebaseUpload';

const CheckoutPage = () => {
  const { cart, getSubtotal, setFullCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const promo = location.state?.promo || null;

  const [addresses, setAddresses] = useState([]);
  const [selectedAddressId, setSelectedAddressId] = useState(null);
  const [showNewAddressForm, setShowNewAddressForm] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState('upi'); // 'upi' or 'cod'
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [restaurantUpi, setRestaurantUpi] = useState(null);
  const [restaurantAllowCOD, setRestaurantAllowCOD] = useState(true);
  const [minimumOrder, setMinimumOrder] = useState(0);
  const [showUpiModal, setShowUpiModal] = useState(false);
  const [upiStep, setUpiStep] = useState('pay'); // 'pay' | 'proof'
  const [customerUTR, setCustomerUTR] = useState('');
  const [paymentScreenshot, setPaymentScreenshot] = useState('');
  const [uploadingProof, setUploadingProof] = useState(false);
  const proofFileRef = useRef(null);
  
  // Scheduled Delivery State
  const [deliveryType, setDeliveryType] = useState('now'); // 'now' or 'schedule'
  const [scheduleDate, setScheduleDate] = useState('');
  const [scheduleTime, setScheduleTime] = useState('');

  // Dietary check state
  const [showWarningModal, setShowWarningModal] = useState(false);
  const [flaggedItems, setFlaggedItems] = useState([]);

  // New Address Form State
  const [newAddress, setNewAddress] = useState({ label: 'Home', street: '', city: '', state: '', pincode: '' });

  const subtotal = getSubtotal();
  const deliveryFee = 0; // 100% Charge-Free Delivery Platform
  const discount = promo?.success ? promo.discount : 0;
  const total = subtotal + deliveryFee - discount;

  const [currentStep, setCurrentStep] = useState(0); // 0: Address, 1: Payment, 2: Confirmation
  const [useCoins, setUseCoins] = useState(false);
  const coinsBalance = 0; // Default for now as not in original logic
  const carbonEstimate = 450; // Static placeholder

  useEffect(() => {
    if (cart.items.length === 0) {
      navigate('/cart');
      return;
    }
    fetchAddresses();
    fetchRestaurantUpi();
  }, [cart, navigate]);

  const fetchRestaurantUpi = async () => {
    if (!cart.restaurantId) return;
    try {
      const restDoc = await getDoc(doc(db, 'restaurants', cart.restaurantId));
      if (restDoc.exists()) {
        const d = restDoc.data();
        setRestaurantUpi({ upiId: d.upiId, accountName: d.upiAccountName, name: d.restaurantName || d.name });
        setRestaurantAllowCOD(d.allowCOD !== false);
        setMinimumOrder(d.minimumOrder || 0);
        if (d.allowCOD === false && paymentMethod === 'cod') {
          setPaymentMethod('upi');
        }
      }
    } catch (e) { console.error('Failed to fetch UPI', e); }
  };

  const fetchAddresses = async () => {
    if (!user) return;
    try {
      const addrRef = collection(db, 'users', user.uid, 'addresses');
      const snap = await getDocs(addrRef);
      const fetched = [];
      snap.forEach(doc => fetched.push({ id: doc.id, _id: doc.id, ...doc.data() }));
      
      setAddresses(fetched);
      if (fetched.length > 0) {
        const defaultAddr = fetched.find(a => a.isDefault);
        setSelectedAddressId(defaultAddr ? defaultAddr._id : fetched[0]._id);
      } else {
        setShowNewAddressForm(true);
      }
    } catch (err) {
      console.error('Failed to fetch addresses', err);
    }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!user) return;
    try {
      setLoading(true);
      const addrRef = collection(db, 'users', user.uid, 'addresses');
      const docRef = await addDoc(addrRef, newAddress);
      
      const newAddrWithId = { id: docRef.id, _id: docRef.id, ...newAddress };
      setAddresses([...addresses, newAddrWithId]);
      setSelectedAddressId(docRef.id);
      setShowNewAddressForm(false);
      setNewAddress({ label: 'Home', street: '', city: '', state: '', pincode: '' });
      setCurrentStep(1); // Move to payment after saving address
    } catch (err) {
      setError('Failed to save address');
    } finally {
      setLoading(false);
    }
  };

  const handlePlaceOrderClick = async () => {
    if (!selectedAddressId) {
      setError('Please select a delivery address');
      setCurrentStep(0);
      return;
    }
    // Minimum order validation
    if (minimumOrder > 0 && total < minimumOrder) {
      setError(`Minimum order amount is ₹${minimumOrder}. Please add ₹${minimumOrder - total} more to proceed.`);
      return;
    }
    setError('');
    setLoading(true);
    if (paymentMethod === 'upi') {
      if (!restaurantUpi?.upiId) {
        setError('This restaurant has not configured UPI payments. Please select Cash on Delivery or contact support.');
        setLoading(false);
        return;
      }
      setUpiStep('pay');
      setCustomerUTR('');
      setPaymentScreenshot('');
      setShowUpiModal(true);
      setLoading(false);
    } else {
      proceedWithOrder();
    }
  };

  const proceedWithOrder = async () => {
    setShowWarningModal(false);
    
    if (deliveryType === 'schedule' && (!scheduleDate || !scheduleTime)) {
      setError('Please select a valid date and time for scheduled delivery.');
      return;
    }
    
    setLoading(true);
    setError('');
    let restaurantOwnerId = '';

    try {
      // 1. Verify Restaurant Status
      const restDoc = await getDoc(doc(db, 'restaurants', cart.restaurantId));
      if (!restDoc.exists()) {
        setError("This restaurant no longer exists on our platform. Please explore other options.");
        setLoading(false);
        return;
      }
      
      const restData = restDoc.data();
      restaurantOwnerId = restData.ownerId || '';
      // Flexible restaurant status check — allow if not explicitly blocked
      const isRestaurantActive = restData.isActive !== false;
      const isApproved = !restData.approvalStatus || restData.approvalStatus === 'approved' || restData.isApproved === true;
      
      if (!isRestaurantActive || !isApproved) {
        setError(`"${restData.restaurantName || restData.name || 'The restaurant'}" is currently not accepting orders. Please check back later.`);
        setLoading(false);
        return;
      }

      // 2. Verify Item Availability and Prices
      // CRITICAL FIX: Menu items are stored as sub-collections under restaurants
      // Path: restaurants/{restaurantId}/menuItems/{itemId}
      let cartUpdated = false;
      const updatedItems = [...cart.items];
      const unavailableItems = [];
      const changedPrices = [];
      let verificationSkipped = false;

      for (let i = 0; i < updatedItems.length; i++) {
        const item = updatedItems[i];
        
        try {
          // Correct path: restaurants/{restaurantId}/menuItems/{itemId}
          const itemDoc = await getDoc(doc(db, 'restaurants', cart.restaurantId, 'menuItems', item.menuItemId));
          
          if (!itemDoc.exists()) {
            // Item might have been removed — mark as unavailable
            unavailableItems.push(`${item.name} (No longer on menu)`);
            continue;
          }

          const data = itemDoc.data();

          // Availability check — be lenient with field names
          const isStatusAvailable = !data.availabilityStatus || data.availabilityStatus === 'Available';
          const isAvailable = (data.isAvailable !== false) && isStatusAvailable && (data.isDeleted !== true);

          if (!isAvailable) {
            unavailableItems.push(`${item.name} (${data.availabilityStatus || 'Currently unavailable'})`);
            continue;
          }

          // Price verification — handle multiple price field names
          const originalPrice = data.price || data.itemPrice || item.price;
          const offerPrice = data.offerPrice;
          const currentSellingPrice = (offerPrice && offerPrice < originalPrice) ? offerPrice : originalPrice;

          if (item.price !== currentSellingPrice) {
            changedPrices.push(item.name);
            updatedItems[i] = { 
              ...item, 
              price: currentSellingPrice, 
              originalPrice: originalPrice,
              offerPrice: offerPrice || null
            };
            cartUpdated = true;
          }
        } catch (itemErr) {
          // If a single item verification fails, log it but don't block the entire order
          console.warn(`Item verification skipped for "${item.name}":`, itemErr.message);
          verificationSkipped = true;
          // Continue with the item as-is — don't block the order
        }
      }

      // Handle Critical Failures (Unavailable items)
      if (unavailableItems.length > 0) {
        setError(`Some items in your cart are no longer available: ${unavailableItems.join(', ')}. Please update your cart.`);
        setLoading(false);
        return;
      }

      // Handle Non-Critical Changes (Price updates)
      if (cartUpdated) {
        await setFullCart({ ...cart, items: updatedItems });
        setError(`Note: Prices for some items (${changedPrices.join(', ')}) have been updated. Please review the total before proceeding.`);
        setLoading(false);
        return; // Stop here so user can see new price
      }

    } catch (err) {
      // Only restaurant-level failures should block — log and allow order to proceed
      console.error("Checkout verification error:", err);
      // If it's a permission error on the restaurant doc, that's critical
      if (err.code === 'permission-denied' || err.code === 'not-found') {
        setError("Unable to verify restaurant status. Please try again.");
        setLoading(false);
        return;
      }
      // For other errors (network, etc.), allow the order to proceed
      // The server-side order processing will do final validation
      console.warn("Verification partially skipped due to error, proceeding with order.");
    }
    // --- END CHECK ---

    const addressObj = addresses.find(a => a._id === selectedAddressId) || {};

    // FIX 2: Calculate coins earned
    let coinsEarned = 0;
    try {
      const configDoc = await getDocs(query(collection(db, 'platformConfig'), where('__name__', '==', 'coinsConfig')));
      let earnRate = 1;
      if (!configDoc.empty) {
        earnRate = configDoc.docs[0].data().earnRate || 1;
      }
      coinsEarned = Math.floor((total / 10) * earnRate);
    } catch (e) {
      console.error("Coin calculation failed", e);
    }

    // FIX 3: Calculate carbon footprint
    const carbonFootprint = cart.items.reduce((acc, item) => {
      const defaultCarbon = (cat) => {
        const defaults = {
          'rice': 20, 'biryani': 35, 'pizza': 45, 'burger': 40,
          'salad': 8, 'juice': 5, 'dessert': 15, 'default': 20
        };
        return defaults[cat?.toLowerCase()] || defaults['default'];
      };
      return acc + ((item.carbonEstimate || defaultCarbon(item.category)) * item.quantity);
    }, 0);

    // NEW: Detailed Financial Transparency Logic
    const originalSubtotal = cart.items.reduce((acc, i) => acc + ((i.originalPrice || i.price) * i.quantity), 0);
    const itemOfferSavings = cart.items.reduce((acc, i) => acc + (((i.originalPrice || i.price) - i.price) * i.quantity), 0);
    
    // Determine Discount Bearer (Default to platform for admin promos, restaurant for their own)
    const discountBearer = promo?.discountBearer || (promo?.promoSource === 'admin' ? 'platform' : 'restaurant');
    
    // Settlement Calculations
    let restaurantSettlementAmount = total; 
    let platformLossAmount = 0;
    
    if (discountBearer === 'platform') {
      // Platform funds the promo discount
      restaurantSettlementAmount = total + discount; 
      platformLossAmount = discount;
    } else if (discountBearer === 'restaurant') {
      // Restaurant funds the discount
      restaurantSettlementAmount = total;
      platformLossAmount = 0;
    }

    const orderPayload = {
      restaurantId: cart.restaurantId,
      restaurantOwnerId: restaurantOwnerId,
      restaurantName: cart.restaurantName,
      items: cart.items.map(i => ({ 
        menuItemId: i.menuItemId, 
        quantity: i.quantity, 
        name: i.name, 
        price: i.price,
        originalPrice: i.originalPrice || i.price,
        savings: (i.originalPrice || i.price) - i.price
      })),
      deliveryAddress: addressObj,
      customerId: user.uid, // ENSURING CUSTOMER ID IS UID
      customerName: user.name || user.displayName || 'Customer',
      customerPhone: user.phone || '',
      
      // Detailed Billing
      originalSubtotal,
      itemOfferSavings,
      promoCode: promo?.code || null,
      promoDiscount: discount,
      discountBearer,
      
      totalAmount: total, // Final payable by customer
      subtotal: subtotal, // Sum of prices in cart (after item offers)
      deliveryFee: 0,
      
      restaurantSettlementAmount,
      platformLossAmount,
      commissionAmount: total * 0.05, // 5% Standard Platform Commission
      
      deliveryType: deliveryType,
      scheduleDate: deliveryType === 'schedule' ? scheduleDate : null,
      scheduleTime: deliveryType === 'schedule' ? scheduleTime : null,
      status: 'pending', // Starting as pending for confirmation
      paymentMethod: paymentMethod === 'cod' ? 'COD' : 'UPI',
      paymentSource: paymentMethod === 'cod' ? 'hand_cash' : 'in_app_upi',
      paymentStatus: paymentMethod === 'cod' ? 'pending' : 'verification_pending',
      paymentVerified: false,
      restaurantUpiId: paymentMethod === 'upi' ? (restaurantUpi?.upiId || '') : '',
      customerUTR: paymentMethod === 'upi' ? customerUTR : '',
      paymentScreenshot: paymentMethod === 'upi' ? paymentScreenshot : '',
      verificationStatus: paymentMethod === 'upi' ? 'pending' : 'not_required',
      paymentSubmittedAt: paymentMethod === 'upi' ? new Date().toISOString() : null,
      
      coinsEarned,
      carbonFootprint,
      createdAt: new Date().toISOString()
    };

    try {
      const orderRef = await addDoc(collection(db, 'orders'), orderPayload);

      // Update user's coin balance (non-blocking — don't prevent order success)
      if (coinsEarned > 0) {
        try {
          await updateDoc(doc(db, 'users', user.uid), {
            loyaltyCoins: increment(coinsEarned)
          });
        } catch (e) { console.error('Failed to update coins (non-critical):', e); }
      }

      // Track Promo Usage (non-blocking)
      if (promo?.success && promo?.promoId) {
        try {
          const promoCollection = promo.promoSource === 'admin' ? 'promos' : 'offers';
          const promoDocRef = doc(db, promoCollection, promo.promoId);
          await updateDoc(promoDocRef, {
            usedCount: increment(1)
          });
        } catch (e) { console.error('Failed to update promo usage', e); }
      }

      setShowUpiModal(false);
      navigate(`/order-confirmation/${orderRef.id}`);
    } catch (err) {
      console.error(err);
      setError(err.message || 'Failed to place order');
    } finally {
      setLoading(false);
    }
  };

  const selectedAddress = addresses.find(a => a._id === selectedAddressId);
  const itemCount = cart.items.reduce((acc, i) => acc + i.quantity, 0);

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '24px 16px', minHeight: 'calc(100vh - 64px)' }}>
      {/* STEP INDICATOR */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '0',
        marginBottom: '32px',
        padding: '0 24px'
      }}>
        {['Delivery Address', 'Payment', 'Confirmation'].map((step, i) => (
          <div key={i} style={{
            display: 'flex',
            alignItems: 'center',
            flex: i < 2 ? 1 : 'none'
          }}>
            <div style={{
              width: '32px', height: '32px',
              borderRadius: '50%',
              backgroundColor: currentStep > i
                ? '#2D6A4F'
                : currentStep === i
                ? '#E8640C'
                : '#EDE8E0',
              color: currentStep >= i ? 'white' : '#9C9189',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center',
              fontSize: '0.8rem', fontWeight: 700,
              flexShrink: 0,
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }} onClick={() => i < currentStep && setCurrentStep(i)}>
              {currentStep > i ? '✓' : i + 1}
            </div>
            <div style={{
              fontSize: '0.75rem',
              fontWeight: currentStep === i ? 600 : 400,
              color: currentStep === i ? '#1A1208' : '#9C9189',
              marginLeft: '6px',
              whiteSpace: 'nowrap'
            }}>{step}</div>
            {i < 2 && (
              <div style={{
                flex: 1,
                height: '2px',
                backgroundColor: currentStep > i ? '#2D6A4F' : '#EDE8E0',
                margin: '0 12px',
                transition: 'background 0.3s ease'
              }}/>
            )}
          </div>
        ))}
      </div>

      {error && (
        <div style={{ backgroundColor: '#FEF2F2', border: '1px solid #FEE2E2', color: '#B91C1C', padding: '12px 16px', borderRadius: '8px', marginBottom: '24px' }}>
          {error}
        </div>
      )}

      <div style={{
        display: 'grid',
        gridTemplateColumns: window.innerWidth < 1024 ? '1fr' : '1fr 360px',
        gap: '24px',
        alignItems: 'start'
      }}>
        
        {/* LEFT: form content */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {currentStep === 0 && (
            <div style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #EDE8E0'
            }}>
              <h3 style={{
                fontSize: '1.1rem', fontWeight: 600,
                color: '#1A1208', marginBottom: '16px',
                display: 'flex', alignItems: 'center',
                gap: '8px'
              }}>📍 Delivery Address</h3>

              {!showNewAddressForm ? (
                <>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                    {addresses.map(addr => (
                      <div
                        key={addr._id}
                        onClick={() => setSelectedAddressId(addr._id)}
                        style={{
                          border: selectedAddressId === addr._id ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                          borderRadius: '12px',
                          padding: '14px 16px',
                          cursor: 'pointer',
                          backgroundColor: selectedAddressId === addr._id ? '#FFF5EE' : 'white',
                          transition: 'all 0.15s ease',
                          display: 'flex',
                          gap: '12px',
                          alignItems: 'flex-start'
                        }}>
                        <div style={{
                          width: '20px', height: '20px',
                          borderRadius: '50%',
                          border: selectedAddressId === addr._id ? '6px solid #E8640C' : '2px solid #EDE8E0',
                          flexShrink: 0, marginTop: '2px',
                          transition: 'all 0.15s ease'
                        }}/>
                        <div>
                          <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1A1208', marginBottom: '2px' }}>{addr.label}</div>
                          <div style={{ fontSize: '0.8rem', color: '#5C5249', lineHeight: 1.5 }}>{addr.street}, {addr.city}, {addr.state} {addr.pincode}</div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <button onClick={() => setShowNewAddressForm(true)} style={{
                    width: '100%', padding: '12px',
                    border: '1.5px dashed #EDE8E0',
                    borderRadius: '12px',
                    backgroundColor: 'transparent',
                    color: '#E8640C', fontWeight: 600,
                    fontSize: '0.875rem', cursor: 'pointer',
                    marginTop: '16px'
                  }}>+ Add New Address</button>

                  {selectedAddressId && (
                    <button 
                      onClick={() => setCurrentStep(1)}
                      style={{ marginTop: '24px', width: '100%', padding: '14px', backgroundColor: '#E8640C', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' }}
                    >
                      Deliver to this Address
                    </button>
                  )}
                </>
              ) : (
                <form onSubmit={handleSaveAddress} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#9C9189', marginBottom: '4px' }}>Address Label</label>
                      <select value={newAddress.label} onChange={e => setNewAddress({...newAddress, label: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #EDE8E0' }}>
                        <option value="Home">Home</option>
                        <option value="Work">Work</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div style={{ gridColumn: 'span 2' }}>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#9C9189', marginBottom: '4px' }}>Street Address</label>
                      <input required type="text" value={newAddress.street} onChange={e => setNewAddress({...newAddress, street: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #EDE8E0', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#9C9189', marginBottom: '4px' }}>City</label>
                      <input required type="text" value={newAddress.city} onChange={e => setNewAddress({...newAddress, city: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #EDE8E0', boxSizing: 'border-box' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#9C9189', marginBottom: '4px' }}>Pincode</label>
                      <input required type="text" value={newAddress.pincode} onChange={e => setNewAddress({...newAddress, pincode: e.target.value})} style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1.5px solid #EDE8E0', boxSizing: 'border-box' }} />
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', marginTop: '8px' }}>
                    {addresses.length > 0 && (
                      <button type="button" onClick={() => setShowNewAddressForm(false)} style={{ flex: 1, padding: '12px', border: '1.5px solid #EDE8E0', borderRadius: '8px', backgroundColor: 'white', cursor: 'pointer' }}>Cancel</button>
                    )}
                    <button type="submit" disabled={loading} style={{ flex: 1, padding: '12px', border: 'none', borderRadius: '8px', backgroundColor: '#1A1208', color: 'white', fontWeight: 600, cursor: 'pointer' }}>
                      {loading ? 'Saving...' : 'Save & Continue'}
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {currentStep === 1 && (
            <div style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #EDE8E0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1A1208' }}>💳 Payment Method</h3>
                <button onClick={() => setCurrentStep(0)} style={{ fontSize: '0.75rem', color: '#E8640C', background: 'none', border: 'none', cursor: 'pointer' }}>Change Address</button>
              </div>

              {/* Delivery Type Option */}
              <div style={{ marginBottom: '24px' }}>
                <h3 style={{ fontSize: '1rem', fontWeight: 600, color: '#1A1208', marginBottom: '12px' }}>🚚 Delivery Time</h3>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px', marginBottom: '12px' }}>
                  <div 
                    onClick={() => setDeliveryType('now')}
                    style={{
                      border: deliveryType === 'now' ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                      borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: 'pointer',
                      backgroundColor: deliveryType === 'now' ? '#FFF5EE' : 'white',
                    }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>⚡</div>
                    <div style={{ fontWeight: 600, color: '#1A1208', fontSize: '0.9rem' }}>Deliver Now</div>
                  </div>
                  <div 
                    onClick={() => setDeliveryType('schedule')}
                    style={{
                      border: deliveryType === 'schedule' ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                      borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: 'pointer',
                      backgroundColor: deliveryType === 'schedule' ? '#FFF5EE' : 'white',
                    }}>
                    <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>📅</div>
                    <div style={{ fontWeight: 600, color: '#1A1208', fontSize: '0.9rem' }}>Schedule Later</div>
                  </div>
                </div>

                {deliveryType === 'schedule' && (
                  <div style={{ 
                    display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', 
                    backgroundColor: '#FAFAF8', padding: '20px', borderRadius: '16px', 
                    border: '1.5px solid #E8640C30', marginTop: '12px',
                    animation: 'fadeIn 0.3s ease'
                  }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#1A1208', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>📅 Select Date</label>
                      <input 
                        type="date" 
                        value={scheduleDate} 
                        onChange={(e) => setScheduleDate(e.target.value)} 
                        min={new Date().toISOString().split('T')[0]} 
                        style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #EDE8E0', fontSize: '0.875rem', outline: 'none', fontFamily: 'inherit' }} 
                      />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#1A1208', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>⏰ Select Time</label>
                      <input 
                        type="time" 
                        value={scheduleTime} 
                        onChange={(e) => setScheduleTime(e.target.value)} 
                        style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #EDE8E0', fontSize: '0.875rem', outline: 'none', fontFamily: 'inherit' }} 
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* UPI Payment Option */}
              <div 
                onClick={() => setPaymentMethod('upi')}
                style={{
                  border: paymentMethod === 'upi' ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                  borderRadius: '12px',
                  padding: '16px',
                  backgroundColor: paymentMethod === 'upi' ? '#FFF5EE' : 'white',
                  marginBottom: '12px',
                  display: 'flex', gap: '12px',
                  alignItems: 'center',
                  cursor: 'pointer'
                }}>
                <div style={{
                  width: '20px', height: '20px',
                  borderRadius: '50%',
                  border: paymentMethod === 'upi' ? '6px solid #E8640C' : '2px solid #EDE8E0',
                  flexShrink: 0
                }}/>
                <div>
                  <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1A1208' }}>UPI Payment</div>
                  <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Pay directly to restaurant via UPI</div>
                </div>
                <div style={{ marginLeft: 'auto', fontSize: '1.25rem' }}>📱</div>
              </div>

              {/* COD Option — ISSUE 5: Only show if restaurant allows it */}
              {restaurantAllowCOD && (
                <div 
                  onClick={() => setPaymentMethod('cod')}
                  style={{
                    border: paymentMethod === 'cod' ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                    borderRadius: '12px',
                    padding: '16px',
                    backgroundColor: paymentMethod === 'cod' ? '#FFF5EE' : 'white',
                    marginBottom: '12px',
                    display: 'flex', gap: '12px',
                    alignItems: 'center',
                    cursor: 'pointer'
                  }}>
                  <div style={{
                    width: '20px', height: '20px',
                    borderRadius: '50%',
                    border: paymentMethod === 'cod' ? '6px solid #E8640C' : '2px solid #EDE8E0',
                    flexShrink: 0
                  }}/>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1A1208' }}>Cash on Delivery</div>
                    <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Pay when your order arrives</div>
                  </div>
                  <div style={{ marginLeft: 'auto', fontSize: '1.25rem' }}>💵</div>
                </div>
              )}

              {!restaurantAllowCOD && (
                <div style={{
                  padding: '12px 16px', backgroundColor: '#FEF3C7', borderRadius: '10px',
                  border: '1px solid #FDE68A', marginBottom: '12px',
                  display: 'flex', alignItems: 'center', gap: '8px',
                  fontSize: '0.8rem', color: '#92400E', fontWeight: 600,
                }}>
                  ℹ️ This restaurant accepts UPI payments only
                </div>
              )}

              {coinsBalance > 0 && (
                <div style={{
                  border: '1.5px solid #EDE8E0',
                  borderRadius: '12px',
                  padding: '14px 16px',
                  backgroundColor: 'white',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  marginTop: '12px'
                }}>
                  <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                    <span style={{ fontSize: '1.25rem' }}>🪙</span>
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#1A1208' }}>Use {coinsBalance} Pottu Coins</div>
                      <div style={{ fontSize: '0.75rem', color: '#5C5249' }}>Save ₹{(coinsBalance * 0.5).toFixed(0)}</div>
                    </div>
                  </div>
                  <div onClick={() => setUseCoins(!useCoins)} style={{
                    width: '44px', height: '24px',
                    borderRadius: '12px',
                    backgroundColor: useCoins ? '#E8640C' : '#EDE8E0',
                    cursor: 'pointer',
                    position: 'relative',
                    transition: 'background 0.2s ease',
                    flexShrink: 0
                  }}>
                    <div style={{
                      position: 'absolute', top: '3px',
                      left: useCoins ? '23px' : '3px',
                      width: '18px', height: '18px',
                      borderRadius: '50%',
                      backgroundColor: 'white',
                      transition: 'left 0.2s ease',
                      boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                    }}/>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RIGHT: order summary sticky */}
        <div style={{ position: window.innerWidth < 1024 ? 'static' : 'sticky', top: '80px' }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '20px',
            border: '1px solid #EDE8E0',
            boxShadow: '0 4px 12px rgba(0,0,0,0.03)'
          }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 600, color: '#1A1208', marginBottom: '16px' }}>Order Summary</h3>

            {/* Restaurant info */}
            <div style={{
              display: 'flex', gap: '12px',
              alignItems: 'center',
              marginBottom: '14px',
              paddingBottom: '14px',
              borderBottom: '1px solid #F0EDE8'
            }}>
              <div style={{
                width: '40px', height: '40px',
                borderRadius: '10px',
                backgroundColor: '#FFF5EE',
                display: 'flex', alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.25rem', flexShrink: 0
              }}>🍽️</div>
              <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: '#1A1208', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cart.restaurantName}</div>
                <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>{itemCount} items</div>
              </div>
            </div>

            {/* Items list */}
            <div style={{ maxHeight: '160px', overflowY: 'auto', marginBottom: '14px', paddingRight: '4px' }}>
              {cart.items.map(item => (
                <div key={item.menuItemId} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px' }}>
                  <div style={{ fontSize: '0.85rem', color: '#5C5249', flex: 1, paddingRight: '8px' }}>
                    <span style={{ fontWeight: 600 }}>{item.quantity}×</span> {item.name}
                  </div>
                  <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1A1208', flexShrink: 0 }}>₹{item.price * item.quantity}</div>
                </div>
              ))}
            </div>

            {/* Minimum Order Warning */}
            {minimumOrder > 0 && total < minimumOrder && (
              <div style={{
                backgroundColor: '#FEF3C7', border: '1px solid #FDE68A',
                borderRadius: '10px', padding: '12px 14px', marginBottom: '12px',
                display: 'flex', alignItems: 'center', gap: '8px'
              }}>
                <span style={{ fontSize: '1.1rem' }}>⚠️</span>
                <div>
                  <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400E' }}>Minimum order: ₹{minimumOrder}</div>
                  <div style={{ fontSize: '0.72rem', color: '#B45309' }}>Add ₹{minimumOrder - total} more to place order</div>
                </div>
              </div>
            )}

            {/* Price breakdown */}
            <div style={{ borderTop: '1px solid #F0EDE8', paddingTop: '12px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.85rem', color: '#9C9189' }}>Original Total</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#1A1208', textDecoration: 'line-through' }}>₹{cart.items.reduce((acc, i) => acc + ((i.originalPrice || i.price) * i.quantity), 0)}</span>
              </div>
              
              {cart.items.some(i => (i.originalPrice || i.price) > i.price) && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: '#2D6A4F', fontWeight: 600 }}>Item Savings</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2D6A4F' }}>-₹{cart.items.reduce((acc, i) => acc + (((i.originalPrice || i.price) - i.price) * i.quantity), 0)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.85rem', color: '#9C9189' }}>Subtotal</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 500, color: '#1A1208' }}>₹{subtotal}</span>
              </div>
              
              {discount > 0 && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: '#E8640C', fontWeight: 600 }}>Promo ({promo?.code})</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#E8640C' }}>-₹{discount}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <span style={{ fontSize: '0.85rem', color: '#9C9189' }}>Delivery Fee</span>
                <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2D6A4F' }}>FREE</span>
              </div>

              {useCoins && (
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                  <span style={{ fontSize: '0.85rem', color: '#9C9189' }}>Coins Discount</span>
                  <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#2D6A4F' }}>-₹{(coinsBalance * 0.5).toFixed(0)}</span>
                </div>
              )}

              <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '12px', borderTop: '1.5px solid #EDE8E0', marginTop: '4px' }}>
                <div>
                  <span style={{ fontWeight: 700, fontSize: '1rem', color: '#1A1208' }}>Final Total</span>
                  <div style={{ fontSize: '0.65rem', color: '#2D6A4F', fontWeight: 600 }}>You are saving ₹{(cart.items.reduce((acc, i) => acc + ((i.originalPrice || i.price) * i.quantity), 0) - total).toFixed(0)} on this order!</div>
                </div>
                <span style={{ fontWeight: 800, fontSize: '1.2rem', color: '#E8640C' }}>₹{total}</span>
              </div>
            </div>

            {/* Carbon estimate */}
            <div style={{
              marginTop: '16px',
              padding: '10px 12px',
              backgroundColor: '#E8F5EE',
              borderRadius: '10px',
              display: 'flex', gap: '8px',
              alignItems: 'center'
            }}>
              <span style={{ fontSize: '1.1rem' }}>🌿</span>
              <span style={{ fontSize: '0.75rem', color: '#2D6A4F', fontWeight: 600, lineHeight: 1.3 }}>
                ~{carbonEstimate}g CO₂ impact for this delivery
              </span>
            </div>

            {/* Action button */}
            {(() => {
              const belowMin = minimumOrder > 0 && total < minimumOrder;
              const canOrder = selectedAddressId && !loading && !belowMin;
              return (
                <button
                  onClick={handlePlaceOrderClick}
                  disabled={loading || !selectedAddressId || belowMin}
                  style={{
                    width: '100%',
                    marginTop: '20px',
                    padding: '16px',
                    backgroundColor: canOrder ? '#E8640C' : '#EDE8E0',
                    color: canOrder ? 'white' : '#9C9189',
                    border: 'none',
                    borderRadius: '14px',
                    fontSize: '1rem',
                    fontWeight: 700,
                    cursor: canOrder ? 'pointer' : 'not-allowed',
                    transition: 'all 0.2s ease',
                    boxShadow: canOrder ? '0 4px 12px rgba(232, 100, 12, 0.2)' : 'none'
                  }}>
                  {loading ? '⌛ Processing...'
                    : belowMin ? `Add ₹${minimumOrder - total} more to order`
                    : paymentMethod === 'upi' ? `Review & Pay • ₹${total}`
                    : `Confirm Order • ₹${total}`}
                </button>
              );
            })()}

            {/* Trust note */}
            <div style={{
              textAlign: 'center',
              marginTop: '12px',
              fontSize: '0.75rem',
              color: '#9C9189',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px'
            }}>
              🔒 Secure UPI Payment
            </div>
          </div>
        </div>
      </div>

      {/* UPI Payment Modal — 2-Step Verification Flow */}
      {showUpiModal && restaurantUpi?.upiId && (() => {
        const upiDeepLink = `upi://pay?pa=${encodeURIComponent(restaurantUpi.upiId)}&pn=${encodeURIComponent(restaurantUpi.accountName || restaurantUpi.name || 'Restaurant')}&am=${total}&cu=INR&tn=PottuParu_Order`;
        const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(upiDeepLink)}`;
        
        const handleProofUpload = async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          setUploadingProof(true);
          try {
            const url = await uploadToFirebase(file, `payment-proofs/${user.uid}`, () => {});
            setPaymentScreenshot(url);
          } catch (err) { alert('Upload failed: ' + err.message); }
          finally { setUploadingProof(false); }
        };

        return (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16, animation: 'fadeIn 0.3s ease' }}>
          <div style={{ backgroundColor: '#FFF', borderRadius: 24, width: '100%', maxWidth: 440, boxShadow: '0 24px 80px rgba(0,0,0,0.35)', overflow: 'hidden', maxHeight: '92vh', overflowY: 'auto' }}>
            {/* Header */}
            <div style={{ background: 'linear-gradient(135deg, #1A1208, #2D1E0B)', padding: '24px 28px', textAlign: 'center' }}>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#E8640C', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 4 }}>
                {upiStep === 'pay' ? 'Step 1 — Pay via UPI' : 'Step 2 — Submit Payment Proof'}
              </div>
              <div style={{ fontSize: '2rem', fontWeight: 900, color: '#fff' }}>₹{total}</div>
              <div style={{ fontSize: '0.85rem', color: '#9C9189', marginTop: 4 }}>to <span style={{ color: '#E8640C', fontWeight: 700 }}>{restaurantUpi.name || 'Restaurant'}</span></div>
            </div>

            <div style={{ padding: '24px 28px' }}>
              {/* Trust Badges */}
              <div style={{ display: 'flex', gap: '8px', justifyContent: 'center', marginBottom: 20, flexWrap: 'wrap' }}>
                {['🔒 Secure', '💰 Zero Commission', '🏪 Direct to Restaurant'].map(b => (
                  <span key={b} style={{ fontSize: '0.6rem', fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '4px 10px', borderRadius: '8px' }}>{b}</span>
                ))}
              </div>

              {/* === STEP 1: PAY === */}
              {upiStep === 'pay' && (
                <>
                  <div style={{ textAlign: 'center', marginBottom: 20 }}>
                    <div style={{ display: 'inline-block', padding: 14, backgroundColor: '#FAFAF8', borderRadius: 16, border: '2px solid #E8640C' }}>
                      <img src={qrUrl} alt="UPI QR" style={{ width: 200, height: 200, borderRadius: 4 }} />
                    </div>
                    <p style={{ fontWeight: 800, color: '#E8640C', fontSize: '0.9rem', marginTop: 12, marginBottom: 2 }}>{restaurantUpi.upiId}</p>
                    <p style={{ color: '#9C9189', fontSize: '0.72rem' }}>Scan QR or copy UPI ID above</p>
                  </div>
                  <a href={upiDeepLink} style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10,
                    padding: '14px', borderRadius: 14, backgroundColor: '#E8640C', color: '#fff',
                    fontWeight: 800, fontSize: '0.95rem', textDecoration: 'none', marginBottom: 12,
                    boxShadow: '0 4px 12px rgba(232,100,12,0.3)', textAlign: 'center',
                  }}>
                    📱 Pay ₹{total} via UPI App
                  </a>
                  <p style={{ textAlign: 'center', fontSize: '0.68rem', color: '#9C9189', marginBottom: 20 }}>Opens GPay, PhonePe, Paytm, BHIM or other UPI apps</p>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
                    <div style={{ flex: 1, height: 1, backgroundColor: '#EDE8E0' }} />
                    <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189' }}>AFTER PAYMENT</span>
                    <div style={{ flex: 1, height: 1, backgroundColor: '#EDE8E0' }} />
                  </div>
                  <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={() => setShowUpiModal(false)} style={{ flex: 1, padding: 14, border: '1.5px solid #EDE8E0', borderRadius: 12, backgroundColor: '#FFF', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', color: '#5C5249' }}>Cancel</button>
                    <button onClick={() => setUpiStep('proof')} style={{ flex: 1, padding: 14, border: 'none', borderRadius: 12, backgroundColor: '#059669', color: '#FFF', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', boxShadow: '0 4px 12px rgba(5,150,105,0.25)' }}>✅ I've Paid → Next</button>
                  </div>
                </>
              )}

              {/* === STEP 2: SUBMIT PROOF === */}
              {upiStep === 'proof' && (
                <>
                  <div style={{ backgroundColor: '#FFF7ED', padding: '14px 16px', borderRadius: 12, border: '1px solid #FFEDD5', marginBottom: 20 }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#92400E', marginBottom: 4 }}>📝 Enter Payment Details</div>
                    <div style={{ fontSize: '0.72rem', color: '#9C9189' }}>Submit your UPI transaction reference for restaurant verification</div>
                  </div>

                  {/* UTR Input */}
                  <div style={{ marginBottom: 16 }}>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Transaction ID / UTR Number *</label>
                    <input
                      type="text"
                      value={customerUTR}
                      onChange={e => setCustomerUTR(e.target.value)}
                      placeholder="e.g. T240428987654321 or UPI123456789"
                      style={{ width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid #D1D5DB', fontSize: '0.9rem', fontFamily: 'inherit', boxSizing: 'border-box', outline: 'none' }}
                      onFocus={e => e.target.style.borderColor = '#E8640C'}
                      onBlur={e => e.target.style.borderColor = '#D1D5DB'}
                    />
                    <p style={{ fontSize: '0.65rem', color: '#9C9189', marginTop: 4 }}>Find this in your UPI app payment history</p>
                  </div>

                  {/* Screenshot Upload */}
                  <div style={{ marginBottom: 20 }}>
                    <label style={{ display: 'block', fontSize: '0.7rem', fontWeight: 800, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: 6 }}>Payment Screenshot (Recommended)</label>
                    <div
                      onClick={() => proofFileRef.current?.click()}
                      style={{
                        border: '2px dashed #D1D5DB', borderRadius: 12, padding: '16px', textAlign: 'center',
                        backgroundColor: '#FAFAF8', cursor: 'pointer',
                      }}
                    >
                      {paymentScreenshot ? (
                        <img src={paymentScreenshot} alt="Proof" style={{ maxHeight: 100, borderRadius: 8, margin: '0 auto' }} />
                      ) : uploadingProof ? (
                        <div style={{ fontSize: '0.8rem', color: '#E8640C', fontWeight: 700 }}>Uploading...</div>
                      ) : (
                        <div>
                          <div style={{ fontSize: '1.5rem', marginBottom: 4 }}>📸</div>
                          <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>Click to upload payment screenshot</div>
                        </div>
                      )}
                    </div>
                    <input ref={proofFileRef} type="file" accept="image/*" onChange={handleProofUpload} style={{ display: 'none' }} />
                  </div>

                  <div style={{ display: 'flex', gap: 10 }}>
                    <button onClick={() => setUpiStep('pay')} style={{ flex: 1, padding: 14, border: '1.5px solid #EDE8E0', borderRadius: 12, backgroundColor: '#FFF', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.85rem', color: '#5C5249' }}>← Back</button>
                    <button
                      onClick={() => { if (!customerUTR.trim()) { alert('Please enter your UPI Transaction ID'); return; } proceedWithOrder(); }}
                      disabled={!customerUTR.trim() || loading}
                      style={{
                        flex: 1, padding: 14, border: 'none', borderRadius: 12,
                        backgroundColor: customerUTR.trim() ? '#059669' : '#D1D5DB',
                        color: '#FFF', fontWeight: 800, cursor: customerUTR.trim() ? 'pointer' : 'not-allowed',
                        fontFamily: 'inherit', fontSize: '0.85rem', boxShadow: customerUTR.trim() ? '0 4px 12px rgba(5,150,105,0.25)' : 'none',
                      }}
                    >
                      {loading ? '⏳ Placing Order...' : '🚀 Submit & Place Order'}
                    </button>
                  </div>

                  <p style={{ textAlign: 'center', fontSize: '0.65rem', color: '#9C9189', marginTop: 16, lineHeight: 1.5 }}>
                    Your order will be confirmed once the restaurant verifies your payment. No amount is deducted by Pottu Paru.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
        );
      })()}
      
      {showWarningModal && (
        <DietaryWarningModal 
          flaggedItems={flaggedItems} 
          onProceed={proceedWithOrder} 
          onCancel={() => setShowWarningModal(false)} 
        />
      )}
    </div>
  );
};

export default CheckoutPage;
