import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, getDocs, doc, updateDoc, serverTimestamp } from 'firebase/firestore';

const AdminOffersApprovalPage = () => {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState('pending');

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'offers'));
      const all = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      all.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setOffers(all);
    } catch (e) { console.error(e); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchOffers(); }, []);

  const handleAction = async (id, status, reason = '') => {
    try {
      await updateDoc(doc(db, 'offers', id), {
        approvalStatus: status,
        adminReviewedAt: serverTimestamp(),
        rejectionReason: reason,
      });
      fetchOffers();
    } catch (e) { alert('Failed: ' + e.message); }
  };

  const filtered = offers.filter(o => {
    if (tab === 'pending') return (o.approvalStatus || 'pending') === 'pending';
    if (tab === 'approved') return o.approvalStatus === 'approved';
    return o.approvalStatus === 'rejected';
  });

  if (loading) return <div style={{ padding: 48, textAlign: 'center', color: '#9C9189' }}>Loading offers...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '32px 24px' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: 4 }}>Offer Approvals</h1>
      <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: 24 }}>Review and approve restaurant promotional offers before they appear to customers.</p>

      <div style={{ display: 'flex', gap: 8, marginBottom: 24, borderBottom: '2px solid #E5E7EB', paddingBottom: 16 }}>
        {['pending', 'approved', 'rejected'].map(t => (
          <button key={t} onClick={() => setTab(t)} style={{
            padding: '8px 20px', borderRadius: 24, fontWeight: 800, fontSize: '0.85rem', textTransform: 'capitalize', cursor: 'pointer',
            backgroundColor: tab === t ? '#111827' : 'transparent', color: tab === t ? '#FFF' : '#6B7280', border: 'none',
          }}>{t} ({offers.filter(o => {
            if (t === 'pending') return (o.approvalStatus || 'pending') === 'pending';
            return o.approvalStatus === t;
          }).length})</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div style={{ textAlign: 'center', padding: 64, backgroundColor: '#FFF', borderRadius: 16, border: '1px dashed #D1D5DB' }}>
          <div style={{ fontSize: '3rem', marginBottom: 16 }}>📭</div>
          <h3 style={{ fontWeight: 800, color: '#111827' }}>No {tab} offers</h3>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {filtered.map(offer => (
            <div key={offer.id} style={{ backgroundColor: '#FFF', borderRadius: 16, border: '1px solid #E5E7EB', padding: 24, boxShadow: '0 2px 4px rgba(0,0,0,0.03)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 12, marginBottom: 16 }}>
                <div>
                  <h3 style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827', margin: '0 0 4px' }}>{offer.offerTitle}</h3>
                  <p style={{ color: '#6B7280', fontSize: '0.85rem', margin: 0 }}>{offer.offerDescription}</p>
                  <div style={{ display: 'flex', gap: 8, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ padding: '3px 10px', borderRadius: 8, fontSize: '0.7rem', fontWeight: 700, backgroundColor: '#EEF2FF', color: '#4F46E5' }}>{offer.offerType}</span>
                    <span style={{ padding: '3px 10px', borderRadius: 8, fontSize: '0.7rem', fontWeight: 700, backgroundColor: '#F0FDF4', color: '#16A34A' }}>{offer.discountType === 'Percentage' ? `${offer.offerValue}%` : `₹${offer.offerValue}`}</span>
                  </div>
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' }}>Restaurant</div>
                  <div style={{ fontWeight: 700, color: '#1A1208', fontSize: '0.9rem' }}>{offer.restaurantName || 'Unknown'}</div>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 12, marginBottom: 16 }}>
                {[['Code', offer.offerCode || 'Auto-apply'], ['Min Order', `₹${offer.minOrderValue || 0}`], ['Start', offer.startDate || 'N/A'], ['End', offer.endDate || 'N/A']].map(([l, v]) => (
                  <div key={l} style={{ padding: '8px 12px', backgroundColor: '#F9FAFB', borderRadius: 8 }}>
                    <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase' }}>{l}</div>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#374151' }}>{v}</div>
                  </div>
                ))}
              </div>

              {tab === 'pending' && (
                <div style={{ display: 'flex', gap: 10 }}>
                  <button onClick={() => handleAction(offer.id, 'approved')} style={{ flex: 1, padding: 12, backgroundColor: '#10B981', color: '#FFF', border: 'none', borderRadius: 10, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>✅ Approve</button>
                  <button onClick={() => { const r = prompt('Rejection reason:'); if (r) handleAction(offer.id, 'rejected', r); }} style={{ flex: 1, padding: 12, backgroundColor: '#EF4444', color: '#FFF', border: 'none', borderRadius: 10, fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>❌ Reject</button>
                </div>
              )}
              {offer.approvalStatus === 'rejected' && offer.rejectionReason && (
                <div style={{ padding: '10px 14px', backgroundColor: '#FEF2F2', borderRadius: 8, border: '1px solid #FEE2E2', fontSize: '0.8rem', color: '#991B1B' }}>Reason: {offer.rejectionReason}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AdminOffersApprovalPage;
