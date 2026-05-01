import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../firebase/config';
import { collection, query, orderBy, limit, onSnapshot, writeBatch, doc, arrayUnion } from 'firebase/firestore';
import useAuth from '../../hooks/useAuth';

// Use a simple custom floating toast inside this component or use existing toast
// We will build a premium floating toast explicitly for notifications to match requirements

const NotificationBell = ({ direction = 'down' }) => {
  const [notifications, setNotifications] = useState([]);
  const [isOpen, setIsOpen] = useState(false);
  const [floatingToasts, setFloatingToasts] = useState([]);
  
  const { user } = useAuth();
  const dropdownRef = useRef(null);
  const isFirstLoad = useRef(true);

  const unreadCount = notifications.filter(n => !n.readBy?.includes(user?.uid)).length;

  const handleMarkAllAsRead = async () => {
    try {
      const unreadNotifs = notifications.filter(n => !n.readBy?.includes(user?.uid));
      if (unreadNotifs.length === 0) return;
      
      // Optimistically update UI immediately
      setNotifications(prev => prev.map(n => ({
        ...n,
        readBy: [...(n.readBy || []), user?.uid]
      })));

      const batch = writeBatch(db);
      unreadNotifs.forEach(n => {
        const ref = doc(db, 'notifications', n.id);
        batch.update(ref, {
          readBy: arrayUnion(user?.uid)
        });
      });
      await batch.commit();
    } catch (e) {
      console.error("Failed to mark as read", e);
    }
  };

  // Request system notification permissions
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(console.error);
    }
  }, []);

  useEffect(() => {
    if (!user) return;
    
    const q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(20));
    
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map(d => ({id: d.id, ...d.data()}));
      const filtered = list.filter(n => n.audience === 'all' || n.audience === user.role);
      
      setNotifications(filtered);

      // Handle NEW notifications (skip on first load to prevent spam)
      if (!isFirstLoad.current) {
        snap.docChanges().forEach(change => {
          if (change.type === 'added') {
            const newNotif = { id: change.doc.id, ...change.doc.data() };
            // Ensure it's for this user's role
            if (newNotif.audience === 'all' || newNotif.audience === user.role) {
              triggerSystemNotification(newNotif);
              showFloatingToast(newNotif);
            }
          }
        });
      } else {
        isFirstLoad.current = false;
      }
      
    }, (err) => {
       console.log('Error fetching notifications:', err);
    });
    return () => unsub();
  }, [user]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  // 1. Device System Notification (Future-ready for FCM)
  const triggerSystemNotification = (notif) => {
    if ('Notification' in window && Notification.permission === 'granted') {
      try {
        // This is a browser system notification (Windows/Mac/Android push)
        // In the future, FCM service workers will intercept push events here natively.
        const sysNotif = new Notification(notif.title || 'New Notification', {
          body: notif.message,
          icon: '/pottu-paru-logo.png', // Official icon
          badge: '/pottu-paru-logo.png',
          vibrate: [200, 100, 200]
        });
        
        sysNotif.onclick = () => {
          window.focus();
          setIsOpen(true);
        };
      } catch (e) {
        console.error('System notification failed', e);
      }
    }
  };

  // 2. In-App Floating Toast (Bottom Right)
  const showFloatingToast = (notif) => {
    const toastId = Date.now() + Math.random();
    setFloatingToasts(prev => [...prev, { ...notif, toastId }]);
    
    // Auto dismiss after 5 seconds
    setTimeout(() => {
      removeToast(toastId);
    }, 5000);
  };

  const removeToast = (id) => {
    setFloatingToasts(prev => prev.filter(t => t.toastId !== id));
  };

  const formatDate = (ts) => {
    if(!ts) return '';
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    
    const now = new Date();
    const diffMs = now - d;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays === 1) return 'Yesterday';
    
    return d.toLocaleDateString([], { month: 'short', day: 'numeric' });
  };

  return (
    <>
      <div style={{ position: 'relative' }} ref={dropdownRef}>
        <button 
          onClick={() => setIsOpen(!isOpen)}
          style={{ 
            background: 'none', border: 'none', padding: 8, cursor: 'pointer', 
            position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center',
            borderRadius: 8, transition: 'background 0.15s'
          }}
          onMouseEnter={e => e.currentTarget.style.backgroundColor = 'rgba(0,0,0,0.05)'}
          onMouseLeave={e => e.currentTarget.style.backgroundColor = 'transparent'}
        >
          <svg style={{ width: 22, height: 22, color: '#4B5563' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"></path>
          </svg>
          {unreadCount > 0 && (
            <span style={{ 
              position: 'absolute', top: 6, right: 8, width: 8, height: 8, 
              backgroundColor: '#EF4444', borderRadius: '50%', border: '2px solid #FFF'
            }}></span>
          )}
        </button>

        {isOpen && (
          <div style={{
            position: 'absolute', 
            ...(direction === 'up' ? { bottom: 'calc(100% + 8px)', right: 0 } : { top: 'calc(100% + 8px)', right: 0 }),
            width: 380, 
            backgroundColor: '#FFFFFF', borderRadius: 16, boxShadow: '0 10px 40px -10px rgba(0,0,0,0.2), 0 0 1px rgba(0,0,0,0.3)',
            zIndex: 9999, overflow: 'hidden', display: 'flex', flexDirection: 'column'
          }}>
            <div style={{ padding: '16px 20px', borderBottom: '1px solid #F3F4F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
              <span style={{ fontWeight: 800, color: '#111827', fontSize: '1rem', letterSpacing: '-0.01em' }}>Notifications</span>
              {unreadCount > 0 && (
                <span style={{ fontSize: '0.75rem', backgroundColor: '#E0E7FF', color: '#4338CA', padding: '4px 10px', borderRadius: 999, fontWeight: 700 }}>
                  {unreadCount} New
                </span>
              )}
            </div>
            
            <div style={{ maxHeight: '420px', overflowY: 'auto' }}>
              {notifications.length === 0 ? (
                <div style={{ padding: '64px 40px', textAlign: 'center', color: '#9CA3AF' }}>
                  <div style={{ fontSize: '2rem', marginBottom: 12 }}>🔔</div>
                  <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#4B5563' }}>You're all caught up!</div>
                  <div style={{ fontSize: '0.8125rem' }}>No new notifications right now.</div>
                </div>
              ) : (
                notifications.map((n, idx) => {
                  const isUnread = !n.readBy?.includes(user?.uid);
                  return (
                  <div key={n.id} style={{ 
                    padding: '16px 20px', 
                    borderBottom: idx === notifications.length - 1 ? 'none' : '1px solid #F3F4F6',
                    cursor: 'pointer', transition: 'background 0.15s',
                    position: 'relative',
                    backgroundColor: isUnread ? '#F0F9FF' : '#FFFFFF'
                  }}
                       onMouseEnter={e => e.currentTarget.style.backgroundColor = isUnread ? '#E0F2FE' : '#F9FAFB'}
                       onMouseLeave={e => e.currentTarget.style.backgroundColor = isUnread ? '#F0F9FF' : '#FFFFFF'}>
                    
                    {isUnread && (
                      <span style={{ position: 'absolute', left: 8, top: '50%', transform: 'translateY(-50%)', width: 6, height: 6, backgroundColor: '#3B82F6', borderRadius: '50%' }}></span>
                    )}
                    
                    <div style={{ display: 'flex', gap: 12, opacity: isUnread ? 1 : 0.6 }}>
                      <div style={{ width: 40, height: 40, borderRadius: '50%', backgroundColor: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '1.25rem' }}>
                        {n.icon || '📩'}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 4 }}>
                          <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827', paddingRight: 12 }}>{n.title}</div>
                          <div style={{ fontSize: '0.6875rem', color: '#9CA3AF', fontWeight: 600, flexShrink: 0, whiteSpace: 'nowrap' }}>
                            {formatDate(n.createdAt)}
                          </div>
                        </div>
                        <div style={{ fontSize: '0.8125rem', color: '#4B5563', lineHeight: 1.5 }}>{n.message}</div>
                      </div>
                    </div>
                  </div>
                )})
              )}
            </div>
            
            {unreadCount > 0 && (
              <div style={{ padding: '12px', borderTop: '1px solid #F3F4F6', textAlign: 'center', backgroundColor: '#F9FAFB' }}>
                <button onClick={handleMarkAllAsRead} style={{ background: 'none', border: 'none', color: '#4F46E5', fontSize: '0.8125rem', fontWeight: 700, cursor: 'pointer' }}>
                  Mark all as read
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Floating Toasts Container (Bottom Right) */}
      <div style={{
        position: 'fixed', bottom: 24, right: 24, zIndex: 99999,
        display: 'flex', flexDirection: 'column', gap: 12, pointerEvents: 'none'
      }}>
        {floatingToasts.map(toast => (
          <div key={toast.toastId} style={{
            width: 320, backgroundColor: '#FFFFFF', borderRadius: 12, padding: '16px',
            boxShadow: '0 10px 40px -10px rgba(0,0,0,0.2), 0 0 1px rgba(0,0,0,0.3)',
            display: 'flex', gap: 12, pointerEvents: 'auto',
            animation: 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1) forwards'
          }}>
            <style>{`
              @keyframes slideInRight {
                from { transform: translateX(100%); opacity: 0; }
                to { transform: translateX(0); opacity: 1; }
              }
            `}</style>
            
            <div style={{ width: 32, height: 32, borderRadius: '50%', backgroundColor: '#FEF3C7', color: '#D97706', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, fontSize: '1rem' }}>
              {toast.icon || '📩'}
            </div>
            
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.875rem', fontWeight: 700, color: '#111827', marginBottom: 2 }}>{toast.title}</div>
              <div style={{ fontSize: '0.8125rem', color: '#4B5563', lineHeight: 1.4 }}>{toast.message}</div>
            </div>

            <button onClick={() => removeToast(toast.toastId)} style={{ background: 'none', border: 'none', padding: 4, cursor: 'pointer', color: '#9CA3AF', alignSelf: 'flex-start', margin: '-4px' }}>
              ✕
            </button>
          </div>
        ))}
      </div>
    </>
  );
};

export default NotificationBell;
