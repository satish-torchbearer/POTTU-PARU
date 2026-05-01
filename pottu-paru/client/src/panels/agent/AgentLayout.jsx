import { Outlet, NavLink, useNavigate } from 'react-router-dom'
import { useState, useEffect } from 'react'
import { signOut } from 'firebase/auth'
import { db, auth } from '../../firebase/config'
import { doc, onSnapshot, query, collection, orderBy, limit } from 'firebase/firestore'
import ThemeToggle from '../../components/shared/ThemeToggle'
import PanelErrorBoundary from '../../components/shared/PanelErrorBoundary'

const navItems = [
  { path: '/agent/dashboard', icon: '📊', label: 'Dashboard' },
  { path: '/agent/pickups', icon: '📍', label: 'Pickups' },
  { path: '/agent/active-delivery', icon: '🚴', label: 'Deliveries' },
  { path: '/agent/history', icon: '📋', label: 'History' },
  { path: '/agent/profile', icon: '👤', label: 'Profile' },
  { path: '/agent/contact-admin', icon: '🎧', label: 'Contact Admin' },
]

const SIDEBAR_WIDTH = 220

export default function AgentLayout() {
  const navigate = useNavigate()
  const user = auth.currentUser
  const [notifOpen, setNotifOpen] = useState(false)
  const [notifications, setNotifications] = useState([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [isSuspended, setIsSuspended] = useState(false)
  const [suspendReason, setSuspendReason] = useState('')

  const handleLogout = async () => {
    await signOut(auth)
    navigate('/login')
  }

  // Load notifications
  useEffect(() => {
    if (!auth.currentUser) return
    const uid = auth.currentUser.uid
    const q = query(
      collection(db, 'users', uid, 'notifications'),
      orderBy('createdAt', 'desc'),
      limit(10)
    )
    const unsub = onSnapshot(q, snap => {
      setNotifications(snap.docs.map(d => ({
        id: d.id, ...d.data()
      })))
      setUnreadCount(
        snap.docs.filter(d => !d.data().isRead).length
      )
    })
    return () => unsub()
  }, [])

  // Monitor account suspension
  useEffect(() => {
    if (!auth.currentUser) return
    const uid = auth.currentUser.uid
    
    const unsub = onSnapshot(
      doc(db, 'users', uid),
      (snap) => {
        if (snap.exists()) {
          const data = snap.data()
          if (data.isActive === false || data.isSuspended === true) {
            setIsSuspended(true)
            setSuspendReason(data.suspendReason || 'Your account has been suspended.')
          } else {
            setIsSuspended(false)
          }
        }
      }
    )
    return () => unsub()
  }, [])

  return (
    <div style={{
      minHeight: '100vh',
      backgroundColor: 'var(--bg-primary)'
    }}>

      {/* ── TOP BAR ── */}
      <header style={{
        position: 'fixed',
        top: 0, left: 0, right: 0,
        height: '56px',
        backgroundColor: '#1A1208',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '0 16px 0 20px',
        zIndex: 100,
        boxSizing: 'border-box'
      }}>
        {/* Left: Logo */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <img
            src="/logo.png"
            alt="P²"
            style={{
              width: '32px', height: '32px',
              objectFit: 'contain',
              borderRadius: '6px'
            }}
            onError={(e) => {
              e.target.style.display = 'none'
            }}
          />
          <div>
            <div style={{
              color: 'white', fontWeight: 700,
              fontSize: '0.9rem', lineHeight: 1.1
            }}>Pottu Paru</div>
            <div style={{
              color: '#E8640C', fontSize: '0.58rem',
              fontWeight: 600,
              textTransform: 'uppercase',
              letterSpacing: '0.1em'
            }}>Agent Panel</div>
          </div>
        </div>

        {/* Right: Notification + Profile + Logout */}
        <div style={{
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <ThemeToggle />
          {/* Notification bell */}
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            style={{
              width: '36px', height: '36px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.1)',
              border: 'none', cursor: 'pointer',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center',
              fontSize: '1rem', position: 'relative'
            }}>
            🔔
            {/* Unread badge */}
            {unreadCount > 0 && (
              <span style={{
                position: 'absolute',
                top: '4px', right: '4px',
                width: unreadCount > 9 ? '16px' : '8px',
                height: '8px',
                backgroundColor: '#E8640C',
                borderRadius: '4px',
                fontSize: '0.55rem',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontWeight: 700
              }}>
                {unreadCount > 9 ? '9+' : ''}
              </span>
            )}
          </button>

          {/* FIX 4: Notification dropdown */}
          {notifOpen && (
            <div style={{
              position: 'absolute',
              top: '56px',
              right: '16px',
              width: '300px',
              backgroundColor: 'var(--bg-secondary)',
              borderRadius: '12px',
              boxShadow: 'var(--shadow-modal)',
              border: '1px solid var(--border-color)',
              zIndex: 200,
              overflow: 'hidden'
            }}>
              <div style={{
                padding: '14px 16px',
                borderBottom: '1px solid #EDE8E0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <span style={{
                  fontWeight: 600, fontSize: '0.9rem',
                  color: 'var(--text-primary)'
                }}>Notifications</span>
                <button
                  onClick={() => setNotifOpen(false)}
                  style={{
                    background: 'none', border: 'none',
                    cursor: 'pointer', color: '#9C9189',
                    fontSize: '1rem'
                  }}>✕</button>
              </div>
              
              {notifications.length === 0 ? (
                <div style={{
                  padding: '24px 16px',
                  textAlign: 'center',
                  color: '#9C9189',
                  fontSize: '0.875rem'
                }}>
                  No notifications yet
                </div>
              ) : (
                notifications.slice(0,5).map(n => (
                  <div key={n.id} style={{
                    padding: '12px 16px',
                    borderBottom: '1px solid #F0EDE8',
                    backgroundColor: n.isRead
                      ? 'white' : '#FFF5EE'
                  }}>
                    <div style={{
                      fontSize: '0.8rem', fontWeight: 500,
                      color: '#1A1208', marginBottom: '2px'
                    }}>{n.title}</div>
                    <div style={{
                      fontSize: '0.75rem', color: '#9C9189'
                    }}>{n.message}</div>
                  </div>
                ))
              )}
            </div>
          )}

          {/* Profile avatar */}
          <div
            onClick={() => navigate('/agent/profile')}
            style={{
              width: '36px', height: '36px',
              borderRadius: '50%',
              backgroundColor: '#E8640C',
              display: 'flex', alignItems: 'center',
              justifyContent: 'center',
              color: 'white', fontWeight: 700,
              fontSize: '0.875rem', cursor: 'pointer',
              flexShrink: 0
            }}>
            {user?.displayName?.charAt(0) || 'A'}
          </div>

          {/* Agent name (hidden on small screens) */}
          <div style={{
            display: 'flex', flexDirection: 'column',
            alignItems: 'flex-start'
          }}>
            <div style={{
              color: 'white', fontSize: '0.78rem',
              fontWeight: 600,
              maxWidth: '120px',
              overflow: 'hidden',
              textOverflow: 'ellipsis',
              whiteSpace: 'nowrap',
              opacity: 0.9
            }}>
              {user?.displayName || 'Agent'}
            </div>
            <div style={{
              color: '#E8640C', fontSize: '0.6rem',
              fontWeight: 600
            }}>Agent Account</div>
          </div>

          {/* Logout button */}
          <button
            onClick={handleLogout}
            style={{
              padding: '6px 14px',
              backgroundColor: 'rgba(214,40,40,0.2)',
              color: '#ff8080',
              border: '1px solid rgba(214,40,40,0.4)',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '0.75rem',
              fontWeight: 600,
              whiteSpace: 'nowrap'
            }}>
            Logout
          </button>
        </div>
      </header>

      {/* ── SIDEBAR ── */}
      <aside style={{
        position: 'fixed',
        top: '56px',
        left: 0,
        width: `${SIDEBAR_WIDTH}px`,
        height: 'calc(100vh - 56px)',
        backgroundColor: '#1A1208',
        overflowY: 'auto',
        overflowX: 'hidden',
        zIndex: 50,
        display: 'flex',
        flexDirection: 'column',
        borderTop: '1px solid rgba(255,255,255,0.06)'
      }}>
        {/* Section label */}
        <div style={{
          padding: '14px 20px 6px',
          fontSize: '0.6rem',
          fontWeight: 600,
          color: 'rgba(255,255,255,0.28)',
          letterSpacing: '0.12em',
          textTransform: 'uppercase'
        }}>
          Delivery Partner
        </div>

        {/* Nav links */}
        <nav style={{ flex: 1 }}>
          {navItems.map((item) => (
            <NavLink
              key={item.path}
              to={item.path}
              style={({ isActive }) => ({
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                padding: '10px 20px',
                margin: '2px 8px',
                borderRadius: '8px',
                textDecoration: 'none',
                fontSize: '0.875rem',
                fontWeight: isActive ? 600 : 400,
                color: isActive
                  ? 'white'
                  : 'rgba(255,255,255,0.55)',
                backgroundColor: isActive
                  ? 'rgba(232,100,12,0.22)'
                  : 'transparent',
                borderLeft: isActive
                  ? '3px solid #E8640C'
                  : '3px solid transparent',
                transition: 'all 0.15s ease'
              })}
            >
              <span style={{
                fontSize: '1rem', flexShrink: 0
              }}>{item.icon}</span>
              <span style={{
                whiteSpace: 'nowrap',
                overflow: 'hidden',
                textOverflow: 'ellipsis'
              }}>{item.label}</span>
            </NavLink>
          ))}
        </nav>

        {/* Bottom: agent status indicator */}
        <div style={{
          padding: '12px 16px',
          borderTop: '1px solid rgba(255,255,255,0.06)'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <div style={{
              width: '8px', height: '8px',
              borderRadius: '50%',
              backgroundColor: '#E8640C',
              flexShrink: 0
            }}/>
            <div style={{
              color: 'rgba(255,255,255,0.55)',
              fontSize: '0.75rem'
            }}>Vehicle Pending</div>
          </div>
        </div>
      </aside>

      {/* ── MAIN CONTENT ── */}
      <div style={{
        marginLeft: `${SIDEBAR_WIDTH}px`,
        marginTop: isSuspended ? '96px' : '56px',
        minHeight: isSuspended ? 'calc(100vh - 96px)' : 'calc(100vh - 56px)',
        backgroundColor: 'var(--bg-primary)',
        overflowX: 'hidden',
        boxSizing: 'border-box',
        width: `calc(100% - ${SIDEBAR_WIDTH}px)`,
        transition: 'margin-top 0.2s ease'
      }}>
        {/* FIX 5: Suspension banner */}
        {isSuspended && (
          <div style={{
            position: 'fixed',
            top: '56px',
            left: 0, right: 0,
            backgroundColor: '#D62828',
            color: 'white',
            padding: '10px 20px',
            textAlign: 'center',
            fontSize: '0.875rem',
            fontWeight: 600,
            zIndex: 99
          }}>
            ⚠️ Account Suspended: {suspendReason}
            &nbsp;Contact admin for support.
          </div>
        )}
        <main style={{
          padding: '24px',
          width: '100%',
          boxSizing: 'border-box',
          overflowX: 'hidden'
        }}>
          <PanelErrorBoundary>
            <Outlet />
          </PanelErrorBoundary>
        </main>
      </div>

    </div>
  )
}
