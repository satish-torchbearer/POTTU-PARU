import React, { useState, useEffect } from 'react';
import { Outlet, NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import NotificationBell from '../../components/shared/NotificationBell';
import ThemeToggle from '../../components/shared/ThemeToggle';
import PanelErrorBoundary from '../../components/shared/PanelErrorBoundary';

const RestaurantLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  // Track viewport width
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener('resize', checkMobile);
    return () => window.removeEventListener('resize', checkMobile);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [location.pathname]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/restaurant/dashboard', icon: '📊' },
    { name: 'Orders', path: '/restaurant/orders', icon: '🛎️' },
    { name: 'Menu', path: '/restaurant/menu', icon: '📋' },
    { name: 'Offers', path: '/restaurant/offers', icon: '🎟️' },
    { name: 'Subscription', path: '/restaurant/subscription', icon: '💳' },
    { name: 'Payment Settings', path: '/restaurant/payment-settings', icon: '🏦' },
    { name: 'Kitchen Cam', path: '/restaurant/kitchen-cam', icon: '📹' },
    { name: 'Chef Profile', path: '/restaurant/chef-profile', icon: '👨‍🍳' },
    { name: 'Meal Plans', path: '/restaurant/meal-plans', icon: '🍱' },
    { name: 'Analytics', path: '/restaurant/analytics', icon: '📈' },
    { name: 'Dining', path: '/restaurant/dining', icon: '🪑' },
    { name: 'Profile Settings', path: '/restaurant/profile', icon: '⚙️' },
    { name: 'Contact Admin', path: '/restaurant/support', icon: '🎧' },
  ];

  return (
    <div className="restaurant-layout-root">
      
      {/* ═══ DESKTOP SIDEBAR ═══ */}
      <aside className="restaurant-sidebar-desktop">
        <Link to="/restaurant/dashboard" className="restaurant-sidebar-brand">
          <img
            src="/official-logo.png"
            alt="Pottu Paru"
            className="restaurant-sidebar-logo"
            onError={(e) => {
              e.target.style.display = 'none';
              e.target.nextSibling.style.display = 'flex';
            }}
          />
          <div style={{ display: 'none', width: 40, height: 40, backgroundColor: '#E8640C', borderRadius: 8, alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 700, color: 'white', flexShrink: 0 }}>P²</div>
          <div>
            <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '1rem', lineHeight: 1.2 }}>Pottu Paru</div>
            <div style={{ color: '#E8640C', fontSize: '0.65rem', fontWeight: 600, letterSpacing: '0.1em', textTransform: 'uppercase' }}>Restaurant Panel</div>
          </div>
        </Link>

        <nav className="restaurant-sidebar-nav">
          <div className="restaurant-sidebar-section-label">RESTAURANT PORTAL</div>
          <div className="restaurant-sidebar-links">
            {navItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => `restaurant-nav-link ${isActive ? 'active' : ''}`}
              >
                <span className="restaurant-nav-icon">{item.icon}</span>
                {item.name}
              </NavLink>
            ))}
          </div>
        </nav>
      </aside>

      {/* ═══ MAIN CONTENT AREA ═══ */}
      <div className="restaurant-main-area">
        
        {/* ─── TOP HEADER ─── */}
        <header className="restaurant-header">
          {/* Mobile hamburger */}
          <button className="restaurant-hamburger" onClick={() => setIsMobileMenuOpen(true)} aria-label="Open menu">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="18" x2="21" y2="18"/></svg>
          </button>

          {/* Mobile brand (only visible on mobile) */}
          <Link to="/restaurant/dashboard" className="restaurant-header-brand-mobile">
            <span style={{ fontWeight: 800, fontSize: '1rem', color: 'var(--text-primary)' }}>Pottu Paru</span>
          </Link>

          {/* Desktop spacer */}
          <div className="restaurant-header-spacer"></div>

          {/* Right side actions */}
          <div className="restaurant-header-actions">
            <ThemeToggle />
            <NotificationBell />
            <div className="restaurant-header-divider"></div>
            <div className="restaurant-header-user">
              <div className="restaurant-header-user-info">
                <div className="restaurant-header-user-name">{user?.name || 'Restaurant Owner'}</div>
                <div className="restaurant-header-user-role">Partner Account</div>
              </div>
              <div className="restaurant-header-avatar" onClick={handleLogout} title="Click to Logout">
                {user?.name?.charAt(0).toUpperCase() || 'R'}
              </div>
            </div>
          </div>
        </header>

        {/* ─── PAGE CONTENT ─── */}
        <main className="restaurant-page-content">
          <PanelErrorBoundary>
            <Outlet />
          </PanelErrorBoundary>
        </main>
      </div>

      {/* ═══ MOBILE SIDEBAR OVERLAY ═══ */}
      {isMobileMenuOpen && (
        <div className="restaurant-mobile-overlay" onClick={() => setIsMobileMenuOpen(false)}>
          <aside className="restaurant-mobile-sidebar" onClick={(e) => e.stopPropagation()}>
            <div className="restaurant-mobile-sidebar-header">
              <Link to="/restaurant/dashboard" onClick={() => setIsMobileMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: 10, textDecoration: 'none' }}>
                <img src="/official-logo.png" alt="Pottu Paru" style={{ height: 36, width: 'auto', objectFit: 'contain' }} onError={e => e.target.style.display = 'none'} />
                <div>
                  <div style={{ color: 'var(--text-primary)', fontWeight: 700, fontSize: '0.95rem' }}>Pottu Paru</div>
                  <div style={{ color: '#E8640C', fontSize: '0.6rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em' }}>Restaurant Panel</div>
                </div>
              </Link>
              <button onClick={() => setIsMobileMenuOpen(false)} className="restaurant-mobile-close" aria-label="Close menu">✕</button>
            </div>
            
            <nav className="restaurant-mobile-nav">
              <div className="restaurant-sidebar-section-label">RESTAURANT PORTAL</div>
              {navItems.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) => `restaurant-nav-link ${isActive ? 'active' : ''}`}
                >
                  <span className="restaurant-nav-icon">{item.icon}</span>
                  {item.name}
                </NavLink>
              ))}
            </nav>

            <div className="restaurant-mobile-sidebar-footer">
              <button onClick={handleLogout} className="restaurant-mobile-logout">
                Logout Securely
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};

export default RestaurantLayout;
