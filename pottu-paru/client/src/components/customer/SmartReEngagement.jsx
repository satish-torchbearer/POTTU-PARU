import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../firebase/config';
import { collection, query, where, orderBy, limit, getDocs } from 'firebase/firestore';

/**
 * Smart Re-Engagement section:
 * - Shows "Order Again" suggestions based on previous orders
 * - Personalized recommendations
 * - Special discounts on recent favorites
 */
const SmartReEngagement = ({ lastOrderedItems = [] }) => {
  const navigate = useNavigate();
  const [recentOrders, setRecentOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchRecentOrders = async () => {
      if (!auth.currentUser) {
        setLoading(false);
        return;
      }
      try {
        const q = query(
          collection(db, 'orders'),
          where('customerId', '==', auth.currentUser.uid),
          orderBy('createdAt', 'desc'),
          limit(5)
        );
        const snapshot = await getDocs(q);
        const orders = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        setRecentOrders(orders);
      } catch (err) {
        // Fallback for missing/building index: fetch and sort in memory
        if (err.code === 'failed-precondition' || err.message.includes('index')) {
          try {
            const fallbackQ = query(
              collection(db, 'orders'),
              where('customerId', '==', auth.currentUser.uid)
            );
            const snapshot = await getDocs(fallbackQ);
            const orders = snapshot.docs
              .map(d => ({ id: d.id, ...d.data() }))
              .sort((a, b) => {
                const timeA = a.createdAt?.toMillis ? a.createdAt.toMillis() : (a.createdAt?.seconds || 0) * 1000;
                const timeB = b.createdAt?.toMillis ? b.createdAt.toMillis() : (b.createdAt?.seconds || 0) * 1000;
                return timeB - timeA;
              })
              .slice(0, 5);
            setRecentOrders(orders);
          } catch (fallbackErr) {
            console.error('Recent orders fallback failed:', fallbackErr);
          }
        } else {
          console.error('Failed to fetch recent orders:', err);
        }
      } finally {
        setLoading(false);
      }
    };
    fetchRecentOrders();
  }, []);

  // Generate smart suggestions
  const suggestions = [];

  // From recent orders
  recentOrders.forEach(order => {
    if (order.items?.length > 0 && order.status === 'delivered') {
      const topItem = order.items[0];
      suggestions.push({
        id: `reorder-${order.id}`,
        type: 'reorder',
        title: `Order ${topItem.name} again`,
        subtitle: `From ${order.restaurantName || 'your favorite spot'}`,
        emoji: '🔄',
        action: () => navigate(`/restaurants/${order.restaurantId}`),
        bgColor: '#FFF0E6',
        borderColor: '#E8640C',
      });
    }
  });

  // From localStorage preferences
  lastOrderedItems.slice(0, 3).forEach(item => {
    if (!suggestions.find(s => s.title.includes(item.name))) {
      suggestions.push({
        id: `fav-${item.id}`,
        type: 'favorite',
        title: `Your favorite ${item.name} is available!`,
        subtitle: item.restaurantName ? `At ${item.restaurantName}` : 'Order now with special discount',
        emoji: '❤️',
        action: () => navigate('/restaurants'),
        bgColor: '#FEF2F2',
        borderColor: '#DC2626',
      });
    }
  });

  // Static smart suggestions
  if (recentOrders.length > 0) {
    suggestions.push({
      id: 'discount-returning',
      type: 'discount',
      title: '10% off for returning customers!',
      subtitle: 'Use code COMEBACK10 on your next order',
      emoji: '🎁',
      action: () => navigate('/restaurants'),
      bgColor: '#F0FDF4',
      borderColor: '#059669',
    });
  }

  // Don't render if no suggestions or not logged in
  if (loading || suggestions.length === 0 || !auth.currentUser) return null;

  return (
    <section style={{ marginBottom: '36px' }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        marginBottom: '16px',
      }}>
        <span style={{ fontSize: '1.3rem' }}>💡</span>
        <div>
          <h2 style={{
            fontSize: '1.25rem',
            fontWeight: 700,
            color: '#1A1208',
            margin: 0,
          }}>Just For You</h2>
          <p style={{
            fontSize: '0.8rem',
            color: '#9C9189',
            margin: '2px 0 0',
          }}>Personalized recommendations based on your taste</p>
        </div>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '12px',
      }}>
        {suggestions.slice(0, 4).map((suggestion, idx) => (
          <div
            key={suggestion.id}
            className="reengagement-card"
            onClick={suggestion.action}
            style={{
              animation: `slideUp 0.4s ease ${idx * 80}ms both`,
              borderColor: `${suggestion.borderColor}30`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = suggestion.borderColor;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = `${suggestion.borderColor}30`;
            }}
          >
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '12px',
              backgroundColor: suggestion.bgColor,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.3rem',
              flexShrink: 0,
            }}>
              {suggestion.emoji}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h4 style={{
                fontSize: '0.875rem',
                fontWeight: 700,
                color: '#1A1208',
                marginBottom: '2px',
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {suggestion.title}
              </h4>
              <p style={{
                fontSize: '0.75rem',
                color: '#9C9189',
                margin: 0,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis',
              }}>
                {suggestion.subtitle}
              </p>
            </div>
            <span style={{
              fontSize: '0.8rem',
              color: '#9C9189',
            }}>→</span>
          </div>
        ))}
      </div>
    </section>
  );
};

export default SmartReEngagement;
