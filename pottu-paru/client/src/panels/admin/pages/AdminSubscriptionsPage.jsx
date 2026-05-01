import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';

const AdminSubscriptionsPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingId, setEditingId] = useState(null);
  const [editFee, setEditFee] = useState('');
  const [editGrace, setEditGrace] = useState('');

  const fetchAll = async () => {
    setLoading(true);
    const snap = await getDocs(collection(db, 'restaurants'));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    all.sort((a, b) => (a.restaurantName || a.name || '').localeCompare(b.restaurantName || b.name || ''));
    setRestaurants(all);
    setLoading(false);
  };

  useEffect(() => { fetchAll(); }, []);

  const toggleActive = async (r) => {
    const newActive = !(r.isActive ?? true);
    await updateDoc(doc(db, 'restaurants', r.id), { isActive: newActive });
    fetchAll();
  };

  const toggleApproval = async (r) => {
    const cur = r.approvalStatus || 'pending';
    const next = cur === 'approved' ? 'suspended' : 'approved';
    await updateDoc(doc(db, 'restaurants', r.id), { approvalStatus: next });
    fetchAll();
  };

  const saveFee = async (id) => {
    await updateDoc(doc(db, 'restaurants', id), {
      monthlyFee: Number(editFee) || 300,
      gracePeriod: Number(editGrace) || 7,
    });
    setEditingId(null);
    fetchAll();
  };

  const setSubStatus = async (id, status) => {
    await updateDoc(doc(db, 'restaurants', id), { subscriptionStatus: status });
    fetchAll();
  };

  if (loading) return <div style={{ padding: 48, textAlign: 'center', color: '#9C9189' }}>Loading...</div>;

  const active = restaurants.filter(r => (r.isActive ?? true) && r.approvalStatus === 'approved');
  const inactive = restaurants.filter(r => !(r.isActive ?? true) || r.approvalStatus !== 'approved');

  return (
    <div style={{ maxWidth: 1300, margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: 4 }}>Subscription Management</h1>
      <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: 24 }}>Manage restaurant subscriptions, fees, and activation status.</p>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 16, marginBottom: 28 }}>
        {[
          ['Total', restaurants.length, '#3B82F6'],
          ['Active', active.length, '#10B981'],
          ['Inactive', inactive.length, '#EF4444'],
          ['Revenue/mo', `₹${restaurants.reduce((s, r) => s + (r.monthlyFee || 300), 0).toLocaleString()}`, '#E8640C'],
        ].map(([l, v, c]) => (
          <div key={l} style={{ backgroundColor: '#FFF', padding: 20, borderRadius: 16, border: '1px solid #E5E7EB' }}>
            <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>{l}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: c }}>{v}</div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ backgroundColor: '#FFF', borderRadius: 16, border: '1px solid #E5E7EB', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                {['Restaurant', 'Fee/mo', 'Status', 'Subscription', 'Grace', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '12px 16px', textAlign: 'left', fontWeight: 800, color: '#374151', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {restaurants.map(r => {
                const isEditing = editingId === r.id;
                const subStatus = r.subscriptionStatus || 'active';
                const sc = { active: '#10B981', expired: '#EF4444', grace: '#F59E0B' };
                return (
                  <tr key={r.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#111827' }}>{r.restaurantName || r.name}</div>
                      <div style={{ fontSize: '0.7rem', color: '#9CA3AF' }}>{r.ownerId?.slice(0, 8)}...</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {isEditing ? (
                        <input type="number" value={editFee} onChange={e => setEditFee(e.target.value)} style={{ width: 80, padding: '6px 8px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: '0.85rem' }} />
                      ) : (
                        <span style={{ fontWeight: 700, color: '#E8640C' }}>₹{r.monthlyFee || 300}</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ padding: '3px 10px', borderRadius: 20, fontSize: '0.7rem', fontWeight: 700, backgroundColor: (r.isActive ?? true) ? '#F0FDF4' : '#FEF2F2', color: (r.isActive ?? true) ? '#16A34A' : '#DC2626' }}>
                        {(r.isActive ?? true) ? 'Active' : 'Disabled'}
                      </span>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <select value={subStatus} onChange={e => setSubStatus(r.id, e.target.value)} style={{ padding: '4px 8px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: '0.75rem', fontWeight: 700, color: sc[subStatus] || '#6B7280', fontFamily: 'inherit' }}>
                        <option value="active">Active</option>
                        <option value="grace">Grace</option>
                        <option value="expired">Expired</option>
                      </select>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      {isEditing ? (
                        <input type="number" value={editGrace} onChange={e => setEditGrace(e.target.value)} style={{ width: 60, padding: '6px 8px', borderRadius: 6, border: '1px solid #D1D5DB', fontSize: '0.85rem' }} />
                      ) : (
                        <span>{r.gracePeriod || 7} days</span>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                        {isEditing ? (
                          <>
                            <button onClick={() => saveFee(r.id)} style={{ padding: '4px 12px', borderRadius: 6, border: 'none', backgroundColor: '#10B981', color: '#FFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}>Save</button>
                            <button onClick={() => setEditingId(null)} style={{ padding: '4px 12px', borderRadius: 6, border: '1px solid #D1D5DB', backgroundColor: '#FFF', color: '#6B7280', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}>Cancel</button>
                          </>
                        ) : (
                          <>
                            <button onClick={() => { setEditingId(r.id); setEditFee(r.monthlyFee || 300); setEditGrace(r.gracePeriod || 7); }} style={{ padding: '4px 12px', borderRadius: 6, border: 'none', backgroundColor: '#3B82F6', color: '#FFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}>Edit Fee</button>
                            <button onClick={() => toggleActive(r)} style={{ padding: '4px 12px', borderRadius: 6, border: 'none', backgroundColor: (r.isActive ?? true) ? '#EF4444' : '#10B981', color: '#FFF', fontWeight: 700, fontSize: '0.75rem', cursor: 'pointer' }}>
                              {(r.isActive ?? true) ? 'Disable' : 'Enable'}
                            </button>
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminSubscriptionsPage;
