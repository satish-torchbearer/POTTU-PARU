import React, { useEffect, useState, useCallback } from 'react';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, orderBy, doc, updateDoc, onSnapshot, getDocs } from 'firebase/firestore';
import OrderCard from '../../../components/restaurant/OrderCard';

const TABS = [
  { id: 'all', label: '📋 All Orders', color: null },
  { id: 'pending', label: '🔔 Pending', color: '#F5A623' },
  { id: 'payment_verify', label: '💳 Payment Verify', color: '#D97706' },
  { id: 'payment_received', label: '✅ Payment Received', color: '#059669' },
  { id: 'payment_failed', label: '❌ Payment Failed', color: '#DC2626' },
  { id: 'confirmed', label: '✔️ Confirmed', color: '#3B82F6' },
  { id: 'preparing', label: '🍳 Preparing', color: '#E8640C' },
  { id: 'ready', label: '📦 Ready', color: '#2D6A4F' },
  { id: 'delivered', label: '🎉 Completed', color: '#065F46' },
  { id: 'pending-restaurant-decision', label: '⚠️ Delivery Issues', color: '#D97706' },
];

const RestaurantOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]); // For badge counts
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantOwnerId, setRestaurantOwnerId] = useState(null);

  // Fetch restaurant ID once
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) return;

    const findRestaurant = async () => {
      const restaurantQuery = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
      const restaurantSnap = await getDocs(restaurantQuery);
      if (!restaurantSnap.empty) {
        setRestaurantId(restaurantSnap.docs[0].id);
        setRestaurantOwnerId(uid);
      } else {
        setLoading(false); // No restaurant found — stop loading
      }
    };
    findRestaurant();
  }, []);

  // Real-time listener for ALL orders (used for badge counts + filtering)
  useEffect(() => {
    if (!restaurantId || !restaurantOwnerId) return;
    setLoading(true);

    // Query by restaurantOwnerId to match Firestore security rules
    const ordersQuery = query(
      collection(db, 'orders'),
      where('restaurantOwnerId', '==', restaurantOwnerId)
    );

    const unsubscribe = onSnapshot(ordersQuery, (ordersSnap) => {
      const fetchedOrders = ordersSnap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() }));

      // Sort by newest first
      fetchedOrders.sort((a, b) => {
        const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (new Date(a.createdAt).getTime() || 0);
        const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (new Date(b.createdAt).getTime() || 0);
        return timeB - timeA;
      });

      setAllOrders(fetchedOrders);
      setLoading(false);
    }, (error) => {
      console.error('Orders snapshot error:', error);
      // Fallback: try querying by restaurantId (for older orders without restaurantOwnerId)
      const fallbackQuery = query(
        collection(db, 'orders'),
        where('restaurantId', '==', restaurantId)
      );
      onSnapshot(fallbackQuery, (snap) => {
        const fetchedOrders = snap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() }));
        fetchedOrders.sort((a, b) => {
          const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (new Date(a.createdAt).getTime() || 0);
          const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (new Date(b.createdAt).getTime() || 0);
          return timeB - timeA;
        });
        setAllOrders(fetchedOrders);
        setLoading(false);
      }, (fallbackError) => {
        console.error('Fallback orders query also failed:', fallbackError);
        setAllOrders([]);
        setLoading(false);
      });
    });

    return () => unsubscribe();
  }, [restaurantId, restaurantOwnerId]);

  // Filter orders based on active tab
  useEffect(() => {
    let filtered = [...allOrders];

    switch (activeTab) {
      case 'all':
        break;
      case 'pending':
        filtered = allOrders.filter(o => o.status === 'pending');
        break;
      case 'payment_verify':
        filtered = allOrders.filter(o =>
          o.paymentMethod === 'UPI' &&
          (o.paymentStatus === 'verification_pending' || o.paymentStatus === 'verifying')
        );
        break;
      case 'payment_received':
        filtered = allOrders.filter(o =>
          o.paymentMethod === 'UPI' && o.paymentStatus === 'verified'
        );
        break;
      case 'payment_failed':
        filtered = allOrders.filter(o =>
          o.paymentMethod === 'UPI' &&
          (o.paymentStatus === 'rejected' || o.paymentStatus === 'failed')
        );
        break;
      case 'confirmed':
        filtered = allOrders.filter(o => o.status === 'confirmed');
        break;
      case 'preparing':
        filtered = allOrders.filter(o => o.status === 'preparing');
        break;
      case 'ready':
        filtered = allOrders.filter(o => o.status === 'ready');
        break;
      case 'delivered':
        filtered = allOrders.filter(o => o.status === 'delivered');
        break;
      case 'pending-restaurant-decision':
        filtered = allOrders.filter(o => o.status === 'pending-restaurant-decision');
        break;
      default:
        filtered = allOrders.filter(o => o.status === activeTab);
    }

    setOrders(filtered);
  }, [activeTab, allOrders]);

  // Badge counts
  const getTabCount = (tabId) => {
    switch (tabId) {
      case 'all': return allOrders.length;
      case 'pending': return allOrders.filter(o => o.status === 'pending').length;
      case 'payment_verify': return allOrders.filter(o => o.paymentMethod === 'UPI' && (o.paymentStatus === 'verification_pending' || o.paymentStatus === 'verifying')).length;
      case 'payment_received': return allOrders.filter(o => o.paymentMethod === 'UPI' && o.paymentStatus === 'verified').length;
      case 'payment_failed': return allOrders.filter(o => o.paymentMethod === 'UPI' && (o.paymentStatus === 'rejected' || o.paymentStatus === 'failed')).length;
      case 'confirmed': return allOrders.filter(o => o.status === 'confirmed').length;
      case 'preparing': return allOrders.filter(o => o.status === 'preparing').length;
      case 'ready': return allOrders.filter(o => o.status === 'ready').length;
      case 'delivered': return allOrders.filter(o => o.status === 'delivered').length;
      case 'pending-restaurant-decision': return allOrders.filter(o => o.status === 'pending-restaurant-decision').length;
      default: return 0;
    }
  };

  const handleStatusUpdate = async (orderId, status, extraData = {}) => {
    try {
      await updateDoc(doc(db, 'orders', orderId), {
        status,
        updatedAt: new Date().toISOString(),
        ...extraData
      });
    } catch (error) {
      alert('Failed to update status');
    }
  };

  const handleRefresh = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 500);
  };

  // Payment stats
  const pendingVerifyCount = allOrders.filter(o => o.paymentMethod === 'UPI' && (o.paymentStatus === 'verification_pending' || o.paymentStatus === 'verifying')).length;
  const verifiedCount = allOrders.filter(o => o.paymentMethod === 'UPI' && o.paymentStatus === 'verified').length;
  const failedCount = allOrders.filter(o => o.paymentMethod === 'UPI' && (o.paymentStatus === 'rejected' || o.paymentStatus === 'failed')).length;
  const upiTotal = allOrders.filter(o => o.paymentMethod === 'UPI' && o.paymentStatus === 'verified').reduce((s, o) => s + (o.totalAmount || 0), 0);
  const codTotal = allOrders.filter(o => o.paymentMethod === 'COD' && o.status === 'delivered').reduce((s, o) => s + (o.totalAmount || 0), 0);

  if (loading && allOrders.length === 0) return <div className="p-8 text-center text-gray-500">Loading orders...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px', flexWrap: 'wrap', gap: '12px' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: 'var(--text-primary)', margin: 0 }}>Orders Management</h1>
        <button 
          onClick={handleRefresh} 
          style={{ backgroundColor: '#FFF7ED', color: '#EA580C', padding: '8px 16px', borderRadius: '8px', border: '1px solid #FFEDD5', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.2s', display: 'flex', alignItems: 'center', gap: '8px' }}
        >
          {loading ? 'Refreshing...' : '🔄 Refresh List'}
        </button>
      </div>

      {/* ═══ PAYMENT DASHBOARD STATS ═══ */}
      <div style={{
        display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '10px',
        marginBottom: '24px', padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '14px', border: '1px solid #E5E7EB',
      }}>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#D97706' }}>{pendingVerifyCount}</div>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#92400E', textTransform: 'uppercase' }}>⏳ Pending Verify</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>{verifiedCount}</div>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#065F46', textTransform: 'uppercase' }}>✅ Verified</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#DC2626' }}>{failedCount}</div>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#991B1B', textTransform: 'uppercase' }}>❌ Failed</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#059669' }}>₹{upiTotal}</div>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#065F46', textTransform: 'uppercase' }}>💳 UPI Revenue</div>
        </div>
        <div style={{ textAlign: 'center', padding: '10px' }}>
          <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#E8640C' }}>₹{codTotal}</div>
          <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9A3412', textTransform: 'uppercase' }}>💵 COD Revenue</div>
        </div>
      </div>

      {/* ═══ TABS ═══ */}
      <div style={{ display: 'flex', overflowX: 'auto', gap: '6px', marginBottom: '32px', paddingBottom: '8px', borderBottom: '1px solid #E5E7EB' }}>
        {TABS.map(tab => {
          const count = getTabCount(tab.id);
          const isActive = activeTab === tab.id;
          const isUrgent = ['payment_verify', 'pending'].includes(tab.id) && count > 0;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                whiteSpace: 'nowrap', padding: '10px 16px', borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem',
                cursor: 'pointer', transition: 'all 0.2s', border: '1.5px solid',
                backgroundColor: isActive ? (tab.color || 'var(--text-primary)') : 'var(--bg-secondary)',
                color: isActive ? '#fff' : 'var(--text-secondary)',
                borderColor: isActive ? (tab.color || 'var(--text-primary)') : 'var(--border-color)',
                display: 'flex', alignItems: 'center', gap: '6px',
                animation: isUrgent && !isActive ? 'pulse 2s infinite' : 'none',
                fontFamily: 'inherit',
              }}
            >
              {tab.label}
              {count > 0 && (
                <span style={{
                  backgroundColor: isActive ? 'rgba(255,255,255,0.3)' : (isUrgent ? '#DC2626' : '#9CA3AF'),
                  color: isActive ? '#fff' : '#fff',
                  fontSize: '0.6rem', fontWeight: 800,
                  padding: '2px 6px', borderRadius: '9999px',
                  minWidth: '18px', textAlign: 'center',
                }}>
                  {count}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ═══ ORDERS LIST ═══ */}
      {orders.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 24px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>
            {activeTab === 'payment_verify' ? '💳' : activeTab === 'payment_received' ? '✅' : activeTab === 'payment_failed' ? '❌' : '📋'}
          </div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0' }}>
            {activeTab === 'payment_verify' ? 'No payments to verify' :
             activeTab === 'payment_received' ? 'No verified payments yet' :
             activeTab === 'payment_failed' ? 'No failed payments' :
             'No orders found'}
          </h2>
          <p style={{ color: '#6B7280', margin: 0 }}>
            {activeTab === 'payment_verify' ? 'All UPI payments have been verified.' :
             'There are no orders matching this status right now.'}
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gap: '16px', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 400px), 1fr))' }}>
          {orders.map(order => (
            <OrderCard 
              key={order._id || order.id} 
              order={order} 
              onStatusUpdate={handleStatusUpdate} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RestaurantOrdersPage;
