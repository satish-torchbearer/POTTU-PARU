import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';

const UPI_REGEX = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9]+$/;

const RestaurantPaymentSettingsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState('');
  const [validationError, setValidationError] = useState('');
  const [form, setForm] = useState({
    upiId: '', accountName: '', businessName: '', paymentLabel: '', merchantPhone: '', qrPreference: 'auto',
    allowCOD: true,
  });

  useEffect(() => {
    (async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) { setLoading(false); return; }
      const q = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = { id: snap.docs[0].id, ...snap.docs[0].data() };
        setData(d);
        setForm({
          upiId: d.upiId || '', accountName: d.upiAccountName || '',
          businessName: d.upiBusinessName || d.restaurantName || d.name || '',
          paymentLabel: d.paymentLabel || `Pay to ${d.restaurantName || d.name || 'Restaurant'}`,
          merchantPhone: d.merchantPhone || '', qrPreference: d.qrPreference || 'auto',
          allowCOD: d.allowCOD !== false, // Default to true
        });
      }
      setLoading(false);
    })();
  }, []);

  const validateUpi = (id) => {
    if (!id) return 'UPI ID is required';
    if (!UPI_REGEX.test(id)) return 'Invalid UPI format. Use: name@bank (e.g. yourname@okaxis)';
    return '';
  };

  const handleSave = async (e) => {
    e.preventDefault();
    const err = validateUpi(form.upiId);
    if (err) { setValidationError(err); return; }
    if (!data) return;
    setSaving(true); setSuccess(''); setValidationError('');
    try {
      await updateDoc(doc(db, 'restaurants', data.id), {
        upiId: form.upiId.trim(),
        upiAccountName: form.accountName.trim(),
        upiBusinessName: form.businessName.trim(),
        paymentLabel: form.paymentLabel.trim(),
        merchantPhone: form.merchantPhone.trim(),
        qrPreference: form.qrPreference,
        allowCOD: form.allowCOD,
      });
      setSuccess('Payment settings saved successfully!');
      setTimeout(() => setSuccess(''), 4000);
    } catch (err) {
      alert('Failed to save: ' + err.message);
    } finally { setSaving(false); }
  };

  const generateUpiLink = (amount = '') => {
    if (!form.upiId) return '';
    let link = `upi://pay?pa=${encodeURIComponent(form.upiId)}&pn=${encodeURIComponent(form.accountName || form.businessName || 'Restaurant')}&cu=INR`;
    if (amount) link += `&am=${amount}`;
    return link;
  };

  if (loading) return <div style={{ padding: 48, textAlign: 'center', color: '#9C9189' }}>Loading...</div>;
  if (!data) return <div style={{ padding: 48, textAlign: 'center' }}>No restaurant found.</div>;

  const labelStyle = { display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#374151', marginBottom: 8, textTransform: 'uppercase', letterSpacing: '0.04em' };
  const inputStyle = { width: '100%', padding: '12px 16px', borderRadius: 12, border: '1.5px solid #D1D5DB', fontSize: '0.9rem', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit', transition: 'border-color 0.2s' };

  return (
    <div style={{ maxWidth: 860, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <h1 style={{ fontSize: 'clamp(1.25rem, 4vw, 1.75rem)', fontWeight: 800, color: '#111827', marginBottom: 4 }}>Payment Settings</h1>
      <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: 32 }}>Configure your UPI payment details. Customers will pay you directly.</p>

      {/* Trust Banner */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 24, flexWrap: 'wrap' }}>
        {['💰 Zero Commission', '🔒 Direct Payment', '📱 UPI Enabled', '🧾 Transparent'].map(b => (
          <span key={b} style={{ fontSize: '0.7rem', fontWeight: 700, color: '#059669', backgroundColor: '#ECFDF5', padding: '6px 14px', borderRadius: 10, border: '1px solid #D1FAE5' }}>{b}</span>
        ))}
      </div>

      {success && <div style={{ backgroundColor: '#F0FDF4', color: '#15803D', padding: '12px 16px', borderRadius: 12, border: '1px solid #DCFCE7', marginBottom: 24, fontWeight: 700, fontSize: '0.875rem' }}>✅ {success}</div>}
      {validationError && <div style={{ backgroundColor: '#FEF2F2', color: '#DC2626', padding: '12px 16px', borderRadius: 12, border: '1px solid #FEE2E2', marginBottom: 24, fontWeight: 700, fontSize: '0.875rem' }}>❌ {validationError}</div>}

      <form onSubmit={handleSave} style={{ backgroundColor: '#FFF', borderRadius: 20, border: '1px solid #E5E7EB', padding: 'clamp(16px, 4vw, 32px)', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 260px), 1fr))', gap: 20 }}>
          <div>
            <label style={labelStyle}>UPI ID *</label>
            <input required value={form.upiId} onChange={e => { setForm(p => ({...p, upiId: e.target.value})); setValidationError(''); }} placeholder="yourname@okaxis" style={{ ...inputStyle, borderColor: validationError ? '#DC2626' : '#D1D5DB' }} onFocus={e => e.target.style.borderColor = '#E8640C'} onBlur={e => e.target.style.borderColor = validationError ? '#DC2626' : '#D1D5DB'} />
            <p style={{ fontSize: '0.7rem', color: '#9CA3AF', margin: '6px 0 0' }}>e.g. ammafoods@okaxis, shop@ybl, name@paytm</p>
          </div>
          <div>
            <label style={labelStyle}>Account Holder Name *</label>
            <input required value={form.accountName} onChange={e => setForm(p => ({...p, accountName: e.target.value}))} placeholder="Name as per UPI" style={inputStyle} onFocus={e => e.target.style.borderColor = '#E8640C'} onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
          </div>
          <div>
            <label style={labelStyle}>Business Name</label>
            <input value={form.businessName} onChange={e => setForm(p => ({...p, businessName: e.target.value}))} placeholder="Restaurant/Business display name" style={inputStyle} onFocus={e => e.target.style.borderColor = '#E8640C'} onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
          </div>
          <div>
            <label style={labelStyle}>Payment Label</label>
            <input value={form.paymentLabel} onChange={e => setForm(p => ({...p, paymentLabel: e.target.value}))} placeholder="Pay to Amma Foods" style={inputStyle} onFocus={e => e.target.style.borderColor = '#E8640C'} onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
          </div>
          <div>
            <label style={labelStyle}>Merchant Mobile Number</label>
            <input type="tel" value={form.merchantPhone} onChange={e => setForm(p => ({...p, merchantPhone: e.target.value}))} placeholder="Optional — linked to UPI" style={inputStyle} onFocus={e => e.target.style.borderColor = '#E8640C'} onBlur={e => e.target.style.borderColor = '#D1D5DB'} />
          </div>
          <div>
            <label style={labelStyle}>QR Code Preference</label>
            <select value={form.qrPreference} onChange={e => setForm(p => ({...p, qrPreference: e.target.value}))} style={{ ...inputStyle, backgroundColor: '#FFF' }}>
              <option value="auto">Auto-generate from UPI ID</option>
              <option value="link-only">Show payment link only</option>
            </select>
          </div>
        </div>

        {/* COD Toggle — ISSUE 5 */}
        <div style={{ marginTop: 24, padding: 24, backgroundColor: '#F9FAFB', borderRadius: 16, border: '1px solid #E5E7EB' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h4 style={{ fontWeight: 800, color: '#111827', marginBottom: 4, fontSize: '1rem' }}>💵 Cash on Delivery</h4>
              <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>Allow customers to pay by cash when the order is delivered. Delivery agent will collect cash from customer.</p>
            </div>
            <div 
              onClick={() => setForm(p => ({...p, allowCOD: !p.allowCOD}))}
              style={{
                width: '52px', height: '28px', borderRadius: '14px',
                backgroundColor: form.allowCOD ? '#2D6A4F' : '#D1D5DB',
                cursor: 'pointer', position: 'relative',
                transition: 'background-color 0.3s ease', flexShrink: 0,
              }}
            >
              <div style={{
                position: 'absolute', top: '3px',
                left: form.allowCOD ? '27px' : '3px',
                width: '22px', height: '22px', borderRadius: '50%',
                backgroundColor: 'white', transition: 'left 0.3s ease',
                boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
              }}/>
            </div>
          </div>
          <div style={{ marginTop: 12, padding: '10px 14px', backgroundColor: form.allowCOD ? '#ECFDF5' : '#FEF2F2', borderRadius: 10, border: `1px solid ${form.allowCOD ? '#D1FAE5' : '#FEE2E2'}` }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 700, color: form.allowCOD ? '#065F46' : '#991B1B' }}>
              {form.allowCOD ? '✅ COD is enabled — customers can choose Cash on Delivery' : '❌ COD is disabled — only UPI payments accepted'}
            </span>
          </div>
        </div>

        {/* QR Preview */}
        {form.upiId && UPI_REGEX.test(form.upiId) && (
          <div style={{ marginTop: 28, backgroundColor: '#F9FAFB', borderRadius: 20, padding: 28, border: '1px solid #E5E7EB', textAlign: 'center' }}>
            <h4 style={{ fontWeight: 800, color: '#111827', marginBottom: 4, fontSize: '1rem' }}>Payment Preview</h4>
            <p style={{ fontSize: '0.75rem', color: '#6B7280', marginBottom: 16 }}>This is how customers will see your payment QR</p>
            <div style={{ display: 'inline-block', padding: 16, backgroundColor: '#FFF', borderRadius: 16, border: '2.5px solid #E8640C', marginBottom: 12, boxShadow: '0 4px 12px rgba(232,100,12,0.15)' }}>
              <img src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=${encodeURIComponent(generateUpiLink())}`} alt="UPI QR" style={{ width: 200, height: 200 }} />
            </div>
            <p style={{ fontSize: '0.9rem', fontWeight: 800, color: '#E8640C', margin: '0 0 2px' }}>{form.upiId}</p>
            <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: 0 }}>{form.paymentLabel || form.businessName || 'Scan to pay'}</p>
          </div>
        )}

        <button type="submit" disabled={saving} style={{
          width: '100%', marginTop: 24, padding: 16, backgroundColor: '#111827', color: '#FFF',
          borderRadius: 14, fontWeight: 800, fontSize: '1rem', border: 'none',
          cursor: saving ? 'not-allowed' : 'pointer', opacity: saving ? 0.7 : 1,
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)', fontFamily: 'inherit',
        }}>
          {saving ? 'Saving...' : '💾 Save Payment Settings'}
        </button>
      </form>
    </div>
  );
};

export default RestaurantPaymentSettingsPage;
