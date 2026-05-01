import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import api from '../../utils/api';
import DietaryProfileSelector from '../../components/customer/DietaryProfileSelector';
import FoodMoodSearch from '../../components/customer/FoodMoodSearch';

const quickActions = [
  { icon: '🍕', title: 'Browse Restaurants', desc: 'Discover nearby restaurants and cuisines', color: '#E8640C', link: '/restaurants' },
  { icon: '📦', title: 'My Orders', desc: 'Track your current and past orders', color: '#3B82F6', link: '/orders' },
  { icon: '🥗', title: 'Meal Plans', desc: 'Manage your weekly meal subscriptions', color: '#2D6A4F', link: '/meal-plans' },
  { icon: '👥', title: 'Group Order', desc: 'Create or join a group cart with friends', color: '#7C3AED', link: '/restaurants' },
  { icon: '🪙', title: 'Loyalty Coins', desc: 'Check your rewards balance', color: '#F5A623', link: '/rewards' },
  { icon: '🌱', title: 'Carbon Tracker', desc: 'Track your sustainability impact', color: '#14B8A6', link: '/carbon' },
];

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

  const firstName = user?.name?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'there';

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '32px 24px',
      width: '100%',
      boxSizing: 'border-box',
    }}>
      {/* Welcome header */}
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{
          fontSize: 'clamp(1.75rem, 4vw, 2.5rem)',
          fontWeight: 800,
          color: '#1A1208',
          letterSpacing: '-0.02em',
          marginBottom: '6px',
        }}>
          Welcome back,{' '}
          <span style={{
            background: 'linear-gradient(135deg, #E8640C, #F5A623)',
            WebkitBackgroundClip: 'text',
            WebkitTextFillColor: 'transparent',
            backgroundClip: 'text',
          }}>{firstName}</span> 👋
        </h1>
        <p style={{
          color: '#5C5249',
          fontSize: '1rem',
          lineHeight: 1.6,
        }}>What would you like to eat today?</p>
      </div>

      {/* Food Mood Search */}
      <div style={{ marginBottom: '40px' }}>
        <FoodMoodSearch />
      </div>

      {/* Quick Actions Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
        gap: '16px',
        marginBottom: '40px',
      }}>
        {quickActions.map((card, i) => (
          <Link
            key={i}
            to={card.link}
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              padding: '24px',
              border: '1px solid #EDE8E0',
              cursor: 'pointer',
              textDecoration: 'none',
              transition: 'transform 0.2s, box-shadow 0.2s',
              animation: `fadeInUp 0.4s ease ${i * 60}ms both`,
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-4px)';
              e.currentTarget.style.boxShadow = `0 8px 24px ${card.color}20`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            <div style={{
              width: '48px',
              height: '48px',
              borderRadius: '12px',
              backgroundColor: `${card.color}12`,
              border: `1px solid ${card.color}25`,
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.5rem',
              marginBottom: '14px',
            }}>
              {card.icon}
            </div>
            <h3 style={{
              fontSize: '1rem',
              fontWeight: 700,
              color: '#1A1208',
              marginBottom: '4px',
            }}>{card.title}</h3>
            <p style={{
              color: '#9C9189',
              fontSize: '0.85rem',
              lineHeight: 1.5,
              margin: 0,
            }}>
              {card.title === 'Loyalty Coins'
                ? `You have ${user?.loyaltyCoins || 0} coins`
                : card.desc}
            </p>
          </Link>
        ))}
      </div>

      {/* Dietary Profile */}
      <div style={{ marginBottom: '32px' }}>
        <DietaryProfileSelector />
      </div>

      {message && (
        <p style={{
          marginTop: '24px',
          color: '#9C9189',
          fontSize: '0.75rem',
          textAlign: 'center',
        }}>
          API: {message}
        </p>
      )}
    </div>
  );
};

export default CustomerDashboard;
