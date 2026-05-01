import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { auth } from '../../firebase/config'
import { signOut } from 'firebase/auth'
import ThemeToggle from '../../components/shared/ThemeToggle'
import PanelErrorBoundary from '../../components/shared/PanelErrorBoundary'

const navSections = [
  {
    label: 'OVERVIEW',
    items: [
      { path: '/admin/dashboard', icon: '📊', label: 'Dashboard' }
    ]
  },
  {
    label: 'PLATFORM',
    items: [
      { path: '/admin/restaurants', icon: '🍽️', label: 'Restaurants' },
      { path: '/admin/dining', icon: '🪑', label: 'Dining Reservations' },
      { path: '/admin/banners', icon: '🖼️', label: 'Banner Management' },
      { path: '/admin/offers-approval', icon: '✅', label: 'Offer Approvals' },
      { path: '/admin/subscriptions', icon: '💰', label: 'Subscriptions' },
      { path: '/admin/users', icon: '👥', label: 'Users' },
      { path: '/admin/delivery', icon: '🚴', label: 'Delivery Management' },
      { path: '/admin/orders', icon: '📦', label: 'Orders & Disputes' },
    ]
  },
  {
    label: 'ENGAGEMENT',
    items: [
      { path: '/admin/notifications', icon: '🔔', label: 'Notifications' },
      { path: '/admin/promos', icon: '🎁', label: 'Offers & Promos' },
      { path: '/admin/support', icon: '🎧', label: 'Partner Chats' },
      { path: '/admin/support-requests', icon: '📥', label: 'Support Requests' },
      { path: '/admin/ai-assistant', icon: '🤖', label: 'AI Assistant' },
    ]
  },
  {
    label: 'FINANCE',
    items: [
      { path: '/admin/commissions', icon: '💰', label: 'Commissions' },
      { path: '/admin/coins', icon: '🪙', label: 'Coins Economy' },
    ]
  },
  {
    label: 'TRUST',
    items: [
      { path: '/admin/carbon', icon: '🌿', label: 'Carbon Badges' },
    ]
  },
  {
    label: 'CAREERS',
    items: [
      { path: '/admin/careers/jobs', icon: '📁', label: 'Job Openings' },
      { path: '/admin/careers/applications', icon: '📝', label: 'Applications' },
    ]
  }
]

export default function AdminLayout() {
  const navigate = useNavigate()
  const user = auth.currentUser

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/login')
  }

  return (
    <div style={{ display: 'flex', minHeight: '100vh' }}>

      {/* ══════════════════════════════════
          SIDEBAR — ONE AND ONLY SIDEBAR
          ══════════════════════════════════ */}
      <aside style={{
        position: 'fixed',
        top: 0,
        left: 0,
        width: '280px',
        height: '100vh',
        backgroundColor: '#1A1208',
        overflowY: 'auto',
        overflowX: 'hidden',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        flexShrink: 0
      }}>

        {/* Logo */}
        <div style={{
          padding: '16px 20px',
          borderBottom: '1px solid rgba(255,255,255,0.08)',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <img
            src="/official-logo.png"
            alt="Pottu Paru"
            style={{
              width: '40px',
              height: '40px',
              objectFit: 'contain',
              borderRadius: '8px'
            }}
            onError={(e) => {
              e.target.style.display = 'none'
              e.target.nextSibling.style.display = 'flex'
            }}
          />
          {/* Fallback if image fails */}
          <div style={{
            display: 'none',
            width: '40px',
            height: '40px',
            backgroundColor: '#E8640C',
            borderRadius: '8px',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '14px',
            fontWeight: 700,
            color: 'white',
            flexShrink: 0
          }}>P²</div>
          <div>
            <div style={{
              color: 'white',
              fontWeight: 700,
              fontSize: '1rem',
              lineHeight: 1.2
            }}>Pottu Paru</div>
            <div style={{
              color: '#E8640C',
              fontSize: '0.65rem',
              fontWeight: 600,
              letterSpacing: '0.1em',
              textTransform: 'uppercase'
            }}>Admin Panel</div>
          </div>
        </div>

        {/* Nav sections */}
        <nav style={{ flex: 1, padding: '12px 0' }}>
          {navSections.map((section) => (
            <div key={section.label} style={{ marginBottom: '4px' }}>

              {/* Section label */}
              <div style={{
                padding: '8px 20px 4px',
                fontSize: '0.65rem',
                fontWeight: 600,
                color: 'rgba(255,255,255,0.28)',
                letterSpacing: '0.12em',
                textTransform: 'uppercase'
              }}>
                {section.label}
              </div>

              {/* Nav items */}
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '10px',
                    padding: '9px 20px',
                    margin: '1px 8px',
                    borderRadius: '8px',
                    textDecoration: 'none',
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400,
                    color: isActive ? '#FFFFFF' : 'rgba(255,255,255,0.55)',
                    backgroundColor: isActive
                      ? 'rgba(232,100,12,0.18)'
                      : 'transparent',
                    borderLeft: isActive
                      ? '3px solid #E8640C'
                      : '3px solid transparent',
                    transition: 'all 0.15s ease'
                  })}
                >
                  <span style={{ fontSize: '1rem', flexShrink: 0 }}>
                    {item.icon}
                  </span>
                  <span style={{
                    whiteSpace: 'nowrap',
                    overflow: 'hidden',
                    textOverflow: 'ellipsis'
                  }}>
                    {item.label}
                  </span>
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        {/* Admin user info + logout */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid rgba(255,255,255,0.08)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            marginBottom: '10px'
          }}>
            <div style={{
              width: '34px', height: '34px',
              borderRadius: '50%',
              backgroundColor: '#E8640C',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center',
              color: 'white', fontWeight: 700,
              fontSize: '0.875rem',
              flexShrink: 0
            }}>
              {user?.displayName?.charAt(0) || 'A'}
            </div>
            <div style={{ overflow: 'hidden' }}>
              <div style={{
                color: 'white',
                fontSize: '0.8rem',
                fontWeight: 600,
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>
                {user?.displayName || 'Admin'}
              </div>
              <div style={{
                color: '#E8640C',
                fontSize: '0.65rem',
                fontWeight: 600
              }}>Super Admin</div>
            </div>
          </div>
          <button
            onClick={handleLogout}
            style={{
              width: '100%',
              padding: '8px',
              backgroundColor: 'rgba(214,40,40,0.15)',
              color: '#ff6b6b',
              border: '1px solid rgba(214,40,40,0.3)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.8rem',
              fontWeight: 600
            }}
          >
            🚪 Logout
          </button>
        </div>
      </aside>

      {/* ══════════════════════════════════
          MAIN AREA
          ══════════════════════════════════ */}
      <div style={{
        marginLeft: '280px',
        flex: 1,
        minHeight: '100vh',
        backgroundColor: 'var(--bg-primary)',
        overflowX: 'hidden',
        display: 'flex',
        flexDirection: 'column'
      }}>

        {/* Top header bar */}
        <header style={{
          position: 'sticky',
          top: 0,
          height: '64px',
          backgroundColor: 'var(--glass-bg)',
          backdropFilter: 'blur(8px)',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'flex-end',
          padding: '0 24px',
          gap: '16px',
          zIndex: 30
        }}>
          <ThemeToggle />
          {/* Bell */}
          <button style={{
            background: 'none', border: 'none',
            cursor: 'pointer', fontSize: '1.25rem',
            color: '#5C5249'
          }}>🔔</button>

          {/* Admin name */}
          <div style={{ textAlign: 'right' }}>
            <div style={{
              fontSize: '0.875rem',
              fontWeight: 600,
              color: 'var(--text-primary)'
            }}>
              {user?.displayName || 'Admin'}
            </div>
            <div style={{
              fontSize: '0.7rem',
              color: '#E8640C',
              fontWeight: 600
            }}>Admin Account</div>
          </div>

          {/* Avatar */}
          <div style={{
            width: '36px', height: '36px',
            borderRadius: '50%',
            backgroundColor: '#E8640C',
            display: 'flex', alignItems: 'center',
            justifyContent: 'center',
            color: 'white', fontWeight: 700,
            fontSize: '0.875rem'
          }}>
            {user?.displayName?.charAt(0) || 'A'}
          </div>
        </header>

        {/* Page content */}
        <main style={{
          flex: 1,
          padding: '24px'
        }}>
          <PanelErrorBoundary>
            <Outlet />
          </PanelErrorBoundary>
        </main>
      </div>

    </div>
  )
}
