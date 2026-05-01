import React, { useEffect, useState } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs, getDoc, doc } from 'firebase/firestore';

const AgentHistoryPage = () => {
  const [historyData, setHistoryData] = useState({
    orders: [],
    lifetimeEarnings: 0,
    todayEarnings: 0,
    weeklyEarnings: 0,
    monthlyEarnings: 0,
    totalDeliveries: 0
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) return;

        const snap = await getDocs(query(
          collection(db, 'orders'),
          where('deliveryAgentId', '==', uid),
          where('status', '==', 'delivered')
        ));

        let orders = snap.docs.map(d => ({
          id: d.id, 
          ...d.data(),
          _date: d.data().createdAt?.toDate 
            ? d.data().createdAt.toDate() 
            : new Date(d.data().createdAt)
        }));

        // Sort newest first
        orders = orders.sort((a, b) => b._date - a._date);

        // Time boundaries
        const now = new Date();
        const todayStart = new Date(now); todayStart.setHours(0,0,0,0);
        const weekStart = new Date(now); weekStart.setDate(weekStart.getDate() - 7);
        const monthStart = new Date(now); monthStart.setDate(weekStart.getDate() - 30);

        const getEarnings = (o) => o.deliveryFee || o.totalAmount || 0;

        const todayOrders = orders.filter(o => o._date >= todayStart);
        const weekOrders = orders.filter(o => o._date >= weekStart);
        const monthOrders = orders.filter(o => o._date >= monthStart);

        setHistoryData({
          orders,
          lifetimeEarnings: orders.reduce((s, o) => s + getEarnings(o), 0),
          todayEarnings: todayOrders.reduce((s, o) => s + getEarnings(o), 0),
          weeklyEarnings: weekOrders.reduce((s, o) => s + getEarnings(o), 0),
          monthlyEarnings: monthOrders.reduce((s, o) => s + getEarnings(o), 0),
          totalDeliveries: orders.length
        });

      } catch (error) {
        console.error('Failed to fetch history', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  const formatDate = (date) => {
    return date.toLocaleDateString('en-IN', {
      day: '2-digit', month: '2-digit', year: 'numeric'
    });
  };

  const formatTime = (date) => {
    return date.toLocaleTimeString('en-IN', {
      hour: '2-digit', minute: '2-digit'
    });
  };

  if (loading) return <div style={{ padding: '32px', textAlign: 'center', color: '#9C9189', fontWeight: 700 }}>Loading history...</div>;

  return (
    <div style={{
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden'
    }}>
      <div style={{ marginBottom: '24px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>Delivery History</h1>
        <p style={{ color: '#9C9189', fontSize: '0.8rem', fontWeight: 600 }}>Track your performance and payouts</p>
      </div>

      {/* Earnings Grid — real calculated values */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
        gap: '12px', 
        marginBottom: '32px' 
      }}>
        {[
          { label: 'Today', value: historyData.todayEarnings, color: '#2D6A4F' },
          { label: 'Weekly', value: historyData.weeklyEarnings, color: '#1A1208' },
          { label: 'Monthly', value: historyData.monthlyEarnings, color: '#1A1208' },
          { label: 'Lifetime', value: historyData.lifetimeEarnings, color: '#E8640C' },
        ].map(item => (
          <div key={item.label} style={{ backgroundColor: 'white', padding: '16px', borderRadius: '12px', border: '1px solid #EDE8E0', minWidth: 0 }}>
            <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', marginBottom: '4px' }}>{item.label}</div>
            <div style={{ fontSize: '1.25rem', fontWeight: 700, color: item.color }}>₹{item.value}</div>
          </div>
        ))}
      </div>

      {historyData.orders.length === 0 ? (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          border: '1px solid #EDE8E0',
          padding: '48px 24px',
          textAlign: 'center',
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '16px' }}>📝</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: '8px' }}>No deliveries yet</h2>
          <p style={{ color: '#9C9189' }}>Your completed deliveries will appear here.</p>
        </div>
      ) : (
        <div style={{
          backgroundColor: 'white',
          borderRadius: '16px',
          border: '1px solid #EDE8E0',
          overflow: 'hidden',
        }}>
          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
              <thead>
                <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #EDE8E0' }}>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Date</th>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Time</th>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Restaurant</th>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap' }}>Customer Area</th>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', textAlign: 'right' }}>Earnings</th>
                  <th style={{ padding: '12px 16px', fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.05em', whiteSpace: 'nowrap', textAlign: 'center' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {historyData.orders.map(order => (
                  <tr key={order.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '12px 16px', fontSize: '0.85rem', fontWeight: 600, color: '#1A1208', whiteSpace: 'nowrap' }}>
                      {formatDate(order._date)}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.8rem', color: '#9C9189', whiteSpace: 'nowrap' }}>
                      {formatTime(order._date)}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.85rem', fontWeight: 700, color: '#1A1208' }}>
                      {order.restaurantName || 'Restaurant'}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.85rem', color: '#5C5249' }}>
                      {order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}
                    </td>
                    <td style={{ padding: '12px 16px', fontSize: '0.85rem', fontWeight: 800, color: '#E8640C', textAlign: 'right' }}>
                      ₹{order.deliveryFee || order.totalAmount || 0}
                    </td>
                    <td style={{ padding: '12px 16px', textAlign: 'center' }}>
                      <span style={{
                        display: 'inline-block',
                        backgroundColor: '#D1FAE5',
                        color: '#065F46',
                        fontSize: '0.65rem',
                        fontWeight: 700,
                        padding: '4px 8px',
                        borderRadius: '6px',
                        textTransform: 'uppercase',
                      }}>
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentHistoryPage;
