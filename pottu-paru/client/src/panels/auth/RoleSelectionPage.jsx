import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';

const roles = [
  { id: 'customer', label: 'Customer', icon: '🛒', desc: 'Order delicious food and track in real-time', accent: '#E8640C' },
  { id: 'restaurant', label: 'Restaurant Partner', icon: '🍽️', desc: 'Manage your menu, orders and growth', accent: '#10B981' },
  { id: 'agent', label: 'Delivery Partner', icon: '🚴', desc: 'Join our fleet and earn on every delivery', accent: '#3B82F6' },
  { id: 'admin', label: 'Staff Admin', icon: '⚙️', desc: 'Control the platform and monitor operations', accent: '#6366F1' },
];

const RoleSelectionPage = () => {
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0A0A0B', // Deep dark background
      display: 'flex',
      flexDirection: 'column',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 20px',
      fontFamily: "'Inter', sans-serif",
      color: '#FFFFFF',
      overflow: 'hidden',
      position: 'relative'
    }}>
      {/* Background Decorative Elements */}
      <div style={{
        position: 'absolute', top: '-10%', left: '-5%', width: '40%', height: '40%',
        background: 'radial-gradient(circle, rgba(232,100,12,0.08) 0%, rgba(10,10,11,0) 70%)',
        zIndex: 0, filter: 'blur(60px)'
      }} />
      <div style={{
        position: 'absolute', bottom: '-10%', right: '-5%', width: '40%', height: '40%',
        background: 'radial-gradient(circle, rgba(99,102,241,0.08) 0%, rgba(10,10,11,0) 70%)',
        zIndex: 0, filter: 'blur(60px)'
      }} />

      {/* Header Area */}
      <div style={{ textAlign: 'center', marginBottom: '48px', zIndex: 1, position: 'relative' }}>
        <div style={{ 
          fontSize: '3.5rem', fontWeight: 900, color: '#E8640C', 
          marginBottom: '12px', letterSpacing: '-0.04em',
          textShadow: '0 0 20px rgba(232,100,12,0.2)'
        }}>P²</div>
        <h1 style={{ fontSize: '2.25rem', fontWeight: 800, marginBottom: '12px', letterSpacing: '-0.02em' }}>
          Welcome to <span style={{ color: '#E8640C' }}>Pottu Paru</span>
        </h1>
        <p style={{ fontSize: '1.1rem', color: '#9CA3AF', fontWeight: 500 }}>
          Choose your account type to continue your premium experience
        </p>
      </div>

      {/* Roles Grid */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
        gap: '24px',
        width: '100%',
        maxWidth: '1200px',
        zIndex: 1,
        position: 'relative'
      }}>
        {roles.map((role, idx) => (
          <div
            key={role.id}
            onClick={() => navigate(`/login/${role.id}${location.search}`)}
            className="role-card-premium"
            style={{
              backgroundColor: 'rgba(23, 23, 26, 0.6)',
              backdropFilter: 'blur(12px)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              borderRadius: '24px',
              padding: '40px 32px',
              cursor: 'pointer',
              transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              textAlign: 'center',
              position: 'relative',
              overflow: 'hidden',
              animation: `fadeInUp 0.6s ease forwards ${idx * 0.1}s`,
              opacity: 0,
              transform: 'translateY(20px)'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.borderColor = role.accent;
              e.currentTarget.style.backgroundColor = 'rgba(23, 23, 26, 0.8)';
              e.currentTarget.style.transform = 'translateY(-8px)';
              e.currentTarget.style.boxShadow = `0 20px 40px rgba(0, 0, 0, 0.4), 0 0 0 1px ${role.accent}40`;
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.borderColor = 'rgba(255, 255, 255, 0.08)';
              e.currentTarget.style.backgroundColor = 'rgba(23, 23, 26, 0.6)';
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = 'none';
            }}
          >
            {/* Glow effect on hover */}
            <div style={{
              position: 'absolute', top: '-50%', left: '-50%', width: '200%', height: '200%',
              background: `radial-gradient(circle, ${role.accent}05 0%, transparent 70%)`,
              pointerEvents: 'none'
            }} />

            <div style={{
              width: '80px', height: '80px', borderRadius: '20px',
              backgroundColor: `${role.accent}15`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', marginBottom: '24px',
              border: `1px solid ${role.accent}30`,
              transition: 'transform 0.3s ease'
            }}>
              {role.icon}
            </div>

            <h3 style={{ 
              fontSize: '1.5rem', fontWeight: 700, marginBottom: '12px',
              color: '#FFFFFF', letterSpacing: '-0.01em'
            }}>
              {role.label}
            </h3>
            
            <p style={{ 
              fontSize: '0.95rem', color: '#9CA3AF', 
              lineHeight: 1.6, marginBottom: '32px' 
            }}>
              {role.desc}
            </p>

            <div style={{
              marginTop: 'auto',
              padding: '12px 24px',
              borderRadius: '12px',
              backgroundColor: `${role.accent}`,
              color: '#FFFFFF',
              fontWeight: 700,
              fontSize: '0.9rem',
              transition: 'all 0.2s',
              boxShadow: `0 4px 12px ${role.accent}40`
            }}>
              Continue as {role.label.split(' ')[0]}
            </div>
          </div>
        ))}
      </div>

      <div style={{ marginTop: '64px', color: '#4B5563', fontSize: '0.9rem', zIndex: 1 }}>
        &copy; 2026 Pottu Paru Premium. All rights reserved.
      </div>

      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(20px); }
          to { opacity: 1; transform: translateY(0); }
        }
        .role-card-premium:hover div:nth-child(2) {
          transform: scale(1.1) rotate(5deg);
        }
      `}</style>
    </div>
  );
};

export default RoleSelectionPage;
