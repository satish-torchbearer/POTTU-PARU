import React, { useState, useEffect, useRef } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, orderBy, onSnapshot, doc, getDoc, updateDoc, addDoc, serverTimestamp } from 'firebase/firestore';

const AdminSupportPage = () => {
  const [messages, setMessages] = useState([]);
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [selectedEntityId, setSelectedEntityId] = useState(null);
  const [selectedEntityType, setSelectedEntityType] = useState(null); // 'ticket' or 'agent_chat'
  const [partnerDetails, setPartnerDetails] = useState(null);
  const [newMessage, setNewMessage] = useState('');
  
  const messagesEndRef = useRef(null);

  useEffect(() => {
    const qMsgs = query(collection(db, 'communications'), orderBy('timestamp', 'asc'));
    const unsubscribeMsgs = onSnapshot(qMsgs, (snapshot) => {
      const msgs = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setMessages(msgs);
    });

    const qTickets = query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'));
    const unsubscribeTickets = onSnapshot(qTickets, (snapshot) => {
      const t = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setTickets(t);
      setLoading(false);
    });

    return () => {
      unsubscribeMsgs();
      unsubscribeTickets();
    };
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [selectedEntityId, messages]);

  const combinedList = [];

  tickets.forEach(t => {
    const tMsgs = messages.filter(m => m.ticketId === t.id);
    const unreadCount = tMsgs.filter(m => !m.isRead && m.senderRole !== 'admin').length;
    const lastActivity = tMsgs.length > 0 ? tMsgs[tMsgs.length - 1].timestamp?.toMillis?.() : t.updatedAt?.toMillis?.();
    
    combinedList.push({
      id: t.id,
      type: 'ticket',
      partnerId: t.restaurantId || t.deliveryAgentId || 'unknown',
      role: t.deliveryAgentId ? 'agent' : 'restaurant',
      title: t.issueTitle || 'Support Ticket',
      status: t.status,
      messages: tMsgs,
      unreadCount,
      lastActivity: lastActivity || 0,
      ticketDetails: t
    });
  });

  const agentIds = [...new Set(messages.filter(m => m.relatedDeliveryAgentId && !m.ticketId).map(m => m.relatedDeliveryAgentId))];
  agentIds.forEach(aId => {
    const aMsgs = messages.filter(m => m.relatedDeliveryAgentId === aId && !m.ticketId);
    const unreadCount = aMsgs.filter(m => !m.isRead && m.senderRole !== 'admin').length;
    const lastActivity = aMsgs[aMsgs.length - 1]?.timestamp?.toMillis?.() || 0;
    
    combinedList.push({
      id: aId,
      type: 'agent_chat',
      partnerId: aId,
      role: 'agent',
      title: 'Agent Support',
      status: aMsgs.every(m => m.status === 'resolved') ? 'Resolved' : 'open',
      messages: aMsgs,
      unreadCount,
      lastActivity,
      ticketDetails: null
    });
  });

  combinedList.sort((a, b) => b.lastActivity - a.lastActivity);

  const handleSelectEntity = async (entity) => {
    setSelectedEntityId(entity.id);
    setSelectedEntityType(entity.type);
    setPartnerDetails(null);

    try {
      const coll = entity.role === 'restaurant' ? 'restaurants' : 'deliveryAgents';
      let pDoc = await getDoc(doc(db, coll, entity.partnerId));
      
      // Fallback for agents who only have a 'users' document
      if (!pDoc.exists() && entity.role === 'agent') {
        pDoc = await getDoc(doc(db, 'users', entity.partnerId));
      }

      if (pDoc.exists()) {
        setPartnerDetails(pDoc.data());
      }
    } catch (e) {
      console.error("Failed to fetch partner details", e);
    }

    const unreadMsgs = entity.messages.filter(m => !m.isRead && m.senderRole !== 'admin');
    for (const m of unreadMsgs) {
      await updateDoc(doc(db, 'communications', m.id), { isRead: true });
    }
  };

  const selectedEntity = combinedList.find(e => e.id === selectedEntityId);
  const isResolved = selectedEntity?.status === 'Resolved' || selectedEntity?.status === 'Closed' || (selectedEntity?.type === 'agent_chat' && selectedEntity?.messages.every(m => m.status === 'resolved'));

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !selectedEntity) return;

    try {
      const payload = {
        senderId: 'superadmin',
        senderRole: 'admin',
        receiverRole: selectedEntity.role,
        message: newMessage.trim(),
        messageType: 'text',
        timestamp: serverTimestamp(),
        isRead: false,
        priority: 'normal',
        status: 'open'
      };

      if (selectedEntity.type === 'ticket') {
        payload.ticketId = selectedEntity.id;
        payload.relatedRestaurantId = selectedEntity.partnerId;
        // update ticket status
        if (selectedEntity.status === 'Pending') {
          await updateDoc(doc(db, 'supportTickets', selectedEntity.id), { status: 'In Progress', updatedAt: serverTimestamp() });
        } else {
          await updateDoc(doc(db, 'supportTickets', selectedEntity.id), { updatedAt: serverTimestamp() });
        }
      } else {
        payload.relatedDeliveryAgentId = selectedEntity.id;
      }

      await addDoc(collection(db, 'communications'), payload);
      setNewMessage('');
    } catch (err) {
      console.error("Failed to send reply", err);
      alert("Failed to send reply");
    }
  };

  const markResolved = async () => {
    if (!selectedEntity) return;
    
    if (selectedEntity.type === 'ticket') {
      await updateDoc(doc(db, 'supportTickets', selectedEntity.id), {
        status: 'Resolved',
        resolvedAt: serverTimestamp(),
        resolvedBy: 'Super Admin',
        updatedAt: serverTimestamp()
      });
    }

    for (const m of selectedEntity.messages) {
      if (m.status !== 'resolved') {
        await updateDoc(doc(db, 'communications', m.id), { 
          status: 'resolved',
          resolvedAt: serverTimestamp(),
          resolvedBy: 'Super Admin'
        });
      }
    }
  };

  if (loading) return <div style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>Loading communications...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px', display: 'flex', gap: '24px', height: 'calc(100vh - 64px)' }}>
      
      {/* Left Sidebar: Tickets & Chats */}
      <div style={{ width: '350px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#F9FAFB' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: 0 }}>Support Center</h2>
        </div>
        <div style={{ flex: 1, overflowY: 'auto' }}>
          {combinedList.length === 0 ? (
            <div style={{ padding: '24px', textAlign: 'center', color: '#9CA3AF' }}>No active conversations.</div>
          ) : (
            combinedList.map(item => (
              <div 
                key={item.id} 
                onClick={() => handleSelectEntity(item)}
                style={{ 
                  padding: '16px 20px', 
                  borderBottom: '1px solid #F3F4F6', 
                  cursor: 'pointer',
                  backgroundColor: selectedEntityId === item.id ? '#F0FDF4' : '#FFFFFF',
                  display: 'flex', justifyContent: 'space-between', alignItems: 'center'
                }}
              >
                <div style={{ flex: 1, minWidth: 0, paddingRight: '12px' }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                    <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {item.type === 'ticket' ? `Ticket #${item.id.substring(0, 5).toUpperCase()}` : 'Agent Chat'} 
                      <span style={{ color: '#6B7280', fontWeight: 400, marginLeft: '4px' }}>({(item.partnerId || 'UNK').substring(0,5)})</span>
                    </div>
                  </div>
                  <div style={{ fontSize: '0.75rem', color: '#374151', fontWeight: 600, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {item.title}
                  </div>
                </div>
                {item.unreadCount > 0 ? (
                  <div style={{ backgroundColor: '#EF4444', color: '#FFFFFF', fontSize: '0.75rem', fontWeight: 800, padding: '2px 8px', borderRadius: '12px' }}>
                    {item.unreadCount}
                  </div>
                ) : (item.status === 'Resolved' || item.status === 'Closed') && (
                  <div style={{ backgroundColor: '#D1FAE5', color: '#065F46', fontSize: '0.65rem', fontWeight: 800, padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>
                    Resolved
                  </div>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Content: Chat Area */}
      <div style={{ flex: 1, backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', overflow: 'hidden', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        {!selectedEntity ? (
          <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#9CA3AF', backgroundColor: '#F9FAFB' }}>
            Select a conversation from the left to start chatting
          </div>
        ) : (
          <>
            <div style={{ padding: '24px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#F9FAFB', display: 'flex', flexDirection: 'column', gap: '16px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: 0, textTransform: 'capitalize', display: 'flex', alignItems: 'center', gap: '8px' }}>
                    {selectedEntity.type === 'ticket' ? `Ticket: ${selectedEntity.title}` : `Agent: ${partnerDetails?.name || 'Agent'}`}
                    {isResolved && <span style={{ backgroundColor: '#10B981', color: '#FFFFFF', fontSize: '0.65rem', padding: '4px 8px', borderRadius: '12px', textTransform: 'uppercase' }}>Resolved</span>}
                  </h2>
                  <div style={{ fontSize: '0.875rem', color: '#4B5563', marginTop: '4px' }}>
                    Partner: {partnerDetails ? (selectedEntity.role === 'restaurant' ? partnerDetails.restaurantName : partnerDetails.name) : selectedEntity.role} • 
                    Status: <span style={{ fontWeight: 800, color: '#10B981' }}>{selectedEntity.status}</span>
                  </div>
                  {selectedEntity.type === 'ticket' && (
                    <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '4px', fontStyle: 'italic' }}>
                      Category: {selectedEntity.ticketDetails?.issueCategory} • Priority: {selectedEntity.ticketDetails?.priority}
                    </div>
                  )}
                </div>
                {!isResolved && (
                  <button 
                    onClick={markResolved}
                    style={{ padding: '8px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#FFFFFF', fontWeight: 800, color: '#4B5563', cursor: 'pointer', fontSize: '0.875rem' }}
                  >
                    Mark as Resolved
                  </button>
                )}
              </div>

              {partnerDetails && (
                <div style={{ display: 'flex', gap: '24px', flexWrap: 'wrap', backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <div style={{ flex: 1, minWidth: '150px' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>{selectedEntity.role === 'agent' ? 'Agent Name' : 'Owner / Name'}</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#111827' }}>{partnerDetails.ownerName || partnerDetails.name || 'N/A'}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: '150px' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Phone</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#111827' }}>{partnerDetails.phone || 'N/A'}</div>
                  </div>
                  <div style={{ flex: 1, minWidth: '150px' }}>
                    <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Email</div>
                    <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#111827', wordBreak: 'break-all' }}>{partnerDetails.email || 'N/A'}</div>
                  </div>
                  {selectedEntity.role === 'agent' && (
                    <>
                      <div style={{ flex: 1, minWidth: '150px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Vehicle</div>
                        <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: '#111827', textTransform: 'capitalize' }}>{partnerDetails.vehicleType || 'Not Set'}</div>
                      </div>
                      <div style={{ flex: 1, minWidth: '150px' }}>
                        <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Partner Status</div>
                        <div style={{ fontSize: '0.9375rem', fontWeight: 600, color: partnerDetails.isApproved ? '#10B981' : '#F59E0B' }}>
                          {partnerDetails.isApproved ? '✅ Verified' : '⏳ Pending'}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              )}

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => window.open(`tel:${partnerDetails?.phone}`)}
                  disabled={!partnerDetails?.phone}
                  style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#F3F4F6', border: '1px solid #E5E7EB', color: '#111827', fontWeight: 800, fontSize: '0.875rem', cursor: partnerDetails?.phone ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  📞 Call
                </button>
                <button 
                  onClick={() => window.open(`https://wa.me/${partnerDetails?.whatsapp || partnerDetails?.phone}?text=${encodeURIComponent('Hello, this is Pottu Paru Super Admin Support regarding your support request.')}`)}
                  disabled={!partnerDetails?.whatsapp && !partnerDetails?.phone}
                  style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#ECFCCB', border: '1px solid #BEF264', color: '#3F6212', fontWeight: 800, fontSize: '0.875rem', cursor: (partnerDetails?.whatsapp || partnerDetails?.phone) ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  💬 WhatsApp
                </button>
                <button 
                  onClick={() => window.open(`mailto:${partnerDetails?.email}?subject=Pottu Paru Support Follow-up`)}
                  disabled={!partnerDetails?.email}
                  style={{ padding: '8px 16px', borderRadius: '8px', backgroundColor: '#DBEAFE', border: '1px solid #93C5FD', color: '#1E3A8A', fontWeight: 800, fontSize: '0.875rem', cursor: partnerDetails?.email ? 'pointer' : 'not-allowed', display: 'flex', alignItems: 'center', gap: '6px' }}
                >
                  ✉️ Email
                </button>
              </div>
            </div>

            <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '16px', backgroundColor: '#F9FAFB' }}>
              {selectedEntity.type === 'ticket' && selectedEntity.ticketDetails?.description && (
                <div style={{ padding: '16px', backgroundColor: '#FFF7ED', borderRadius: '12px', border: '1px dashed #FDBA74', marginBottom: '16px' }}>
                  <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#C2410C', textTransform: 'uppercase', marginBottom: '8px' }}>Original Issue</div>
                  <div style={{ fontSize: '0.9375rem', color: '#9A3412', lineHeight: 1.5 }}>{selectedEntity.ticketDetails.description}</div>
                </div>
              )}

              {selectedEntity.messages.map(msg => {
                const isAdmin = msg.senderRole === 'admin';
                return (
                  <div key={msg.id} style={{ display: 'flex', justifyContent: isAdmin ? 'flex-end' : 'flex-start' }}>
                    <div style={{ 
                      maxWidth: '75%', 
                      padding: '12px 16px', 
                      borderRadius: '16px', 
                      borderBottomRightRadius: isAdmin ? '4px' : '16px',
                      borderBottomLeftRadius: !isAdmin ? '4px' : '16px',
                      backgroundColor: isAdmin ? '#10B981' : '#FFFFFF',
                      color: isAdmin ? '#FFFFFF' : '#111827',
                      border: isAdmin ? 'none' : '1px solid #E5E7EB',
                      boxShadow: '0 1px 2px rgba(0,0,0,0.05)'
                    }}>
                      {!isAdmin && <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#4F46E5', marginBottom: '4px', textTransform: 'capitalize' }}>{msg.senderRole}</div>}
                      <div style={{ fontSize: '0.9375rem', lineHeight: 1.5 }}>{msg.message}</div>
                      <div style={{ fontSize: '0.6875rem', color: isAdmin ? '#D1FAE5' : '#6B7280', marginTop: '8px', textAlign: 'right' }}>
                        {msg.timestamp?.toDate ? new Date(msg.timestamp.toDate()).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Sending...'}
                      </div>
                    </div>
                  </div>
                );
              })}
              <div ref={messagesEndRef} />
            </div>

            <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB', backgroundColor: '#FFFFFF' }}>
              {isResolved ? (
                <div style={{ textAlign: 'center', padding: '12px', color: '#10B981', fontWeight: 800, backgroundColor: '#ECFDF5', borderRadius: '12px', border: '1px dashed #10B981' }}>
                  This support ticket is resolved.
                </div>
              ) : (
                <form onSubmit={handleSendMessage} style={{ display: 'flex', gap: '12px' }}>
                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={e => setNewMessage(e.target.value)}
                    placeholder="Type reply..." 
                    style={{ flex: 1, padding: '12px 16px', borderRadius: '24px', border: '1px solid #D1D5DB', fontSize: '0.9375rem', outline: 'none', backgroundColor: '#F9FAFB' }}
                  />
                  <button 
                    type="submit" 
                    disabled={!newMessage.trim()}
                    style={{ 
                      padding: '0 24px', borderRadius: '24px', fontWeight: 800, color: '#FFFFFF', 
                      backgroundColor: newMessage.trim() ? '#10B981' : '#6EE7B7', 
                      border: 'none', cursor: newMessage.trim() ? 'pointer' : 'not-allowed',
                      transition: 'background-color 0.2s'
                    }}
                  >
                    Reply
                  </button>
                </form>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default AdminSupportPage;
