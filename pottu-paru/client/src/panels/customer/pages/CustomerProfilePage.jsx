import React, { useState, useEffect, useRef } from 'react';
import useAuth from '../../../hooks/useAuth';
import { db } from '../../../firebase/config';
import { collection, doc, getDocs, addDoc, updateDoc, deleteDoc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import { uploadToFirebase } from '../../../utils/firebaseUpload';

const ADDRESS_TYPES = ['Home', 'Work', 'Hostel', 'College', 'Other'];

const inputStyle = {
  width: '100%', padding: '12px 16px', borderRadius: '12px',
  border: '1.5px solid var(--border-color, #EDE8E0)', fontSize: '0.875rem', fontFamily: 'inherit',
  boxSizing: 'border-box', outline: 'none', transition: 'border-color 0.2s',
  backgroundColor: 'var(--bg-secondary, #FAFAF8)', color: 'var(--text-primary, #1A1208)',
};
const labelStyle = {
  display: 'block', fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-secondary, #5C5249)',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px',
};

const CustomerProfilePage = () => {
  const { user } = useAuth();
  const fileRef = useRef(null);

  // Profile state
  const [profile, setProfile] = useState({
    fullName: '', email: '', phone: '', altPhone: '', gender: '', dob: '', photoURL: '',
  });
  const [editingProfile, setEditingProfile] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  // Address state
  const [addresses, setAddresses] = useState([]);
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingAddr, setEditingAddr] = useState(null);
  const [addrForm, setAddrForm] = useState({
    label: 'Home', fullAddress: '', landmark: '', area: '', city: '', state: '', pincode: '', contactNumber: '', deliveryNotes: '',
  });
  const [addrMsg, setAddrMsg] = useState('');

  // Load profile + addresses
  useEffect(() => {
    if (!user) return;
    loadProfile();
    loadAddresses();
  }, [user]);

  const loadProfile = async () => {
    try {
      const snap = await getDoc(doc(db, 'users', user.uid));
      if (snap.exists()) {
        const d = snap.data();
        setProfile({
          fullName: d.fullName || d.name || user.displayName || '',
          email: d.email || user.email || '',
          phone: d.phone || d.phoneNumber || '',
          altPhone: d.altPhone || '',
          gender: d.gender || '',
          dob: d.dob || '',
          photoURL: d.photoURL || user.photoURL || '',
        });
      } else {
        setProfile(p => ({
          ...p,
          fullName: user.displayName || '',
          email: user.email || '',
          photoURL: user.photoURL || '',
        }));
      }
    } catch (e) { console.error('Load profile failed', e); }
  };

  const handleSaveProfile = async () => {
    if (!user) return;
    setSaving(true);
    setProfileMsg('');
    try {
      await setDoc(doc(db, 'users', user.uid), {
        ...profile, updatedAt: serverTimestamp(), role: user.role || 'customer', uid: user.uid,
      }, { merge: true });
      setProfileMsg('Profile saved successfully!');
      setEditingProfile(false);
      setTimeout(() => setProfileMsg(''), 3000);
    } catch (e) {
      setProfileMsg('Failed to save profile');
    } finally { setSaving(false); }
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const url = await uploadToFirebase(file, `profile-images/${user.uid}`, () => {});
      setProfile(p => ({ ...p, photoURL: url }));
      await setDoc(doc(db, 'users', user.uid), { photoURL: url }, { merge: true });
    } catch (err) { alert('Upload failed: ' + err.message); }
    finally { setUploading(false); }
  };

  const loadAddresses = async () => {
    try {
      const snap = await getDocs(collection(db, 'users', user.uid, 'addresses'));
      const list = [];
      snap.forEach(d => list.push({ id: d.id, ...d.data() }));
      setAddresses(list);
    } catch (e) { console.error('Load addresses failed', e); }
  };

  const handleSaveAddress = async (e) => {
    e.preventDefault();
    if (!addrForm.fullAddress || !addrForm.city || !addrForm.pincode) {
      setAddrMsg('Please fill required fields'); return;
    }
    setAddrMsg('');
    try {
      if (editingAddr) {
        await updateDoc(doc(db, 'users', user.uid, 'addresses', editingAddr), addrForm);
        setAddresses(prev => prev.map(a => a.id === editingAddr ? { ...a, ...addrForm } : a));
      } else {
        const isDefault = addresses.length === 0;
        const ref = await addDoc(collection(db, 'users', user.uid, 'addresses'), { ...addrForm, isDefault, createdAt: serverTimestamp() });
        setAddresses(prev => [...prev, { id: ref.id, ...addrForm, isDefault }]);
      }
      resetAddrForm();
      setAddrMsg('Address saved!');
      setTimeout(() => setAddrMsg(''), 3000);
    } catch (e) { setAddrMsg('Failed to save address'); }
  };

  const handleDeleteAddress = async (id) => {
    if (!window.confirm('Delete this address?')) return;
    try {
      await deleteDoc(doc(db, 'users', user.uid, 'addresses', id));
      setAddresses(prev => prev.filter(a => a.id !== id));
    } catch (e) { alert('Delete failed'); }
  };

  const handleSetDefault = async (id) => {
    try {
      for (const addr of addresses) {
        await updateDoc(doc(db, 'users', user.uid, 'addresses', addr.id), { isDefault: addr.id === id });
      }
      setAddresses(prev => prev.map(a => ({ ...a, isDefault: a.id === id })));
    } catch (e) { alert('Failed to set default'); }
  };

  const handleEditAddress = (addr) => {
    setAddrForm({
      label: addr.label || 'Home', fullAddress: addr.fullAddress || addr.street || '', landmark: addr.landmark || '',
      area: addr.area || '', city: addr.city || '', state: addr.state || '', pincode: addr.pincode || '',
      contactNumber: addr.contactNumber || '', deliveryNotes: addr.deliveryNotes || '',
    });
    setEditingAddr(addr.id);
    setShowAddForm(true);
  };

  const resetAddrForm = () => {
    setAddrForm({ label: 'Home', fullAddress: '', landmark: '', area: '', city: '', state: '', pincode: '', contactNumber: '', deliveryNotes: '' });
    setEditingAddr(null);
    setShowAddForm(false);
  };

  const getLabelIcon = (label) => {
    const map = { Home: '🏠', Work: '💼', Hostel: '🏢', College: '🎓', Other: '📍' };
    return map[label] || '📍';
  };

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '32px 16px 80px' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '8px' }}>My Profile</h1>
      <p style={{ color: 'var(--text-muted, #9C9189)', fontSize: '0.875rem', marginBottom: '32px' }}>Manage your personal details and delivery addresses</p>

      {/* ═══ PROFILE CARD ═══ */}
      <div style={{ backgroundColor: 'var(--bg-card, #fff)', borderRadius: '20px', border: '1px solid var(--border-color, #EDE8E0)', padding: '32px', marginBottom: '24px', boxShadow: '0 4px 12px rgba(26,18,8,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>Personal Details</h2>
          {!editingProfile && (
            <button onClick={() => setEditingProfile(true)} style={{ padding: '8px 20px', borderRadius: '10px', border: '1.5px solid #E8640C', backgroundColor: 'transparent', color: '#E8640C', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit' }}>Edit Profile</button>
          )}
        </div>

        {/* Profile Image */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '20px', marginBottom: '28px' }}>
          <div onClick={() => fileRef.current?.click()} style={{
            width: '80px', height: '80px', borderRadius: '50%', border: '3px solid #E8640C',
            overflow: 'hidden', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
            backgroundColor: '#FFF0E6', position: 'relative', flexShrink: 0,
          }}>
            {profile.photoURL ? (
              <img src={profile.photoURL} alt="Profile" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
            ) : (
              <span style={{ fontSize: '2rem', color: '#E8640C' }}>{profile.fullName?.charAt(0) || '?'}</span>
            )}
            {uploading && <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: '0.7rem', fontWeight: 700 }}>...</div>}
          </div>
          <input ref={fileRef} type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
          <div>
            <div style={{ fontWeight: 700, color: 'var(--text-primary, #1A1208)', fontSize: '1.1rem' }}>{profile.fullName || 'Your Name'}</div>
            <div style={{ color: 'var(--text-muted, #9C9189)', fontSize: '0.8rem' }}>{profile.email}</div>
            <button onClick={() => fileRef.current?.click()} style={{ marginTop: '6px', fontSize: '0.7rem', color: '#E8640C', fontWeight: 700, background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: 'inherit' }}>
              {profile.photoURL ? 'Change Photo' : 'Upload Photo'}
            </button>
          </div>
        </div>

        {profileMsg && <div style={{ padding: '10px 16px', borderRadius: '10px', backgroundColor: profileMsg.includes('success') ? '#ECFDF5' : '#FEF2F2', color: profileMsg.includes('success') ? '#065F46' : '#DC2626', fontSize: '0.8rem', fontWeight: 600, marginBottom: '16px' }}>{profileMsg}</div>}

        {/* Profile Form */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
          <div><label style={labelStyle}>Full Name *</label><input type="text" value={profile.fullName} onChange={e => setProfile(p => ({ ...p, fullName: e.target.value }))} disabled={!editingProfile} style={{ ...inputStyle, opacity: editingProfile ? 1 : 0.7 }} /></div>
          <div><label style={labelStyle}>Email Address</label><input type="email" value={profile.email} disabled style={{ ...inputStyle, opacity: 0.5 }} /></div>
          <div><label style={labelStyle}>Mobile Number *</label><input type="tel" value={profile.phone} onChange={e => setProfile(p => ({ ...p, phone: e.target.value }))} disabled={!editingProfile} style={{ ...inputStyle, opacity: editingProfile ? 1 : 0.7 }} placeholder="10-digit mobile" /></div>
          <div><label style={labelStyle}>Alternate Mobile</label><input type="tel" value={profile.altPhone} onChange={e => setProfile(p => ({ ...p, altPhone: e.target.value }))} disabled={!editingProfile} style={{ ...inputStyle, opacity: editingProfile ? 1 : 0.7 }} placeholder="Optional" /></div>
          <div><label style={labelStyle}>Gender</label>
            <select value={profile.gender} onChange={e => setProfile(p => ({ ...p, gender: e.target.value }))} disabled={!editingProfile} style={{ ...inputStyle, opacity: editingProfile ? 1 : 0.7 }}>
              <option value="">Select</option><option value="Male">Male</option><option value="Female">Female</option><option value="Other">Other</option>
            </select>
          </div>
          <div><label style={labelStyle}>Date of Birth</label><input type="date" value={profile.dob} onChange={e => setProfile(p => ({ ...p, dob: e.target.value }))} disabled={!editingProfile} style={{ ...inputStyle, opacity: editingProfile ? 1 : 0.7 }} /></div>
        </div>

        {editingProfile && (
          <div style={{ display: 'flex', gap: '12px', marginTop: '20px', justifyContent: 'flex-end' }}>
            <button onClick={() => { setEditingProfile(false); loadProfile(); }} style={{ padding: '10px 24px', borderRadius: '10px', border: '1.5px solid #EDE8E0', backgroundColor: '#fff', color: '#5C5249', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
            <button onClick={handleSaveProfile} disabled={saving} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', backgroundColor: '#E8640C', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(232,100,12,0.3)' }}>{saving ? 'Saving...' : 'Save Changes'}</button>
          </div>
        )}
      </div>

      {/* ═══ DELIVERY ADDRESSES ═══ */}
      <div style={{ backgroundColor: 'var(--bg-card, #fff)', borderRadius: '20px', border: '1px solid var(--border-color, #EDE8E0)', padding: '32px', boxShadow: '0 4px 12px rgba(26,18,8,0.06)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>Saved Addresses</h2>
          <button onClick={() => { resetAddrForm(); setShowAddForm(true); }} style={{ padding: '8px 20px', borderRadius: '10px', border: 'none', backgroundColor: '#E8640C', color: '#fff', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit' }}>+ Add Address</button>
        </div>

        {addrMsg && <div style={{ padding: '10px 16px', borderRadius: '10px', backgroundColor: addrMsg.includes('saved') ? '#ECFDF5' : '#FEF2F2', color: addrMsg.includes('saved') ? '#065F46' : '#DC2626', fontSize: '0.8rem', fontWeight: 600, marginBottom: '16px' }}>{addrMsg}</div>}

        {/* Address List */}
        {addresses.length === 0 && !showAddForm && (
          <div style={{ textAlign: 'center', padding: '40px 16px', color: '#9C9189' }}>
            <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>📍</div>
            <div style={{ fontWeight: 700, color: 'var(--text-primary, #1A1208)', marginBottom: '4px' }}>No saved addresses</div>
            <div style={{ fontSize: '0.85rem' }}>Add your first delivery address for faster checkout</div>
          </div>
        )}

        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {addresses.map(addr => (
            <div key={addr.id} style={{
              padding: '16px 20px', borderRadius: '14px',
              border: addr.isDefault ? '2px solid #E8640C' : '1.5px solid var(--border-color, #EDE8E0)',
              backgroundColor: addr.isDefault ? 'rgba(232,100,12,0.06)' : 'var(--bg-secondary, #FAFAF8)',
              display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '12px',
              transition: 'all 0.2s',
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px', flexWrap: 'wrap' }}>
                  <span style={{ fontSize: '1.1rem' }}>{getLabelIcon(addr.label)}</span>
                  <span style={{ fontWeight: 800, fontSize: '0.9rem', color: 'var(--text-primary, #1A1208)' }}>{addr.label}</span>
                  {addr.isDefault && <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#E8640C', backgroundColor: '#FFF0E6', padding: '2px 8px', borderRadius: '6px', textTransform: 'uppercase' }}>Default</span>}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.5 }}>
                  {addr.fullAddress || addr.street}{addr.landmark ? `, ${addr.landmark}` : ''}{addr.area ? `, ${addr.area}` : ''}
                  <br />{addr.city}{addr.state ? `, ${addr.state}` : ''}{addr.pincode ? ` – ${addr.pincode}` : ''}
                </div>
                {addr.contactNumber && <div style={{ fontSize: '0.75rem', color: 'var(--text-muted, #9C9189)', marginTop: '4px' }}>📞 {addr.contactNumber}</div>}
              </div>
              <div style={{ display: 'flex', gap: '8px', flexShrink: 0 }}>
                {!addr.isDefault && <button onClick={() => handleSetDefault(addr.id)} title="Set as default" style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #EDE8E0', backgroundColor: '#fff', fontSize: '0.7rem', fontWeight: 700, color: '#5C5249', cursor: 'pointer', fontFamily: 'inherit' }}>⭐ Default</button>}
                <button onClick={() => handleEditAddress(addr)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #EDE8E0', backgroundColor: '#fff', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit' }}>✏️</button>
                <button onClick={() => handleDeleteAddress(addr.id)} style={{ padding: '6px 10px', borderRadius: '8px', border: '1px solid #FEE2E2', backgroundColor: '#FEF2F2', fontSize: '0.75rem', cursor: 'pointer', fontFamily: 'inherit', color: '#DC2626' }}>🗑️</button>
              </div>
            </div>
          ))}
        </div>

        {/* Add/Edit Address Form */}
        {showAddForm && (
          <form onSubmit={handleSaveAddress} style={{ marginTop: '20px', padding: '24px', borderRadius: '16px', border: '1.5px solid #E8640C', backgroundColor: '#FFF7ED' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '16px' }}>{editingAddr ? 'Edit Address' : 'Add New Address'}</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Address Type *</label>
                <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {ADDRESS_TYPES.map(t => (
                    <button key={t} type="button" onClick={() => setAddrForm(p => ({ ...p, label: t }))} style={{
                      padding: '6px 14px', borderRadius: '9999px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', border: '1.5px solid',
                      backgroundColor: addrForm.label === t ? '#E8640C' : '#fff',
                      color: addrForm.label === t ? '#fff' : '#5C5249',
                      borderColor: addrForm.label === t ? '#E8640C' : '#EDE8E0',
                    }}>{getLabelIcon(t)} {t}</button>
                  ))}
                </div>
              </div>
              <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>Full Address *</label><textarea value={addrForm.fullAddress} onChange={e => setAddrForm(p => ({ ...p, fullAddress: e.target.value }))} rows="2" required style={{ ...inputStyle, resize: 'vertical', backgroundColor: '#fff' }} placeholder="Door No, Street, Building..." /></div>
              <div><label style={labelStyle}>Landmark</label><input value={addrForm.landmark} onChange={e => setAddrForm(p => ({ ...p, landmark: e.target.value }))} style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="Near College Gate" /></div>
              <div><label style={labelStyle}>Area</label><input value={addrForm.area} onChange={e => setAddrForm(p => ({ ...p, area: e.target.value }))} style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="Madagadipet" /></div>
              <div><label style={labelStyle}>City *</label><input value={addrForm.city} onChange={e => setAddrForm(p => ({ ...p, city: e.target.value }))} required style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="Puducherry" /></div>
              <div><label style={labelStyle}>State</label><input value={addrForm.state} onChange={e => setAddrForm(p => ({ ...p, state: e.target.value }))} style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="Puducherry" /></div>
              <div><label style={labelStyle}>Pincode *</label><input value={addrForm.pincode} onChange={e => setAddrForm(p => ({ ...p, pincode: e.target.value }))} required maxLength="6" style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="605107" /></div>
              <div><label style={labelStyle}>Contact Number</label><input type="tel" value={addrForm.contactNumber} onChange={e => setAddrForm(p => ({ ...p, contactNumber: e.target.value }))} style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="Phone for delivery" /></div>
              <div style={{ gridColumn: '1 / -1' }}><label style={labelStyle}>Delivery Notes</label><input value={addrForm.deliveryNotes} onChange={e => setAddrForm(p => ({ ...p, deliveryNotes: e.target.value }))} style={{ ...inputStyle, backgroundColor: '#fff' }} placeholder="e.g. Ring the bell, leave at door" /></div>
            </div>
            <div style={{ display: 'flex', gap: '12px', marginTop: '20px', justifyContent: 'flex-end' }}>
              <button type="button" onClick={resetAddrForm} style={{ padding: '10px 24px', borderRadius: '10px', border: '1.5px solid #EDE8E0', backgroundColor: '#fff', color: '#5C5249', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button type="submit" style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', backgroundColor: '#E8640C', color: '#fff', fontWeight: 700, fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 2px 8px rgba(232,100,12,0.3)' }}>{editingAddr ? 'Update Address' : 'Save Address'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default CustomerProfilePage;
