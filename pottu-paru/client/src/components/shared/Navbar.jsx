import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';
import NotificationBell from './NotificationBell';
import ThemeToggle from './ThemeToggle';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { getItemCount } = useCart();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const cartItemCount = getItemCount();

  const handleLogout = async () => { await logout(); navigate('/login'); };
  const firstName = user?.name?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'User';

  // Production-grade interaction logic
  React.useEffect(() => {
    const handleClose = (e) => {
      // Close on ESC
      if (e.key === 'Escape') setIsSupportOpen(false);
      // Close on click outside
      if (isSupportOpen && !e.target.closest('#support-dropdown') && !e.target.closest('button')) {
        setIsSupportOpen(false);
      }
    };
    window.addEventListener('keydown', handleClose);
    window.addEventListener('mousedown', handleClose);
    return () => {
      window.removeEventListener('keydown', handleClose);
      window.removeEventListener('mousedown', handleClose);
    };
  }, [isSupportOpen]);

  return (
    <nav style={{
      position: 'sticky',
      top: 0,
      zIndex: 100,
      backgroundColor: 'var(--glass-bg)',
      backdropFilter: 'blur(12px)',
      WebkitBackdropFilter: 'blur(12px)',
      borderBottom: '1px solid var(--border-color)',
      height: '64px',
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 24px',
        height: '100%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
      }}>

        {/* Logo */}
        <Link to="/" style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          textDecoration: 'none',
        }}>
          <img
            src="/official-logo.png"
            alt="Pottu Paru"
            width={40}
            height={40}
            style={{ height: '40px', width: '40px', objectFit: 'contain' }}
            onError={(e) => { e.target.style.display = 'none'; }}
          />
          <div>
            <div style={{
              fontSize: '1.1rem',
              fontWeight: 800,
              color: 'var(--text-primary)',
              lineHeight: 1,
            }}>Pottu Paru</div>
            <div style={{
              fontSize: '0.6rem',
              color: '#B85A0A',
              fontWeight: 700,
              letterSpacing: '0.1em',
              textTransform: 'uppercase',
            }}>Smart Food Ordering. Fair Pricing.</div>
          </div>
        </Link>

        {/* Desktop Navigation */}
        <div className="hidden sm:flex" style={{
          alignItems: 'center',
          gap: '32px',
        }}>
          <Link to="/" style={{
            fontSize: '0.875rem',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            transition: 'color 0.15s',
          }}>Home</Link>
          <Link to="/restaurants" style={{
            fontSize: '0.875rem',
            fontWeight: 500,
            color: 'var(--text-secondary)',
            textDecoration: 'none',
            transition: 'color 0.15s',
          }}>Restaurants</Link>

          {/* Support Dropdown */}
          <div 
            className="relative"
            onMouseEnter={() => setIsSupportOpen(true)}
            onMouseLeave={() => setIsSupportOpen(false)}
            style={{ position: 'relative' }}
          >
            <button 
              onClick={() => setIsSupportOpen(!isSupportOpen)}
              style={{
                fontSize: '0.875rem',
                fontWeight: 500,
                color: isSupportOpen ? 'var(--color-brand-primary)' : 'var(--text-secondary)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                padding: '10px 0', // Increased vertical hit area
                transition: 'color 0.2s'
              }}
            >
              Support <span style={{ 
                transform: isSupportOpen ? 'rotate(180deg)' : 'rotate(0)',
                transition: 'transform 0.3s ease',
                fontSize: '0.7rem'
              }}>▼</span>
            </button>

            {/* Dropdown Menu Container (Includes the Hover Bridge) */}
            {isSupportOpen && (
              <div 
                id="support-dropdown"
                style={{
                  position: 'absolute',
                  top: '100%',
                  left: '0',
                  paddingTop: '12px', // THE HOVER BRIDGE: Connects button to menu
                  zIndex: 110,
                  animation: 'fadeIn 0.2s ease-out'
                }}
              >
                <div style={{
                  backgroundColor: 'var(--bg-secondary)',
                  minWidth: '220px',
                  borderRadius: '20px',
                  padding: '10px',
                  boxShadow: '0 20px 40px rgba(0,0,0,0.12), 0 0 0 1px var(--border-color)',
                  backdropFilter: 'blur(20px)',
                }}>
                  {[
                    { label: 'About Us', to: '/about', icon: 'ℹ️', desc: 'Our story & mission' },
                    { label: 'Contact Us', to: '/contact', icon: '📞', desc: 'Get in touch' },
                    { label: 'Help Center', to: '/contact?type=help', icon: '❓', desc: 'FAQs & Support' },
                    { label: 'Bug Report', to: '/contact?type=bug', icon: '🐛', desc: 'Report an issue' },
                    { label: 'Legal Center', to: '/legal/terms', icon: '⚖️', desc: 'Terms & Policies' },
                  ].map(item => (
                    <Link 
                      key={item.label}
                      to={item.to}
                      onClick={() => setIsSupportOpen(false)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '14px',
                        padding: '12px 16px',
                        color: 'var(--text-primary)',
                        textDecoration: 'none',
                        fontSize: '0.875rem',
                        fontWeight: 600,
                        borderRadius: '12px',
                        transition: 'all 0.2s ease'
                      }}
                      onMouseEnter={e => {
                        e.currentTarget.style.backgroundColor = 'rgba(232,100,12,0.08)';
                        e.currentTarget.style.transform = 'translateX(4px)';
                      }}
                      onMouseLeave={e => {
                        e.currentTarget.style.backgroundColor = 'transparent';
                        e.currentTarget.style.transform = 'translateX(0)';
                      }}
                    >
                      <span style={{ fontSize: '1.2rem' }}>{item.icon}</span>
                      <div style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{item.label}</span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', fontWeight: 400 }}>{item.desc}</span>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            borderLeft: '1px solid var(--border-color)',
            paddingLeft: '24px',
          }}>
            <ThemeToggle />
            {/* Cart button */}
            <button
              onClick={() => navigate('/cart')}
              style={{
                position: 'relative',
                width: '40px',
                height: '40px',
                borderRadius: '12px',
                backgroundColor: cartItemCount > 0 ? 'var(--color-brand-light)' : 'transparent',
                border: cartItemCount > 0 ? '1.5px solid var(--color-brand-primary)' : '1.5px solid var(--border-color)',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1.1rem',
                transition: 'all 0.2s ease',
                color: 'var(--text-primary)'
              }}
            >
              🛒
              {cartItemCount > 0 && (
                <span style={{
                  position: 'absolute',
                  top: '-6px',
                  right: '-6px',
                  minWidth: '18px',
                  height: '18px',
                  backgroundColor: 'var(--color-brand-primary)',
                  color: 'white',
                  borderRadius: '9999px',
                  fontSize: '0.65rem',
                  fontWeight: 700,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '2px solid var(--bg-primary)',
                }}>{cartItemCount}</span>
              )}
            </button>

            {isAuthenticated ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                <NotificationBell />
                <div 
                  onClick={() => navigate('/profile')}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    cursor: 'pointer',
                    padding: '4px 8px',
                    borderRadius: '12px',
                    transition: 'background-color 0.2s',
                  }}
                  onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(232,100,12,0.06)'}
                  onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
                >
                  <div style={{
                    width: '36px',
                    height: '36px',
                    borderRadius: '50%',
                    backgroundColor: '#E8640C',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: 'white',
                    fontWeight: 700,
                    fontSize: '0.875rem',
                  }}>
                    {firstName?.charAt(0) || 'U'}
                  </div>
                  <div style={{ lineHeight: 1.2 }}>
                    <div style={{
                      fontSize: '0.8rem',
                      fontWeight: 600,
                      color: 'var(--text-primary)',
                    }}>Hi, {firstName}</div>
                    <div style={{
                      fontSize: '0.65rem',
                      color: '#E8640C',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                    }}>{user?.role || 'CUSTOMER'}</div>
                  </div>
                </div>
                <Link to="/orders" style={{
                  fontSize: '0.8rem',
                  fontWeight: 500,
                  color: '#5C5249',
                  textDecoration: 'none',
                  padding: '6px 12px',
                  borderRadius: '8px',
                  border: '1.5px solid #EDE8E0',
                  transition: 'all 0.15s',
                }}>My Orders</Link>
                <button
                  onClick={handleLogout}
                  style={{
                    padding: '6px 12px',
                    backgroundColor: 'transparent',
                    border: '1.5px solid #EDE8E0',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontSize: '0.75rem',
                    color: '#5C5249',
                    fontWeight: 500,
                    fontFamily: 'inherit',
                  }}
                >Logout</button>
              </div>
            ) : (
              <div style={{ display: 'flex', gap: '8px' }}>
                <Link to="/login" style={{
                  padding: '8px 16px',
                  backgroundColor: 'transparent',
                  border: '1.5px solid #E8640C',
                  borderRadius: '10px',
                  color: '#E8640C',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  textDecoration: 'none',
                  transition: 'all 0.15s',
                }}>Login</Link>
                <Link to="/register" style={{
                  padding: '8px 16px',
                  backgroundColor: '#E8640C',
                  border: '1.5px solid #E8640C',
                  borderRadius: '10px',
                  color: 'white',
                  fontWeight: 600,
                  fontSize: '0.875rem',
                  textDecoration: 'none',
                  transition: 'all 0.15s',
                }}>Register</Link>
              </div>
            )}
          </div>
        </div>

        {/* Mobile: Theme + Cart + Hamburger */}
        <div className="sm:hidden flex" style={{ alignItems: 'center', gap: '6px' }}>
          <ThemeToggle compact />
          {isAuthenticated && <NotificationBell />}
          <button
            onClick={() => navigate('/cart')}
            style={{
              position: 'relative',
              width: '40px',
              height: '40px',
              borderRadius: '12px',
              backgroundColor: cartItemCount > 0 ? 'var(--color-brand-light)' : 'transparent',
              border: cartItemCount > 0 ? '1.5px solid var(--color-brand-primary)' : '1.5px solid transparent',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1.1rem',
              color: 'var(--text-primary)'
            }}
          >
            🛒
            {cartItemCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '-4px',
                right: '-4px',
                minWidth: '18px',
                height: '18px',
                backgroundColor: 'var(--color-brand-primary)',
                color: 'white',
                borderRadius: '9999px',
                fontSize: '0.65rem',
                fontWeight: 700,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                border: '2px solid var(--bg-primary)',
              }}>{cartItemCount}</span>
            )}
          </button>
          <button
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            style={{
              width: '40px',
              height: '40px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              color: 'var(--text-secondary)',
            }}
          >
            {isMobileMenuOpen ? (
              <svg style={{ width: 24, height: 24 }} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
            ) : (
              <svg style={{ width: 24, height: 24 }} fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" /></svg>
            )}
          </button>
        </div>
      </div>

      {/* Mobile Menu */}
      {isMobileMenuOpen && (
        <div className="sm:hidden" style={{
          backgroundColor: 'var(--bg-secondary)',
          borderBottom: '1px solid var(--border-color)',
          padding: '8px 24px 24px',
          boxShadow: 'var(--shadow-main)',
        }}>
          <Link to="/" onClick={() => setIsMobileMenuOpen(false)} style={{
            display: 'block',
            padding: '12px 0',
            color: 'var(--text-primary)',
            fontWeight: 500,
            fontSize: '0.9375rem',
            textDecoration: 'none',
            borderBottom: '1px solid var(--border-light)',
          }}>Home</Link>
          <Link to="/restaurants" onClick={() => setIsMobileMenuOpen(false)} style={{
            display: 'block',
            padding: '12px 0',
            color: '#1A1208',
            fontWeight: 500,
            fontSize: '0.9375rem',
            textDecoration: 'none',
            borderBottom: '1px solid #F0EDE8',
          }}>Restaurants</Link>

          {/* Mobile Support Submenu */}
          <div style={{ borderBottom: '1px solid var(--border-light)', padding: '12px 0' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', marginBottom: '8px' }}>Support & Info</div>
            {[
              { label: 'About Us', to: '/about' },
              { label: 'Contact Us', to: '/contact' },
              { label: 'Help Center', to: '/contact?type=help' },
              { label: 'Bug Report', to: '/contact?type=bug' },
              { label: 'Legal Center', to: '/legal/terms' },
            ].map(item => (
              <Link key={item.label} to={item.to} onClick={() => setIsMobileMenuOpen(false)} style={{
                display: 'block',
                padding: '10px 0',
                color: 'var(--text-secondary)',
                fontWeight: 500,
                fontSize: '0.875rem',
                textDecoration: 'none',
              }}>{item.label}</Link>
            ))}
          </div>

          {isAuthenticated ? (
            <div style={{ paddingTop: '16px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '16px' }}>
                <div style={{
                  width: '44px',
                  height: '44px',
                  borderRadius: '50%',
                  backgroundColor: '#E8640C',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: 'white',
                  fontWeight: 700,
                  fontSize: '1rem',
                }}>
                  {firstName?.charAt(0) || 'U'}
                </div>
                <div>
                  <div style={{ fontWeight: 600, color: '#1A1208', fontSize: '0.9375rem' }}>{user?.name || user?.displayName}</div>
                  <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>{user?.email}</div>
                </div>
              </div>
              <Link to="/orders" onClick={() => setIsMobileMenuOpen(false)} style={{
                display: 'block',
                padding: '10px 0',
                color: '#5C5249',
                fontWeight: 500,
                textDecoration: 'none',
                fontSize: '0.9375rem',
              }}>My Orders</Link>
              <button onClick={() => { handleLogout(); setIsMobileMenuOpen(false); }} style={{
                display: 'block',
                padding: '10px 0',
                color: '#D62828',
                fontWeight: 500,
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '0.9375rem',
              }}>Logout</button>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', paddingTop: '16px' }}>
              <Link to="/login" onClick={() => setIsMobileMenuOpen(false)} style={{
                display: 'block',
                textAlign: 'center',
                padding: '12px 16px',
                border: '2px solid #E8640C',
                color: '#E8640C',
                borderRadius: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                fontSize: '0.9375rem',
              }}>Login</Link>
              <Link to="/register" onClick={() => setIsMobileMenuOpen(false)} style={{
                display: 'block',
                textAlign: 'center',
                padding: '12px 16px',
                backgroundColor: '#E8640C',
                color: '#fff',
                borderRadius: '12px',
                fontWeight: 600,
                textDecoration: 'none',
                border: '2px solid #E8640C',
                fontSize: '0.9375rem',
              }}>Register</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  );
};

export default Navbar;
