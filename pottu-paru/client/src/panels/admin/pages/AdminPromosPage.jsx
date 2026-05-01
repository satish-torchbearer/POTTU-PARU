import React, { useState, useEffect, useCallback } from 'react';
import { db } from '../../../firebase/config';
import { collection, addDoc, getDocs, query, orderBy, limit, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const EMPTY_FORM = {
  code: '',
  discountType: 'flat',
  discountValue: '',
  minOrderValue: '',
  maxUses: '',
  validFrom: '',
  validTo: '',
  isActive: true,
  description: '',
  applicableTo: 'all', // all | customer | restaurant
};

const AdminPromosPage = () => {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);
  const [formData, setFormData] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState('promos'); // promos | offers
  const [offers, setOffers] = useState([]);
  const toast = useToast();

  const fetchPromos = useCallback(async () => {
    setLoading(true);
    try {
      let q;
      try {
        q = query(collection(db, 'promos'), orderBy('createdAt', 'desc'), limit(50));
        const snap = await getDocs(q);
        setPromos(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      } catch (indexErr) {
        q = query(collection(db, 'promos'), limit(50));
        const snap = await getDocs(q);
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
        list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
        setPromos(list);
      }
    } catch (error) {
      console.error('Failed to fetch promos', error);
      toast.error('Failed to load promo codes');
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const fetchOffers = useCallback(async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'offers'));
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      list.sort((a, b) => (b.createdAt?.toMillis?.() || 0) - (a.createdAt?.toMillis?.() || 0));
      setOffers(list);
    } catch (error) {
      console.error('Failed to fetch offers', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === 'promos') fetchPromos();
    else fetchOffers();
  }, [activeTab, fetchPromos, fetchOffers]);

  const openModal = (promo = null) => {
    if (promo) {
      setEditingPromo(promo);
      setFormData({
        code: promo.code || '',
        discountType: promo.discountType || 'flat',
        discountValue: promo.discountValue || '',
        minOrderValue: promo.minOrderValue || '',
        maxUses: promo.maxUses || '',
        validFrom: promo.validFrom || '',
        validTo: promo.validTo || '',
        isActive: promo.isActive !== false,
        description: promo.description || '',
        applicableTo: promo.applicableTo || 'all',
      });
    } else {
      setEditingPromo(null);
      setFormData({ ...EMPTY_FORM });
    }
    setModalOpen(true);
  };

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSave = async () => {
    if (!formData.code.trim()) return toast.error('Promo code is required');
    if (!formData.discountValue) return toast.error('Discount value is required');

    setSaving(true);
    try {
      const data = {
        code: formData.code.trim().toUpperCase(),
        discountType: formData.discountType,
        discountValue: Number(formData.discountValue),
        minOrderValue: Number(formData.minOrderValue) || 0,
        maxUses: Number(formData.maxUses) || 9999,
        validFrom: formData.validFrom || new Date().toISOString().split('T')[0],
        validTo: formData.validTo || '',
        isActive: formData.isActive,
        description: formData.description,
        applicableTo: formData.applicableTo,
      };

      if (editingPromo) {
        await updateDoc(doc(db, 'promos', editingPromo.id), data);
        toast.success('Promo updated!');
      } else {
        data.usedCount = 0;
        data.createdAt = serverTimestamp();
        await addDoc(collection(db, 'promos'), data);
        toast.success('Promo created!');
      }
      setModalOpen(false);
      fetchPromos();
    } catch (err) {
      console.error('Save failed:', err);
      toast.error('Failed to save promo code');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this promo code permanently?')) return;
    try {
      await deleteDoc(doc(db, 'promos', id));
      toast.success('Promo deleted');
      fetchPromos();
    } catch (err) {
      toast.error('Failed to delete');
    }
  };

  const handleToggleActive = async (promo) => {
    try {
      await updateDoc(doc(db, 'promos', promo.id), { isActive: !promo.isActive });
      toast.success(promo.isActive ? 'Promo deactivated' : 'Promo activated');
      fetchPromos();
    } catch (err) {
      toast.error('Failed to update');
    }
  };

  const handleToggleOfferStatus = async (offer) => {
    try {
      await updateDoc(doc(db, 'offers', offer.id), { isActive: !offer.isActive });
      toast.success(offer.isActive ? 'Offer deactivated' : 'Offer activated');
      fetchOffers();
    } catch (err) {
      toast.error('Failed to update offer');
    }
  };

  const handleToggleFeatured = async (offer) => {
    try {
      await updateDoc(doc(db, 'offers', offer.id), { featuredOffer: !offer.featuredOffer });
      toast.success(offer.featuredOffer ? 'Removed from featured' : 'Marked as featured');
      fetchOffers();
    } catch (err) {
      toast.error('Failed to update featured status');
    }
  };

  const handleDeleteOffer = async (id) => {
    if (!window.confirm('Delete this restaurant offer?')) return;
    try {
      await deleteDoc(doc(db, 'offers', id));
      toast.success('Offer deleted');
      fetchOffers();
    } catch (err) {
      toast.error('Failed to delete offer');
    }
  };

  const getStatusBadge = (p) => {
    const now = new Date();
    const isExpired = p.validTo && new Date(p.validTo) < now;
    const isDepleted = p.usedCount >= p.maxUses;
    
    if (!p.isActive) return { text: 'Inactive', bg: '#F3F4F6', color: '#6B7280', border: '#E5E7EB' };
    if (isExpired) return { text: 'Expired', bg: '#FEF2F2', color: '#DC2626', border: '#FECACA' };
    if (isDepleted) return { text: 'Depleted', bg: '#FEF3C7', color: '#D97706', border: '#FDE68A' };
    return { text: 'Active', bg: '#ECFDF5', color: '#059669', border: '#A7F3D0' };
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: 10,
    border: '1.5px solid #EDE8E0', fontSize: '0.875rem',
    fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box',
    color: '#1A1208',
  };

  return (
    <div style={{ padding: '0 0 32px 0', maxWidth: 1400, margin: '0 auto' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 32, flexWrap: 'wrap', gap: 16 }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: 6, display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: '#E8640C' }}>🎟️</span> Offers & Promo Codes
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
            Create discount codes, track usage, and manage active offers.
          </p>
        </div>
        <div style={{ display: 'flex', gap: 12 }}>
          <button
            onClick={() => setActiveTab('promos')}
            style={{
              padding: '12px 24px', backgroundColor: activeTab === 'promos' ? '#1A1208' : '#F3F4F6', color: activeTab === 'promos' ? '#FFF' : '#6B7280',
              border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '0.875rem',
              cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            Global Promos
          </button>
          <button
            onClick={() => setActiveTab('offers')}
            style={{
              padding: '12px 24px', backgroundColor: activeTab === 'offers' ? '#1A1208' : '#F3F4F6', color: activeTab === 'offers' ? '#FFF' : '#6B7280',
              border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '0.875rem',
              cursor: 'pointer', fontFamily: 'inherit'
            }}
          >
            Restaurant Offers
          </button>
        </div>
        {activeTab === 'promos' && (
          <button
            onClick={() => openModal()}
            style={{
              padding: '12px 24px', backgroundColor: '#1A1208', color: '#FFF',
              border: 'none', borderRadius: 12, fontWeight: 700, fontSize: '0.875rem',
              cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            }}
          >
            + Create Promo
          </button>
        )}
      </div>

      {/* Stats Row */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, marginBottom: 28 }}>
        {[
          { label: 'Total Promos', value: promos.length, icon: '🎟️', bg: '#EFF6FF' },
          { label: 'Active', value: promos.filter(p => p.isActive && !(p.validTo && new Date(p.validTo) < new Date())).length, icon: '✅', bg: '#ECFDF5' },
          { label: 'Total Used', value: promos.reduce((s, p) => s + (p.usedCount || 0), 0), icon: '📊', bg: '#FFF7ED' },
          { label: 'Expired', value: promos.filter(p => p.validTo && new Date(p.validTo) < new Date()).length, icon: '⏰', bg: '#FEF2F2' },
        ].map((s, i) => (
          <div key={i} style={{
            backgroundColor: '#FFF', padding: '16px 20px', borderRadius: 14,
            border: '1px solid #F3F4F6', boxShadow: '0 1px 2px rgba(0,0,0,0.04)',
            display: 'flex', alignItems: 'center', gap: 14,
          }}>
            <div style={{ width: 40, height: 40, borderRadius: 10, backgroundColor: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.125rem' }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: '0.625rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
              <div style={{ fontSize: '1.375rem', fontWeight: 800, color: '#1A1208' }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div style={{ backgroundColor: '#FFF', borderRadius: 16, overflow: 'hidden', border: '1px solid #E5E7EB', boxShadow: '0 1px 3px rgba(0,0,0,0.04)' }}>
        <div style={{ overflowX: 'auto' }}>
          {activeTab === 'promos' ? (
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F9FAFB' }}>
                  {['Code', 'Discount', 'Min Order', 'Usage', 'Validity', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '14px 20px', borderBottom: '1px solid #E5E7EB', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: h === 'Actions' ? 'right' : 'left' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" style={{ padding: '32px 20px', textAlign: 'center', color: '#9CA3AF' }}>Loading promos...</td></tr>
                ) : promos.length === 0 ? (
                  <tr><td colSpan="7" style={{ padding: '48px 20px', textAlign: 'center', color: '#9CA3AF' }}>
                    <div style={{ fontSize: '2rem', marginBottom: 8 }}>🎟️</div>
                    No promo codes created yet. Click "Create Promo" to get started.
                  </td></tr>
                ) : (
                  promos.map(p => {
                    const status = getStatusBadge(p);
                    return (
                      <tr key={p.id} style={{ borderBottom: '1px solid #F3F4F6' }}
                        onMouseEnter={(e) => e.currentTarget.style.backgroundColor = '#FAFAFA'}
                        onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                      >
                        <td style={{ padding: '14px 20px', fontFamily: 'monospace', fontWeight: 700, fontSize: '1rem', color: '#1A1208' }}>{p.code}</td>
                        <td style={{ padding: '14px 20px', fontWeight: 700, color: '#1A1208' }}>
                          {p.discountType === 'flat' ? `₹${p.discountValue}` : `${p.discountValue}%`}
                        </td>
                        <td style={{ padding: '14px 20px', color: '#6B7280' }}>₹{p.minOrderValue || 0}</td>
                        <td style={{ padding: '14px 20px' }}>
                          <div style={{ fontWeight: 700, color: '#1A1208', fontSize: '0.875rem' }}>
                            {p.usedCount || 0} <span style={{ color: '#D1D5DB', fontWeight: 400 }}>/ {p.maxUses}</span>
                          </div>
                          <div style={{ width: '100%', backgroundColor: '#F3F4F6', borderRadius: 4, height: 4, marginTop: 6, overflow: 'hidden' }}>
                            <div style={{ width: `${Math.min(((p.usedCount || 0) / (p.maxUses || 1)) * 100, 100)}%`, backgroundColor: '#E8640C', height: 4, borderRadius: 4 }} />
                          </div>
                        </td>
                        <td style={{ padding: '14px 20px', fontSize: '0.75rem', color: '#6B7280' }}>
                          {p.validFrom || '—'}<br />to {p.validTo || '∞'}
                        </td>
                        <td style={{ padding: '14px 20px' }}>
                          <span style={{
                            padding: '4px 10px', borderRadius: 6, fontWeight: 700, fontSize: '0.6875rem',
                            backgroundColor: status.bg, color: status.color, border: `1px solid ${status.border}`,
                          }}>
                            {status.text}
                          </span>
                        </td>
                        <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                          <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                            <button onClick={() => handleToggleActive(p)} style={{
                              padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB',
                              backgroundColor: '#F9FAFB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                              color: p.isActive ? '#DC2626' : '#059669', fontFamily: 'inherit',
                            }}>
                              {p.isActive ? 'Disable' : 'Enable'}
                            </button>
                            <button onClick={() => openModal(p)} style={{
                              padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB',
                              backgroundColor: '#F9FAFB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                              color: '#1A1208', fontFamily: 'inherit',
                            }}>
                              Edit
                            </button>
                            <button onClick={() => handleDelete(p.id)} style={{
                              padding: '6px 10px', borderRadius: 8, border: '1px solid #FECACA',
                              backgroundColor: '#FEF2F2', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                              color: '#DC2626', fontFamily: 'inherit',
                            }}>
                              ✕
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          ) : (
            <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
              <thead>
                <tr style={{ backgroundColor: '#F9FAFB' }}>
                  {['Restaurant', 'Offer Details', 'Type', 'Value', 'Stats', 'Status', 'Actions'].map(h => (
                    <th key={h} style={{ padding: '14px 20px', borderBottom: '1px solid #E5E7EB', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: h === 'Actions' ? 'right' : 'left' }}>
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan="7" style={{ padding: '32px 20px', textAlign: 'center', color: '#9CA3AF' }}>Loading restaurant offers...</td></tr>
                ) : offers.length === 0 ? (
                  <tr><td colSpan="7" style={{ padding: '48px 20px', textAlign: 'center', color: '#9CA3AF' }}>No restaurant offers found.</td></tr>
                ) : (
                  offers.map(o => (
                    <tr key={o.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontWeight: 700, color: '#1A1208' }}>{o.restaurantName}</div>
                        <div style={{ fontSize: '0.7rem', color: '#6B7280' }}>ID: {o.restaurantId}</div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontWeight: 700, color: '#1A1208' }}>{o.offerTitle}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{o.offerDescription?.substring(0, 40)}...</div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{ padding: '4px 8px', borderRadius: 6, backgroundColor: '#EEF2FF', color: '#4F46E5', fontSize: '0.65rem', fontWeight: 700 }}>{o.offerType}</span>
                      </td>
                      <td style={{ padding: '14px 20px', fontWeight: 700 }}>
                        {o.discountType === 'Percentage' ? `${o.offerValue}%` : `₹${o.offerValue}`}
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <div style={{ fontSize: '0.75rem' }}>Used: <b>{o.usageCount || 0}</b></div>
                        <div style={{ fontSize: '0.75rem' }}>Rev: <b>₹{o.totalRevenueGenerated || 0}</b></div>
                      </td>
                      <td style={{ padding: '14px 20px' }}>
                        <span style={{
                          padding: '4px 10px', borderRadius: 6, fontWeight: 700, fontSize: '0.6875rem',
                          backgroundColor: o.isActive ? '#ECFDF5' : '#F3F4F6', color: o.isActive ? '#059669' : '#6B7280',
                        }}>
                          {o.isActive ? 'Active' : 'Paused'}
                        </span>
                        {o.featuredOffer && <div style={{ fontSize: '0.6rem', color: '#D97706', fontWeight: 800, marginTop: 4 }}>★ FEATURED</div>}
                      </td>
                      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'flex-end' }}>
                          <button onClick={() => handleToggleFeatured(o)} style={{
                            padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB',
                            backgroundColor: o.featuredOffer ? '#FEF3C7' : '#F9FAFB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                            color: o.featuredOffer ? '#D97706' : '#1A1208',
                          }}>
                            {o.featuredOffer ? 'Unfeature' : 'Feature'}
                          </button>
                          <button onClick={() => handleToggleOfferStatus(o)} style={{
                            padding: '6px 10px', borderRadius: 8, border: '1px solid #E5E7EB',
                            backgroundColor: '#F9FAFB', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                            color: o.isActive ? '#DC2626' : '#059669',
                          }}>
                            {o.isActive ? 'Disable' : 'Enable'}
                          </button>
                          <button onClick={() => handleDeleteOffer(o.id)} style={{
                            padding: '6px 10px', borderRadius: 8, border: '1px solid #FECACA',
                            backgroundColor: '#FEF2F2', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600,
                            color: '#DC2626',
                          }}>
                            ✕
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div style={{
          position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.5)', zIndex: 9998,
          display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16,
        }}
        onClick={() => setModalOpen(false)}
        >
          <div style={{
            backgroundColor: '#FFF', borderRadius: 20, padding: 32, maxWidth: 520, width: '100%',
            boxShadow: '0 20px 60px rgba(0,0,0,0.2)', maxHeight: '90vh', overflowY: 'auto',
          }}
          onClick={(e) => e.stopPropagation()}
          >
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208', marginBottom: 24 }}>
              {editingPromo ? 'Edit Promo Code' : 'Create Promo Code'}
            </h2>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Promo Code *</label>
                <input name="code" value={formData.code} onChange={handleChange} placeholder="e.g. SAVE50" style={{ ...inputStyle, fontFamily: 'monospace', textTransform: 'uppercase' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Discount Type</label>
                  <select name="discountType" value={formData.discountType} onChange={handleChange} style={inputStyle}>
                    <option value="flat">Flat (₹)</option>
                    <option value="percent">Percent (%)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Discount Value *</label>
                  <input name="discountValue" type="number" value={formData.discountValue} onChange={handleChange} placeholder="50" style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Min Order (₹)</label>
                  <input name="minOrderValue" type="number" value={formData.minOrderValue} onChange={handleChange} placeholder="200" style={inputStyle} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Max Uses</label>
                  <input name="maxUses" type="number" value={formData.maxUses} onChange={handleChange} placeholder="100" style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Valid From</label>
                  <input name="validFrom" type="date" value={formData.validFrom} onChange={handleChange} style={inputStyle} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Valid To</label>
                  <input name="validTo" type="date" value={formData.validTo} onChange={handleChange} style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Applicable To</label>
                <select name="applicableTo" value={formData.applicableTo} onChange={handleChange} style={inputStyle}>
                  <option value="all">All Users</option>
                  <option value="customer">Customers Only</option>
                  <option value="new_users">New Users Only</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 600, color: '#6B7280', marginBottom: 4 }}>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} placeholder="Describe this offer..." rows={2} style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} id="isActive" />
                <label htmlFor="isActive" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#1A1208', cursor: 'pointer' }}>Active immediately</label>
              </div>
            </div>

            <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
              <button onClick={() => setModalOpen(false)} style={{
                flex: 1, padding: '12px 0', backgroundColor: '#F3F4F6', color: '#6B7280',
                border: 'none', borderRadius: 10, fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>
                Cancel
              </button>
              <button onClick={handleSave} disabled={saving} style={{
                flex: 1, padding: '12px 0', backgroundColor: '#E8640C', color: '#FFF',
                border: 'none', borderRadius: 10, fontWeight: 700, cursor: saving ? 'not-allowed' : 'pointer',
                fontFamily: 'inherit', opacity: saving ? 0.6 : 1,
              }}>
                {saving ? 'Saving...' : editingPromo ? 'Update Promo' : 'Create Promo'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPromosPage;
