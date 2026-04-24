import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import useAuth from '../../../hooks/useAuth';
import api from '../../../utils/api';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const CartPage = () => {
  const { cart, updateQuantity, removeItem, getSubtotal } = useCart();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [promoCode, setPromoCode] = useState('');
  const [promoResult, setPromoResult] = useState(null);
  const [promoLoading, setPromoLoading] = useState(false);
  
  // Hardcoded default delivery fee. Could fetch from restaurant details if needed.
  const deliveryFee = 40; 
  const subtotal = getSubtotal();
  
  // Calculate total Carbon Footprint
  const calculateCarbon = () => {
    // Note: carbonEstimate needs to be added to cart items in CartContext
    // Assuming it's not there, we'll do a placeholder calculation based on items
    return cart.items.reduce((acc, item) => acc + (15 * item.quantity), 0); // 15g per item as placeholder
  };

  const handleApplyPromo = async () => {
    if (!promoCode) return;
    setPromoLoading(true);
    setPromoResult(null);

    try {
      // Phase 2 Migration: Validate promo via Firestore
      const promoRef = doc(db, 'promoCodes', promoCode);
      const promoSnap = await getDoc(promoRef);
      
      if (promoSnap.exists()) {
        const promo = promoSnap.data();
        const now = new Date();
        const validUntil = new Date(promo.validUntil);
        
        if (promo.isActive !== false && validUntil > now && subtotal >= (promo.minOrderValue || 0)) {
           let discountAmount = 0;
           if (promo.discountType === 'percentage') {
             discountAmount = (subtotal * promo.discountValue) / 100;
             if (promo.maxDiscount) {
               discountAmount = Math.min(discountAmount, promo.maxDiscount);
             }
           } else {
             discountAmount = promo.discountValue;
           }
           setPromoResult({ success: true, discount: Math.floor(discountAmount) });
        } else {
           setPromoResult({ success: false, message: 'Promo code is inactive, expired, or minimum order value not met' });
        }
      } else {
        setPromoResult({ success: false, message: 'Invalid promo code' });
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
      navigate('/login', { state: { from: '/checkout' } });
    } else {
      navigate('/checkout');
    }
  };

  if (cart.items.length === 0) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-20 text-center">
        <div className="text-6xl mb-6">🛒</div>
        <h2 className="text-2xl font-bold text-gray-900 mb-2">Your cart is empty</h2>
        <p className="text-gray-500 mb-8">Looks like you haven't added anything to your cart yet.</p>
        <Link to="/restaurants" className="bg-brand-primary text-white px-6 py-3 rounded-lg font-bold hover:bg-brand-dark transition-colors inline-block">
          Browse Restaurants
        </Link>
      </div>
    );
  }

  const discount = promoResult?.success ? promoResult.discount : 0;
  const total = subtotal + deliveryFee - discount;
  const coinsEarned = Math.floor(total / 10);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-3xl font-extrabold text-gray-900 mb-8 tracking-tight">Review Cart</h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* LEFT - Cart Items */}
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
            <div className="p-4 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
              <Link to={`/restaurants/${cart.restaurantId}`} className="font-bold text-gray-900 hover:text-brand-primary transition-colors text-lg">
                {cart.restaurantName}
              </Link>
            </div>
            
            <div className="divide-y divide-gray-100">
              {cart.items.map(item => (
                <div key={item.menuItemId} className="p-4 flex gap-4 items-center">
                  <div className="w-12 h-12 rounded-lg bg-gray-100 shrink-0 overflow-hidden">
                    {item.image ? (
                      <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xl">🍲</div>
                    )}
                  </div>
                  
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      {item.dietaryTags?.includes('veg') && <span className="w-2 h-2 rounded-full bg-green-500"></span>}
                      {item.dietaryTags?.includes('non-veg') && <span className="w-2 h-2 rounded-full bg-red-500"></span>}
                      <span className="font-bold text-gray-900">{item.name}</span>
                    </div>
                    <div className="text-sm font-medium text-gray-500">₹{item.price}</div>
                  </div>

                  <div className="flex items-center gap-4">
                    <div className="bg-white border border-gray-200 rounded-lg flex items-center justify-between overflow-hidden shadow-sm h-8 w-24">
                      <button onClick={() => updateQuantity(item.menuItemId, item.quantity - 1)} className="w-8 h-full flex items-center justify-center text-brand-primary hover:bg-brand-light font-bold">-</button>
                      <span className="font-bold text-sm">{item.quantity}</span>
                      <button onClick={() => updateQuantity(item.menuItemId, item.quantity + 1)} className="w-8 h-full flex items-center justify-center text-brand-primary hover:bg-brand-light font-bold">+</button>
                    </div>

                    <div className="font-bold text-gray-900 w-16 text-right">
                      ₹{item.price * item.quantity}
                    </div>

                    <button onClick={() => removeItem(item.menuItemId)} className="text-gray-400 hover:text-red-500 transition-colors p-1" title="Remove item">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              ))}
            </div>

            <div className="p-4 border-t border-gray-100 bg-gray-50 text-center sm:text-left">
              <Link to={`/restaurants/${cart.restaurantId}`} className="text-brand-primary font-medium hover:text-brand-dark text-sm inline-flex items-center gap-1">
                <span>+</span> Add more items
              </Link>
            </div>
          </div>
        </div>

        {/* RIGHT - Order Summary */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6 sticky top-24">
            <h3 className="text-lg font-bold text-gray-900 mb-4">Order Summary</h3>
            
            <div className="space-y-3 text-sm mb-4">
              <div className="flex justify-between">
                <span className="text-gray-600">Item Total</span>
                <span className="font-medium text-gray-900">₹{subtotal}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-gray-600">Delivery Fee</span>
                <span className="font-medium text-gray-900">₹{deliveryFee}</span>
              </div>
              
              {promoResult?.success && (
                <div className="flex justify-between text-green-600 font-medium">
                  <span>Promo Discount</span>
                  <span>-₹{promoResult.discount}</span>
                </div>
              )}
            </div>

            {/* Promo Code Input */}
            <div className="mb-6">
              <div className="flex gap-2">
                <input 
                  type="text" 
                  placeholder="Promo code" 
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm uppercase placeholder:normal-case focus:outline-none focus:border-brand-primary"
                />
                <button 
                  onClick={handleApplyPromo}
                  disabled={!promoCode || promoLoading}
                  className="bg-gray-900 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-black disabled:opacity-50 transition-colors"
                >
                  {promoLoading ? '...' : 'Apply'}
                </button>
              </div>
              {promoResult && !promoResult.success && (
                <p className="text-red-500 text-xs mt-1">{promoResult.message}</p>
              )}
            </div>

            <hr className="border-gray-100 mb-4" />

            <div className="flex justify-between items-center mb-6">
              <span className="text-base font-bold text-gray-900">To Pay</span>
              <span className="text-xl font-extrabold text-gray-900">₹{total}</span>
            </div>

            {/* Loyalty & Carbon */}
            <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 mb-6">
              <div className="text-xs text-blue-800 font-medium flex items-center gap-1.5 mb-1">
                <span>🌿</span> Estimated {calculateCarbon()}g CO₂ for this order
              </div>
              {isAuthenticated && (
                <div className="text-xs text-blue-800 font-medium flex items-center gap-1.5">
                  <span>🪙</span> You'll earn {coinsEarned} loyalty coins
                </div>
              )}
            </div>

            <button 
              onClick={handleCheckout}
              className="w-full bg-brand-primary text-white py-3.5 rounded-lg font-bold text-lg hover:bg-brand-dark transition-colors shadow-sm hover:shadow-md"
            >
              {isAuthenticated ? 'Proceed to Checkout' : 'Login to Checkout'}
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};

export default CartPage;
