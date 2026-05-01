import React, { useState, useEffect, useRef } from 'react';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, getDocs, addDoc, serverTimestamp, onSnapshot, doc, updateDoc } from 'firebase/firestore';
import useAuth from '../../../hooks/useAuth';

const RestaurantSupportPage = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [selectedTicketId, setSelectedTicketId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(true);
  const [restaurantData, setRestaurantData] = useState(null);
  const messagesEndRef = useRef(null);

  // New Ticket Form State
  const [showNewTicketForm, setShowNewTicketForm] = useState(false);
  const [ticketForm, setTicketForm] = useState({
    issueTitle: '',
    issueCategory: 'Order Issue',
    description: '',
    priority: 'Medium',
    contactPreference: 'Chat'
  });

  const categories = [
    'Payment Issue', 'Order Issue', 'Delivery Issue', 'Technical Issue',
    'Offer Issue', 'Subscription Issue', 'Account Issue', 'Other'
  ];

  const supportDetails = {
    companyName: 'Pottu Paru Support Center',
    email: 'pottuparu.support@gmail.com',
    phone: '6303987443',
    whatsapp: '6303987443',
    availability: 'Mon–Sun | 24/7 Support'
  };

  useEffect(() => {
    let unsubscribeTickets = null;

    const initSupport = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) { setLoading(false); return; }

        // Fetch current user and restaurant data
        const restaurantQuery = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
        const snap = await getDocs(restaurantQuery);
        
        if (!snap.empty) {
          const rData = { id: snap.docs[0].id, ...snap.docs[0].data() };
          setRestaurantData(rData);

          // Listen for tickets belonging to this restaurant
          const q = query(collection(db, 'supportTickets'), where('restaurantId', '==', rData.id));
          unsubscribeTickets = onSnapshot(q, (snapshot) => {
            const t = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
            t.sort((a, b) => (b.createdAt?.toMillis?.() || Date.now()) - (a.createdAt?.toMillis?.() || Date.now()));
            setTickets(t);
            setLoading(false);
          }, (err) => {
            console.error(err);
            setLoading(false);
          });
        } else {
          setLoading(false);
        }
      } catch (err) {
        console.error(err);
        setLoading(false);
      }
    };

    initSupport();
    return () => { if (unsubscribeTickets) unsubscribeTickets(); };
  }, []);

  useEffect(() => {
    let unsubscribeMsgs = null;
    if (selectedTicketId) {
      const q = query(collection(db, 'communications'), where('ticketId', '==', selectedTicketId));
      unsubscribeMsgs = onSnapshot(q, (snapshot) => {
        const msgs = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        msgs.sort((a, b) => (a.timestamp?.toMillis?.() || Date.now()) - (b.timestamp?.toMillis?.() || Date.now()));
        setMessages(msgs);
      });
    } else {
      setMessages([]);
    }
    return () => { if (unsubscribeMsgs) unsubscribeMsgs(); };
  }, [selectedTicketId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleCreateTicket = async (e) => {
    e.preventDefault();
    if (!restaurantData) return;

    try {
      // Create ticket with all restaurant contact details for Admin reference
      const ticketRef = await addDoc(collection(db, 'supportTickets'), {
        ...ticketForm,
        restaurantId: restaurantData.id,
        restaurantName: restaurantData.name || restaurantData.restaurantName || 'Unknown Restaurant',
        restaurantPhone: restaurantData.phone || user?.phone || 'N/A',
        restaurantEmail: user?.email || restaurantData.email || 'N/A',
        whatsapp: restaurantData.phone || user?.phone || 'N/A', // Assuming phone is whatsapp
        status: 'Pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      setShowNewTicketForm(false);
      setTicketForm({
        issueTitle: '', issueCategory: 'Order Issue', description: '', priority: 'Medium', contactPreference: 'Chat'
      });
      setSelectedTicketId(ticketRef.id);
    } catch (err) {
      console.error(err);
      alert("Failed to create ticket");
    }
  };

  const handleDirectChat = async () => {
    if (!restaurantData) return;
    
    // Check if direct chat already exists and is not closed
    const directChatTicket = tickets.find(t => t.isDirectChat && t.status !== 'Closed');
    
    if (directChatTicket) {
      setSelectedTicketId(directChatTicket.id);
      setShowNewTicketForm(false);
    } else {
      try {
        // Create a new direct chat ticket silently
        const ticketRef = await addDoc(collection(db, 'supportTickets'), {
          issueTitle: 'Live Support Chat',
          issueCategory: 'General Support',
          description: 'Instant live chat with Super Admin.',
          priority: 'High',
          contactPreference: 'Chat',
          restaurantId: restaurantData.id,
          restaurantName: restaurantData.name || restaurantData.restaurantName || 'Unknown Restaurant',
          restaurantPhone: restaurantData.phone || user?.phone || 'N/A',
          restaurantEmail: user?.email || restaurantData.email || 'N/A',
          whatsapp: restaurantData.phone || user?.phone || 'N/A',
          status: 'Pending',
          isDirectChat: true,
          type: 'direct_chat',
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
        
        setSelectedTicketId(ticketRef.id);
        setShowNewTicketForm(false);
      } catch (err) {
        console.error(err);
        alert("Failed to initiate direct chat");
      }
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedTicketId) return;

    try {
      await addDoc(collection(db, 'communications'), {
        ticketId: selectedTicketId,
        senderId: auth.currentUser.uid,
        senderRole: 'restaurant',
        receiverRole: 'admin',
        message: newMessage.trim(),
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false,
        relatedRestaurantId: restaurantData.id
      });
      setNewMessage('');
      
      // Update ticket updatedAt
      await updateDoc(doc(db, 'supportTickets', selectedTicketId), {
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to send message", err);
      alert("Failed to send message");
    }
  };

  const selectedTicket = tickets.find(t => t.id === selectedTicketId);
  const isResolved = selectedTicket?.status === 'Resolved' || selectedTicket?.status === 'Closed';

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)', minHeight: 'calc(100vh - 64px)', display: 'flex', flexDirection: 'column', gap: '24px' }}>
      
      {/* Mobile-Optimized Hero Section (Single Vertical Stack) */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '16px', marginBottom: '8px' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: 0 }}>Contact Admin</h1>
          <p style={{ color: '#6B7280', margin: '4px 0 0 0', fontSize: '0.875rem' }}>Direct support and ticketing system for Pottu Paru partners.</p>
        </div>
        <button 
          onClick={() => { setShowNewTicketForm(true); setSelectedTicketId(null); }}
          style={{ width: '100%', maxWidth: '100%', backgroundColor: '#EA580C', color: '#FFFFFF', padding: '16px', borderRadius: '12px', fontWeight: 800, border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(234, 88, 12, 0.2)', transition: 'transform 0.2s', fontSize: '1rem' }}
          onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
          onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
        >
          + New Support Ticket
        </button>

        {/* Support Card (Moved to Hero Stack) */}
        <div style={{ backgroundColor: '#FFFFFF', borderRadius: '24px', border: '1px solid #E5E7EB', padding: '24px', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 250px), 1fr))', gap: '24px' }}>
          
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 800, color: '#111827' }}>Quick Actions</h3>
            <button onClick={() => window.open(`tel:${supportDetails.phone}`)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #E5E7EB', backgroundColor: '#FFFFFF', color: '#111827', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><span>📞</span> Call Super Admin</button>
            <button onClick={() => window.open(`https://wa.me/${supportDetails.whatsapp}?text=Hello, I am from ${restaurantData?.name || 'Partner Restaurant'}. I need support with my account.`)} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: 'none', backgroundColor: '#25D366', color: '#FFFFFF', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', boxShadow: '0 4px 10px rgba(37, 211, 102, 0.2)' }}><span>💬</span> Chat on WhatsApp</button>
            <button onClick={handleDirectChat} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #FBCFE8', backgroundColor: '#FDF2F8', color: '#BE185D', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px' }}><span>⚡</span> Direct Chat</button>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            <h3 style={{ margin: '0 0 8px 0', fontSize: '1.1rem', fontWeight: 800, color: '#111827' }}>Contact Details</h3>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '1.2rem' }}>📧</div>
              <div><div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>Email Address</div><a href={`mailto:${supportDetails.email}`} style={{ fontSize: '0.85rem', fontWeight: 700, color: '#EA580C', textDecoration: 'none' }}>{supportDetails.email}</a></div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '1.2rem' }}>📞</div>
              <div><div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>Direct Support</div><div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#111827' }}>+91 {supportDetails.phone}</div></div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ fontSize: '1.2rem' }}>🕒</div>
              <div><div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>Support Hours</div><div style={{ fontSize: '0.85rem', fontWeight: 700, color: '#059669' }}>{supportDetails.availability}</div></div>
            </div>
          </div>

        </div>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', flex: 1, overflow: 'visible' }}>
        
        {/* Ticket List & Chat History */}
        <div style={{ flex: 1, display: 'flex', flexWrap: 'wrap', gap: '24px', overflow: 'hidden' }}>
          
          {/* Ticket History Sidebar */}
          <div style={{ flex: '1 1 320px', backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#F9FAFB' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', fontWeight: 800, color: '#111827' }}>Ticket History</h3>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px' }}>
              {loading ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#9CA3AF' }}>Loading tickets...</div>
              ) : tickets.length === 0 ? (
                <div style={{ padding: '32px 16px', textAlign: 'center', color: '#9CA3AF' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '12px' }}>📨</div>
                  <p style={{ margin: 0, fontSize: '0.875rem' }}>No tickets yet. Need help? Create a ticket above.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  {tickets.map(ticket => (
                    <div 
                      key={ticket.id} 
                      onClick={() => { setSelectedTicketId(ticket.id); setShowNewTicketForm(false); }}
                      style={{ 
                        padding: '16px', borderRadius: '12px', border: '1px solid #F3F4F6', cursor: 'pointer',
                        backgroundColor: selectedTicketId === ticket.id ? '#FFF7ED' : '#FFFFFF',
                        borderLeft: selectedTicketId === ticket.id ? '4px solid #EA580C' : '1px solid #F3F4F6',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9CA3AF' }}>#{ticket.id.substring(0, 6).toUpperCase()}</span>
                        <span style={{ 
                          fontSize: '0.65rem', fontWeight: 800, textTransform: 'uppercase', padding: '4px 8px', borderRadius: '20px',
                          backgroundColor: ticket.status === 'Resolved' || ticket.status === 'Closed' ? '#D1FAE5' : (ticket.status === 'Pending' ? '#FEF3C7' : '#DBEAFE'),
                          color: ticket.status === 'Resolved' || ticket.status === 'Closed' ? '#065F46' : (ticket.status === 'Pending' ? '#92400E' : '#1E40AF')
                        }}>
                          {ticket.status}
                        </span>
                      </div>
                      <div style={{ fontSize: '0.875rem', color: '#111827', fontWeight: 700, marginBottom: '4px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', display: 'flex', alignItems: 'center', gap: '6px' }}>
                        {ticket.isDirectChat && <span style={{ color: '#EA580C' }}>⚡</span>}
                        {ticket.isDirectChat ? 'Live Support Chat' : ticket.issueTitle}
                      </div>
                      <div style={{ fontSize: '0.75rem', color: '#6B7280', display: 'flex', justifyContent: 'space-between' }}>
                        <span>{ticket.issueCategory}</span>
                        <span>{ticket.createdAt?.toDate ? new Date(ticket.createdAt.toDate()).toLocaleDateString() : 'Now'}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Chat / Welcome Area */}
          <div style={{ flex: '2 1 400px', backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', minHeight: '500px' }}>
            {!selectedTicketId ? (
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', backgroundColor: '#F9FAFB', flexDirection: 'column', gap: '16px', padding: '40px', textAlign: 'center' }}>
                <div style={{ fontSize: '4rem' }}>💬</div>
                <div>
                  <h3 style={{ color: '#111827', margin: '0 0 8px 0' }}>Support Conversations</h3>
                  <p style={{ margin: 0, maxWidth: '300px' }}>Select an existing ticket to view the conversation or create a new one for a new issue.</p>
                </div>
              </div>
            ) : (
              <>
                {/* Chat Header */}
                <div style={{ padding: '20px 24px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#FFFFFF', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      {selectedTicket?.issueTitle}
                      {isResolved && <span style={{ backgroundColor: '#10B981', color: '#FFFFFF', fontSize: '0.6rem', padding: '4px 10px', borderRadius: '20px', textTransform: 'uppercase', marginLeft: '8px' }}>Resolved</span>}
                    </h2>
                    <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '4px 0 0 0' }}>Ticket ID: {selectedTicketId} • Category: {selectedTicket?.issueCategory} • Priority: <span style={{ color: selectedTicket?.priority === 'Urgent' ? '#EF4444' : '#6B7280', fontWeight: 700 }}>{selectedTicket?.priority}</span></p>
                  </div>
                </div>

                {/* Messages List */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: '#F9FAFB' }}>
                  {/* Issue Summary Card */}
                  <div style={{ padding: '16px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', marginBottom: '8px' }}>
                    <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#EA580C', textTransform: 'uppercase', marginBottom: '8px', letterSpacing: '0.05em' }}>Issue Description</div>
                    <div style={{ fontSize: '0.9rem', color: '#374151', lineHeight: 1.6 }}>{selectedTicket?.description}</div>
                  </div>

                  {messages.length === 0 ? (
                    <div style={{ textAlign: 'center', color: '#9CA3AF', margin: 'auto', fontSize: '0.875rem' }}>No messages yet. Our Admin will reply shortly.</div>
                  ) : (
                    messages.map(msg => {
                      const isMine = msg.senderRole === 'restaurant';
                      return (
                        <div key={msg.id} style={{ display: 'flex', justifyContent: isMine ? 'flex-end' : 'flex-start' }}>
                          <div style={{ 
                            maxWidth: '80%', 
                            padding: '12px 16px', 
                            borderRadius: '18px', 
                            borderBottomRightRadius: isMine ? '4px' : '18px',
                            borderBottomLeftRadius: !isMine ? '4px' : '18px',
                            backgroundColor: isMine ? '#111827' : '#FFFFFF',
                            color: isMine ? '#FFFFFF' : '#111827',
                            border: isMine ? 'none' : '1px solid #E5E7EB',
                            boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                          }}>
                            {!isMine && <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#EA580C', marginBottom: '4px' }}>Super Admin</div>}
                            <div style={{ fontSize: '0.9rem', lineHeight: 1.5 }}>{msg.message}</div>
                            <div style={{ fontSize: '0.65rem', color: isMine ? 'rgba(255,255,255,0.6)' : '#9CA3AF', marginTop: '6px', textAlign: 'right' }}>
                              {msg.timestamp?.toDate ? new Date(msg.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                {/* Send Message Form */}
                <div style={{ padding: '20px 24px', borderTop: '1px solid #E5E7EB', backgroundColor: '#FFFFFF' }}>
                  {isResolved ? (
                    <div style={{ textAlign: 'center', padding: '16px', color: '#059669', fontWeight: 700, backgroundColor: '#F0FDF4', borderRadius: '12px', border: '1px dashed #10B981', fontSize: '0.875rem' }}>
                      This issue has been marked as resolved by Admin.
                    </div>
                  ) : (
                    <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px' }}>
                      <input 
                        type="text" 
                        value={newMessage}
                        onChange={e => setNewMessage(e.target.value)}
                        placeholder="Type your reply to Admin..." 
                        style={{ flex: 1, padding: '12px 20px', borderRadius: '30px', border: '1px solid #E5E7EB', fontSize: '0.9rem', outline: 'none', backgroundColor: '#F9FAFB', transition: 'border-color 0.2s' }}
                        onFocus={e => e.target.style.borderColor = '#EA580C'}
                        onBlur={e => e.target.style.borderColor = '#E5E7EB'}
                      />
                      <button 
                        type="submit" 
                        disabled={!newMessage.trim()}
                        style={{ 
                          backgroundColor: newMessage.trim() ? '#EA580C' : '#FDBA74', 
                          color: '#FFFFFF', padding: '0 24px', borderRadius: '30px', fontWeight: 800, border: 'none', cursor: newMessage.trim() ? 'pointer' : 'not-allowed'
                        }}
                      >
                        Send
                      </button>
                    </form>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
        </div>

      {/* NEW TICKET MODAL OVERLAY */}
      {showNewTicketForm && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', backdropFilter: 'blur(4px)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: '24px' }}>
          <div style={{ backgroundColor: '#FFFFFF', width: '100%', maxWidth: '600px', borderRadius: '24px', padding: '32px', boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)', maxHeight: '90vh', overflowY: 'auto' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0 }}>Create Support Ticket</h2>
              <button onClick={() => setShowNewTicketForm(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#9CA3AF' }}>×</button>
            </div>

            <form onSubmit={handleCreateTicket} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Issue Title</label>
                <input required type="text" value={ticketForm.issueTitle} onChange={e => setTicketForm({...ticketForm, issueTitle: e.target.value})} placeholder="What's the issue?" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
              </div>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Category</label>
                  <select value={ticketForm.issueCategory} onChange={e => setTicketForm({...ticketForm, issueCategory: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', backgroundColor: '#FFF', outline: 'none' }}>
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Priority</label>
                  <select value={ticketForm.priority} onChange={e => setTicketForm({...ticketForm, priority: e.target.value})} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', backgroundColor: '#FFF', outline: 'none' }}>
                    <option value="Low">Low</option>
                    <option value="Medium">Medium</option>
                    <option value="High">High</option>
                    <option value="Urgent">Urgent</option>
                  </select>
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Contact Preference</label>
                <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
                  {['Chat', 'Call', 'WhatsApp', 'Email'].map(pref => (
                    <button 
                      key={pref}
                      type="button"
                      onClick={() => setTicketForm({...ticketForm, contactPreference: pref})}
                      style={{ 
                        padding: '8px 16px', borderRadius: '10px', fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer',
                        border: '1px solid',
                        borderColor: ticketForm.contactPreference === pref ? '#EA580C' : '#D1D5DB',
                        backgroundColor: ticketForm.contactPreference === pref ? '#FFF7ED' : '#FFFFFF',
                        color: ticketForm.contactPreference === pref ? '#EA580C' : '#6B7280'
                      }}
                    >
                      {pref}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Detailed Description</label>
                <textarea required value={ticketForm.description} onChange={e => setTicketForm({...ticketForm, description: e.target.value})} placeholder="Describe your problem in detail..." rows="4" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', resize: 'none', outline: 'none' }} />
              </div>

              <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                <button type="submit" style={{ flex: 1, padding: '14px', borderRadius: '12px', fontWeight: 800, color: '#FFFFFF', backgroundColor: '#EA580C', border: 'none', cursor: 'pointer', boxShadow: '0 4px 12px rgba(234, 88, 12, 0.2)' }}>Submit Ticket</button>
                <button type="button" onClick={() => setShowNewTicketForm(false)} style={{ flex: 1, padding: '14px', borderRadius: '12px', fontWeight: 800, color: '#4B5563', backgroundColor: '#F3F4F6', border: 'none', cursor: 'pointer' }}>Cancel</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantSupportPage;
