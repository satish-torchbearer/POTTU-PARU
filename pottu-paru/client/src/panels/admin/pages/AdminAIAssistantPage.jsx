import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, orderBy, onSnapshot, addDoc, deleteDoc, doc, updateDoc, serverTimestamp } from 'firebase/firestore';

const AdminAIAssistantPage = () => {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [newMsg, setNewMsg] = useState({ text: '', type: 'General', priority: 1, isActive: true });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const q = query(collection(db, 'ai_assistant_messages'), orderBy('priority', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setMessages(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })));
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!newMsg.text.trim()) return;
    setIsSubmitting(true);
    try {
      await addDoc(collection(db, 'ai_assistant_messages'), {
        ...newMsg,
        createdAt: serverTimestamp()
      });
      setNewMsg({ text: '', type: 'General', priority: 1, isActive: true });
    } catch (err) {
      console.error("Failed to add AI message", err);
      alert("Error adding message");
    } finally {
      setIsSubmitting(false);
    }
  };

  const toggleActive = async (id, current) => {
    await updateDoc(doc(db, 'ai_assistant_messages', id), { isActive: !current });
  };

  const handleDelete = async (id) => {
    if (window.confirm("Delete this AI prompt?")) {
      await deleteDoc(doc(db, 'ai_assistant_messages', id));
    }
  };

  return (
    <div style={{ padding: '24px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '8px' }}>AI Assistant Management</h1>
        <p style={{ color: '#9C9189', fontSize: '0.9rem' }}>Control the greetings, suggestions, and seasonal prompts for the customer AI concierge.</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 400px', gap: '32px', alignItems: 'start' }}>
        {/* List Section */}
        <div style={{ backgroundColor: '#fff', borderRadius: '24px', border: '1.5px solid #EDE8E0', overflow: 'hidden' }}>
          <div style={{ padding: '20px', borderBottom: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#1A1208' }}>Active Prompts & Greetings</h3>
          </div>
          <div style={{ padding: '0' }}>
            {loading ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9C9189' }}>Loading prompts...</div>
            ) : messages.length === 0 ? (
              <div style={{ padding: '40px', textAlign: 'center', color: '#9C9189' }}>No custom prompts added yet.</div>
            ) : (
              messages.map((m, idx) => (
                <div key={m.id} style={{ 
                  padding: '20px', 
                  borderBottom: idx === messages.length - 1 ? 'none' : '1px solid #F3F4F6',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  backgroundColor: m.isActive ? 'transparent' : '#F9FAFB'
                }}>
                  <div style={{ flex: 1, paddingRight: '24px' }}>
                    <div style={{ display: 'flex', gap: '8px', marginBottom: '8px' }}>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#F3F4F6', color: '#4B5563', textTransform: 'uppercase' }}>{m.type}</span>
                      <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', backgroundColor: '#E0E7FF', color: '#3730A3' }}>Prio: {m.priority}</span>
                    </div>
                    <div style={{ fontSize: '0.95rem', color: '#1A1208', fontWeight: 600, lineHeight: 1.5 }}>{m.text}</div>
                  </div>
                  <div style={{ display: 'flex', gap: '12px', alignItems: 'center' }}>
                    <button 
                      onClick={() => toggleActive(m.id, m.isActive)}
                      style={{ 
                        padding: '6px 12px', borderRadius: '8px', border: 'none', 
                        backgroundColor: m.isActive ? '#DCFCE7' : '#F3F4F6',
                        color: m.isActive ? '#166534' : '#6B7280',
                        fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer'
                      }}
                    >
                      {m.isActive ? 'Active' : 'Paused'}
                    </button>
                    <button 
                      onClick={() => handleDelete(m.id)}
                      style={{ color: '#EF4444', background: 'none', border: 'none', cursor: 'pointer', fontSize: '1rem' }}
                    >✕</button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Add Section */}
        <div style={{ 
          backgroundColor: '#fff', borderRadius: '24px', border: '1.5px solid #EDE8E0', padding: '32px',
          position: 'sticky', top: '24px'
        }}>
          <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', marginBottom: '24px' }}>Create New Prompt</h3>
          <form onSubmit={handleAdd} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Message Text</label>
              <textarea 
                required
                value={newMsg.text}
                onChange={e => setNewMsg({...newMsg, text: e.target.value})}
                placeholder="e.g. Today Special Ugadi Meals Available! 🌿"
                style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', fontSize: '0.95rem', minHeight: '100px', resize: 'none' }}
              />
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Message Type</label>
              <select 
                value={newMsg.type}
                onChange={e => setNewMsg({...newMsg, type: e.target.value})}
                style={{ padding: '12px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }}
              >
                <option>General Greeting</option>
                <option>Seasonal Offer</option>
                <option>Festival Special</option>
                <option>Budget Prompt</option>
                <option>Re-engagement</option>
              </select>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Priority (Higher shows first)</label>
              <input 
                type="number"
                value={newMsg.priority}
                onChange={e => setNewMsg({...newMsg, priority: parseInt(e.target.value)})}
                style={{ padding: '12px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }}
              />
            </div>

            <button 
              type="submit"
              disabled={isSubmitting}
              style={{ 
                marginTop: '12px', padding: '16px', backgroundColor: '#1A1208', color: 'white', 
                border: 'none', borderRadius: '16px', fontWeight: 800, cursor: isSubmitting ? 'not-allowed' : 'pointer' 
              }}
            >
              {isSubmitting ? 'Saving...' : 'Add AI Prompt'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default AdminAIAssistantPage;
