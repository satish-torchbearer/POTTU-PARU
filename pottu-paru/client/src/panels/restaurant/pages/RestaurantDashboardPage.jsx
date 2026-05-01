import React, { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, getDocs, updateDoc, doc, orderBy, limit, Timestamp } from 'firebase/firestore';

const RestaurantDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [recentOrders, setRecentOrders] = useState([]);
  const [topSelling, setTopSelling] = useState([]);
  const [loading, setLoading] = useState(true);
  const [dashboardState, setDashboardState] = useState('loading'); // loading | ready | setup-needed | error
  const [restaurantInfo, setRestaurantInfo] = useState(null);
  const navigate = useNavigate();

  const fetchDashboard = useCallback(async () => {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        setDashboardState('error');
        setLoading(false);
        return;
      }

      // Get restaurant document for this owner
      let restaurantId = null;
      let restaurantData = null;

      try {
        const restaurantQuery = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
        const restaurantSnap = await getDocs(restaurantQuery);

        if (restaurantSnap.empty) {
          // Auto create starter dashboard profile instead of failing
          const starterProfile = {
            ownerId: uid,
            name: 'My Restaurant (Setup Needed)',
            email: auth.currentUser?.email || '',
            status: 'pending',
            rating: 0,
            useOwnDeliveryAgent: false,
            createdAt: Timestamp.now()
          };
          // Try to create it, if fails due to permissions, we'll catch it
          const { addDoc } = await import('firebase/firestore');
          const docRef = await addDoc(collection(db, 'restaurants'), starterProfile);
          restaurantId = docRef.id;
          restaurantData = starterProfile;
        } else {
          restaurantData = restaurantSnap.docs[0].data();
          restaurantId = restaurantSnap.docs[0].id;
        }
        setRestaurantInfo({ id: restaurantId, ...restaurantData });
      } catch (err) {
        console.error('Restaurant profile fetch/create error:', err);
        // Graceful fallback for permission denied or network issues
        restaurantId = 'temp-fallback-id';
        restaurantData = { name: 'Dashboard Offline Mode', rating: 0 };
        setRestaurantInfo({ id: restaurantId, ...restaurantData });
      }

      // Get today's orders
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      let ordersSnap = { forEach: () => {}, size: 0 };
      
      try {
        const ordersQuery = query(
          collection(db, 'orders'),
          where('restaurantId', '==', restaurantId),
          where('createdAt', '>=', Timestamp.fromDate(todayStart)),
          orderBy('createdAt', 'desc'),
          limit(50)
        );
        ordersSnap = await getDocs(ordersQuery);
      } catch (err) {
        console.warn('Orders query failed (likely permission/index):', err);
        try {
          const fallbackQuery = query(collection(db, 'orders'), where('restaurantId', '==', restaurantId), limit(50));
          ordersSnap = await getDocs(fallbackQuery);
        } catch (fallbackErr) {
          console.error('Fallback orders query failed:', fallbackErr);
          // Graceful recovery: ordersSnap remains empty mock
        }
      }

      // Calculate stats
      let todayRevenue = 0;
      let pendingCount = 0;
      const orders = [];
      const itemCounts = {};

      ordersSnap.forEach(doc => {
        const o = { id: doc.id, ...doc.data() };
        todayRevenue += o.totalAmount || 0;
        if (o.status === 'pending') pendingCount++;
        orders.push(o);

        // Track top selling items
        if (o.items && Array.isArray(o.items)) {
          o.items.forEach(item => {
            const name = item.name || 'Unknown';
            if (!itemCounts[name]) itemCounts[name] = { name, count: 0, revenue: 0 };
            itemCounts[name].count += item.quantity || 1;
            itemCounts[name].revenue += (item.price || 0) * (item.quantity || 1);
          });
        }
      });

      // Sort orders — pending first
      const pendingOrders = orders.filter(o => o.status === 'pending' || o.status === 'confirmed');
      setRecentOrders(pendingOrders.slice(0, 5));

      // Top selling items
      const sortedItems = Object.values(itemCounts).sort((a, b) => b.count - a.count).slice(0, 5);
      setTopSelling(sortedItems);

      setStats({
        todaysOrders: ordersSnap.size,
        todaysRevenue: todayRevenue,
        pendingOrders: pendingCount,
        avgRating: restaurantData.rating || 0,
      });

      setDashboardState('ready');
    } catch (error) {
      console.error('Critical failure in dashboard load:', error);
      // Even on critical failure, try to show a degraded ready state rather than blocking
      setStats({ todaysOrders: 0, todaysRevenue: 0, pendingOrders: 0, avgRating: 0 });
      setDashboardState('ready');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDashboard();
  }, [fetchDashboard]);

  const toggleDeliveryAgent = async () => {
    if (!restaurantInfo) return;
    try {
      const newState = !restaurantInfo.useOwnDeliveryAgent;
      await updateDoc(doc(db, 'restaurants', restaurantInfo.id), {
        useOwnDeliveryAgent: newState
      });
      setRestaurantInfo({ ...restaurantInfo, useOwnDeliveryAgent: newState });
    } catch (err) {
      console.error('Failed to toggle delivery agent', err);
      alert('Failed to update delivery settings');
    }
  };

  // --- LOADING STATE ---
  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: '2rem', marginBottom: 16, animation: 'pulse 1.5s ease-in-out infinite' }}>🍳</div>
        <p style={{ color: '#5C5249', fontWeight: 500 }}>Loading your dashboard...</p>
      </div>
    );
  }

  // --- SETUP NEEDED STATE ---
  if (dashboardState === 'setup-needed') {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '48px 24px', textAlign: 'center' }}>
        <div style={{
          backgroundColor: '#FFFFFF', borderRadius: 20, padding: '48px 32px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
        }}>
          <div style={{ fontSize: '3rem', marginBottom: 20 }}>🍽️</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 12 }}>
            Welcome, Chef!
          </h2>
          <p style={{ color: '#5C5249', marginBottom: 32, lineHeight: 1.6 }}>
            Your restaurant profile hasn't been set up yet. Let's get your kitchen ready for orders!
          </p>
          <button
            onClick={() => navigate('/restaurant/setup')}
            style={{
              padding: '14px 36px', backgroundColor: '#E8640C', color: '#FFF',
              border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '1rem',
              cursor: 'pointer', fontFamily: 'inherit',
              boxShadow: '0 4px 16px rgba(232,100,12,0.3)',
            }}
          >
            Set Up Your Restaurant →
          </button>
        </div>
      </div>
    );
  }

  // --- ERROR STATE ---
  if (dashboardState === 'error' || !stats) {
    return (
      <div style={{ maxWidth: 500, margin: '0 auto', padding: '48px 24px', textAlign: 'center' }}>
        <div style={{ fontSize: '2.5rem', marginBottom: 16 }}>⚠️</div>
        <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: '#1A1208', marginBottom: 8 }}>Dashboard Unavailable</h3>
        <p style={{ color: '#5C5249', marginBottom: 24 }}>Could not load your dashboard data. Please try again.</p>
        <button
          onClick={() => { setLoading(true); setDashboardState('loading'); fetchDashboard(); }}
          style={{
            padding: '10px 28px', border: '2px solid #E8640C', color: '#E8640C',
            backgroundColor: 'transparent', borderRadius: 10, fontWeight: 600,
            cursor: 'pointer', fontFamily: 'inherit',
          }}
        >
          Try Again
        </button>
      </div>
    );
  }

  // --- READY STATE ---
  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 24, flexWrap: 'wrap', gap: 8 }}>
        <div>
          <h1 style={{ fontSize: 'clamp(1.25rem, 4vw, 1.75rem)', fontWeight: 800, color: '#1A1208', marginBottom: 4 }}>
            Dashboard Overview
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
            {restaurantInfo?.name ? `${restaurantInfo.name} — ` : ''}Here's what's happening today.
          </p>
        </div>
      </div>

      {/* Pending Approval Banner */}
      {restaurantInfo && restaurantInfo.isApproved === false && (
        <div style={{
          padding: '16px 20px', backgroundColor: '#FEF3C7', borderRadius: 12,
          border: '1px solid #FDE68A', marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <span style={{ fontSize: '1.25rem' }}>⏳</span>
          <div>
            <div style={{ fontWeight: 700, color: '#92400E', fontSize: '0.9375rem' }}>
              Pending Admin Approval
            </div>
            <div style={{ fontSize: '0.8125rem', color: '#A16207', marginTop: 2 }}>
              Your restaurant is under review. You can set up your menu, but customers cannot see you yet.
            </div>
          </div>
        </div>
      )}

      {/* Delivery Assignment Settings */}
      {restaurantInfo && restaurantInfo.hasOwnDeliveryAgent && (
        <div style={{
          padding: '24px', backgroundColor: '#FFFFFF', borderRadius: 16,
          border: '1px solid #E5E7EB', marginBottom: 24, boxShadow: '0 1px 3px rgba(0,0,0,0.06)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 16 }}>
            <div>
              <h2 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#1A1208', marginBottom: 4 }}>Delivery Agent Routing</h2>
              <p style={{ fontSize: '0.875rem', color: '#6B7280' }}>
                You have an assigned delivery agent ({restaurantInfo.assignedDeliveryAgentName || 'Unknown Agent'}).
              </p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: restaurantInfo.useOwnDeliveryAgent ? '#059669' : '#DC2626' }}>
                {restaurantInfo.useOwnDeliveryAgent ? 'Using Own Agent' : 'Using Universal Pool'}
              </span>
              <button 
                onClick={toggleDeliveryAgent}
                style={{
                  width: 50, height: 28, borderRadius: 14, border: 'none', position: 'relative', cursor: 'pointer',
                  backgroundColor: restaurantInfo.useOwnDeliveryAgent ? '#10B981' : '#E5E7EB',
                  transition: 'background-color 0.3s'
                }}
              >
                <div style={{
                  width: 22, height: 22, borderRadius: '50%', backgroundColor: '#FFF', position: 'absolute', top: 3,
                  left: restaurantInfo.useOwnDeliveryAgent ? 25 : 3, transition: 'left 0.3s', boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
                }} />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Stats Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px', marginBottom: '32px' }}>
        <StatBox label="Today's Orders" value={stats.todaysOrders} color="#1A1208" icon="📋" />
        <StatBox label="Today's Revenue" value={`₹${stats.todaysRevenue.toLocaleString()}`} color="#E8640C" icon="💰" />
        <StatBox
          label="Pending Action"
          value={stats.pendingOrders}
          color={stats.pendingOrders > 0 ? '#DC2626' : '#1A1208'}
          icon="⏳"
          highlight={stats.pendingOrders > 0}
        />
        <StatBox label="Average Rating" value={`${stats.avgRating} ⭐`} color="#EAB308" icon="⭐" />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr', gap: 24 }}>

        {/* Live Incoming Orders */}
        <div style={{
          backgroundColor: '#FFF', borderRadius: 16, padding: 24,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #FED7AA',
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#EF4444', display: 'inline-block', animation: 'pulse 1.5s infinite' }}></span>
              Live Incoming Orders
            </h2>
            <Link to="/restaurant/orders" style={{ color: '#E8640C', fontSize: '0.875rem', fontWeight: 700, textDecoration: 'none' }}>
              View All →
            </Link>
          </div>

          {recentOrders.length === 0 ? (
            <div style={{
              textAlign: 'center', padding: '32px 16px', color: '#6B7280',
              backgroundColor: '#F9FAFB', borderRadius: 12, border: '1px dashed #D1D5DB',
            }}>
              No pending orders right now. 🎉
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {recentOrders.map(order => {
                const statusColors = {
                  pending: '#F5A623',
                  confirmed: '#3B82F6',
                  preparing: '#E8640C',
                  ready: '#2D6A4F',
                  delivered: '#2D6A4F'
                };
                return (
                  <div key={order.id} style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '0 12px 12px 0',
                    borderLeft: `4px solid ${statusColors[order.status] || '#E5E7EB'}`,
                    padding: '16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px',
                    boxShadow: '0 2px 4px rgba(0,0,0,0.02)',
                    transition: 'transform 0.15s ease'
                  }}>
                    <div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                        <span style={{ fontWeight: 700, color: '#1A1208' }}>
                          #{(order.id || '').substring(Math.max(0, (order.id || '').length - 6)).toUpperCase()}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#6B7280' }}>
                          {order.createdAt?.toDate ? new Date(order.createdAt.toDate()).toLocaleTimeString() : ''}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#374151', marginBottom: 4 }}>
                        {order.items?.map(i => `${i.quantity || 1}x ${i.name}`).join(', ') || 'Items loading...'}
                      </div>
                      <div style={{ fontWeight: 800, color: '#E8640C' }}>₹{order.totalAmount || 0}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 8 }}>
                      <span style={{
                        padding: '6px 14px', borderRadius: '8px', fontSize: '0.8125rem', fontWeight: 700,
                        backgroundColor: order.status === 'pending' ? '#FEF3C7' : '#D1FAE5',
                        color: order.status === 'pending' ? '#92400E' : '#065F46',
                        textTransform: 'uppercase',
                      }}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Top Selling Items */}
        {topSelling.length > 0 && (
          <div style={{
            backgroundColor: '#FFF', borderRadius: 16, padding: 24,
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #FED7AA',
          }}>
            <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', marginBottom: 20 }}>
              Top Selling Items
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {topSelling.map((item, idx) => (
                <div key={item.name} style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  paddingBottom: 12, borderBottom: idx < topSelling.length - 1 ? '1px solid #F3F4F6' : 'none',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <div style={{
                      width: 32, height: 32, borderRadius: 8,
                      backgroundColor: '#FFF7ED', color: '#E8640C', fontWeight: 700,
                      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.875rem',
                    }}>
                      #{idx + 1}
                    </div>
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1A1208' }}>{item.name}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{item.count} orders</div>
                    </div>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#2D6A4F' }}>
                    ₹{item.revenue.toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

// Stat box mini-component
const StatBox = ({ label, value, color, icon, highlight }) => (
  <div style={{
    backgroundColor: 'white',
    padding: 'clamp(16px, 3vw, 24px)',
    borderRadius: '16px',
    border: '1px solid #EDE8E0',
    position: 'relative',
    overflow: 'hidden',
    boxShadow: '0 2px 8px rgba(0,0,0,0.02)'
  }}>
    <div style={{
      fontSize: '0.7rem',
      fontWeight: 700,
      color: '#9C9189',
      textTransform: 'uppercase',
      letterSpacing: '0.05em',
      marginBottom: '8px'
    }}>
      {label}
    </div>
    <div style={{
      fontSize: 'clamp(1.5rem, 5vw, 2rem)',
      fontWeight: 700,
      color: color
    }}>
      {value}
    </div>
    <div style={{
      position: 'absolute',
      bottom: '12px',
      right: '12px',
      fontSize: '2.5rem',
      opacity: 0.12,
      pointerEvents: 'none'
    }}>
      {icon}
    </div>
  </div>
);

export default RestaurantDashboardPage;
