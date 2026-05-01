import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../../firebase/config';
import { 
  collection, query, where, onSnapshot, 
  doc, getDoc, updateDoc, getDocs 
} from 'firebase/firestore';

const AgentPickupsPage = () => {
  const [pickups, setPickups] = useState([]);
  const [restaurantsMap, setRestaurantsMap] = useState({});
  const [agentProfile, setAgentProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  const [debugInfo, setDebugInfo] = useState('');
  
  const navigate = useNavigate();
  
  const getDeliveryFeeDisplay = (order) => {
    const fee = order.deliveryFee || order.agentEarnings || 0;
    if (fee === 0) return 'Free Delivery';
    return `₹${fee} delivery fee`;
  };

  useEffect(() => {
    // 1. Fetch Agent Identity
    const fetchAgentInfo = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) return;
        const udoc = await getDoc(doc(db, 'users', uid));
        if (udoc.exists()) {
          setAgentProfile(udoc.data());
        }
      } catch (err) {
        console.error("Failed to load agent identity", err);
      }
    };
    fetchAgentInfo();

    // 2. Listen to all restaurants for metadata
    const unsubRests = onSnapshot(collection(db, 'restaurants'), (snap) => {
      const rMap = {};
      snap.forEach(d => {
        rMap[d.id] = { id: d.id, ...d.data() };
      });
      setRestaurantsMap(rMap);
    });

    // 3. Listen to ready orders — the CRITICAL query
    const uid = auth.currentUser?.uid;
    console.log("PICKUPS: Agent UID =", uid);
    
    const qOrders = query(
      collection(db, 'orders'),
      where('status', '==', 'ready')
    );

    const unsubOrders = onSnapshot(qOrders, (snapshot) => {
      console.log("PICKUPS: Raw Firestore snapshot size =", snapshot.size);
      
      const orders = [];
      snapshot.forEach(d => {
        const data = d.data();
        console.log("PICKUPS: Order", d.id, "status=", data.status, "agentId=", data.deliveryAgentId);
        
        // Show orders that have NO agent assigned, or are assigned to me
        if (!data.deliveryAgentId || data.deliveryAgentId === '' || data.deliveryAgentId === uid) {
          orders.push({ _id: d.id, id: d.id, ...data });
        }
      });
      
      console.log("PICKUPS: Filtered orders count =", orders.length);
      setDebugInfo(`Found ${snapshot.size} ready orders, ${orders.length} available for you`);
      setPickups(orders);
      setLoading(false);
    }, (error) => {
      console.error('PICKUPS: Firestore query error:', error.code, error.message);
      setDebugInfo(`Error: ${error.code}`);
      setLoading(false);
    });

    return () => {
      unsubRests();
      unsubOrders();
    };
  }, []);

  const [acceptedMsg, setAcceptedMsg] = useState('');

  const handleAcceptOrder = async (orderId) => {
    try {
      setAcceptingId(orderId);
      
      const agentId = auth.currentUser?.uid;
      const agentName = agentProfile?.name || auth.currentUser?.displayName || 'Delivery Agent';
      const agentPhone = agentProfile?.phone || 'Contact Admin';

      // Generate a secure 4-digit OTP
      const deliveryOtp = Math.floor(1000 + Math.random() * 9000).toString();

      await updateDoc(doc(db, 'orders', orderId), {
        status: 'picked-up',
        deliveryAgentId: agentId,
        deliveryAgentName: agentName,
        deliveryAgentPhone: agentPhone,
        pickedUpAt: new Date().toISOString(),
        deliveryOtp: deliveryOtp
      });

      // Show success toast — agent stays on pickups to accept more orders
      setAcceptedMsg(`Order #${orderId.slice(-6).toUpperCase()} accepted!`);
      setTimeout(() => setAcceptedMsg(''), 3000);
    } catch (error) {
      console.error('PICKUPS: Failed to accept order:', error);
      alert('Failed to accept order. Someone else might have taken it.');
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading) return (
    <div style={{ padding: '32px', textAlign: 'center', color: '#9C9189', fontWeight: 700 }}>
      <div style={{
        width: '32px', height: '32px',
        border: '3px solid #E8640C', borderTopColor: 'transparent',
        borderRadius: '50%',
        animation: 'spin 1s linear infinite',
        margin: '0 auto 12px'
      }} />
      Scanning for Pickups...
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  return (
    <div style={{
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden'
    }}>
      {/* Success Toast */}
      {acceptedMsg && (
        <div style={{ position: 'fixed', top: 70, left: '50%', transform: 'translateX(-50%)', backgroundColor: '#065F46', color: 'white', padding: '12px 24px', borderRadius: 12, fontWeight: 700, fontSize: '0.85rem', zIndex: 9999, boxShadow: '0 8px 24px rgba(0,0,0,0.2)', animation: 'slideDown 0.3s ease' }}>
          ✅ {acceptedMsg}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', margin: 0 }}>Available Pickups</h1>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <button onClick={() => navigate('/agent/active-delivery')} style={{ padding: '6px 14px', backgroundColor: '#E8640C', color: 'white', border: 'none', borderRadius: 8, fontWeight: 700, fontSize: '0.7rem', cursor: 'pointer', fontFamily: 'inherit', textTransform: 'uppercase' }}>View Active →</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#9C9189', fontSize: '0.75rem', fontWeight: 600 }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2D6A4F', animation: 'pulse 1.5s infinite' }}></div>
            Live
          </div>
        </div>
      </div>
      <style>{`@keyframes slideDown { from { opacity:0; transform:translateX(-50%) translateY(-10px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }`}</style>

      {pickups.length === 0 ? (
        <div style={{ 
          backgroundColor: 'white', 
          borderRadius: '16px', 
          border: '1px solid #EDE8E0', 
          padding: '48px 24px', 
          textAlign: 'center',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center'
        }}>
          {/* Animated Radar */}
          <div style={{ position: 'relative', width: '100px', height: '100px', marginBottom: '24px' }}>
            <div style={{
              position: 'absolute', inset: 0,
              borderRadius: '50%',
              border: '2px solid #E8640C',
              opacity: 0.3,
              animation: 'radarPulse 2s ease-out infinite',
            }} />
            <div style={{
              position: 'absolute', inset: '15px',
              borderRadius: '50%',
              border: '2px solid #E8640C',
              opacity: 0.5,
              animation: 'radarPulse 2s ease-out infinite 0.4s',
            }} />
            <div style={{
              position: 'absolute', inset: '30px',
              borderRadius: '50%',
              border: '2px solid #E8640C',
              opacity: 0.7,
              animation: 'radarPulse 2s ease-out infinite 0.8s',
            }} />
            <div style={{
              position: 'absolute', inset: '40px',
              borderRadius: '50%',
              backgroundColor: '#E8640C',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '1rem',
              animation: 'radarCenter 1.5s ease-in-out infinite',
            }}>🛰️</div>
          </div>

          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: '8px' }}>Scanning for Orders</h2>
          
          {/* Animated dots */}
          <div style={{ display: 'flex', gap: '6px', marginBottom: '12px', justifyContent: 'center' }}>
            {[0, 1, 2].map(i => (
              <div key={i} style={{
                width: '8px', height: '8px',
                borderRadius: '50%',
                backgroundColor: '#E8640C',
                animation: `dotBounce 1.4s infinite ease-in-out ${i * 0.16}s`,
              }} />
            ))}
          </div>

          <p style={{ color: '#9C9189', fontSize: '0.875rem', maxWidth: '320px', lineHeight: 1.6, marginBottom: '8px' }}>
            Actively monitoring the dispatch network. When a restaurant marks an order as ready, it will appear here instantly.
          </p>

          <p style={{ color: '#B0A89F', fontSize: '0.75rem', fontStyle: 'italic' }}>
            {debugInfo}
          </p>

          {/* Shimmer placeholder cards */}
          <div style={{ width: '100%', marginTop: '24px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {[1, 2].map(i => (
              <div key={i} style={{
                height: '64px',
                borderRadius: '12px',
                background: 'linear-gradient(90deg, #F3F4F6 25%, #E5E7EB 50%, #F3F4F6 75%)',
                backgroundSize: '200% 100%',
                animation: 'shimmer 1.5s infinite ease-in-out',
              }} />
            ))}
          </div>

          <style>{`
            @keyframes radarPulse {
              0% { transform: scale(0.8); opacity: 0.7; }
              100% { transform: scale(1.4); opacity: 0; }
            }
            @keyframes radarCenter {
              0%, 100% { transform: scale(1); }
              50% { transform: scale(1.15); }
            }
            @keyframes dotBounce {
              0%, 80%, 100% { transform: scale(0.6); opacity: 0.3; }
              40% { transform: scale(1); opacity: 1; }
            }
            @keyframes shimmer {
              0% { background-position: -200% 0; }
              100% { background-position: 200% 0; }
            }
          `}</style>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {pickups.map(order => {
            const rest = restaurantsMap[order.restaurantId];
            
            return (
              <div key={order.id} style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '20px',
                border: '1px solid #EDE8E0',
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
              }}>
                {/* Order Header */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
                      <span style={{
                        backgroundColor: '#D1FAE5', color: '#065F46',
                        padding: '3px 8px', borderRadius: '6px',
                        fontSize: '0.65rem', fontWeight: 700,
                        textTransform: 'uppercase', letterSpacing: '0.05em'
                      }}>Ready for pickup</span>
                      <span style={{ fontSize: '0.75rem', color: '#9C9189', fontWeight: 500 }}>
                        {order.createdAt?.toDate 
                          ? order.createdAt.toDate().toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                          : new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})
                        }
                      </span>
                    </div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', margin: 0 }}>
                      {order.restaurantName || rest?.name || 'Restaurant'}
                    </h3>
                  </div>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#E8640C' }}>
                      ₹{order.totalAmount || 0}
                    </div>
                    <div style={{ fontSize: '0.7rem', color: '#9C9189', fontWeight: 600 }}>
                      {getDeliveryFeeDisplay(order)}
                    </div>
                  </div>
                </div>

                {/* Addresses */}
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1rem', flexShrink: 0 }}>🏪</span>
                    <div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', marginBottom: '2px' }}>Pickup</div>
                      <div style={{ fontSize: '0.8rem', color: '#5C5249', lineHeight: 1.4 }}>
                        {typeof rest?.address === 'string' 
                          ? rest.address 
                          : `${rest?.address?.street || ''}, ${rest?.address?.city || ''}`}
                      </div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', gap: '8px', alignItems: 'flex-start' }}>
                    <span style={{ fontSize: '1rem', flexShrink: 0 }}>👤</span>
                    <div>
                      <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', marginBottom: '2px' }}>Dropoff</div>
                      <div style={{ fontSize: '0.8rem', color: '#5C5249', lineHeight: 1.4 }}>
                        {typeof order.deliveryAddress === 'string'
                          ? order.deliveryAddress
                          : `${order.deliveryAddress?.street || ''}, ${order.deliveryAddress?.city || ''}`}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Items preview */}
                <div style={{ fontSize: '0.8rem', color: '#E8640C', fontWeight: 600, backgroundColor: '#FFF7ED', padding: '8px 12px', borderRadius: '8px' }}>
                  {(order.items || []).map(i => `${i.quantity}× ${i.name}`).join(' • ')}
                </div>

                {/* Accept Button */}
                <button 
                  onClick={() => handleAcceptOrder(order.id)}
                  disabled={acceptingId === order.id}
                  style={{
                    width: '100%',
                    backgroundColor: acceptingId === order.id ? '#9CA3AF' : '#E8640C',
                    color: 'white',
                    padding: '14px',
                    borderRadius: '12px',
                    fontWeight: 800,
                    fontSize: '0.85rem',
                    border: 'none',
                    cursor: acceptingId === order.id ? 'not-allowed' : 'pointer',
                    fontFamily: 'inherit',
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
                  }}
                >
                  {acceptingId === order.id ? '⏳ Accepting...' : '🚀 Accept Order'}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AgentPickupsPage;
