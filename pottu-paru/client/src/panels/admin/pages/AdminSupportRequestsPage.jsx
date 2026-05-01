import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { 
  collection, 
  getDocs, 
  updateDoc, 
  doc, 
  query, 
  orderBy,
  onSnapshot
} from 'firebase/firestore';

const AdminSupportRequestsPage = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedRequest, setSelectedRequest] = useState(null);
  const [filter, setFilter] = useState({ status: 'All', priority: 'All', type: 'All' });

  useEffect(() => {
    // Listen to both support_requests (from contact form) AND supportTickets (from agent panel)
    const q1 = query(collection(db, 'support_requests'), orderBy('createdAt', 'desc'));
    const q2 = query(collection(db, 'supportTickets'), orderBy('createdAt', 'desc'));
    
    let reqs1 = [];
    let reqs2 = [];
    
    const unsub1 = onSnapshot(q1, (snapshot) => {
      reqs1 = snapshot.docs.map(d => ({ id: d.id, ...d.data(), _source: 'support_requests' }));
      mergeAndSet();
    });
    
    const unsub2 = onSnapshot(q2, (snapshot) => {
      reqs2 = snapshot.docs.map(d => {
        const data = d.data();
        return {
          id: d.id,
          ...data,
          _source: 'supportTickets',
          // Normalize fields for unified display
          fullName: data.agentName || data.fullName || 'Agent',
          email: data.agentEmail || data.email || '',
          phone: data.agentPhone || data.phone || '',
          userType: 'Delivery Agent',
          requestType: data.category || data.requestType || 'General',
          subject: data.subject || 'Agent Support',
          description: data.message || data.description || '',
          priority: (data.priority || 'medium').charAt(0).toUpperCase() + (data.priority || 'medium').slice(1),
          status: data.status === 'open' ? 'Pending' : data.status === 'in-progress' ? 'In Progress' : data.status === 'resolved' ? 'Resolved' : data.status || 'Pending',
        };
      });
      mergeAndSet();
    });
    
    const mergeAndSet = () => {
      const all = [...reqs1, ...reqs2].sort((a, b) => {
        const dateA = typeof a.createdAt === 'string' ? new Date(a.createdAt) : a.createdAt?.toDate?.() || new Date(0);
        const dateB = typeof b.createdAt === 'string' ? new Date(b.createdAt) : b.createdAt?.toDate?.() || new Date(0);
        return dateB - dateA;
      });
      setRequests(all);
      setLoading(false);
    };
    
    return () => { unsub1(); unsub2(); };
  }, []);

  const updateStatus = async (reqId, newStatus) => {
    try {
      const req = requests.find(r => r.id === reqId);
      const collName = req?._source === 'supportTickets' ? 'supportTickets' : 'support_requests';
      const statusVal = req?._source === 'supportTickets' 
        ? (newStatus === 'Pending' ? 'open' : newStatus === 'In Progress' ? 'in-progress' : newStatus === 'Resolved' ? 'resolved' : 'closed')
        : newStatus;
      await updateDoc(doc(db, collName, reqId), { 
        status: statusVal,
        updatedAt: new Date().toISOString()
      });
      if (selectedRequest?.id === reqId) {
        setSelectedRequest(prev => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error("Error updating support status:", error);
    }
  };

  const updateAdminNote = async (reqId, note) => {
    try {
      const req = requests.find(r => r.id === reqId);
      const collName = req?._source === 'supportTickets' ? 'supportTickets' : 'support_requests';
      const updatePayload = { adminNote: note };
      // For agent tickets, also update adminReply so agent can see the response
      if (req?._source === 'supportTickets') {
        updatePayload.adminReply = note;
        updatePayload.repliedAt = new Date().toISOString();
      }
      await updateDoc(doc(db, collName, reqId), updatePayload);
    } catch (error) {
      console.error("Error updating admin note:", error);
    }
  };

  const filteredRequests = requests.filter(req => {
    const statusMatch = filter.status === 'All' || req.status === filter.status;
    const priorityMatch = filter.priority === 'All' || req.priority === filter.priority;
    const typeMatch = filter.type === 'All' || req.requestType === filter.type;
    return statusMatch && priorityMatch && typeMatch;
  });

  const getPriorityColor = (p) => {
    switch (p) {
      case 'Urgent': return { bg: '#FEE2E2', text: '#991B1B' };
      case 'High': return { bg: '#FEF3C7', text: '#92400E' };
      case 'Medium': return { bg: '#DBEAFE', text: '#1E40AF' };
      default: return { bg: '#F3F4F6', text: '#4B5563' };
    }
  };

  const getStatusColor = (s) => {
    switch (s) {
      case 'Resolved': return { bg: '#DCFCE7', text: '#166534' };
      case 'In Progress': return { bg: '#E0E7FF', text: '#3730A3' };
      case 'Rejected': return { bg: '#FEE2E2', text: '#991B1B' };
      default: return { bg: '#FEF3C7', text: '#92400E' };
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>Support Management</h1>
          <p style={{ color: '#9C9189', fontSize: '0.9rem' }}>Centralized hub for all platform inquiries and issue reports</p>
        </div>
        <div style={{ display: 'flex', gap: '12px' }}>
          <select value={filter.status} onChange={e => setFilter({...filter, status: e.target.value})} style={{ padding: '10px', borderRadius: '10px', border: '1.5px solid #EDE8E0' }}>
            <option>All Status</option>
            <option>Pending</option>
            <option>In Progress</option>
            <option>Resolved</option>
            <option>Rejected</option>
          </select>
          <select value={filter.priority} onChange={e => setFilter({...filter, priority: e.target.value})} style={{ padding: '10px', borderRadius: '10px', border: '1.5px solid #EDE8E0' }}>
            <option>All Priority</option>
            <option>Urgent</option>
            <option>High</option>
            <option>Medium</option>
            <option>Low</option>
          </select>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 450px', gap: '24px' }}>
        {/* Table List */}
        <div style={{ backgroundColor: 'white', borderRadius: '24px', border: '1.5px solid #EDE8E0', overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead style={{ backgroundColor: '#F9F8F6', borderBottom: '1.5px solid #EDE8E0' }}>
              <tr>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#9C9189', textTransform: 'uppercase' }}>User / Request</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#9C9189', textTransform: 'uppercase' }}>Type</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#9C9189', textTransform: 'uppercase' }}>Priority</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#9C9189', textTransform: 'uppercase' }}>Status</th>
                <th style={{ padding: '16px', textAlign: 'left', fontSize: '0.75rem', fontWeight: 800, color: '#9C9189', textTransform: 'uppercase' }}>Date</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map(req => (
                <tr 
                  key={req.id} 
                  onClick={() => setSelectedRequest(req)}
                  style={{ 
                    borderBottom: '1px solid #F3F4F6', cursor: 'pointer',
                    backgroundColor: selectedRequest?.id === req.id ? '#FDF6EC' : 'transparent',
                    transition: 'background 0.2s'
                  }}
                >
                  <td style={{ padding: '16px' }}>
                    <div style={{ fontWeight: 700, color: '#1A1208' }}>{req.fullName}</div>
                    <div style={{ fontSize: '0.8rem', color: '#E8640C', fontWeight: 600 }}>{req.userType}</div>
                  </td>
                  <td style={{ padding: '16px', fontSize: '0.85rem', color: '#5C5249' }}>
                    {req.requestType}
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ 
                      padding: '4px 10px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: 800,
                      backgroundColor: getPriorityColor(req.priority).bg, color: getPriorityColor(req.priority).text
                    }}>
                      {req.priority}
                    </span>
                  </td>
                  <td style={{ padding: '16px' }}>
                    <span style={{ 
                      padding: '4px 10px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: 800,
                      backgroundColor: getStatusColor(req.status).bg, color: getStatusColor(req.status).text
                    }}>
                      {req.status}
                    </span>
                  </td>
                  <td style={{ padding: '16px', fontSize: '0.8rem', color: '#9C9189' }}>
                    {req.createdAt?.toDate ? req.createdAt.toDate().toLocaleDateString() : 'Just now'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredRequests.length === 0 && !loading && (
            <div style={{ padding: '60px', textAlign: 'center', color: '#9C9189' }}>No requests found matching criteria.</div>
          )}
        </div>

        {/* Detail Panel */}
        <div style={{ 
          backgroundColor: 'white', borderRadius: '24px', border: '1.5px solid #EDE8E0', 
          padding: '32px', height: 'fit-content', position: 'sticky', top: '20px' 
        }}>
          {!selectedRequest ? (
            <div style={{ textAlign: 'center', padding: '100px 0', color: '#9C9189' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>👉</div>
              <p>Select a request to view full details and take action.</p>
            </div>
          ) : (
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '24px' }}>
                <div>
                  <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208' }}>Request Details</h3>
                  <p style={{ fontSize: '0.85rem', color: '#9C9189' }}>ID: #{selectedRequest.id.substring(0, 8).toUpperCase()}</p>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ 
                    padding: '6px 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800,
                    backgroundColor: getPriorityColor(selectedRequest.priority).bg, 
                    color: getPriorityColor(selectedRequest.priority).text 
                  }}>
                    {selectedRequest.priority} PRIORITY
                  </div>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Contact Information</label>
                  <div style={{ marginTop: '8px', padding: '16px', backgroundColor: '#F9F8F6', borderRadius: '14px' }}>
                    <div style={{ fontWeight: 700 }}>{selectedRequest.fullName}</div>
                    <div style={{ fontSize: '0.9rem', color: '#5C5249' }}>📧 {selectedRequest.email}</div>
                    <div style={{ fontSize: '0.9rem', color: '#5C5249' }}>📞 {selectedRequest.phone}</div>
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Subject</label>
                  <div style={{ marginTop: '4px', fontWeight: 700, fontSize: '1rem', color: '#1A1208' }}>{selectedRequest.subject}</div>
                </div>

                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Description</label>
                  <p style={{ marginTop: '8px', fontSize: '0.95rem', color: '#5C5249', lineHeight: 1.6, backgroundColor: '#FFF5EE', padding: '16px', borderRadius: '14px', border: '1px solid #E8640C20' }}>
                    {selectedRequest.description}
                  </p>
                </div>

                {selectedRequest.attachmentUrl && (
                  <div>
                    <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Attachment / Proof</label>
                    <a href={selectedRequest.attachmentUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'block', marginTop: '8px' }}>
                      <img src={selectedRequest.attachmentUrl} alt="Proof" style={{ width: '100%', borderRadius: '14px', border: '1px solid #EDE8E0' }} />
                    </a>
                  </div>
                )}

                <div style={{ borderTop: '1px solid #EDE8E0', paddingTop: '24px' }}>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Update Status</label>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', marginTop: '12px' }}>
                    {['Pending', 'In Progress', 'Resolved', 'Rejected'].map(status => (
                      <button 
                        key={status}
                        onClick={() => updateStatus(selectedRequest.id, status)}
                        style={{ 
                          padding: '10px', borderRadius: '10px', border: '1.5px solid #EDE8E0',
                          backgroundColor: selectedRequest.status === status ? '#1A1208' : 'white',
                          color: selectedRequest.status === status ? 'white' : '#5C5249',
                          fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem'
                        }}
                      >
                        {status}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Admin Note (Internal)</label>
                  <textarea 
                    defaultValue={selectedRequest.adminNote}
                    onBlur={(e) => updateAdminNote(selectedRequest.id, e.target.value)}
                    placeholder="Add internal note..."
                    style={{ width: '100%', marginTop: '8px', padding: '12px', borderRadius: '12px', border: '1.5px solid #EDE8E0', fontSize: '0.9rem', resize: 'none' }}
                  />
                </div>

                <div style={{ display: 'flex', gap: '12px', marginTop: '12px' }}>
                  <button 
                    onClick={() => window.open(`tel:${selectedRequest.phone}`)}
                    style={{ flex: 1, padding: '14px', borderRadius: '14px', backgroundColor: '#F3F4F6', border: 'none', fontWeight: 800, cursor: 'pointer' }}
                  >
                    📞 Call
                  </button>
                  <button 
                    onClick={() => window.open(`https://wa.me/${selectedRequest.phone.replace(/[^0-9]/g, '')}`)}
                    style={{ flex: 1, padding: '14px', borderRadius: '14px', backgroundColor: '#ECFCCB', border: 'none', color: '#3F6212', fontWeight: 800, cursor: 'pointer' }}
                  >
                    💬 WhatsApp
                  </button>
                  <button 
                    onClick={() => window.open(`mailto:${selectedRequest.email}?subject=Re: ${selectedRequest.subject}`)}
                    style={{ flex: 1, padding: '14px', borderRadius: '14px', backgroundColor: '#1A1208', color: 'white', border: 'none', fontWeight: 800, cursor: 'pointer' }}
                  >
                    ✉️ Reply
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default AdminSupportRequestsPage;
