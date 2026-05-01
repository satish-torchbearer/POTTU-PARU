import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { doc, getDoc, collection, getDocs, query, where, limit } from 'firebase/firestore';

const AdminDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  const fetchDashboard = async () => {
    try {
      setError(false);

      // Try reading from platformStats/counters first
      const statsDoc = await getDoc(doc(db, 'platformStats', 'counters'));
      
      if (statsDoc.exists()) {
        const data = statsDoc.data();
        setStats({
          totalCustomers: data.totalCustomers || 0,
          totalRestaurants: data.totalRestaurants || 0,
          totalOrders: data.totalOrders || 0,
          totalGmv: data.totalGMV || data.totalGmv || 0,
          totalAgents: data.totalAgents || 0,
          totalCoins: data.coinsInCirculation || data.totalCoins || 0,
          todaysOrders: data.todaysOrders || 0,
          todaysGmv: data.todaysGmv || data.todaysGMV || 0,
          pendingApprovals: data.pendingApprovals || 0,
          openDisputes: data.openDisputes || 0,
        });
      } else {
        // platformStats doesn't exist — count from collections directly
        const [usersSnap, restaurantsSnap, agentsSnap, ordersSnap] = await Promise.all([
          getDocs(query(collection(db, 'users'), where('role', '==', 'customer'), limit(1000))),
          getDocs(query(collection(db, 'restaurants'), limit(500))),
          getDocs(query(collection(db, 'users'), where('role', '==', 'agent'), limit(500))),
          getDocs(query(collection(db, 'orders'), limit(1000))),
        ]);

        let totalGmv = 0;
        let todaysOrders = 0;
        let todaysGmv = 0;
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        ordersSnap.forEach(d => {
          const data = d.data();
          totalGmv += data.totalAmount || 0;
          // Count today's orders
          const created = data.createdAt?.toDate ? data.createdAt.toDate() : new Date(data.createdAt || 0);
          if (created >= todayStart) {
            todaysOrders++;
            todaysGmv += data.totalAmount || 0;
          }
        });

        // Count pending restaurant approvals
        const pendingApprovals = restaurantsSnap.docs.filter(d => {
          const data = d.data();
          return data.approvalStatus === 'pending' || (!data.isApproved && !data.isSuspended);
        }).length;

        setStats({
          totalCustomers: usersSnap.size,
          totalRestaurants: restaurantsSnap.size,
          totalOrders: ordersSnap.size,
          totalGmv,
          totalAgents: agentsSnap.size,
          totalCoins: 0,
          todaysOrders,
          todaysGmv,
          pendingApprovals,
          openDisputes: 0,
        });
      }
    } catch (err) {
      console.error('Dashboard load failed', err);
      // Show zeros on error rather than infinite loading
      setStats({
        totalCustomers: 0, totalRestaurants: 0, totalOrders: 0,
        totalGmv: 0, totalAgents: 0, totalCoins: 0,
        todaysOrders: 0, todaysGmv: 0, pendingApprovals: 0, openDisputes: 0,
      });
      setError(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  if (loading) {
    return (
      <div style={{ padding: 48, textAlign: 'center' }}>
        <div style={{ fontSize: '2rem', marginBottom: 16 }}>⚙️</div>
        <p style={{ color: '#5C5249', fontWeight: 500 }}>Loading platform overview...</p>
      </div>
    );
  }

  return (
    <div style={{ padding: '0 0 32px 0', width: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: 6 }}>Platform Overview</h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>Real-time metrics and platform health.</p>
      </div>

      {error && (
        <div style={{
          background: '#FEF3C7', color: '#92400E', padding: '12px 20px', borderRadius: 12,
          marginBottom: 24, fontSize: '0.875rem', fontWeight: 500, border: '1px solid #FDE68A',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        }}>
          <span>⚠️ Some data may not be available. Showing cached or zero values.</span>
          <button onClick={() => { setLoading(true); fetchDashboard(); }} style={{
            background: '#E8640C', color: '#FFF', border: 'none', borderRadius: 8,
            padding: '6px 16px', fontWeight: 600, cursor: 'pointer', fontSize: '0.8125rem',
          }}>
            Retry
          </button>
        </div>
      )}

      {/* Today's Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 24 }}>
        <AdminStatCard title="Today's Orders" value={stats.todaysOrders} icon="🛍️" bg="#DBEAFE" iconColor="#2563EB" />
        <AdminStatCard title="Today's GMV" value={`₹${(stats.todaysGmv || 0).toLocaleString()}`} icon="📈" bg="#D1FAE5" iconColor="#059669" />
        <AdminStatCard title="Pending Approvals" value={stats.pendingApprovals} icon="⏳" bg="#FEF3C7" iconColor="#D97706" highlight={stats.pendingApprovals > 0} />
        <AdminStatCard title="Open Disputes" value={stats.openDisputes} icon="🔥" bg="#FEE2E2" iconColor="#DC2626" highlight={stats.openDisputes > 0} />
      </div>

      {/* Total Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 32 }}>
        <AdminStatCard title="Customers" value={stats.totalCustomers} icon="👤" bg="#EDE9FE" iconColor="#7C3AED" />
        <AdminStatCard title="Restaurants" value={stats.totalRestaurants} icon="🏪" bg="#1A1208" iconColor="#FFF" dark />
        <AdminStatCard title="Delivery Agents" value={stats.totalAgents} icon="🛵" bg="#FEF9C3" iconColor="#CA8A04" />
        <AdminStatCard title="Total Orders" value={stats.totalOrders} icon="📦" bg="#FCE7F3" iconColor="#DB2777" />
        <AdminStatCard title="Total GMV" value={`₹${(stats.totalGmv || 0).toLocaleString()}`} icon="💰" bg="#D1FAE5" iconColor="#059669" />
        <AdminStatCard title="Coins Circulating" value={stats.totalCoins} icon="🪙" bg="#FEF9C3" iconColor="#CA8A04" />
      </div>

      {/* Quick Actions */}
      <div style={{
        backgroundColor: '#FFF', borderRadius: 16, padding: 24,
        boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #F3F4F6',
      }}>
        <h3 style={{ fontWeight: 700, color: '#1A1208', marginBottom: 16 }}>Quick Actions</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 12 }}>
          {[
            { label: 'Manage Restaurants', path: '/admin/restaurants', icon: '🏪', color: '#E8640C' },
            { label: 'Manage Users', path: '/admin/users', icon: '👤', color: '#7C3AED' },
            { label: 'Manage Orders', path: '/admin/orders', icon: '📦', color: '#2563EB' },
            { label: 'Manage Agents', path: '/admin/agents', icon: '🛵', color: '#059669' },
            { label: 'Promos & Offers', path: '/admin/promos', icon: '🎉', color: '#DB2777' },
            { label: 'Loyalty Coins', path: '/admin/coins', icon: '🪙', color: '#CA8A04' },
          ].map(action => (
            <a key={action.path} href={action.path} style={{
              display: 'flex', alignItems: 'center', gap: 12, padding: '14px 16px',
              borderRadius: 12, border: '1px solid #F3F4F6', textDecoration: 'none',
              backgroundColor: '#FAFAFA', transition: 'all 0.2s', cursor: 'pointer',
            }}
            onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#FFF7ED'; e.currentTarget.style.borderColor = '#FED7AA'; }}
            onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FAFAFA'; e.currentTarget.style.borderColor = '#F3F4F6'; }}
            >
              <span style={{ fontSize: '1.5rem' }}>{action.icon}</span>
              <span style={{ fontWeight: 600, color: '#1A1208', fontSize: '0.875rem' }}>{action.label}</span>
            </a>
          ))}
        </div>
      </div>
    </div>
  );
};

// Admin stat card component
const AdminStatCard = ({ title, value, icon, bg, iconColor, dark, highlight }) => (
  <div style={{
    backgroundColor: dark ? '#1A1208' : '#FFFFFF',
    padding: '20px 16px', borderRadius: 16,
    boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
    border: highlight ? '2px solid #FCA5A5' : '1px solid #F3F4F6',
    display: 'flex', alignItems: 'center', gap: 14,
  }}>
    <div style={{
      width: 44, height: 44, borderRadius: 12, backgroundColor: bg,
      display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', flexShrink: 0,
    }}>
      {icon}
    </div>
    <div>
      <div style={{
        fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase',
        letterSpacing: '0.05em', marginBottom: 2,
        color: dark ? '#9CA3AF' : (highlight ? '#DC2626' : '#6B7280'),
      }}>
        {title}
      </div>
      <div style={{
        fontSize: '1.375rem', fontWeight: 800,
        color: dark ? '#FFFFFF' : (highlight ? '#DC2626' : '#1A1208'),
      }}>
        {value}
      </div>
    </div>
  </div>
);

export default AdminDashboardPage;
