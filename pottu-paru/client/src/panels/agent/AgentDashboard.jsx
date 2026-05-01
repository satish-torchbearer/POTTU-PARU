import React from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

/**
 * AgentDashboard — Quick overview card grid.
 * Actual data fetching is done in AgentDashboardPage.
 * This is used as a lightweight landing component.
 */
const AgentDashboard = () => {
  const { user } = useAuth();

  return (
    <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 16px' }}>
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: 8 }}>
          Delivery <span style={{ color: '#E8640C' }}>Agent Panel</span> 🚴
        </h1>
        <p style={{ color: '#5C5249' }}>Manage your deliveries and earnings.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: 16 }}>
        {[
          { icon: '📦', title: 'Active Deliveries', desc: 'View your current delivery tasks', path: '/agent/pickups', color: '#3b82f6' },
          { icon: '💰', title: 'Earnings', desc: 'Track your daily and monthly earnings', path: '/agent/dashboard', color: '#22c55e' },
          { icon: '📍', title: 'Active Delivery', desc: 'Navigate to your current order', path: '/agent/active-delivery', color: '#f97316' },
          { icon: '📋', title: 'History', desc: 'View past delivery records', path: '/agent/history', color: '#6b7280' },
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

export default AgentDashboard;
