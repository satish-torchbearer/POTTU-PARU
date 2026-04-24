import { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../utils/api';

const AgentDashboard = () => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await api.get('/agent/dashboard');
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
          Delivery <span className="text-gradient">Agent Panel</span> 🚴
        </h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your deliveries and earnings.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-lg)' }}>
        {[
          { icon: '📦', title: 'Active Deliveries', desc: 'View your current delivery tasks', color: '#3b82f6' },
          { icon: '💰', title: 'Earnings', desc: 'Track your daily and monthly earnings', color: '#22c55e' },
          { icon: '📍', title: 'Navigation', desc: 'Get directions to your next stop', color: '#f97316' },
          { icon: '⭐', title: 'My Rating', desc: 'View your delivery performance', color: '#eab308' },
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

export default AgentDashboard;
