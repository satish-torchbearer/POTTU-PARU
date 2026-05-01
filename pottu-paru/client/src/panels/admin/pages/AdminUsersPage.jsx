import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import BanModal from '../../../components/admin/BanModal';
import { useToast } from '../../../components/shared/Toast';

const AdminUsersPage = () => {
  const [allUsers, setAllUsers] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');
  
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const toast = useToast();

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'users'), where('role', '==', 'customer'));
      const snap = await getDocs(q);
      const list = snap.docs.map(d => ({ _id: d.id, ...d.data() }));
      setAllUsers(list);
    } catch (error) {
      console.error('Failed to fetch users', error);
      toast.error('Failed to load users');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    let filtered = [...allUsers];
    if (search.trim()) {
      const s = search.toLowerCase();
      filtered = filtered.filter(u => 
        (u.name || '').toLowerCase().includes(s) || 
        (u.email || '').toLowerCase().includes(s) ||
        (u.phone || '').includes(s)
      );
    }

    if (filter === 'active') {
      filtered = filtered.filter(u => u.isActive !== false && !u.isSuspended);
    } else if (filter === 'banned') {
      filtered = filtered.filter(u => u.isActive === false || u.isSuspended);
    }
    
    setUsers(filtered);
  }, [search, filter, allUsers]);

  const handleBan = async (reason) => {
    try {
      await updateDoc(doc(db, 'users', selectedUser._id), { 
        isActive: false, isSuspended: true, suspendReason: reason 
      });
      toast.success('User suspended successfully');
      setBanModalOpen(false);
      fetchUsers();
    } catch (error) {
      toast.error('Failed to suspend user');
    }
  };

  const handleUnban = async (id) => {
    if (!window.confirm('Reactivate this user account?')) return;
    try {
      await updateDoc(doc(db, 'users', id), { 
        isActive: true, isSuspended: false 
      });
      toast.success('User reactivated');
      fetchUsers();
    } catch (error) {
      toast.error('Failed to reactivate user');
    }
  };

  if (loading) return (
    <div style={{ padding: '64px 24px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
      Loading Users...
    </div>
  );

  return (
    <div className="w-full pb-8">
      
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '1.5rem', color: '#6366F1' }}>👥</span> User Management
        </h1>
        <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9375rem' }}>
          Manage customers, view profiles, and handle moderation.
        </p>
      </div>

      {/* Filters and Search */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        {/* Search input */}
        <div style={{
          position: 'relative',
          flex: '1',
          minWidth: '240px',
          maxWidth: '480px'
        }}>
          <span style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#9C9189',
            fontSize: '1rem'
          }}>🔍</span>
          <input
            type="text"
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 16px 10px 40px',
              border: '1.5px solid #EDE8E0',
              borderRadius: '10px',
              fontSize: '0.875rem',
              color: '#1A1208',
              outline: 'none',
              backgroundColor: 'white',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Filter tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: '#F0EDE8',
          borderRadius: '10px',
          padding: '4px',
          flexShrink: 0
        }}>
          {['All', 'Active', 'Banned'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab.toLowerCase())}
              style={{
                padding: '7px 18px',
                borderRadius: '7px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: filter === tab.toLowerCase() ? 600 : 400,
                backgroundColor: filter === tab.toLowerCase()
                  ? 'white' : 'transparent',
                color: filter === tab.toLowerCase()
                  ? '#1A1208' : '#9C9189',
                boxShadow: filter === tab.toLowerCase()
                  ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{
        width: '100%',
        overflowX: 'auto',
        borderRadius: '12px',
        border: '1px solid #EDE8E0',
        backgroundColor: 'white'
      }}>
        <table style={{
          width: '100%',
          minWidth: '800px',
          borderCollapse: 'collapse'
        }}>
          <thead>
            <tr style={{
              backgroundColor: '#F8F5F0',
              borderBottom: '1px solid #EDE8E0'
            }}>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Customer
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Contact
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Dietary Profile
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Status
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'right', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Actions
              </th>
            </tr>
          </thead>
            <tbody>
              {users.length === 0 ? (
                <tr>
                  <td colSpan="5" style={{ padding: '48px', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '16px' }}>👥</div>
                    <div style={{ color: '#9C9189', fontWeight: 600 }}>No users found matching your criteria.</div>
                  </td>
                </tr>
              ) : (
                users.map((u, i) => {
                  const isActive = u.isActive !== false && !u.isSuspended;
                  return (
                  <tr key={u._id} style={{
                    borderBottom: i < users.length - 1 ? '1px solid #F0EDE8' : 'none',
                    transition: 'background 0.15s'
                  }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                        <div style={{ width: 36, height: 36, borderRadius: '50%', backgroundColor: '#F8F5F0', color: '#E8640C', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, fontSize: '0.9rem', flexShrink: 0, border: '1px solid #EDE8E0' }}>
                          {(u.name || 'U').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.875rem' }}>{u.name || 'Unnamed User'}</div>
                          <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>Joined {u.createdAt?.toDate ? u.createdAt.toDate().toLocaleDateString() : 'Unknown'}</div>
                        </div>
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontSize: '0.875rem', color: '#1A1208', fontWeight: 500 }}>{u.phone || '—'}</div>
                      <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>{u.email || '—'}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        {u.dietaryPreferences?.length > 0 ? u.dietaryPreferences.map((pref, idx) => (
                          <span key={idx} style={{ backgroundColor: '#F0EDE8', color: '#5C5249', padding: '2px 8px', borderRadius: '4px', fontSize: '0.7rem', fontWeight: 600 }}>
                            {pref}
                          </span>
                        )) : <span style={{ color: '#9C9189', fontSize: '0.75rem' }}>None Set</span>}
                      </div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{
                        padding: '4px 10px',
                        borderRadius: '9999px',
                        fontSize: '0.75rem',
                        fontWeight: 600,
                        backgroundColor: isActive ? '#E8F5EE' : '#FEE2E2',
                        color: isActive ? '#2D6A4F' : '#991B1B'
                      }}>
                        {isActive ? 'Active' : 'Suspended'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      {isActive ? (
                        <button 
                          onClick={() => { setSelectedUser(u); setBanModalOpen(true); }}
                          style={{ padding: '6px 14px', backgroundColor: 'transparent', color: '#D62828', border: '1.5px solid #D62828', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Suspend
                        </button>
                      ) : (
                        <button 
                          onClick={() => handleUnban(u._id)}
                          style={{ padding: '6px 14px', backgroundColor: 'transparent', color: '#059669', border: '1.5px solid #059669', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Reactivate
                        </button>
                      )}
                    </td>
                  </tr>
                )})
              )}
            </tbody>
          </table>
        </div>

        <BanModal 
        isOpen={isBanModalOpen} 
        onClose={() => setBanModalOpen(false)} 
        onConfirm={handleBan} 
        actionType="ban" 
      />
    </div>
  );
};

export default AdminUsersPage;
