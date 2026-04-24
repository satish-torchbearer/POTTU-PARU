import { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../utils/api';

const RestaurantDashboard = () => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await api.get('/restaurant/dashboard');
        setMessage(data.message);
      } catch (err) {
        setMessage('Failed to load dashboard');
      }
    };
    fetchDashboard();
  }, []);

  return (
    <div className="page-container animate-fade-in-up">
      <div style={{ marginBottom: 'var(--space-2xl)' }}>
        <h1 className="heading-xl" style={{ marginBottom: 'var(--space-sm)' }}>
          Restaurant <span className="text-gradient">Dashboard</span> 🍳
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your restaurant, menu, and orders.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-lg)' }}>
        {[
          { icon: '📋', title: 'Menu Management', desc: 'Add, edit, or remove menu items', color: '#f97316' },
          { icon: '📊', title: 'Live Orders', desc: 'View and manage incoming orders', color: '#ef4444' },
          { icon: '📹', title: 'Kitchen Cam', desc: 'Manage your live kitchen stream', color: '#8b5cf6' },
          { icon: '⭐', title: 'Reviews & Ratings', desc: 'See what customers are saying', color: '#eab308' },
        ].map((card, i) => (
          <div key={i} className="glass-card" style={{
            padding: 'var(--space-xl)', cursor: 'pointer',
            animation: `fadeInUp 0.5s ease ${i * 80}ms both`,
          }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: 'var(--radius-md)',
              background: `${card.color}15`, display: 'flex', alignItems: 'center',
              justifyContent: 'center', fontSize: '1.5rem', marginBottom: 'var(--space-md)',
              border: `1px solid ${card.color}30`,
            }}>
              {card.icon}
            </div>
            <h3 className="heading-md" style={{ marginBottom: 'var(--space-xs)' }}>{card.title}</h3>
            <p style={{ color: 'var(--text-secondary)', fontSize: '0.875rem' }}>{card.desc}</p>
          </div>
        ))}
      </div>

      {message && (
        <p style={{ marginTop: 'var(--space-xl)', color: 'var(--text-muted)', fontSize: '0.8125rem', textAlign: 'center' }}>
          API: {message}
        </p>
      )}
    </div>
  );
};

export default RestaurantDashboard;
