import { useState, useEffect } from 'react';
import useAuth from '../../hooks/useAuth';
import api from '../../utils/api';
import DietaryProfileSelector from '../../components/customer/DietaryProfileSelector';
import FoodMoodSearch from '../../components/customer/FoodMoodSearch';

const CustomerDashboard = () => {
  const { user } = useAuth();
  const [message, setMessage] = useState('');

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const { data } = await api.get('/customer/dashboard');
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
          Welcome back, <span className="text-gradient">{user?.name?.split(' ')[0]}</span> 👋
        </h1>
        <p style={{ color: 'var(--text-secondary)', fontSize: '1.0625rem' }}>
          What would you like to eat today?
        </p>
      </div>

      <div className="mb-12">
        <FoodMoodSearch />
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: 'var(--space-lg)' }}>
        {[
          { icon: '🍕', title: 'Browse Restaurants', desc: 'Discover nearby restaurants and cuisines', color: '#f97316' },
          { icon: '📦', title: 'My Orders', desc: 'Track your current and past orders', color: '#3b82f6' },
          { icon: '🥗', title: 'Meal Plans', desc: 'Manage your weekly meal subscriptions', color: '#22c55e' },
          { icon: '👥', title: 'Group Order', desc: 'Create or join a group cart with friends', color: '#a855f7' },
          { icon: '🪙', title: 'Loyalty Coins', desc: `You have ${user?.loyaltyCoins || 0} coins`, color: '#eab308' },
          { icon: '🌱', title: 'Carbon Tracker', desc: 'Track your sustainability impact', color: '#14b8a6' },
        ].map((card, i) => (
          <div
            key={i}
            className="glass-card"
            style={{
              padding: 'var(--space-xl)',
              cursor: 'pointer',
              animationDelay: `${i * 80}ms`,
              animation: `fadeInUp 0.5s ease ${i * 80}ms both`,
            }}
          >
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

      <div className="mt-8">
        <DietaryProfileSelector />
      </div>

      {message && (
        <p style={{ marginTop: 'var(--space-xl)', color: 'var(--text-muted)', fontSize: '0.8125rem', textAlign: 'center' }}>
          API: {message}
        </p>
      )}
    </div>
  );
};

export default CustomerDashboard;
