import React, { useState, useEffect, useCallback } from 'react';
import { collection, query, orderBy, onSnapshot, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { db } from '../../../firebase/config';
import { uploadToFirebase, deleteFromFirebase } from '../../../utils/firebaseUpload';

const BANNER_TYPES = [
  { value: 'offer', label: '🎁 Offer' },
  { value: 'advertisement', label: '📢 Advertisement' },
  { value: 'festival', label: '🎊 Festival Offer' },
  { value: 'sponsored', label: '⭐ Sponsored Restaurant' },
  { value: 'notification', label: '🔔 Notification' },
  { value: 'announcement', label: '📣 Announcement' },
  { value: 'limited-deal', label: '⏰ Limited Time Deal' },
];

const emptyForm = {
  title: '', subtitle: '', offerText: '', couponCode: '', cta: 'Order Now',
  link: '/restaurants', type: 'offer', priority: 50, image: '',
  gradient: 'linear-gradient(135deg, #FF6B35, #E8640C, #C4500A)', emoji: '🔥',
  startDate: '', expiryDate: '', isActive: true, isPremium: false,
};

const inputStyle = {
  width: '100%', padding: '10px 14px', borderRadius: '8px',
  border: '1px solid #D1D5DB', fontSize: '0.875rem', fontFamily: 'inherit',
  boxSizing: 'border-box',
};
const labelStyle = {
  display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#4B5563',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px',
};

const AdminBannersPage = () => {
  const [banners, setBanners] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingBanner, setEditingBanner] = useState(null);
  const [form, setForm] = useState({ ...emptyForm });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [saving, setSaving] = useState(false);

  // Real-time listener
  useEffect(() => {
    const q = query(collection(db, 'homepage_banners'), orderBy('priority', 'asc'));
    const unsub = onSnapshot(q, (snap) => {
      setBanners(snap.docs.map(d => ({ id: d.id, ...d.data() })));
      setLoading(false);
    });
    return () => unsub();
  }, []);

  const openModal = (banner = null) => {
    if (banner) {
      setEditingBanner(banner);
      setForm({
        title: banner.title || '', subtitle: banner.subtitle || '',
        offerText: banner.offerText || '', couponCode: banner.couponCode || '',
        cta: banner.cta || 'Order Now', link: banner.link || '/restaurants',
        type: banner.type || 'offer', priority: banner.priority || 50,
        image: banner.image || '', gradient: banner.gradient || '',
        emoji: banner.emoji || '🔥',
        startDate: banner.startDate ? new Date(banner.startDate.seconds ? banner.startDate.toDate() : banner.startDate).toISOString().split('T')[0] : '',
        expiryDate: banner.expiryDate ? new Date(banner.expiryDate.seconds ? banner.expiryDate.toDate() : banner.expiryDate).toISOString().split('T')[0] : '',
        isActive: banner.isActive !== false,
        isPremium: banner.isPremium || false,
      });
    } else {
      setEditingBanner(null);
      setForm({ ...emptyForm });
    }
    setShowModal(true);
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const url = await uploadToFirebase(file, 'banners', setUploadProgress);
      setForm(prev => ({ ...prev, image: url }));
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async () => {
    if (!form.title.trim()) return alert('Title is required');
    setSaving(true);
    try {
      const data = {
        title: form.title, subtitle: form.subtitle, offerText: form.offerText,
        couponCode: form.couponCode, cta: form.cta, link: form.link,
        type: form.type, priority: Number(form.priority) || 50,
        image: form.image, gradient: form.gradient, emoji: form.emoji,
        isActive: form.isActive, isPremium: form.isPremium,
        startDate: form.startDate ? new Date(form.startDate) : null,
        expiryDate: form.expiryDate ? new Date(form.expiryDate) : null,
        updatedAt: serverTimestamp(),
      };
      if (editingBanner) {
        await updateDoc(doc(db, 'homepage_banners', editingBanner.id), data);
      } else {
        data.createdAt = serverTimestamp();
        await addDoc(collection(db, 'homepage_banners'), data);
      }
      setShowModal(false);
    } catch (err) {
      alert('Save failed: ' + err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (banner) => {
    if (!window.confirm(`Delete "${banner.title}"?`)) return;
    try {
      if (banner.image) await deleteFromFirebase(banner.image);
      await deleteDoc(doc(db, 'homepage_banners', banner.id));
    } catch (err) {
      alert('Delete failed: ' + err.message);
    }
  };

  const toggleActive = async (banner) => {
    await updateDoc(doc(db, 'homepage_banners', banner.id), { isActive: !banner.isActive });
  };

  const activeBanners = banners.filter(b => b.isActive);
  const inactiveBanners = banners.filter(b => !b.isActive);

  return (
    <div>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', margin: '0 0 4px' }}>Banner Management</h1>
          <p style={{ color: '#9C9189', fontSize: '0.85rem', margin: 0 }}>
            Manage homepage promotional banners • {activeBanners.length} active, {inactiveBanners.length} inactive
          </p>
        </div>
        <button onClick={() => openModal()} style={{
          padding: '12px 24px', backgroundColor: '#E8640C', color: 'white', border: 'none',
          borderRadius: '12px', fontWeight: 700, fontSize: '0.875rem', cursor: 'pointer',
          fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
        }}>+ Add Banner</button>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '12px', marginBottom: '28px' }}>
        {[
          { label: 'Total Banners', value: banners.length, icon: '🖼️', bg: '#FFF0E6' },
          { label: 'Active', value: activeBanners.length, icon: '✅', bg: '#E8F5EE' },
          { label: 'Premium/Sponsored', value: banners.filter(b => b.isPremium).length, icon: '⭐', bg: '#FFF7ED' },
          { label: 'Expired', value: banners.filter(b => b.expiryDate && new Date(b.expiryDate.seconds ? b.expiryDate.toDate() : b.expiryDate) < new Date()).length, icon: '⏰', bg: '#FEF2F2' },
        ].map(s => (
          <div key={s.label} style={{ backgroundColor: 'white', borderRadius: '14px', padding: '18px', border: '1px solid #EDE8E0' }}>
            <div style={{ fontSize: '1.5rem', marginBottom: '6px' }}>{s.icon}</div>
            <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208' }}>{s.value}</div>
            <div style={{ fontSize: '0.75rem', color: '#9C9189', fontWeight: 600 }}>{s.label}</div>
          </div>
        ))}
      </div>

      {/* Banner List */}
      {loading ? (
        <div style={{ textAlign: 'center', padding: '60px', color: '#9C9189' }}>Loading banners...</div>
      ) : banners.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px', backgroundColor: 'white', borderRadius: '16px', border: '1px solid #EDE8E0' }}>
          <div style={{ fontSize: '3rem', marginBottom: '12px' }}>🖼️</div>
          <h3 style={{ fontWeight: 700, color: '#1A1208', marginBottom: '8px' }}>No banners yet</h3>
          <p style={{ color: '#9C9189', marginBottom: '20px' }}>Create your first promotional banner</p>
          <button onClick={() => openModal()} style={{
            padding: '10px 20px', backgroundColor: '#E8640C', color: 'white', border: 'none',
            borderRadius: '10px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
          }}>+ Add Banner</button>
        </div>
      ) : (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {banners.map(banner => {
            const isExpired = banner.expiryDate && new Date(banner.expiryDate.seconds ? banner.expiryDate.toDate() : banner.expiryDate) < new Date();
            return (
              <div key={banner.id} style={{
                backgroundColor: 'white', borderRadius: '14px', border: '1px solid #EDE8E0',
                padding: '16px 20px', display: 'flex', gap: '16px', alignItems: 'center',
                opacity: banner.isActive ? 1 : 0.6, flexWrap: 'wrap',
              }}>
                {/* Preview */}
                <div style={{
                  width: '140px', height: '80px', borderRadius: '10px', overflow: 'hidden', flexShrink: 0,
                  background: banner.image ? `url(${banner.image}) center/cover` : (banner.gradient || '#F0EDE8'),
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  {!banner.image && <span style={{ fontSize: '2rem' }}>{banner.emoji || '🔥'}</span>}
                </div>

                {/* Info */}
                <div style={{ flex: 1, minWidth: '200px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208', margin: 0 }}>{banner.title}</h3>
                    {banner.isPremium && <span style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '0.6rem', fontWeight: 700, backgroundColor: '#FFF7ED', color: '#92400E' }}>⭐ PREMIUM</span>}
                    {isExpired && <span style={{ padding: '2px 6px', borderRadius: '4px', fontSize: '0.6rem', fontWeight: 700, backgroundColor: '#FEF2F2', color: '#B91C1C' }}>EXPIRED</span>}
                  </div>
                  <p style={{ fontSize: '0.8rem', color: '#9C9189', margin: '0 0 6px' }}>{banner.subtitle || 'No subtitle'}</p>
                  <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                    <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#F0EDE8', color: '#5C5249' }}>
                      Priority: {banner.priority}
                    </span>
                    <span style={{ fontSize: '0.65rem', fontWeight: 600, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#F0EDE8', color: '#5C5249' }}>
                      {BANNER_TYPES.find(t => t.value === banner.type)?.label || banner.type}
                    </span>
                    {banner.couponCode && (
                      <span style={{ fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px', borderRadius: '4px', backgroundColor: '#E8F5EE', color: '#065F46' }}>
                        🏷️ {banner.couponCode}
                      </span>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                  <button onClick={() => toggleActive(banner)} style={{
                    padding: '6px 12px', borderRadius: '8px', border: '1px solid #EDE8E0',
                    backgroundColor: banner.isActive ? '#E8F5EE' : '#F8F5F0', cursor: 'pointer',
                    fontSize: '0.75rem', fontWeight: 600, color: banner.isActive ? '#065F46' : '#9C9189', fontFamily: 'inherit',
                  }}>{banner.isActive ? '✅ Active' : '⏸️ Paused'}</button>
                  <button onClick={() => openModal(banner)} style={{
                    padding: '6px 12px', borderRadius: '8px', border: '1px solid #EDE8E0',
                    backgroundColor: 'white', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, color: '#5C5249', fontFamily: 'inherit',
                  }}>✏️ Edit</button>
                  <button onClick={() => handleDelete(banner)} style={{
                    padding: '6px 12px', borderRadius: '8px', border: '1px solid #FEE2E2',
                    backgroundColor: '#FEF2F2', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, color: '#B91C1C', fontFamily: 'inherit',
                  }}>🗑️</button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ═══ MODAL ═══ */}
      {showModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 100, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', width: '100%', maxWidth: '800px', maxHeight: '90vh', display: 'flex', flexDirection: 'column', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>

            {/* Modal Header */}
            <div style={{ padding: '20px 24px', borderBottom: '1px solid #EDE8E0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', margin: 0 }}>
                {editingBanner ? 'Edit Banner' : 'Add New Banner'}
              </h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', color: '#9C9189', cursor: 'pointer' }}>&times;</button>
            </div>

            {/* Modal Body */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '24px' }}>

                {/* Left Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  <div>
                    <label style={labelStyle}>Banner Title *</label>
                    <input value={form.title} onChange={e => setForm(p => ({ ...p, title: e.target.value }))} style={inputStyle} placeholder="Flat 50% OFF" />
                  </div>
                  <div>
                    <label style={labelStyle}>Subtitle</label>
                    <input value={form.subtitle} onChange={e => setForm(p => ({ ...p, subtitle: e.target.value }))} style={inputStyle} placeholder="On your first order!" />
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={labelStyle}>Offer Text</label>
                      <input value={form.offerText} onChange={e => setForm(p => ({ ...p, offerText: e.target.value }))} style={inputStyle} placeholder="Buy 1 Get 1" />
                    </div>
                    <div>
                      <label style={labelStyle}>Coupon Code</label>
                      <input value={form.couponCode} onChange={e => setForm(p => ({ ...p, couponCode: e.target.value.toUpperCase() }))} style={inputStyle} placeholder="PARU50" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={labelStyle}>CTA Button Text</label>
                      <input value={form.cta} onChange={e => setForm(p => ({ ...p, cta: e.target.value }))} style={inputStyle} placeholder="Order Now" />
                    </div>
                    <div>
                      <label style={labelStyle}>Redirect Link</label>
                      <input value={form.link} onChange={e => setForm(p => ({ ...p, link: e.target.value }))} style={inputStyle} placeholder="/restaurants" />
                    </div>
                  </div>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={labelStyle}>Banner Type</label>
                      <select value={form.type} onChange={e => setForm(p => ({ ...p, type: e.target.value }))} style={inputStyle}>
                        {BANNER_TYPES.map(t => <option key={t.value} value={t.value}>{t.label}</option>)}
                      </select>
                    </div>
                    <div>
                      <label style={labelStyle}>Priority (1-100)</label>
                      <input type="number" min="1" max="100" value={form.priority} onChange={e => setForm(p => ({ ...p, priority: e.target.value }))} style={inputStyle} />
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {/* Image Upload */}
                  <div>
                    <label style={labelStyle}>Banner Image (Firebase Storage)</label>
                    <div style={{
                      border: '2px dashed #D1D5DB', borderRadius: '12px', padding: '20px',
                      textAlign: 'center', backgroundColor: '#FAFAF8', cursor: 'pointer', position: 'relative',
                    }} onClick={() => document.getElementById('banner-img-input').click()}>
                      {form.image ? (
                        <img src={form.image} alt="Preview" style={{ maxHeight: '120px', borderRadius: '8px', margin: '0 auto' }} />
                      ) : (
                        <div>
                          <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📁</div>
                          <p style={{ fontSize: '0.8rem', color: '#9C9189', margin: 0 }}>Click to upload image</p>
                        </div>
                      )}
                      {uploading && (
                        <div style={{ marginTop: '10px' }}>
                          <div style={{ height: '4px', backgroundColor: '#EDE8E0', borderRadius: '2px', overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#E8640C', transition: 'width 0.3s' }} />
                          </div>
                          <p style={{ fontSize: '0.7rem', color: '#E8640C', marginTop: '4px' }}>{uploadProgress}%</p>
                        </div>
                      )}
                      <input id="banner-img-input" type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={labelStyle}>Emoji (for gradient banners)</label>
                      <input value={form.emoji} onChange={e => setForm(p => ({ ...p, emoji: e.target.value }))} style={inputStyle} placeholder="🔥" />
                    </div>
                    <div>
                      <label style={labelStyle}>Gradient CSS</label>
                      <input value={form.gradient} onChange={e => setForm(p => ({ ...p, gradient: e.target.value }))} style={inputStyle} placeholder="linear-gradient(135deg, ...)" />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                    <div>
                      <label style={labelStyle}>Start Date</label>
                      <input type="date" value={form.startDate} onChange={e => setForm(p => ({ ...p, startDate: e.target.value }))} style={inputStyle} />
                    </div>
                    <div>
                      <label style={labelStyle}>Expiry Date</label>
                      <input type="date" value={form.expiryDate} onChange={e => setForm(p => ({ ...p, expiryDate: e.target.value }))} style={inputStyle} />
                    </div>
                  </div>

                  {/* Toggles */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px', padding: '14px', backgroundColor: '#FAFAF8', borderRadius: '10px', border: '1px solid #EDE8E0' }}>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.isActive} onChange={e => setForm(p => ({ ...p, isActive: e.target.checked }))} style={{ width: '18px', height: '18px', accentColor: '#E8640C' }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1A1208' }}>Active</span>
                    </label>
                    <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input type="checkbox" checked={form.isPremium} onChange={e => setForm(p => ({ ...p, isPremium: e.target.checked }))} style={{ width: '18px', height: '18px', accentColor: '#F5A623' }} />
                      <span style={{ fontSize: '0.85rem', fontWeight: 600, color: '#1A1208' }}>⭐ Premium Sponsored</span>
                    </label>
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div style={{ padding: '16px 24px', borderTop: '1px solid #EDE8E0', display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
              <button onClick={() => setShowModal(false)} style={{
                padding: '10px 20px', borderRadius: '10px', border: '1px solid #EDE8E0',
                backgroundColor: 'white', color: '#5C5249', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
              }}>Cancel</button>
              <button onClick={handleSave} disabled={saving} style={{
                padding: '10px 24px', borderRadius: '10px', border: 'none',
                backgroundColor: '#E8640C', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit',
                opacity: saving ? 0.6 : 1, boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
              }}>{saving ? 'Saving...' : (editingBanner ? 'Update Banner' : 'Create Banner')}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminBannersPage;
