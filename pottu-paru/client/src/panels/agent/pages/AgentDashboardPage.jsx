import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { db, auth } from '../../../firebase/config';
import { 
  collection, query, where, getDocs, 
  doc, getDoc, updateDoc 
} from 'firebase/firestore';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const AgentDashboardPage = () => {
  const [stats, setStats] = useState({
    todayDeliveries: 0,
    todayEarnings: 0,
    totalDeliveries: 0,
    rating: 0,
    isAvailable: false
  });
  const [activeOrders, setActiveOrders] = useState([]);
  const [pendingIssues, setPendingIssues] = useState([]);
  const [earningsData, setEarningsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return;

      // Get agent metadata from users collection (primary source of truth)
      const userDoc = await getDoc(doc(db, 'users', uid));
      const userData = userDoc.exists() ? userDoc.data() : {};

      // Also check deliveryAgents for extra metadata
      const agentDoc = await getDoc(doc(db, 'deliveryAgents', uid));
      const agentData = agentDoc.exists() ? agentDoc.data() : {};

      const merged = { ...userData, ...agentData };

      // Get ALL delivered orders for this agent (real data, not collection counters)
      const allDeliveredSnap = await getDocs(query(
        collection(db, 'orders'),
        where('deliveryAgentId', '==', uid),
        where('status', '==', 'delivered')
      ));

      const allDelivered = allDeliveredSnap.docs.map(d => {
        const data = d.data();
        const createdAt = data.createdAt?.toDate 
          ? data.createdAt.toDate() 
          : new Date(data.createdAt);
        return { id: d.id, ...data, _date: createdAt };
      });

      // Calculate today's stats
      const todayStart = new Date();
      todayStart.setHours(0, 0, 0, 0);

      const todayOrders = allDelivered.filter(o => o._date >= todayStart);
      const todayEarnings = todayOrders.reduce(
        (sum, o) => sum + (o.deliveryFee || o.totalAmount || 0), 0
      );

      // Calculate weekly earnings for chart (last 7 days)
      const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
      const weekData = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        d.setHours(0, 0, 0, 0);
        const nextD = new Date(d);
        nextD.setDate(nextD.getDate() + 1);
        
        const dayOrders = allDelivered.filter(o => o._date >= d && o._date < nextD);
        const dayEarnings = dayOrders.reduce(
          (sum, o) => sum + (o.deliveryFee || o.totalAmount || 0), 0
        );
        weekData.push({
          name: dayNames[d.getDay()],
          earnings: dayEarnings,
          deliveries: dayOrders.length
        });
      }
      setEarningsData(weekData);

      setStats({
        todayDeliveries: todayOrders.length,
        todayEarnings: todayEarnings,
        totalDeliveries: allDelivered.length,
        rating: merged.rating || merged.averageRating || 0,
        isAvailable: merged.isAvailable || false
      });

      // Get ALL active deliveries (multi-order support)
      const activeSnap = await getDocs(query(
        collection(db, 'orders'),
        where('deliveryAgentId', '==', uid),
        where('status', 'in', ['picked-up', 'ready', 'confirmed', 'preparing', 'out-for-delivery', 'pending-restaurant-decision'])
      ));
      
      setActiveOrders(activeSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      // Get pending issues (not necessarily blocking if pending_settlement)
      const issueSnap = await getDocs(query(
        collection(db, 'orders'),
        where('deliveryAgentId', '==', uid),
        where('status', 'in', ['pending-restaurant-decision', 'pending_settlement'])
      ));

      const activeIds = new Set(activeSnap.docs.map(d => d.id));
      const issues = issueSnap.docs
        .filter(d => !activeIds.has(d.id))
        .map(d => ({ id: d.id, ...d.data() }));

      setPendingIssues(issues);

    } catch (error) {
      console.error('Failed to load dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const toggleAvailability = async () => {
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      
      const newStatus = !stats.isAvailable;
      // Update both collections
      await updateDoc(doc(db, 'users', uid), { isAvailable: newStatus }).catch(() => {});
      await updateDoc(doc(db, 'deliveryAgents', uid), { isAvailable: newStatus }).catch(() => {});
      
      setStats(prev => ({ ...prev, isAvailable: newStatus }));
    } catch (error) {
      alert('Failed to update status');
    }
  };

  if (loading) return <div style={{ padding: '32px', textAlign: 'center', color: '#9C9189', fontWeight: 700 }}>Loading Dashboard...</div>;

  return (
    <div style={{
      width: '100%',
      maxWidth: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden'
    }}>
      
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: '20px',
      }}>
        <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#1A1208' }}>Dashboard</h1>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px',
        }}>
          <span style={{
            fontSize: '0.875rem', color: '#5C5249',
            fontWeight: 500
          }}>
            {stats.isAvailable ? 'Online' : 'Offline'}
          </span>
          <div
            onClick={toggleAvailability}
            style={{
              width: '48px', height: '26px',
              borderRadius: '13px',
              backgroundColor: stats.isAvailable
                ? '#2D6A4F' : '#EDE8E0',
              cursor: 'pointer',
              position: 'relative',
              transition: 'background 0.2s ease',
              flexShrink: 0
            }}>
            <div style={{
              position: 'absolute',
              top: '3px',
              left: stats.isAvailable ? '25px' : '3px',
              width: '20px', height: '20px',
              borderRadius: '50%',
              backgroundColor: 'white',
              transition: 'left 0.2s ease',
              boxShadow: '0 1px 3px rgba(0,0,0,0.2)'
            }}/>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
        gap: '12px',
        width: '100%',
        boxSizing: 'border-box',
        marginBottom: '20px'
      }}>
        {[
          { label: "TODAY'S EARNINGS", 
            value: `₹${stats.todayEarnings}`,
            color: '#E8640C', icon: '💰' },
          { label: "TODAY'S DELIVERIES",
            value: stats.todayDeliveries,
            color: '#1A1208', icon: '📦' },
          { label: "AVERAGE RATING",
            value: `${stats.rating || '—'} ⭐`,
            color: '#F5A623', icon: '⭐' },
          { label: "TOTAL DELIVERIES",
            value: stats.totalDeliveries,
            color: '#2D6A4F', icon: '🚴' },
        ].map(card => (
          <div key={card.label} style={{
            background: 'white',
            borderRadius: '12px',
            padding: '16px',
            border: '1px solid #EDE8E0',
            boxSizing: 'border-box',
            minWidth: 0,
            position: 'relative',
            overflow: 'hidden'
          }}>
            <div style={{
              fontSize: '0.65rem', fontWeight: 600,
              color: '#9C9189',
              textTransform: 'uppercase',
              letterSpacing: '0.08em',
              marginBottom: '8px'
            }}>{card.label}</div>
            <div style={{
              fontSize: '1.5rem', fontWeight: 700,
              color: card.color
            }}>{card.value}</div>
            <div style={{
              position: 'absolute', bottom: '8px',
              right: '12px', fontSize: '1.8rem',
              opacity: 0.1
            }}>{card.icon}</div>
          </div>
        ))}
      </div>

      {/* Active Orders Banner */}
      {activeOrders.length > 0 && (
        <div style={{
          backgroundColor: '#E8640C',
          color: 'white',
          borderRadius: '16px',
          padding: '20px',
          marginBottom: '20px',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', right: '-20px', top: '-20px', fontSize: '6rem', opacity: 0.1 }}>🛵</div>
          <div style={{ position: 'relative', zIndex: 1 }}>
            <span style={{ backgroundColor: 'rgba(255,255,255,0.2)', padding: '4px 12px', borderRadius: '20px', fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', display: 'inline-block', marginBottom: '12px' }}>
              🚴 {activeOrders.length} Active {activeOrders.length === 1 ? 'Delivery' : 'Deliveries'}
            </span>
            {activeOrders.slice(0, 3).map(ao => (
              <div key={ao.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid rgba(255,255,255,0.15)' }}>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>{ao.restaurantName || 'Restaurant'}</div>
                  <div style={{ fontSize: '0.7rem', opacity: 0.8 }}>#{ao.id.slice(-6).toUpperCase()} • ₹{ao.totalAmount || 0}</div>
                </div>
                <span style={{ fontSize: '0.65rem', fontWeight: 700, backgroundColor: 'rgba(255,255,255,0.2)', padding: '3px 8px', borderRadius: 6, textTransform: 'uppercase' }}>
                  {['picked-up', 'out-for-delivery'].includes(ao.status) ? 'En Route' : ao.status.replace(/-/g, ' ')}
                </span>
              </div>
            ))}
            <Link to="/agent/active-delivery" style={{
              backgroundColor: 'white', color: '#E8640C',
              padding: '10px 20px', borderRadius: '10px',
              fontWeight: 700, textDecoration: 'none',
              display: 'inline-flex', alignItems: 'center', gap: '8px',
              fontSize: '0.875rem', marginTop: '12px'
            }}>
              Manage Deliveries <span>→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Pending Settlement / Penalty Warnings */}
      {pendingIssues.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginBottom: '20px' }}>
          {pendingIssues.map(issue => {
            const reportedAt = issue.issueReportedAt ? new Date(issue.issueReportedAt) : new Date();
            const hoursSinceReport = (new Date() - reportedAt) / (1000 * 60 * 60);
            const isPenaltyNear = hoursSinceReport > 4;
            const isPenaltyApplied = hoursSinceReport > 6;

            return (
              <div key={issue.id} style={{
                backgroundColor: isPenaltyApplied ? '#FEF2F2' : '#FFFBEB',
                border: `1px solid ${isPenaltyApplied ? '#FECACA' : '#FDE68A'}`,
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                gap: '16px'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                    <span style={{ fontSize: '1rem' }}>{isPenaltyApplied ? '🛑' : '⏳'}</span>
                    <span style={{ fontWeight: 800, color: isPenaltyApplied ? '#DC2626' : '#92400E', fontSize: '0.85rem' }}>
                      {issue.status === 'pending_settlement' ? 'PENDING SETTLEMENT' : 'ISSUE REPORTED'} 
                      {isPenaltyApplied && ' • PENALTY APPLIED'}
                    </span>
                  </div>
                  <div style={{ fontSize: '0.8rem', color: '#5C5249' }}>
                    Order #{issue.id.slice(-6).toUpperCase()} • {issue.restaurantName}
                  </div>
                  {!isPenaltyApplied && isPenaltyNear && (
                    <div style={{ fontSize: '0.75rem', color: '#D97706', fontWeight: 700, marginTop: '4px' }}>
                      ⚠️ Penalty will apply in {Math.max(0, 6 - Math.floor(hoursSinceReport))} hours if unresolved.
                    </div>
                  )}
                  {isPenaltyApplied && (
                    <div style={{ fontSize: '0.75rem', color: '#DC2626', fontWeight: 700, marginTop: '4px' }}>
                      ❌ 6-Hour limit exceeded. Penalty added to your account.
                    </div>
                  )}
                </div>
                <Link to="/agent/history" style={{ color: isPenaltyApplied ? '#DC2626' : '#D97706', fontSize: '0.75rem', fontWeight: 700, textDecoration: 'none' }}>
                  View History →
                </Link>
              </div>
            );
          })}
        </div>
      )}

      {/* Earnings Chart */}
      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        border: '1px solid #EDE8E0',
        padding: '24px'
      }}>
        <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', marginBottom: '24px', margin: '0 0 24px' }}>Earnings (Last 7 Days)</h3>
        <div style={{ height: '300px', width: '100%', minHeight: '300px' }}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0} minHeight={300}>
            <BarChart data={earningsData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dx={-10} tickFormatter={(value) => `₹${value}`} />
              <Tooltip 
                cursor={{fill: '#f3f4f6'}} 
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
              />
              <Bar dataKey="earnings" fill="#E8640C" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
};

export default AgentDashboardPage;
