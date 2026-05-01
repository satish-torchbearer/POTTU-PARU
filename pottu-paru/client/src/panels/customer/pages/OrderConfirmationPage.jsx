import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const OrderConfirmationPage = () => {
  const { orderId } = useParams();
  const { clearCart } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch order details from Firestore directly
    const fetchOrder = async () => {
      try {
        console.log("FIRESTORE: Fetching order:", orderId);
        const orderRef = doc(db, 'orders', orderId);
        const orderSnap = await getDoc(orderRef);

        if (orderSnap.exists()) {
          const data = orderSnap.data();
          console.log("FIRESTORE: Order found:", { _id: orderSnap.id, ...data });
          setOrder({ _id: orderSnap.id, ...data });
        } else {
          console.error("FIRESTORE: Order not found in collection 'orders'");
        }
      } catch (err) {
        console.error("Failed to load order from Firestore", err);
      } finally {
        setLoading(false);
      }
    };

    if (orderId) {
      fetchOrder();
    }
  }, [orderId]);

  // Separate effect for clearing cart to prevent loops
  const { cart } = useCart();
  useEffect(() => {
    if (order && cart.items.length > 0) {
      console.log("ORDER_CONFIRMATION: Clearing cart...");
      clearCart();
    }
  }, [order, cart.items.length, clearCart]);

  if (loading) {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        backgroundColor: '#FDF6EC',
      }}>
        <div style={{
          width: 40,
          height: 40,
          border: '4px solid #E8640C',
          borderTopColor: 'transparent',
          borderRadius: '50%',
          animation: 'spin 1s linear infinite',
        }} />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{
        minHeight: 'calc(100vh - 64px)',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        textAlign: 'center',
        padding: '48px 16px',
        backgroundColor: '#FDF6EC',
      }}>
        <div style={{ fontSize: '4rem', marginBottom: 16 }}>📦</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 8 }}>Order Not Found</h2>
        <p style={{ color: '#5C5249', marginBottom: 24, fontSize: '0.9375rem' }}>We couldn't find this order.</p>
        <Link to="/" style={{
          padding: '12px 24px',
          backgroundColor: '#E8640C',
          color: 'white',
          borderRadius: '12px',
          fontWeight: 600,
          textDecoration: 'none',
        }}>Return Home</Link>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: 'calc(100vh - 64px)',
      backgroundColor: '#FDF6EC',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '48px 16px',
    }}>
      <div className="fade-in-up" style={{
        maxWidth: '440px',
        width: '100%',
        backgroundColor: 'white',
        borderRadius: '20px',
        boxShadow: '0 8px 40px rgba(26,18,8,0.12)',
        border: '1px solid #EDE8E0',
        padding: '40px 32px',
        textAlign: 'center',
      }}>

        {/* Animated Checkmark */}
        <div style={{
          width: '80px',
          height: '80px',
          margin: '0 auto 24px',
          background: 'linear-gradient(135deg, #E8F5EE, #D1FAE5)',
          borderRadius: '50%',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
          <svg style={{ width: '40px', height: '40px', color: '#2D6A4F' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 style={{
          fontSize: '1.75rem',
          fontWeight: 800,
          color: '#1A1208',
          marginBottom: '6px',
        }}>Order Placed!</h2>
        <p style={{
          color: '#9C9189',
          marginBottom: '28px',
          fontSize: '0.9375rem',
        }}>Your food is being prepared.</p>

        {/* Order details card */}
        <div style={{
          backgroundColor: '#F8F5F0',
          borderRadius: '14px',
          padding: '20px',
          textAlign: 'left',
          marginBottom: '24px',
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            marginBottom: '14px',
          }}>
            <span style={{
              fontSize: '0.7rem',
              color: '#9C9189',
              fontWeight: 700,
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
            }}>Order ID</span>
            <span style={{
              fontSize: '0.8rem',
              fontFamily: 'monospace',
              color: '#1A1208',
              fontWeight: 600,
              backgroundColor: '#EDE8E0',
              padding: '3px 10px',
              borderRadius: '6px',
            }}>{order._id.substring(0, 8).toUpperCase()}</span>
          </div>

          <div style={{ marginBottom: '14px' }}>
            <div style={{ fontSize: '0.7rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 4 }}>From</div>
            <div style={{ fontWeight: 700, color: '#1A1208', fontSize: '1rem' }}>{order.restaurantName || 'Restaurant'}</div>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            paddingTop: '14px',
            borderTop: '1px solid #EDE8E0',
          }}>
            <span style={{ fontWeight: 700, color: '#1A1208' }}>Total</span>
            <span style={{ fontWeight: 800, color: '#E8640C', fontSize: '1.25rem' }}>₹{order.totalAmount}</span>
          </div>
          <div style={{
            textAlign: 'right',
            fontSize: '0.72rem',
            marginTop: '4px',
            fontWeight: 600,
            textTransform: 'uppercase',
          }}>
            {order.paymentMethod === 'UPI' ? (
              <span style={{ color: order.paymentStatus === 'verified' ? '#059669' : order.paymentStatus === 'rejected' ? '#DC2626' : '#D97706' }}>
                {order.paymentStatus === 'verified' ? '✅ UPI Payment Verified' :
                 order.paymentStatus === 'rejected' ? '❌ UPI Payment Not Received' :
                 order.paymentStatus === 'verifying' ? '🔍 UPI Under Verification' :
                 '⏳ UPI Verification Pending'}
              </span>
            ) : order.paymentId ? (
              <span style={{ color: '#059669' }}>Paid Online via Razorpay</span>
            ) : (
              <span style={{ color: '#9C9189' }}>Cash on Delivery</span>
            )}
          </div>
        </div>

        {/* Rewards */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          gap: '8px',
          marginBottom: '28px',
          textAlign: 'left',
        }}>
          <div style={{
            backgroundColor: '#FFF7ED',
            border: '1px solid #FED7AA',
            borderRadius: '10px',
            padding: '10px 14px',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#92400E',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            🪙 {order.coinsEarned > 0
              ? `+${order.coinsEarned} coins added to wallet!`
              : 'Complete more orders to earn coins'}
          </div>
          <div style={{
            backgroundColor: '#E8F5EE',
            border: '1px solid #A7F3D0',
            borderRadius: '10px',
            padding: '10px 14px',
            fontSize: '0.85rem',
            fontWeight: 600,
            color: '#065F46',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
          }}>
            🌿 {order.carbonFootprint || 0}g CO₂ for this order
          </div>
        </div>

        {/* Action buttons */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <Link to={`/orders/${order._id}/track`} style={{
            display: 'block',
            width: '100%',
            padding: '14px',
            backgroundColor: '#E8640C',
            color: 'white',
            fontWeight: 700,
            borderRadius: '12px',
            textDecoration: 'none',
            textAlign: 'center',
            fontSize: '0.9375rem',
            boxShadow: '0 4px 12px rgba(232,100,12,0.25)',
            transition: 'all 0.2s',
            boxSizing: 'border-box',
          }}>
            Track Order →
          </Link>
          <Link to="/" style={{
            display: 'block',
            width: '100%',
            padding: '14px',
            backgroundColor: '#F8F5F0',
            color: '#1A1208',
            fontWeight: 600,
            borderRadius: '12px',
            textDecoration: 'none',
            textAlign: 'center',
            fontSize: '0.9375rem',
            transition: 'all 0.2s',
            boxSizing: 'border-box',
          }}>
            Back to Home
          </Link>
        </div>
      </div>

      <style>{`
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>
    </div>
  );
};

export default OrderConfirmationPage;
