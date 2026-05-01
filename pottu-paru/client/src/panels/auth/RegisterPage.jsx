import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const roles = [
  { id: 'customer', label: 'Customer', icon: '🛒', desc: 'Order food', accent: '#E8640C' },
  { id: 'restaurant', label: 'Restaurant', icon: '🍽️', desc: 'Manage kitchen', accent: '#10B981' },
  { id: 'agent', label: 'Agent', icon: '🚴', desc: 'Deliver orders', accent: '#3B82F6' },
];

const RegisterPage = () => {
  const [formData, setFormData] = useState({
    name: '', email: '', phone: '', password: '', confirmPassword: '', role: ''
  });
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  
  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => setFormData({ ...formData, [e.target.name]: e.target.value });

  const validate = () => {
    if (!formData.role) return 'Please select your role';
    if (!formData.name || !formData.email || !formData.phone || !formData.password || !formData.confirmPassword) return 'All fields are required';
    if (!/^\d{10}$/.test(formData.phone)) return 'Phone must be 10 digits';
    if (formData.password.length < 8) return 'Password must be at least 8 characters';
    if (formData.password !== formData.confirmPassword) return 'Passwords do not match';
    return null;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const v = validate();
    if (v) return setError(v);
    setIsLoading(true);
    try {
      const data = await register({
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password,
        role: formData.role
      });
      if (data.success) {
        const path = formData.role === 'restaurant' ? '/restaurant/dashboard' :
                     formData.role === 'agent' ? '/agent/dashboard' : '/';
        navigate(path, { replace: true });
      } else {
        setError(data.message || 'Registration failed');
      }
    } catch (err) {
      setError('Registration failed. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  const currentRole = roles.find(r => r.id === formData.role) || { accent: '#E8640C' };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: '#0A0A0B',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '40px 16px',
      fontFamily: "'Outfit', sans-serif",
      color: '#FFFFFF',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <div style={{
        position: 'absolute', top: '50%', left: '50%', width: '800px', height: '800px',
        background: `radial-gradient(circle, ${currentRole.accent}10 0%, transparent 70%)`,
        transform: 'translate(-50%, -50%)', zIndex: 0, pointerEvents: 'none'
      }} />

      <div style={{
        width: '100%',
        maxWidth: '520px',
        backgroundColor: 'rgba(23, 23, 26, 0.7)',
        backdropFilter: 'blur(20px)',
        borderRadius: '32px',
        padding: '48px 40px',
        border: '1px solid rgba(255, 255, 255, 0.08)',
        boxShadow: '0 24px 80px rgba(0, 0, 0, 0.5)',
        zIndex: 1,
        position: 'relative',
        animation: 'cardIn 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        <div style={{ textAlign: 'center', marginBottom: '32px' }}>
          <div style={{ fontSize: '2.5rem', fontWeight: 900, color: '#E8640C', marginBottom: '8px' }}>P²</div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px' }}>Create Premium Account</h2>
          <p style={{ color: '#9CA3AF', fontSize: '0.9rem' }}>Join the next generation of food delivery</p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              backgroundColor: 'rgba(239, 68, 68, 0.1)', border: '1px solid rgba(239, 68, 68, 0.2)',
              color: '#F87171', padding: '12px', borderRadius: '12px', fontSize: '0.85rem',
              marginBottom: '20px', textAlign: 'center', fontWeight: 500
            }}>{error}</div>
          )}

          {/* Role Grid in Register */}
          <div style={{ marginBottom: '24px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '12px' }}>I AM A...</label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {roles.map(r => (
                <div
                  key={r.id}
                  onClick={() => setFormData({...formData, role: r.id})}
                  style={{
                    padding: '12px 8px', borderRadius: '12px', textAlign: 'center', cursor: 'pointer',
                    backgroundColor: formData.role === r.id ? `${r.accent}20` : 'rgba(255,255,255,0.03)',
                    border: `1px solid ${formData.role === r.id ? r.accent : 'rgba(255,255,255,0.08)'}`,
                    transition: 'all 0.2s'
                  }}
                >
                  <div style={{ fontSize: '1.2rem', marginBottom: '4px' }}>{r.icon}</div>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: formData.role === r.id ? r.accent : '#FFFFFF' }}>{r.label}</div>
                </div>
              ))}
            </div>
          </div>

          <div style={{ marginBottom: '16px' }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '6px' }}>FULL NAME</label>
            <input type="text" name="name" required value={formData.name} onChange={handleChange} placeholder="John Doe" style={inputStyle} />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '6px' }}>EMAIL</label>
              <input type="email" name="email" required value={formData.email} onChange={handleChange} placeholder="john@example.com" style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '6px' }}>PHONE</label>
              <input type="tel" name="phone" required value={formData.phone} onChange={handleChange} placeholder="9876543210" style={inputStyle} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '32px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '6px' }}>PASSWORD</label>
              <input type="password" name="password" required value={formData.password} onChange={handleChange} placeholder="••••••••" style={inputStyle} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', marginBottom: '6px' }}>CONFIRM</label>
              <input type="password" name="confirmPassword" required value={formData.confirmPassword} onChange={handleChange} placeholder="••••••••" style={inputStyle} />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%', padding: '16px', borderRadius: '14px',
              backgroundColor: '#E8640C', color: '#FFFFFF',
              fontSize: '1rem', fontWeight: 800, border: 'none',
              cursor: isLoading ? 'not-allowed' : 'pointer',
              boxShadow: '0 8px 24px rgba(232,100,12,0.3)'
            }}
          >
            {isLoading ? 'Creating Account...' : 'Create Premium Account'}
          </button>
        </form>

        <div style={{ marginTop: '32px', textAlign: 'center', fontSize: '0.9rem', color: '#9CA3AF' }}>
          Already have an account? <Link to="/login" style={{ color: '#E8640C', textDecoration: 'none', fontWeight: 700 }}>Sign In</Link>
        </div>
      </div>

      <style>{`
        @keyframes cardIn { from { opacity: 0; transform: translateY(30px); } to { opacity: 1; transform: translateY(0); } }
      `}</style>
    </div>
  );
};

const inputStyle = {
  width: '100%', padding: '12px 16px', borderRadius: '12px',
  backgroundColor: 'rgba(255, 255, 255, 0.03)',
  border: '1px solid rgba(255, 255, 255, 0.1)',
  color: '#FFFFFF', fontSize: '0.9rem', outline: 'none',
  boxSizing: 'border-box'
};

export default RegisterPage;
