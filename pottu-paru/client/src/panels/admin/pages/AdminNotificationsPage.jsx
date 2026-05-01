import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../../../firebase/config';
import { collection, addDoc, getDocs, query, orderBy, limit, serverTimestamp, deleteDoc, doc } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const AUDIENCE_OPTIONS = [
  { id: 'all', label: 'Everyone', icon: '🌍', desc: 'All users on the platform' },
  { id: 'customer', label: 'Customers', icon: '🛒', desc: 'All registered customers' },
  { id: 'restaurant', label: 'Restaurants', icon: '🍽️', desc: 'All restaurant owners' },
  { id: 'agent', label: 'Delivery Agents', icon: '🚴', desc: 'All delivery partners' },
];

const AdminNotificationsPage = () => {
  const [message, setMessage] = useState('');
  const [title, setTitle] = useState('');
  const [audience, setAudience] = useState('all');
  const [sending, setSending] = useState(false);
  const [history, setHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);
  const toast = useToast();

  const fetchHistory = useCallback(async () => {
    try {
      let q;
      try {
        q = query(collection(db, 'notifications'), orderBy('createdAt', 'desc'), limit(30));
        const snap = await getDocs(q);
        setHistory(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (indexErr) {
        // Fallback if index missing
        q = query(collection(db, 'notifications'), limit(30));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setHistory(list);
      }
    } catch (err) {
      console.error('Failed to fetch notifications:', err);
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  const handleSend = async () => {
    if (!title.trim()) return toast.error('Title is required');
    if (!message.trim()) return toast.error('Message is required');

    setSending(true);
    try {
      await addDoc(collection(db, 'notifications'), {
        title: title.trim(),
        message: message.trim(),
        audience,
        audienceLabel: AUDIENCE_OPTIONS.find(a => a.id === audience)?.label || audience,
        status: 'sent',
        readCount: 0,
        createdAt: serverTimestamp(),
      });

      toast.success(`Notification sent to ${AUDIENCE_OPTIONS.find(a => a.id === audience)?.label}!`);
      setTitle('');
      setMessage('');
      setAudience('all');
      fetchHistory();
    } catch (err) {
      console.error('Failed to send notification:', err);
      toast.error('Failed to send notification');
    } finally {
      setSending(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteDoc(doc(db, 'notifications', id));
      toast.success('Notification deleted');
      fetchHistory();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const formatDate = (timestamp) => {
    if (!timestamp) return '—';
    const d = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div style={{ padding: '32px 24px', maxWidth: 1400, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ color: '#E8640C' }}>🔔</span> Send Notifications
        </h1>
        <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
          Write a custom message and push it to any audience on the platform.
        </p>
      </div>

      {/* Compose + History Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 24 }}
        className="notif-grid"
      >
        {/* LEFT: Compose */}
        <div style={{
          backgroundColor: '#FFF', borderRadius: 16, padding: 28,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #F3F4F6',
        }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', marginBottom: 24 }}>
            Compose Message
          </h2>

          {/* Audience Selector */}
          <div style={{ marginBottom: 20 }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 10 }}>
              Send To
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: 8 }}>
              {AUDIENCE_OPTIONS.map(opt => {
                const isSelected = audience === opt.id;
                return (
                  <button
                    key={opt.id}
                    onClick={() => setAudience(opt.id)}
                    style={{
                      padding: '12px 14px', borderRadius: 12, border: 'none',
                      cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit',
                      transition: 'all 0.15s',
                      backgroundColor: isSelected ? '#FFF7ED' : '#F9FAFB',
                      outline: isSelected ? '2px solid #E8640C' : '1px solid #E5E7EB',
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                      <span style={{ fontSize: '1.125rem' }}>{opt.icon}</span>
                      <span style={{ fontWeight: 700, fontSize: '0.875rem', color: isSelected ? '#E8640C' : '#1A1208' }}>
                        {opt.label}
                      </span>
                    </div>
                    <div style={{ fontSize: '0.6875rem', color: '#9CA3AF', paddingLeft: 28 }}>
                      {opt.desc}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Title */}
          <div style={{ marginBottom: 16 }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Weekend Special Offer!"
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 10,
                border: '1.5px solid #EDE8E0', fontSize: '0.9375rem',
                fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
                color: '#1A1208',
              }}
              onFocus={(e) => { e.target.style.borderColor = '#E8640C'; e.target.style.boxShadow = '0 0 0 3px rgba(232,100,12,0.1)'; }}
              onBlur={(e) => { e.target.style.borderColor = '#EDE8E0'; e.target.style.boxShadow = 'none'; }}
            />
          </div>

          {/* Message */}
          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 6 }}>
              Message
            </label>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your notification message here..."
              rows={4}
              style={{
                width: '100%', padding: '12px 16px', borderRadius: 10,
                border: '1.5px solid #EDE8E0', fontSize: '0.9375rem',
                fontFamily: 'inherit', outline: 'none', resize: 'vertical',
                minHeight: 100, boxSizing: 'border-box', color: '#1A1208',
              }}
              onFocus={(e) => { e.target.style.borderColor = '#E8640C'; e.target.style.boxShadow = '0 0 0 3px rgba(232,100,12,0.1)'; }}
              onBlur={(e) => { e.target.style.borderColor = '#EDE8E0'; e.target.style.boxShadow = 'none'; }}
            />
            <div style={{ fontSize: '0.75rem', color: '#9CA3AF', marginTop: 4, textAlign: 'right' }}>
              {message.length}/500
            </div>
          </div>

          {/* Preview */}
          {(title || message) && (
            <div style={{
              padding: 16, backgroundColor: '#F9FAFB', borderRadius: 12,
              border: '1px solid #E5E7EB', marginBottom: 20,
            }}>
              <div style={{ fontSize: '0.625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 8 }}>
                Preview
              </div>
              <div style={{
                backgroundColor: '#FFF', borderRadius: 10, padding: '14px 16px',
                border: '1px solid #F3F4F6', boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
              }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                  <span style={{ fontSize: '1rem' }}>🔔</span>
                  <span style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1A1208' }}>
                    {title || 'Notification Title'}
                  </span>
                </div>
                <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
                  {message || 'Your message will appear here...'}
                </p>
                <div style={{ fontSize: '0.625rem', color: '#D1D5DB', marginTop: 8 }}>
                  To: {AUDIENCE_OPTIONS.find(a => a.id === audience)?.label} • Just now
                </div>
              </div>
            </div>
          )}

          {/* Send Button */}
          <button
            onClick={handleSend}
            disabled={sending || !title.trim() || !message.trim()}
            style={{
              width: '100%', padding: '14px 24px', backgroundColor: '#E8640C',
              color: '#FFF', border: 'none', borderRadius: 12, fontWeight: 700,
              fontSize: '0.9375rem', cursor: sending ? 'not-allowed' : 'pointer',
              opacity: (sending || !title.trim() || !message.trim()) ? 0.5 : 1,
              fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(232,100,12,0.3)',
              transition: 'all 0.2s', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 8,
            }}
          >
            {sending ? '📤 Sending...' : '📤 Send Notification'}
          </button>
        </div>

        {/* RIGHT: History */}
        <div style={{
          backgroundColor: '#FFF', borderRadius: 16, padding: 28,
          boxShadow: '0 1px 3px rgba(0,0,0,0.06)', border: '1px solid #F3F4F6',
          maxHeight: 'calc(100vh - 140px)', overflowY: 'auto',
        }}>
          <h2 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#1A1208', marginBottom: 20 }}>
            Sent History
          </h2>

          {loadingHistory ? (
            <div style={{ textAlign: 'center', padding: 32, color: '#9CA3AF' }}>Loading...</div>
          ) : history.length === 0 ? (
            <div style={{ textAlign: 'center', padding: 48 }}>
              <div style={{ fontSize: '2rem', marginBottom: 12 }}>📭</div>
              <p style={{ color: '#9CA3AF', fontWeight: 500 }}>No notifications sent yet</p>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
              {history.map(notif => (
                <div key={notif.id} style={{
                  padding: '14px 16px', borderRadius: 12, border: '1px solid #F3F4F6',
                  backgroundColor: '#FAFAFA', position: 'relative',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                      <span style={{
                        fontSize: '0.625rem', fontWeight: 700, padding: '2px 8px', borderRadius: 20,
                        backgroundColor: notif.audience === 'all' ? '#EFF6FF' :
                                        notif.audience === 'customer' ? '#ECFDF5' :
                                        notif.audience === 'restaurant' ? '#FFF7ED' : '#F3E8FF',
                        color: notif.audience === 'all' ? '#2563EB' :
                               notif.audience === 'customer' ? '#059669' :
                               notif.audience === 'restaurant' ? '#E8640C' : '#7C3AED',
                      }}>
                        {notif.audienceLabel || notif.audience}
                      </span>
                    </div>
                    <button
                      onClick={() => handleDelete(notif.id)}
                      style={{
                        background: 'none', border: 'none', color: '#D1D5DB', cursor: 'pointer',
                        fontSize: '0.875rem', padding: '2px 4px',
                      }}
                      onMouseEnter={(e) => e.target.style.color = '#EF4444'}
                      onMouseLeave={(e) => e.target.style.color = '#D1D5DB'}
                    >
                      ✕
                    </button>
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '0.875rem', color: '#1A1208', marginBottom: 4 }}>
                    {notif.title}
                  </div>
                  <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>
                    {notif.message}
                  </p>
                  <div style={{ fontSize: '0.6875rem', color: '#D1D5DB', marginTop: 8 }}>
                    {formatDate(notif.createdAt)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <style>{`
        @media (max-width: 1024px) {
          .notif-grid { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
};

export default AdminNotificationsPage;
