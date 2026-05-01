import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import StatusTimeline from '../../../components/shared/StatusTimeline';
import DeliveryMap from '../../../components/shared/DeliveryMap';

const statusMessages = {
  'pending': { text: 'Order received — waiting for confirmation...', icon: '⏳' },
  'confirmed': { text: 'Restaurant confirmed your order!', icon: '✅' },
  'preparing': { text: 'Your food is being prepared 👨‍🍳', icon: '🍳' },
  'ready': { text: 'Food ready — agent picking up 📦', icon: '📦' },
  'picked-up': { text: 'Agent has picked up your order! 🏍️', icon: '🏍️' },
  'out-for-delivery': { text: 'Your food is on the way! 🚴', icon: '🚴' },
  'delivered': { text: 'Delivered! Enjoy your meal 🎉', icon: '🎉' },
  'cancelled': { text: 'Order was cancelled', icon: '❌' },
  'pending-restaurant-decision': { text: 'Issue reported — Restaurant is reviewing...', icon: '⏳' },
  'returned': { text: 'Order returned to restaurant', icon: '🏪' },
};

const OrderTrackingPage = () => {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agentLocation, setAgentLocation] = useState(null);

  useEffect(() => {
    if (!orderId) return;

    const orderDocRef = doc(db, 'orders', orderId);
    const unsubscribeOrder = onSnapshot(orderDocRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setOrder({ _id: docSnap.id, ...data });
        
        if (data.deliveryTracking?.agentLat && data.deliveryTracking?.agentLng) {
          setAgentLocation({ lat: data.deliveryTracking.agentLat, lng: data.deliveryTracking.agentLng });
        }
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore Order tracking error:", error);
      setLoading(false);
    });

    return () => unsubscribeOrder();
  }, [orderId]);

  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDF6EC' }}>
        <div style={{ width: 40, height: 40, border: '4px solid #E8640C', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      </div>
    );
  }

  if (!order) {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: '#FDF6EC' }}>
        <div style={{ fontSize: '4rem', marginBottom: 16 }}>📦</div>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 8 }}>Order not found</h2>
        <Link to="/orders" style={{ color: '#E8640C', fontWeight: 600 }}>← Back to Orders</Link>
      </div>
    );
  }

  const msg = statusMessages[order.status] || { text: 'Processing your order...', icon: '⏳' };
  const isActive = !['delivered', 'cancelled'].includes(order.status);

  // Calculate ETA
  const eta = order.estimatedDelivery
    ? new Date(order.estimatedDelivery).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    : null;

  const minutesLeft = order.estimatedDelivery
    ? Math.max(0, Math.round((new Date(order.estimatedDelivery) - new Date()) / 60000))
    : null;

  const restaurantCoords = order.restaurantId?.location?.coordinates
    ? { lat: order.restaurantId.location.coordinates[1], lng: order.restaurantId.location.coordinates[0] }
    : null;

  const customerCoords = order.deliveryAddress?.location?.coordinates
    ? { lat: order.deliveryAddress.location.coordinates[1], lng: order.deliveryAddress.location.coordinates[0] }
    : null;

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px 16px 80px', width: '100%', boxSizing: 'border-box' }}>

      {/* Top nav */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <Link to="/orders" style={{ color: '#9C9189', textDecoration: 'none', fontSize: '0.875rem', fontWeight: 500, display: 'flex', alignItems: 'center', gap: '4px' }}>
          ← Back to Orders
        </Link>
        <span style={{ backgroundColor: '#F8F5F0', color: '#5C5249', padding: '4px 12px', borderRadius: '9999px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          ORDER #{order._id.substring(0, 8)}
        </span>
      </div>

      {/* Status banner */}
      <div style={{
        padding: '20px 24px', borderRadius: '16px', textAlign: 'center', marginBottom: '20px',
        background: isActive ? 'linear-gradient(135deg, #FFF0E6, #FEE8CC)' : order.status === 'delivered' ? '#E8F5EE' : '#FEF2F2',
        border: isActive ? '2px solid #E8640C' : '1px solid #EDE8E0',
      }}>
        <div style={{ fontSize: '2rem', marginBottom: '8px' }}>{msg.icon}</div>
        <h2 style={{ fontWeight: 700, fontSize: '1.1rem', color: '#1A1208', marginBottom: '4px' }}>{msg.text}</h2>
        {isActive && eta && (
          <p style={{ fontSize: '0.85rem', color: '#E8640C', fontWeight: 600 }}>
            ETA: {eta} {minutesLeft !== null && `(~${minutesLeft} min)`}
          </p>
        )}
      </div>

      {/* ═══ PAYMENT STATUS CARD (UPI Orders) ═══ */}
      {order.paymentMethod === 'UPI' && order.paymentStatus && (
        <div style={{
          backgroundColor: 'white', borderRadius: '16px', border: '1px solid #EDE8E0',
          padding: '20px', marginBottom: '20px', boxShadow: '0 2px 8px rgba(26,18,8,0.08)',
        }}>
          <h3 style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
            💳 Payment Status
          </h3>

          {/* Verification Pending */}
          {(order.paymentStatus === 'verification_pending' || order.paymentStatus === 'verifying') && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', backgroundColor: '#FFF7ED', borderRadius: '12px', border: '1px solid #FED7AA' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>
                {order.paymentStatus === 'verifying' ? '🔍' : '⏳'}
              </div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#92400E' }}>
                  {order.paymentStatus === 'verifying' ? 'Payment Under Verification' : 'Verification Pending'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#B45309', marginTop: '2px' }}>
                  {order.paymentStatus === 'verifying'
                    ? 'Restaurant is checking your payment. Please wait.'
                    : 'Restaurant will verify your payment shortly.'}
                </div>
                {order.customerUTR && (
                  <div style={{ fontSize: '0.7rem', color: '#9C9189', marginTop: '4px' }}>UTR: <span style={{ fontFamily: 'monospace', fontWeight: 600 }}>{order.customerUTR}</span></div>
                )}
              </div>
            </div>
          )}

          {/* Verified */}
          {order.paymentStatus === 'verified' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', backgroundColor: '#ECFDF5', borderRadius: '12px', border: '1px solid #D1FAE5' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#D1FAE5', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>✅</div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#065F46' }}>Payment Received by Restaurant</div>
                <div style={{ fontSize: '0.75rem', color: '#059669', marginTop: '2px' }}>Your payment has been verified. Order confirmed!</div>
              </div>
            </div>
          )}

          {/* Rejected */}
          {(order.paymentStatus === 'rejected' || order.paymentStatus === 'failed') && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', backgroundColor: '#FEF2F2', borderRadius: '12px', border: '1px solid #FEE2E2' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#FEE2E2', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>❌</div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#991B1B' }}>Payment Not Verified</div>
                <div style={{ fontSize: '0.75rem', color: '#DC2626', marginTop: '2px' }}>
                  {order.rejectionReason || 'Restaurant could not confirm your payment. Please contact support.'}
                </div>
              </div>
            </div>
          )}

          {/* Recheck */}
          {order.paymentStatus === 'recheck_requested' && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px', backgroundColor: '#FFF7ED', borderRadius: '12px', border: '1px solid #FED7AA' }}>
              <div style={{ width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#FEF3C7', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>🔄</div>
              <div>
                <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#92400E' }}>Recheck Requested</div>
                <div style={{ fontSize: '0.75rem', color: '#B45309', marginTop: '2px' }}>Restaurant needs you to re-submit payment proof.</div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Status Timeline */}
      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 2px 8px rgba(26,18,8,0.08)', border: '1px solid #EDE8E0', padding: '24px', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208', marginBottom: '16px' }}>Track Status</h2>
        <StatusTimeline currentStatus={order.status} />
      </div>

      {/* Delivery OTP */}
      {(order.status === 'out-for-delivery' || order.status === 'picked-up') && order.deliveryOtp && (
        <div style={{
          backgroundColor: '#EFF6FF', borderRadius: '16px', border: '1px solid #BFDBFE',
          padding: '24px', marginBottom: '20px', textAlign: 'center',
        }}>
          <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#1E40AF', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '8px' }}>
            Delivery Verification OTP
          </div>
          <div style={{
            fontSize: '2.5rem', fontWeight: 800, letterSpacing: '0.3em', color: '#2563EB',
            backgroundColor: 'white', padding: '8px 24px', borderRadius: '12px', border: '1px solid #BFDBFE', display: 'inline-block',
          }}>{order.deliveryOtp}</div>
          <p style={{ fontSize: '0.75rem', color: '#1E40AF', marginTop: '10px', maxWidth: '280px', margin: '10px auto 0', lineHeight: 1.5 }}>
            Provide this pin to the delivery agent.
          </p>
        </div>
      )}

      {/* Delivery Agent Details */}
      {order.deliveryAgent && (
        <div style={{
          backgroundColor: 'white', borderRadius: '16px', border: '1px solid #EDE8E0',
          padding: '20px', marginBottom: '20px', display: 'flex', alignItems: 'center', gap: '16px',
        }}>
          <div style={{
            width: '52px', height: '52px', borderRadius: '50%', backgroundColor: '#F5F3FF',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem', flexShrink: 0,
          }}>🏍️</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 600, textTransform: 'uppercase', marginBottom: '2px' }}>
              Delivery Partner
            </div>
            <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208', margin: 0 }}>
              {order.deliveryAgent.name || 'Delivery Agent'}
            </h3>
            {order.deliveryAgent.phone && (
              <p style={{ fontSize: '0.8rem', color: '#5C5249', margin: '2px 0 0' }}>
                📞 {order.deliveryAgent.phone}
              </p>
            )}
          </div>
          {order.deliveryAgent.phone && (
            <a href={`tel:${order.deliveryAgent.phone}`} style={{
              width: '40px', height: '40px', borderRadius: '50%', backgroundColor: '#E8F5EE',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem',
              textDecoration: 'none', flexShrink: 0,
            }}>📞</a>
          )}
        </div>
      )}

      {/* Delivery Map */}
      <div style={{ backgroundColor: 'white', borderRadius: '16px', overflow: 'hidden', border: '1px solid #EDE8E0', marginBottom: '20px' }}>
        <DeliveryMap
          restaurantCoords={restaurantCoords}
          customerCoords={customerCoords}
          agentCoords={agentLocation}
          showRoute={['picked-up', 'ready', 'out-for-delivery'].includes(order.status)}
          vehicleType={order.deliveryAgent?.vehicleType || order.agentVehicleType || ''}
        />
      </div>

      {/* Order Details */}
      <div style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: '0 2px 8px rgba(26,18,8,0.08)', border: '1px solid #EDE8E0', padding: '24px', marginBottom: '20px' }}>
        {/* Restaurant info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '16px', marginBottom: '20px', paddingBottom: '20px', borderBottom: '1px solid #F0EDE8', flexWrap: 'wrap' }}>
          <div style={{
            width: '56px', height: '56px', backgroundColor: '#FFF0E6', borderRadius: '14px',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.75rem', flexShrink: 0,
          }}>🏪</div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', margin: 0 }}>
              {order.restaurantName || 'Restaurant'}
            </h3>
            <p style={{ color: '#9C9189', fontSize: '0.8rem', margin: '2px 0 0' }}>
              {eta ? `Estimated: ${eta}` : 'Delivery ASAP'}
            </p>
          </div>
          <div style={{ textAlign: 'right' }}>
            <div style={{ fontWeight: 800, fontSize: '1.5rem', color: '#E8640C' }}>₹{order.totalAmount}</div>
            <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 600, textTransform: 'uppercase' }}>
              {order.paymentMethod === 'UPI'
                ? (order.paymentStatus === 'verified' ? '✅ UPI Verified' : '💳 UPI Payment')
                : order.paymentMethod === 'COD' ? 'Cash on Delivery' : 'Paid Online'}
            </div>
          </div>
        </div>

        {/* Invoice Style Breakdown */}
        <div style={{ marginBottom: '24px', backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '12px', border: '1px solid #F3F4F6' }}>
          <h4 style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
            Billing Transparency
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem' }}>
              <span style={{ color: '#6B7280' }}>Original Total</span>
              <span style={{ color: '#1A1208', textDecoration: 'line-through' }}>₹{order.originalSubtotal || order.subtotal}</span>
            </div>
            {order.itemOfferSavings > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#059669' }}>
                <span style={{ fontWeight: 600 }}>Item Offer Savings</span>
                <span style={{ fontWeight: 700 }}>-₹{order.itemOfferSavings}</span>
              </div>
            )}
            {order.promoDiscount > 0 && (
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', color: '#E8640C' }}>
                <span style={{ fontWeight: 600 }}>Promo ({order.promoCode})</span>
                <span style={{ fontWeight: 700 }}>-₹{order.promoDiscount}</span>
              </div>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.9rem', borderTop: '1px solid #E5E7EB', paddingTop: '8px', marginTop: '4px' }}>
              <span style={{ fontWeight: 800, color: '#1A1208' }}>Final Amount Paid</span>
              <span style={{ fontWeight: 900, color: '#1A1208' }}>₹{order.totalAmount}</span>
            </div>
          </div>
        </div>

        {/* Order items */}
        <div style={{ marginBottom: '20px' }}>
          <h4 style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '12px' }}>
            Order Items
          </h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {order.items?.map((item, idx) => (
              <div key={`order-item-${item.name}-${idx}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.875rem', padding: '4px 0' }}>
                <span style={{ color: '#5C5249' }}>
                  <span style={{ fontWeight: 600, color: '#1A1208', marginRight: '8px' }}>{item.quantity}×</span>
                  {item.name}
                </span>
                <span style={{ color: '#5C5249', fontWeight: 500 }}>₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Rewards row */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
          <div style={{
            backgroundColor: '#FFF7ED', border: '1px solid #FED7AA', borderRadius: '10px',
            padding: '12px', display: 'flex', alignItems: 'center', gap: '8px',
            fontSize: '0.8rem', fontWeight: 600, color: '#92400E',
          }}>
            <span style={{ fontSize: '1.1rem' }}>🪙</span>
            {order.coinsEarned || 0} coins earned
          </div>
          <div style={{
            backgroundColor: '#E8F5EE', border: '1px solid #A7F3D0', borderRadius: '10px',
            padding: '12px', display: 'flex', alignItems: 'center', gap: '8px',
            fontSize: '0.8rem', fontWeight: 600, color: '#065F46',
          }}>
            <span style={{ fontSize: '1.1rem' }}>🌿</span>
            {order.carbonFootprint || 0}g CO₂
          </div>
        </div>
      </div>

      {/* Action buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        {order.status === 'delivered' && (
          <button
            onClick={() => navigate(`/restaurants/${order.restaurantId}`)}
            style={{
              flex: 1, padding: '14px 20px', backgroundColor: '#E8640C', color: 'white',
              border: 'none', borderRadius: '14px', fontWeight: 700, fontSize: '0.9rem',
              cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
            }}
          >
            🔄 Reorder from {order.restaurantName || 'Restaurant'}
          </button>
        )}
        <button
          onClick={() => window.open('mailto:support@pottuparu.com', '_blank')}
          style={{
            flex: order.status === 'delivered' ? 'none' : 1,
            padding: '14px 20px', backgroundColor: 'white', color: '#5C5249',
            border: '1px solid #EDE8E0', borderRadius: '14px', fontWeight: 600,
            fontSize: '0.9rem', cursor: 'pointer', fontFamily: 'inherit',
          }}
        >
          💬 Need Help?
        </button>
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default OrderTrackingPage;
