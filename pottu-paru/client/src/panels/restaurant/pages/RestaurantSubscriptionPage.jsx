import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs } from 'firebase/firestore';

const RestaurantSubscriptionPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) { setLoading(false); return; }
      const q = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
      const snap = await getDocs(q);
      if (!snap.empty) setData({ id: snap.docs[0].id, ...snap.docs[0].data() });
      setLoading(false);
    })();
  }, []);

  if (loading) return <div style={{ padding: 48, textAlign: 'center', color: '#9C9189' }}>Loading...</div>;
  if (!data) return <div style={{ padding: 48, textAlign: 'center' }}>No restaurant found.</div>;

  const fee = data.monthlyFee || 300;
  const status = data.subscriptionStatus || 'active';
  const due = data.subscriptionDueDate || 'Not set';
  const grace = data.gracePeriod || 7;
  const lastPay = data.lastPaymentDate || 'No record';
  const sc = { active: '#10B981', expired: '#EF4444', grace: '#F59E0B' };
  const sl = { active: 'Active', expired: 'Expired', grace: 'Grace Period' };

  return (
    <div style={{ maxWidth: 900, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#111827', marginBottom: 4 }}>Subscription & Billing</h1>
      <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: 32 }}>Manage your monthly subscription.</p>

      <div style={{ backgroundColor: '#FFF', borderRadius: 20, border: '1px solid #E5E7EB', padding: 32, marginBottom: 24, boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', flexWrap: 'wrap', gap: 16, marginBottom: 24 }}>
          <div>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>Plan</span>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', margin: '4px 0' }}>{data.subscriptionPlan || 'Basic'}</h2>
            <span style={{ padding: '4px 12px', borderRadius: 20, fontSize: '0.75rem', fontWeight: 700, backgroundColor: `${sc[status] || '#6B7280'}15`, color: sc[status] || '#6B7280' }}>{sl[status] || status}</span>
          </div>
          <div style={{ textAlign: 'right' }}>
            <span style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase' }}>Monthly Fee</span>
            <div style={{ fontSize: '2rem', fontWeight: 800, color: '#E8640C' }}>₹{fee}</div>
          </div>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 16 }}>
          {[['Due Date', due], ['Grace Period', `${grace} days`], ['Last Payment', lastPay]].map(([l, v]) => (
            <div key={l} style={{ padding: 16, backgroundColor: '#F9FAFB', borderRadius: 12 }}>
              <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', marginBottom: 4 }}>{l}</div>
              <div style={{ fontWeight: 700, color: '#1A1208' }}>{v}</div>
            </div>
          ))}
        </div>
      </div>

      {status === 'expired' && (
        <div style={{ backgroundColor: '#FEF2F2', borderRadius: 16, padding: 24, border: '1px solid #FEE2E2' }}>
          <h3 style={{ fontWeight: 700, color: '#DC2626', marginBottom: 8 }}>⚠️ Subscription Expired</h3>
          <p style={{ color: '#991B1B', fontSize: '0.85rem', margin: 0 }}>Your restaurant is hidden from customers. Contact admin to renew.</p>
        </div>
      )}

      <div style={{ backgroundColor: '#FFF7ED', borderRadius: 16, padding: 24, border: '1px solid #FFEDD5', marginTop: 24 }}>
        <h3 style={{ fontWeight: 700, color: '#9A3412', marginBottom: 8 }}>💳 Payment Instructions</h3>
        <p style={{ color: '#78350F', fontSize: '0.85rem', lineHeight: 1.6, margin: 0 }}>
          Monthly subscription payments are managed by Pottu Paru admin. Contact support or pay via UPI details provided by the admin team.
        </p>
      </div>
    </div>
  );
};

export default RestaurantSubscriptionPage;
