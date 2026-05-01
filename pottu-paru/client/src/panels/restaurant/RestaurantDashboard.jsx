import React from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

/**
 * RestaurantDashboard — Quick overview card grid.
 * Actual data fetching is done in RestaurantDashboardPage.
 * This is used as a lightweight landing component.
 */
const RestaurantDashboard = () => {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 16px' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: 8 }}>
          Restaurant <span style={{ color: '#E8640C' }}>Dashboard</span> 🍳
        </h1>
        <p style={{ color: '#5C5249' }}>Manage your restaurant, menu, and orders.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        {[
          { icon: '📋', title: 'Menu Management', desc: 'Add, edit, or remove menu items', path: '/restaurant/menu', color: '#f97316' },
          { icon: '📊', title: 'Live Orders', desc: 'View and manage incoming orders', path: '/restaurant/orders', color: '#ef4444' },
          { icon: '📹', title: 'Kitchen Cam', desc: 'Manage your live kitchen stream', path: '/restaurant/kitchen-cam', color: '#8b5cf6' },
          { icon: '📈', title: 'Analytics', desc: 'Track your performance metrics', path: '/restaurant/analytics', color: '#22c55e' },
        ].map((card, i) => (
          <Link key={i} to={card.path} style={{
            backgroundColor: '#FFF', borderRadius: 16, padding: 24,
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #F3F4F6',
            textDecoration: 'none', transition: 'all 0.2s', cursor: 'pointer',
            display: 'block',
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: `${card.color}15`, display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: '1.5rem', marginBottom: 16,
              border: `1px solid ${card.color}30`,
            }}>
              {card.icon}
            </div>
            <h3 style={{ fontWeight: 700, color: '#1A1208', marginBottom: 4, fontSize: '1rem' }}>{card.title}</h3>
            <p style={{ color: '#5C5249', fontSize: '0.875rem', margin: 0 }}>{card.desc}</p>
          </Link>
        ))}
      </div>
    </div>
  );
};

export default RestaurantDashboard;
