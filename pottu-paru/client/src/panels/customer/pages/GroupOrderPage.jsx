import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuth from '../../../hooks/useAuth';
import { useCart } from '../../../context/CartContext';
import { doc, getDoc, updateDoc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const GroupOrderPage = () => {
  const { token } = useParams();
  const { user } = useAuth();
  const { cart: localCart, getSubtotal } = useCart();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentMode, setPaymentMode] = useState('host-pays');
  const [isLocked, setIsLocked] = useState(false);
  const [isPaid, setIsPaid] = useState(false);

  useEffect(() => {
    // Phase 3 Migration: Listen to Group Cart Document directly in Firestore
    const cartRef = doc(db, 'groupCarts', token);
    
    const unsubscribe = onSnapshot(cartRef, (docSnap) => {
      if (docSnap.exists()) {
        const updatedCart = { _id: docSnap.id, ...docSnap.data() };
        setCart(updatedCart);
        setIsLocked(updatedCart.status === 'locked' || updatedCart.status === 'checkout' || updatedCart.status === 'ordered');
        setPaymentMode(updatedCart.paymentMode || 'host-pays');
        setLoading(false);
      } else {
        setError('Group cart not found');
        setLoading(false);
      }
    }, (err) => {
      setError('Failed to sync group cart');
      setLoading(false);
    });

    return () => unsubscribe();
  }, [token]);

  const isHost = user && cart && cart.createdBy === user.uid;

  const handleLockCart = async () => {
    if (!isHost) return;
    try {
      // Phase 3 Migration: Update status directly in Firestore
      const cartRef = doc(db, 'groupCarts', token);
      await updateDoc(cartRef, { status: 'locked' });
      // onSnapshot handles the local state update automatically
    } catch (err) {
      console.error(err);
    }
  };

  const handlePaymentModeChange = async (mode) => {
    if (!isHost) return;
    try {
      const cartRef = doc(db, 'groupCarts', token);
      await updateDoc(cartRef, { paymentMode: mode });
    } catch (err) {
      console.error(err);
    }
  };

  const handleCheckout = async () => {
    setIsPaid(true);
    if (isHost) {
      const cartRef = doc(db, 'groupCarts', token);
      await updateDoc(cartRef, { status: 'ordered' });
    }
  };

  const handleSyncMyCart = async () => {
    if (localCart.restaurantId !== cart.restaurantId || localCart.items.length === 0) {
      alert('Your local cart is empty or from a different restaurant.');
      return;
    }
    try {
      const payloadItems = localCart.items.map(i => ({
        menuItemId: i.menuItemId,
        name: i.name,
        price: i.price,
        quantity: i.quantity
      }));
      const subtotal = getSubtotal();
      
      // Phase 3 Migration: Update participant items directly in Firestore
      const cartRef = doc(db, 'groupCarts', token);
      const cartSnap = await getDoc(cartRef);
      if (cartSnap.exists()) {
        let participants = cartSnap.data().participants || [];
        const myIndex = participants.findIndex(p => p.userId.uid === user.uid || p.userId === user.uid);
        
        if (myIndex >= 0) {
          participants[myIndex].items = payloadItems;
          participants[myIndex].subtotal = subtotal;
        } else {
          participants.push({
            userId: { uid: user.uid, name: user.name },
            items: payloadItems,
            subtotal: subtotal
          });
        }
        await updateDoc(cartRef, { participants });
      }
    } catch (err) {
      alert('Failed to sync items');
      console.error(err);
    }
  };

  if (loading) return <div className="p-8 text-center text-indigo-500 font-bold">Loading Group Cart...</div>;
  if (error) return <div className="p-8 text-center text-red-500 font-bold">{error}</div>;
  if (!cart) return <div className="p-8 text-center text-gray-500">Cart not found</div>;

  const totalAmount = cart.participants.reduce((acc, p) => acc + p.subtotal, 0);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <div className="bg-gradient-to-r from-purple-600 to-indigo-600 rounded-2xl p-6 md:p-8 text-white mb-8 shadow-lg">
        <div className="flex justify-between items-center mb-2">
          <h1 className="text-2xl md:text-3xl font-extrabold flex items-center gap-2">
            <span>🍕</span> Group Order
          </h1>
          {isLocked && <span className="bg-white/20 px-3 py-1 rounded-full text-sm font-bold backdrop-blur-sm">🔒 Locked</span>}
        </div>
        <p className="text-indigo-100 mb-6">
          Ordering from <span className="font-bold text-white">Restaurant ID: {cart.restaurantId}</span>
        </p>

        <div className="bg-white/10 p-4 rounded-xl border border-white/20 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div>
            <div className="text-sm text-indigo-200 mb-1 font-bold uppercase tracking-wider">Share Link</div>
            <div className="font-mono bg-indigo-900/50 px-3 py-1.5 rounded text-sm break-all select-all">
              {window.location.origin}/group-order/{token}
            </div>
          </div>
          <button 
            onClick={() => { navigator.clipboard.writeText(`${window.location.origin}/group-order/${token}`); alert('Copied!'); }}
            className="shrink-0 bg-white text-indigo-600 px-4 py-2 rounded-lg font-bold text-sm hover:bg-indigo-50 transition-colors"
          >
            Copy Link
          </button>
        </div>
      </div>

      {isPaid ? (
        <div className="bg-green-50 border border-green-200 rounded-2xl p-8 text-center">
          <div className="text-4xl mb-4">🎉</div>
          <h2 className="text-2xl font-bold text-green-800 mb-2">Payment Complete!</h2>
          <p className="text-green-600">The group order has been placed successfully.</p>
          <button onClick={() => navigate('/customer/dashboard')} className="mt-6 bg-green-600 text-white px-6 py-2 rounded-xl font-bold hover:bg-green-700">Back to Dashboard</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm overflow-hidden">
              <div className="p-5 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
                <h2 className="text-lg font-bold text-gray-900">Participants ({cart.participants.length})</h2>
                {!isLocked && (
                  <div className="flex gap-2 text-sm">
                    <button 
                      onClick={handleSyncMyCart}
                      className="bg-indigo-100 text-indigo-700 font-bold px-3 py-1.5 rounded-lg hover:bg-indigo-200 transition-colors flex items-center gap-1"
                    >
                      <span>🔄</span> Sync My Cart
                    </button>
                    <button 
                      onClick={() => navigate(`/restaurants/${cart.restaurantId}`)}
                      className="text-gray-600 font-bold hover:text-gray-900 flex items-center px-2"
                    >
                      + Add
                    </button>
                  </div>
                )}
              </div>
              <div className="divide-y divide-gray-100">
                {cart.participants.map(p => (
                  <div key={p.userId.uid || p.userId} className="p-5">
                    <div className="flex justify-between items-center mb-3">
                      <div className="font-bold flex items-center gap-2 text-gray-900">
                        <div className="w-8 h-8 bg-indigo-100 text-indigo-700 rounded-full flex items-center justify-center text-xs">
                          {p.userId.name?.charAt(0) || 'U'}
                        </div>
                        {p.userId.name || 'User'}
                        {cart.createdBy === (p.userId.uid || p.userId) && <span className="bg-amber-100 text-amber-800 text-[10px] uppercase px-1.5 py-0.5 rounded font-bold">Host</span>}
                        {user?.uid === (p.userId.uid || p.userId) && <span className="bg-green-100 text-green-800 text-[10px] uppercase px-1.5 py-0.5 rounded font-bold">You</span>}
                      </div>
                      <div className="font-bold text-gray-900">₹{p.subtotal}</div>
                    </div>
                    <div className="space-y-2 pl-10">
                      {p.items.map(item => (
                        <div key={item.menuItemId} className="flex justify-between text-sm text-gray-600">
                          <div>{item.quantity}x {item.name}</div>
                          <div>₹{item.price * item.quantity}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 sticky top-24">
              <h2 className="text-lg font-bold text-gray-900 mb-6">Payment Summary</h2>
              
              <div className="flex justify-between mb-4 text-gray-600">
                <span>Group Subtotal</span>
                <span className="font-bold text-gray-900">₹{totalAmount}</span>
              </div>

              {isHost && !isLocked && (
                <button onClick={handleLockCart} className="w-full bg-gray-900 text-white font-bold py-3 rounded-xl hover:bg-black transition-colors mb-6 shadow-sm">
                  Lock Cart & Proceed
                </button>
              )}

              {(isLocked || (!isHost && isLocked)) && (
                <div className="border-t border-gray-100 pt-6">
                  <h3 className="text-sm font-bold text-gray-500 uppercase tracking-wider mb-4">Payment Method</h3>
                  
                  {isHost ? (
                     <div className="space-y-3 mb-6">
                      <label className={`block border p-3 rounded-xl cursor-pointer ${paymentMode === 'host-pays' ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'}`}>
                        <input type="radio" checked={paymentMode === 'host-pays'} onChange={() => handlePaymentModeChange('host-pays')} className="sr-only"/>
                        <div className="font-bold text-gray-900">Host Pays All</div>
                        <div className="text-xs text-gray-500 mt-0.5">You will be charged ₹{totalAmount}</div>
                      </label>
                      <label className={`block border p-3 rounded-xl cursor-pointer ${paymentMode === 'split-payment' ? 'border-indigo-500 bg-indigo-50' : 'border-gray-200'}`}>
                        <input type="radio" checked={paymentMode === 'split-payment'} onChange={() => handlePaymentModeChange('split-payment')} className="sr-only"/>
                        <div className="font-bold text-gray-900">Split Bill</div>
                        <div className="text-xs text-gray-500 mt-0.5">Each pays their own subtotal</div>
                      </label>
                    </div>
                  ) : (
                    <div className="bg-gray-50 p-4 rounded-xl mb-6 border border-gray-100">
                      <div className="font-bold text-gray-900 mb-1">
                        {paymentMode === 'host-pays' ? 'Host is paying for everyone' : 'Split Bill Active'}
                      </div>
                      <div className="text-sm text-gray-600">
                        {paymentMode === 'host-pays' ? "You don't need to pay anything!" : `You need to pay ₹${cart.participants.find(p => (p.userId.uid || p.userId) === user?.uid)?.subtotal || 0}`}
                      </div>
                    </div>
                  )}

                  {(isHost || (paymentMode === 'split-payment' && !isHost)) && (
                    <button onClick={handleCheckout} className="w-full bg-[#E8640C] text-white font-bold py-3.5 rounded-xl hover:bg-[#CC5500] transition-colors shadow-sm">
                      {paymentMode === 'host-pays' && !isHost ? 'Order Ready' : 'Proceed to Pay'}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default GroupOrderPage;
