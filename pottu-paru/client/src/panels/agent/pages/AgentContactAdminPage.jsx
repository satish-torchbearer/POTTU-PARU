import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, addDoc, query, where, orderBy, onSnapshot, doc, getDoc } from 'firebase/firestore';

const ISSUE_CATEGORIES = [
  { id: 'payment', label: 'Payment Issue', icon: '💰', desc: 'Earnings, settlement, or payment not received' },
  { id: 'delivery', label: 'Delivery Issue', icon: '📦', desc: 'Route problems, address issues, delays' },
  { id: 'app', label: 'App Issue', icon: '📱', desc: 'App crash, bug, or feature not working' },
  { id: 'customer', label: 'Customer Issue', icon: '👤', desc: 'Customer behaviour, disputes, complaints' },
  { id: 'restaurant', label: 'Restaurant Issue', icon: '🏪', desc: 'Order not ready, wrong items, closed' },
  { id: 'emergency', label: 'Emergency Issue', icon: '🆘', desc: 'Safety concern, accident, urgent help needed' },
];

const PRIORITY_MAP = {
  payment: 'high',
  delivery: 'medium',
  app: 'low',
  customer: 'medium',
  restaurant: 'medium',
  emergency: 'critical',
};

const STATUS_STYLES = {
  open: { bg: '#FEF3C7', color: '#92400E', label: 'Open' },
  'in-progress': { bg: '#DBEAFE', color: '#1E40AF', label: 'In Progress' },
  resolved: { bg: '#D1FAE5', color: '#065F46', label: 'Resolved' },
  closed: { bg: '#F3F4F6', color: '#6B7280', label: 'Closed' },
};

const ADMIN_PHONE = '+919876543210'; // Replace with real admin phone
const ADMIN_EMAIL = 'support@pottuparu.com';
const ADMIN_WHATSAPP = '919876543210'; // Without + for wa.me link

export default function AgentContactAdminPage() {
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState('');
  const [agentData, setAgentData] = useState(null);
  const [activeTab, setActiveTab] = useState('support'); // 'support' | 'tickets'

  const uid = auth.currentUser?.uid;

  // Fetch agent data
  useEffect(() => {
    if (!uid) return;
    const fetchAgent = async () => {
      const snap = await getDoc(doc(db, 'users', uid));
      if (snap.exists()) setAgentData(snap.data());
    };
    fetchAgent();
  }, [uid]);

  // Real-time ticket listener
  useEffect(() => {
    if (!uid) { setLoading(false); return; }
    const q = query(
      collection(db, 'supportTickets'),
      where('agentId', '==', uid),
      orderBy('createdAt', 'desc')
    );
    const unsub = onSnapshot(q, (snap) => {
      setTickets(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    }, () => setLoading(false));
    return () => unsub();
  }, [uid]);

  const handleSubmitTicket = async (e) => {
    e.preventDefault();
    if (!selectedCategory || !message.trim()) return;
    setSubmitting(true);
    try {
      const ticketData = {
        agentId: uid,
        agentName: agentData?.name || auth.currentUser?.displayName || 'Agent',
        agentPhone: agentData?.phone || '',
        agentEmail: agentData?.email || auth.currentUser?.email || '',
        category: selectedCategory,
        subject: subject.trim() || ISSUE_CATEGORIES.find(c => c.id === selectedCategory)?.label || 'Support Request',
        message: message.trim(),
        priority: PRIORITY_MAP[selectedCategory] || 'medium',
        status: 'open',
        source: 'agent_panel',
        adminReply: null,
        repliedAt: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      await addDoc(collection(db, 'supportTickets'), ticketData);
      setSuccess('Ticket submitted successfully! Admin will respond shortly.');
      setSelectedCategory('');
      setSubject('');
      setMessage('');
      setShowForm(false);
      setActiveTab('tickets');
      setTimeout(() => setSuccess(''), 5000);
    } catch (err) {
      console.error('Failed to submit ticket:', err);
      alert('Failed to submit ticket. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const openTickets = tickets.filter(t => t.status === 'open' || t.status === 'in-progress');
  const resolvedTickets = tickets.filter(t => t.status === 'resolved' || t.status === 'closed');

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden', padding: '0' }}>
      <div style={{ maxWidth: 1000, margin: '0 auto', padding: '32px 16px', boxSizing: 'border-box' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary)', marginBottom: '8px' }}>Contact Admin</h1>
        <p style={{ color: 'var(--text-muted)', marginBottom: '24px', fontSize: '1rem', fontWeight: 500 }}>
          Reach out for support with your deliveries, payments, or account.
        </p>

        {/* Success Toast */}
        {success && (
          <div style={{
            backgroundColor: '#D1FAE5', color: '#065F46', padding: '14px 20px', borderRadius: '12px',
            border: '1px solid #A7F3D0', marginBottom: '20px', fontWeight: 700, fontSize: '0.875rem',
            display: 'flex', alignItems: 'center', gap: '10px',
          }}>
            ✅ {success}
          </div>
        )}

        {/* Quick Contact Options */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '16px',
          marginBottom: '24px'
        }}>
          {[
            {
              icon: '📞', title: 'Call Support',
              desc: 'Available 9AM - 9PM',
              action: 'Call Now',
              color: '#2D6A4F',
              onClick: () => window.open(`tel:${ADMIN_PHONE}`, '_self')
            },
            {
              icon: '💬', title: 'WhatsApp',
              desc: 'Quick response',
              action: 'Message',
              color: '#25D366',
              onClick: () => window.open(`https://wa.me/${ADMIN_WHATSAPP}?text=${encodeURIComponent(`Hi Admin, I'm delivery agent ${agentData?.name || 'Agent'} (ID: ${uid?.slice(0,8)}). I need help with:`)}`, '_blank')
            },
            {
              icon: '📧', title: 'Email Support',
              desc: ADMIN_EMAIL,
              action: 'Send Email',
              color: '#E8640C',
              onClick: () => window.open(`mailto:${ADMIN_EMAIL}?subject=${encodeURIComponent('Agent Support Request')}&body=${encodeURIComponent(`Agent: ${agentData?.name || 'Agent'}\nID: ${uid?.slice(0,8)}\n\nIssue:\n`)}`, '_blank')
            },
            {
              icon: '🆘', title: 'Emergency',
              desc: 'For urgent issues',
              action: 'Emergency Line',
              color: '#D62828',
              onClick: () => window.open(`tel:${ADMIN_PHONE}`, '_self')
            },
          ].map((item) => (
            <div key={item.title} style={{
              background: 'var(--bg-card)',
              borderRadius: '16px',
              padding: '20px',
              border: '1px solid var(--border-color)',
              boxSizing: 'border-box',
              boxShadow: '0 4px 12px rgba(0,0,0,0.03)',
              transition: 'transform 0.2s ease',
              display: 'flex',
              flexDirection: 'column'
            }}>
              <div style={{ fontSize: '2rem', marginBottom: '10px' }}>{item.icon}</div>
              <div style={{ fontWeight: 700, fontSize: '1rem', color: 'var(--text-primary)', marginBottom: '4px' }}>{item.title}</div>
              <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginBottom: '14px', flex: 1 }}>{item.desc}</div>
              <button onClick={item.onClick} style={{
                padding: '11px 16px',
                backgroundColor: item.color,
                color: 'white',
                border: 'none',
                borderRadius: '10px',
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontWeight: 700,
                width: '100%',
                transition: 'opacity 0.2s',
                fontFamily: 'inherit',
              }}
              onMouseOver={(e) => e.target.style.opacity = '0.9'}
              onMouseOut={(e) => e.target.style.opacity = '1'}
              >{item.action}</button>
            </div>
          ))}
        </div>

        {/* Tab Switcher */}
        <div style={{ display: 'flex', gap: '8px', marginBottom: '20px' }}>
          {[
            { id: 'support', label: '✉️ Submit Issue', count: null },
            { id: 'tickets', label: '📋 My Tickets', count: openTickets.length },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              style={{
                padding: '10px 20px',
                borderRadius: '12px',
                border: activeTab === tab.id ? '2px solid #E8640C' : '1.5px solid var(--border-color)',
                backgroundColor: activeTab === tab.id ? 'rgba(232,100,12,0.08)' : 'var(--bg-card)',
                color: activeTab === tab.id ? '#E8640C' : 'var(--text-secondary)',
                fontWeight: 700,
                cursor: 'pointer',
                fontSize: '0.85rem',
                fontFamily: 'inherit',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
              }}
            >
              {tab.label}
              {tab.count > 0 && (
                <span style={{
                  backgroundColor: '#E8640C', color: 'white',
                  borderRadius: '8px', padding: '2px 7px', fontSize: '0.7rem', fontWeight: 800,
                }}>{tab.count}</span>
              )}
            </button>
          ))}
        </div>

        {/* Submit Issue Tab */}
        {activeTab === 'support' && (
          <div style={{
            background: 'var(--bg-card)',
            borderRadius: '20px',
            padding: '28px',
            border: '1px solid var(--border-color)',
            boxSizing: 'border-box',
            boxShadow: '0 10px 30px rgba(0,0,0,0.04)'
          }}>
            <h3 style={{
              fontSize: '1.15rem', fontWeight: 700,
              color: 'var(--text-primary)', marginBottom: '20px',
              display: 'flex', alignItems: 'center', gap: '10px'
            }}>
              <span>📝</span> Submit Support Ticket
            </h3>

            {/* Issue Categories */}
            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                fontWeight: 700, color: 'var(--text-secondary)',
                marginBottom: '10px', textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Issue Category *</label>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                {ISSUE_CATEGORIES.map(cat => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    style={{
                      padding: '14px',
                      borderRadius: '12px',
                      border: selectedCategory === cat.id ? '2px solid #E8640C' : '1.5px solid var(--border-color)',
                      backgroundColor: selectedCategory === cat.id ? 'rgba(232,100,12,0.08)' : 'var(--bg-secondary)',
                      cursor: 'pointer',
                      textAlign: 'left',
                      fontFamily: 'inherit',
                      transition: 'all 0.2s',
                    }}
                  >
                    <div style={{ fontSize: '1.5rem', marginBottom: '6px' }}>{cat.icon}</div>
                    <div style={{ fontWeight: 700, fontSize: '0.8rem', color: 'var(--text-primary)', marginBottom: '2px' }}>{cat.label}</div>
                    <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', lineHeight: 1.3 }}>{cat.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            {/* Subject */}
            <div style={{ marginBottom: '16px' }}>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                fontWeight: 700, color: 'var(--text-secondary)',
                marginBottom: '8px', textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Subject (Optional)</label>
              <input
                type="text"
                value={subject}
                onChange={e => setSubject(e.target.value)}
                placeholder="Brief summary of your issue"
                style={{
                  width: '100%', padding: '12px 16px',
                  border: '1.5px solid var(--border-color)',
                  borderRadius: '12px', fontSize: '0.9rem',
                  outline: 'none',
                  boxSizing: 'border-box',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                  fontFamily: 'inherit',
                }}
                onFocus={e => e.target.style.borderColor = '#E8640C'}
                onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
              />
            </div>

            {/* Message */}
            <div style={{ marginBottom: '24px' }}>
              <label style={{
                display: 'block', fontSize: '0.8rem',
                fontWeight: 700, color: 'var(--text-secondary)',
                marginBottom: '8px', textTransform: 'uppercase',
                letterSpacing: '0.05em'
              }}>Describe your issue *</label>
              <textarea
                rows={5}
                value={message}
                onChange={e => setMessage(e.target.value)}
                placeholder="Please describe your issue in detail so we can help you faster..."
                style={{
                  width: '100%', padding: '14px 16px',
                  border: '1.5px solid var(--border-color)',
                  borderRadius: '12px', fontSize: '0.9rem',
                  outline: 'none', resize: 'vertical',
                  fontFamily: 'inherit',
                  boxSizing: 'border-box',
                  backgroundColor: 'var(--bg-secondary)',
                  color: 'var(--text-primary)',
                }}
                onFocus={e => e.target.style.borderColor = '#E8640C'}
                onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
              />
            </div>

            <button
              onClick={handleSubmitTicket}
              disabled={submitting || !selectedCategory || !message.trim()}
              style={{
                padding: '16px 32px',
                backgroundColor: (!selectedCategory || !message.trim()) ? 'var(--border-color)' : '#E8640C',
                color: (!selectedCategory || !message.trim()) ? 'var(--text-muted)' : 'white',
                border: 'none',
                borderRadius: '12px', cursor: (!selectedCategory || !message.trim()) ? 'not-allowed' : 'pointer',
                fontSize: '1rem', fontWeight: 700,
                width: '100%',
                boxShadow: (!selectedCategory || !message.trim()) ? 'none' : '0 4px 14px rgba(232,100,12,0.3)',
                transition: 'all 0.2s',
                fontFamily: 'inherit',
                opacity: submitting ? 0.7 : 1,
              }}
            >{submitting ? '⏳ Submitting...' : '🚀 Submit Ticket'}</button>
          </div>
        )}

        {/* Tickets Tab */}
        {activeTab === 'tickets' && (
          <div>
            {loading ? (
              <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Loading tickets...</div>
            ) : tickets.length === 0 ? (
              <div style={{
                background: 'var(--bg-card)', borderRadius: '20px', padding: '48px 24px',
                border: '1px solid var(--border-color)', textAlign: 'center',
              }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📭</div>
                <h3 style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '8px' }}>No tickets yet</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Submit a support ticket and it will appear here.</p>
              </div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {/* Open Tickets */}
                {openTickets.length > 0 && (
                  <>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '4px' }}>
                      Active Tickets ({openTickets.length})
                    </div>
                    {openTickets.map(ticket => {
                      const cat = ISSUE_CATEGORIES.find(c => c.id === ticket.category);
                      const statusInfo = STATUS_STYLES[ticket.status] || STATUS_STYLES.open;
                      return (
                        <div key={ticket.id} style={{
                          background: 'var(--bg-card)', borderRadius: '16px', padding: '20px',
                          border: '1px solid var(--border-color)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span style={{ fontSize: '1.3rem' }}>{cat?.icon || '📋'}</span>
                              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{ticket.subject}</span>
                            </div>
                            <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                              <span style={{
                                fontSize: '0.65rem', fontWeight: 700, padding: '3px 10px', borderRadius: '8px',
                                backgroundColor: ticket.priority === 'critical' ? '#FEE2E2' : ticket.priority === 'high' ? '#FEF3C7' : '#EFF6FF',
                                color: ticket.priority === 'critical' ? '#DC2626' : ticket.priority === 'high' ? '#92400E' : '#1E40AF',
                                textTransform: 'uppercase',
                              }}>{ticket.priority}</span>
                              <span style={{
                                fontSize: '0.65rem', fontWeight: 700, padding: '3px 10px', borderRadius: '8px',
                                backgroundColor: statusInfo.bg, color: statusInfo.color,
                              }}>{statusInfo.label}</span>
                            </div>
                          </div>
                          <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '8px', lineHeight: 1.5 }}>{ticket.message}</p>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
                            Submitted: {new Date(ticket.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                          </div>

                          {/* Admin Reply */}
                          {ticket.adminReply && (
                            <div style={{
                              marginTop: '12px', padding: '12px 16px', backgroundColor: 'rgba(45,106,79,0.06)',
                              borderRadius: '12px', borderLeft: '3px solid #2D6A4F',
                            }}>
                              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#2D6A4F', marginBottom: '4px', textTransform: 'uppercase' }}>Admin Reply</div>
                              <p style={{ fontSize: '0.85rem', color: 'var(--text-primary)', lineHeight: 1.5, margin: 0 }}>{ticket.adminReply}</p>
                              {ticket.repliedAt && (
                                <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '4px' }}>
                                  {new Date(ticket.repliedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}
                                </div>
                              )}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* Resolved Tickets */}
                {resolvedTickets.length > 0 && (
                  <>
                    <div style={{ fontSize: '0.7rem', fontWeight: 800, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '16px', marginBottom: '4px' }}>
                      Resolved ({resolvedTickets.length})
                    </div>
                    {resolvedTickets.map(ticket => {
                      const cat = ISSUE_CATEGORIES.find(c => c.id === ticket.category);
                      const statusInfo = STATUS_STYLES[ticket.status] || STATUS_STYLES.closed;
                      return (
                        <div key={ticket.id} style={{
                          background: 'var(--bg-card)', borderRadius: '16px', padding: '16px 20px',
                          border: '1px solid var(--border-color)', opacity: 0.75,
                        }}>
                          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                              <span>{cat?.icon || '📋'}</span>
                              <span style={{ fontWeight: 600, fontSize: '0.85rem', color: 'var(--text-primary)' }}>{ticket.subject}</span>
                            </div>
                            <span style={{
                              fontSize: '0.65rem', fontWeight: 700, padding: '3px 10px', borderRadius: '8px',
                              backgroundColor: statusInfo.bg, color: statusInfo.color,
                            }}>{statusInfo.label}</span>
                          </div>
                          {ticket.adminReply && (
                            <div style={{ marginTop: '8px', fontSize: '0.8rem', color: '#2D6A4F', fontWeight: 600 }}>
                              💬 {ticket.adminReply}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
