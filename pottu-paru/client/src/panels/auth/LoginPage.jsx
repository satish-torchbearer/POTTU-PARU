import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useParams, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import ThemeToggle from '../../components/shared/ThemeToggle';

const roleMeta = {
  customer: { label: 'Customer', icon: '🛒', accent: '#E8640C', tagline: 'Your premium food journey starts here' },
  restaurant: { label: 'Restaurant Partner', icon: '🍽️', accent: '#10B981', tagline: 'Manage your culinary excellence' },
  agent: { label: 'Delivery Partner', icon: '🚴', accent: '#3B82F6', tagline: 'Connecting flavors with hunger' },
  admin: { label: 'Staff Admin', icon: '⚙️', accent: '#6366F1', tagline: 'Precision platform orchestration' },
};

const LoginPage = () => {
  const { role } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { login, loginWithGoogle, logout, isAuthenticated, user } = useAuth();
  const searchParams = new URLSearchParams(location.search);
  const redirect = searchParams.get('redirect');

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);

  const currentRole = roleMeta[role] || roleMeta.customer;

  // Security: Brute force prevention (simple client-side count for now)
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    if (isAuthenticated && !loginSuccess) {
      navigate(redirect || '/');
    }
  }, [isAuthenticated, navigate, redirect]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isLoading) return;
    if (attempts >= 5) {
      setError('Too many login attempts. Please try again in a few minutes.');
      return;
    }

    setError('');
    setIsLoading(true);

    try {
      const result = await login(email, password);
      
      if (result.success) {
        const userRole = result.user?.role || 'customer';

        // Role mismatch validation - STRICT BLOCK
        if (userRole !== role && role !== undefined) {
          await logout(); // Immediately sign out if the roles don't match
          setAttempts(prev => prev + 1);
          setError(`ACCESS DENIED: This account is registered as a ${userRole.toUpperCase()}. You cannot login through the ${role.toUpperCase()} portal.`);
          setIsLoading(false);
          return;
        }

        setLoginSuccess(true);
        setTimeout(() => {
          if (redirect) {
            navigate(redirect, { replace: true });
            return;
          }
          const path = userRole === 'admin' ? '/admin/dashboard' : 
                       userRole === 'restaurant' ? '/restaurant/dashboard' :
                       userRole === 'agent' ? '/agent/dashboard' : '/';
          navigate(path, { replace: true });
        }, 1500);
      } else {
        setAttempts(prev => prev + 1);
        setError(result.message || 'Invalid credentials');
        setIsLoading(false);
      }
    } catch (err) {
      setError('A secure connection could not be established. Please try again.');
      setIsLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px 16px',
      fontFamily: "'Outfit', sans-serif",
      color: 'var(--text-primary)',
      position: 'relative',
      overflow: 'hidden'
    }}>
      {/* Theme Toggle Position */}
      <div style={{ position: 'absolute', top: '24px', right: '24px', zIndex: 10 }}>
        <ThemeToggle />
      </div>
      {/* Dynamic Background Glow */}
      <div style={{
        position: 'absolute', top: '50%', left: '50%', 
        width: '600px', height: '600px',
        background: `radial-gradient(circle, ${currentRole.accent}15 0%, transparent 70%)`,
        transform: 'translate(-50%, -50%)',
        zIndex: 0, pointerEvents: 'none'
      }} />

      {/* Main Login Card */}
      <div style={{
        width: '100%',
        maxWidth: '440px',
        backgroundColor: 'var(--glass-bg)',
        backdropFilter: 'blur(20px)',
        borderRadius: '32px',
        padding: '56px 40px',
        border: '1px solid var(--glass-border)',
        boxShadow: 'var(--shadow-modal)',
        zIndex: 1,
        position: 'relative',
        animation: 'cardIn 0.8s cubic-bezier(0.16, 1, 0.3, 1)'
      }}>
        
        {/* Role Indicator Badge */}
        <div style={{
          position: 'absolute', top: '-16px', left: '50%',
          transform: 'translateX(-50%)',
          backgroundColor: currentRole.accent,
          color: 'white', padding: '6px 18px', borderRadius: '100px',
          fontSize: '0.75rem', fontWeight: 800, letterSpacing: '0.05em',
          display: 'flex', alignItems: 'center', gap: '8px',
          boxShadow: `0 4px 15px ${currentRole.accent}60`,
          whiteSpace: 'nowrap'
        }}>
          {currentRole.icon} {currentRole.label.toUpperCase()} LOGIN
        </div>

        {/* Brand & Header */}
        <div style={{ textAlign: 'center', marginBottom: '40px' }}>
          <button 
            onClick={() => navigate(`/login${location.search}`)}
            style={{
              position: 'absolute', top: '24px', left: '24px',
              background: 'none', border: 'none', color: '#4B5563',
              fontSize: '1.2rem', cursor: 'pointer', padding: '4px'
            }}
            title="Go back to role selection"
          >←</button>
          <div style={{ 
            fontSize: '2.5rem', fontWeight: 900, color: '#E8640C', 
            marginBottom: '8px', letterSpacing: '-0.04em' 
          }}>P²</div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '8px', letterSpacing: '-0.02em' }}>
            See Before You Eat
          </h2>
          <p style={{ color: '#9CA3AF', fontSize: '0.9rem', fontWeight: 500 }}>
            {currentRole.tagline}
          </p>
        </div>

        {loginSuccess ? (
          <div style={{ textAlign: 'center', padding: '40px 0' }}>
            <div style={{ 
              width: '80px', height: '80px', borderRadius: '50%', 
              backgroundColor: '#10B981', color: 'white',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '2.5rem', margin: '0 auto 24px',
              animation: 'successPop 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275)'
            }}>✓</div>
            <h3 style={{ fontSize: '1.5rem', fontWeight: 700, marginBottom: '8px' }}>Login Successful</h3>
            <p style={{ color: '#9CA3AF' }}>Preparing your dashboard...</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && (
              <div style={{
                backgroundColor: 'rgba(239, 68, 68, 0.1)',
                border: '1px solid rgba(239, 68, 68, 0.2)',
                color: '#F87171',
                padding: '12px 16px',
                borderRadius: '12px',
                fontSize: '0.85rem',
                marginBottom: '24px',
                textAlign: 'center',
                fontWeight: 500,
                animation: 'shake 0.4s ease'
              }}>
                {error}
              </div>
            )}

            <div style={{ marginBottom: '20px' }}>
              <label style={{ 
                display: 'block', fontSize: '0.75rem', fontWeight: 700, 
                color: '#9CA3AF', marginBottom: '8px', letterSpacing: '0.02em' 
              }}>EMAIL ADDRESS</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@company.com"
                style={{
                  width: '100%', padding: '14px 18px', borderRadius: '12px',
                  backgroundColor: 'var(--bg-secondary)',
                  border: '1px solid var(--border-color)',
                  color: 'var(--text-primary)', fontSize: '0.95rem', outline: 'none',
                  transition: 'all 0.2s', boxSizing: 'border-box'
                }}
                className="login-input"
              />
            </div>

            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                <label style={{ 
                  fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', letterSpacing: '0.02em' 
                }}>PASSWORD</label>
                <Link to="/forgot-password" style={{ 
                  fontSize: '0.75rem', color: currentRole.accent, 
                  textDecoration: 'none', fontWeight: 700 
                }}>Forgot password?</Link>
              </div>
              <div style={{ position: 'relative' }}>
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  style={{
                    width: '100%', padding: '14px 18px', borderRadius: '12px',
                    backgroundColor: 'var(--bg-secondary)',
                    border: '1px solid var(--border-color)',
                    color: 'var(--text-primary)', fontSize: '0.95rem', outline: 'none',
                    transition: 'all 0.2s', boxSizing: 'border-box',
                    paddingRight: '50px'
                  }}
                  className="login-input"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  style={{
                    position: 'absolute', right: '14px', top: '50%',
                    transform: 'translateY(-50%)', background: 'none',
                    border: 'none', color: '#4B5563', cursor: 'pointer',
                    fontSize: '1.2rem', padding: '4px'
                  }}
                >
                  {showPassword ? '👁️' : '🔒'}
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px' }}>
              <input 
                type="checkbox" 
                id="remember" 
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                style={{ cursor: 'pointer' }} 
              />
              <label htmlFor="remember" style={{ fontSize: '0.85rem', color: '#9CA3AF', cursor: 'pointer' }}>
                Remember me for 30 days
              </label>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              style={{
                width: '100%', padding: '16px', borderRadius: '14px',
                backgroundColor: currentRole.accent, color: '#FFFFFF',
                fontSize: '1rem', fontWeight: 800, border: 'none',
                cursor: isLoading ? 'not-allowed' : 'pointer',
                transition: 'all 0.3s cubic-bezier(0.4, 0, 0.2, 1)',
                boxShadow: `0 8px 24px ${currentRole.accent}30`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                gap: '12px'
              }}
            >
              {isLoading ? (
                <>
                  <div className="spinner-small" />
                  Authenticating...
                </>
              ) : `Sign In to Dashboard`}
            </button>

            {/* Social Logins - Only for Customers */}
            {(!role || role === 'customer') && (
              <>
                <div style={{ margin: '32px 0', position: 'relative', textAlign: 'center' }}>
                  <div style={{ position: 'absolute', top: '50%', left: 0, right: 0, height: '1px', backgroundColor: 'rgba(255,255,255,0.08)', zIndex: 0 }} />
                  <span style={{ position: 'relative', backgroundColor: '#131316', padding: '0 16px', fontSize: '0.75rem', color: '#4B5563', fontWeight: 800, zIndex: 1 }}>OR CONTINUE WITH</span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                  <button 
                    type="button" 
                    disabled={isLoading}
                    onClick={async () => {
                      setIsLoading(true);
                      setError('');
                      try {
                        const res = await loginWithGoogle();
                        if (res.success) {
                          const userRole = res.user.role;
                          if (userRole !== role && role !== undefined) {
                            await logout();
                            setError(`ACCESS DENIED: Your Google account is registered as a ${userRole.toUpperCase()}. Please use the correct portal.`);
                            setIsLoading(false);
                            return;
                          }
                          if (redirect) {
                            navigate(redirect, { replace: true });
                            return;
                          }
                          const path = userRole === 'admin' ? '/admin/dashboard' : 
                                       userRole === 'restaurant' ? '/restaurant/dashboard' :
                                       userRole === 'agent' ? '/agent/dashboard' : '/';
                          navigate(path, { replace: true });
                        } else {
                          setError(res.message);
                          setIsLoading(false);
                        }
                      } catch (e) {
                        setError('Google Sign-In failed. Please check if popups are blocked.');
                        setIsLoading(false);
                      }
                    }}
                    style={{
                      padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)',
                      backgroundColor: 'rgba(255,255,255,0.03)', color: '#FFFFFF', fontSize: '0.85rem',
                      fontWeight: 700, cursor: isLoading ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                    }}>
                    <img src="https://www.google.com/favicon.ico" style={{ width: '16px' }} alt="" /> {isLoading ? 'Wait...' : 'Google'}
                  </button>
                  <button type="button" style={{
                    padding: '12px', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.08)',
                    backgroundColor: 'rgba(255,255,255,0.03)', color: '#FFFFFF', fontSize: '0.85rem',
                    fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px'
                  }}>
                    📱 Phone OTP
                  </button>
                </div>
              </>
            )}
          </form>
        )}

        <div style={{ marginTop: '40px', textAlign: 'center', fontSize: '0.9rem', color: '#9CA3AF' }}>
          New to Pottu Paru? <Link to="/register" style={{ color: currentRole.accent, textDecoration: 'none', fontWeight: 700 }}>Create account</Link>
        </div>
      </div>

      {/* Footer Links */}
      <div style={{
        position: 'absolute', bottom: '32px', left: '0', right: '0',
        display: 'flex', justifyContent: 'center', gap: '24px',
        fontSize: '0.8rem', color: '#4B5563', fontWeight: 600
      }}>
        <Link to="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms of Service</Link>
        <Link to="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy Policy</Link>
        <Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Help Center</Link>
      </div>

      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Outfit:wght@100;300;400;500;600;700;800;900&display=swap');
        
        .login-input:focus {
          border-color: ${currentRole.accent} !important;
          background-color: rgba(255,255,255,0.06) !important;
          box-shadow: 0 0 0 4px ${currentRole.accent}15 !important;
        }
        
        @keyframes cardIn {
          from { opacity: 0; transform: translateY(30px); }
          to { opacity: 1; transform: translateY(0); }
        }
        
        @keyframes successPop {
          0% { transform: scale(0.5); opacity: 0; }
          70% { transform: scale(1.1); }
          100% { transform: scale(1); opacity: 1; }
        }
        
        @keyframes shake {
          0%, 100% { transform: translateX(0); }
          25% { transform: translateX(-8px); }
          75% { transform: translateX(8px); }
        }
        
        .spinner-small {
          width: 18px;
          height: 18px;
          border: 2px solid rgba(255,255,255,0.3);
          border-top-color: #FFFFFF;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
        }
        
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
};

export default LoginPage;
