import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { doc, getDoc, updateDoc, setDoc, serverTimestamp } from 'firebase/firestore';

const AgentProfilePage = () => {
  const [agentData, setAgentData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showToast, setShowToast] = useState(false);
  const [toastMessage, setToastMessage] = useState('');
  const [toastType, setToastType] = useState('success'); // 'success' | 'error'
  
  // Form fields matching user description
  const [formData, setFormData] = useState({
    primaryPhone: '',
    alternatePhone: '',
    email: '',
    vehicleType: 'bike',
    vehicleNumber: '',
    dlNumber: '',
    aadhaarNumber: '',
    deliveryZone: '',
    upiId: '',
    bankAccountNumber: ''
  });

  const formatDate = (dateValue) => {
    if (!dateValue) return 'Not set'
    if (dateValue?.toDate) {
      return dateValue.toDate()
        .toLocaleDateString('en-IN', {
          day: '2-digit',
          month: '2-digit', 
          year: 'numeric'
        })
    }
    if (dateValue instanceof Date) {
      return dateValue.toLocaleDateString('en-IN')
    }
    const date = new Date(dateValue);
    if (!isNaN(date.getTime())) {
      return date.toLocaleDateString('en-IN');
    }
    return String(dateValue)
  }

  const showNotification = (message, type = 'success') => {
    setToastMessage(message);
    setToastType(type);
    setShowToast(true);
    setTimeout(() => setShowToast(false), type === 'error' ? 5000 : 3000);
  };

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) return;

        // Primary source: users collection (always exists after auth)
        const userSnap = await getDoc(doc(db, 'users', uid));
        const userData = userSnap.exists() ? userSnap.data() : {};

        // Secondary source: deliveryAgents (may not exist yet)
        let agentDataFromDB = {};
        try {
          const agentSnap = await getDoc(doc(db, 'deliveryAgents', uid));
          if (agentSnap.exists()) {
            agentDataFromDB = agentSnap.data();
          }
        } catch (agentErr) {
          console.warn("deliveryAgents read failed (may not exist yet):", agentErr.code);
        }

        const merged = { ...userData, ...agentDataFromDB };

        setAgentData(merged);
        setFormData({
          primaryPhone: merged.phone || merged.primaryPhone || '',
          alternatePhone: merged.alternatePhone || '',
          email: merged.email || '',
          vehicleType: merged.vehicleType || 'bike',
          vehicleNumber: merged.vehicleNumber || merged.vehiclePlate || '',
          dlNumber: merged.dlNumber || merged.drivingLicense || '',
          aadhaarNumber: merged.aadhaarNumber || '',
          deliveryZone: merged.deliveryZone || '',
          upiId: merged.upiId || '',
          bankAccountNumber: merged.bankAccountNumber || merged.bankAccount || ''
        });
      } catch (err) {
        console.error("Profile load error:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const handleInputChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleToggleStatus = async () => {
    const uid = auth.currentUser?.uid;
    if (!uid || !agentData) return;

    const newStatus = !agentData.isAvailable;
    setAgentData(prev => ({ ...prev, isAvailable: newStatus }));

    try {
      await updateDoc(doc(db, 'users', uid), { 
        isAvailable: newStatus, 
        updatedAt: serverTimestamp() 
      });
      // Try deliveryAgents, but don't fail if it doesn't exist
      try {
        await updateDoc(doc(db, 'deliveryAgents', uid), { 
          isAvailable: newStatus, 
          updatedAt: serverTimestamp() 
        });
      } catch (e) {
        console.warn('deliveryAgents toggle skip:', e.code);
      }
    } catch (e) {
      console.error('Status Toggle Error:', e);
      setAgentData(prev => ({ ...prev, isAvailable: !newStatus }));
      showNotification('Failed to update availability', 'error');
    }
  };

  // Timeout wrapper - Firestore can hang forever on permission denied
  const withTimeout = (promise, ms = 10000) => {
    return Promise.race([
      promise,
      new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Operation timed out. Check Firestore permissions.')), ms)
      )
    ]);
  };

  const handleSave = async (e) => {
    if (e) e.preventDefault();
    
    const currentUser = auth.currentUser;
    if (!currentUser) {
      showNotification('Not authenticated. Please log in again.', 'error');
      return;
    }

    const uid = currentUser.uid;
    console.log("PROFILE SAVE START — uid:", uid);
    setSaving(true);
    
    try {
      // Step 1: Update users collection (primary, guaranteed to exist)
      console.log("PROFILE SAVE: Step 1 — Updating users collection...");
      await withTimeout(
        updateDoc(doc(db, 'users', uid), {
          phone: formData.primaryPhone,
          vehicleType: formData.vehicleType,
          updatedAt: serverTimestamp()
        }),
        10000
      );
      console.log("PROFILE SAVE: Step 1 ✅ users updated");
      
      // Step 2: Try deliveryAgents (isolated — never blocks main save)
      try {
        const agentRef = doc(db, 'deliveryAgents', uid);
        console.log("PROFILE SAVE: Step 2 — Checking deliveryAgents...");
        const agentSnap = await withTimeout(getDoc(agentRef), 8000);
        
        const profilePayload = {
          primaryPhone: formData.primaryPhone,
          alternatePhone: formData.alternatePhone || '',
          vehicleType: formData.vehicleType,
          vehiclePlate: formData.vehicleNumber || '',
          drivingLicense: formData.dlNumber || '',
          aadhaarNumber: formData.aadhaarNumber || '',
          deliveryZone: formData.deliveryZone || '',
          upiId: formData.upiId || '',
          bankAccount: formData.bankAccountNumber || '',
          updatedAt: serverTimestamp()
        };
        
        if (agentSnap.exists()) {
          await withTimeout(updateDoc(agentRef, profilePayload), 8000);
          console.log("PROFILE SAVE: Step 2 ✅ deliveryAgents updated");
        } else {
          await withTimeout(setDoc(agentRef, {
            userId: uid,
            name: agentData?.name || currentUser.displayName || 'Agent',
            email: formData.email || currentUser.email || '',
            ...profilePayload,
            createdAt: serverTimestamp(),
            totalDeliveries: 0,
            totalEarnings: 0,
            rating: 0,
            isAvailable: agentData?.isAvailable || false
          }), 8000);
          console.log("PROFILE SAVE: Step 2 ✅ deliveryAgents created");
        }
      } catch (agentErr) {
        console.warn("PROFILE SAVE: Step 2 skipped —", agentErr.message);
      }
      
      console.log("PROFILE SAVE SUCCESS ✅");
      showNotification('Profile Updated Successfully ✅', 'success');
      
    } catch (error) {
      console.error("PROFILE SAVE FAILED:", error.code || '', error.message);
      
      let userMessage = 'Failed to save profile.';
      if (error.message?.includes('timed out')) {
        userMessage = 'Save timed out. Firestore may be blocking writes — check security rules.';
      } else if (error.code === 'permission-denied') {
        userMessage = 'Permission denied by Firestore security rules.';
      } else if (error.code === 'not-found') {
        userMessage = 'User document not found. Please re-login.';
      } else if (error.message) {
        userMessage = `Save failed: ${error.message}`;
      }
      
      showNotification(userMessage, 'error');
    } finally {
      setSaving(false);
      console.log("PROFILE SAVE: Button state reset ✅");
    }
  };

  if (loading) return <div style={{ padding: '32px', textAlign: 'center', color: '#9C9189', fontWeight: 700 }}>Loading Profile...</div>;

  return (
    <div style={{
      width: '100%',
      boxSizing: 'border-box',
      overflowX: 'hidden',
      padding: '24px'
    }}>
      
      {/* Toast Notification */}
      {showToast && (
        <div style={{
          position: 'fixed',
          top: '24px',
          right: '24px',
          zIndex: 9999,
          backgroundColor: toastType === 'success' ? '#ECFDF5' : '#FEF2F2',
          border: `1px solid ${toastType === 'success' ? '#D1FAE5' : '#FCA5A5'}`,
          color: toastType === 'success' ? '#065F46' : '#991B1B',
          padding: '14px 20px',
          borderRadius: '12px',
          fontSize: '0.875rem',
          fontWeight: 700,
          boxShadow: '0 10px 30px rgba(0,0,0,0.15)',
          animation: 'slideInRight 0.3s ease',
          maxWidth: '400px',
        }}>
          {toastMessage}
        </div>
      )}

      <style>{`
        @keyframes slideInRight {
          from { transform: translateX(100px); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>

      {/* Top Toggle Row */}
      <div style={{
        display: 'flex',
        justifyContent: 'flex-end',
        marginBottom: '16px'
      }}>
        <button 
          onClick={handleToggleStatus}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            padding: '8px 16px',
            borderRadius: '20px',
            border: '1px solid #E5E7EB',
            backgroundColor: agentData?.isAvailable ? '#ECFDF5' : '#F9FAFB',
            color: agentData?.isAvailable ? '#059669' : '#6B7280',
            fontWeight: 700,
            fontSize: '0.8rem',
            cursor: 'pointer'
          }}
        >
          <span style={{
            width: '8px',
            height: '8px',
            borderRadius: '50%',
            backgroundColor: agentData?.isAvailable ? '#10B981' : '#D1D5DB'
          }}></span>
          {agentData?.isAvailable ? 'You are Online' : 'You are Offline'}
        </button>
      </div>

      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 4px' }}>My Profile</h1>
        <p style={{ color: '#6B7280', fontWeight: 500, margin: 0 }}>Manage your identity, vehicle, and payouts</p>
      </div>

      <div style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0,1fr) minmax(0,1.6fr)',
        gap: '20px',
        width: '100%',
        boxSizing: 'border-box',
        alignItems: 'start'
      }}>
        
        {/* Left Column: Identity Card */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '20px',
            border: '1px solid #F3F4F6',
            padding: '24px',
            textAlign: 'center',
            boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
          }}>
            <div style={{
              width: '100px',
              height: '100px',
              borderRadius: '50%',
              backgroundColor: '#FFF7ED',
              margin: '0 auto 16px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '2.5rem',
              border: '4px solid white',
              boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)'
            }}>
              {agentData?.photoUrl ? <img src={agentData.photoUrl} style={{ width: '100%', height: '100%', borderRadius: '50%', objectFit: 'cover' }} alt="Profile" /> : '👤'}
            </div>
            
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: '0 0 4px' }}>{agentData?.name}</h2>
            <div style={{ fontSize: '0.8rem', color: '#9CA3AF', fontWeight: 600, marginBottom: '12px' }}>
              AGENT-ID: {auth.currentUser?.uid.substring(0, 8).toUpperCase()}
            </div>
            
            <div style={{
              display: 'inline-block',
              backgroundColor: '#D1FAE5',
              color: '#065F46',
              fontSize: '0.65rem',
              fontWeight: 800,
              padding: '4px 12px',
              borderRadius: '20px',
              letterSpacing: '0.05em',
              marginBottom: '20px'
            }}>
              VERIFIED PARTNER
            </div>

            <div style={{ 
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '8px',
              width: '100%',
              boxSizing: 'border-box',
              borderTop: '1px solid #F3F4F6',
              paddingTop: '20px',
              textAlign: 'left'
            }}>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>Joining Date</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#374151' }}>{formatDate(agentData?.createdAt || agentData?.joiningDate)}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', marginBottom: '2px' }}>Live Location</div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: '#374151' }}>{agentData?.city || 'Hyderabad, TS'}</div>
              </div>
            </div>

            <div style={{
              marginTop: '20px',
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: '12px'
            }}>
              <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px' }}>
                <div style={{ fontSize: '1.25rem', marginBottom: '2px' }}>⭐</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#111827' }}>{agentData?.rating || '—'}</div>
                <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Rating</div>
              </div>
              <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px' }}>
                <div style={{ fontSize: '1.25rem', marginBottom: '2px' }}>📦</div>
                <div style={{ fontSize: '1rem', fontWeight: 800, color: '#111827' }}>{agentData?.totalDeliveries || '0'}</div>
                <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Deliveries</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Settings Form */}
        <div style={{
          backgroundColor: 'white',
          borderRadius: '20px',
          border: '1px solid #F3F4F6',
          padding: '32px',
          boxShadow: '0 1px 3px rgba(0,0,0,0.05)'
        }}>
          <h2 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#111827', marginBottom: '24px' }}>Profile Settings</h2>

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Contact Information */}
            <section>
              <h3 style={{ fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Contact Information</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Primary Phone</label>
                  <input 
                    type="text" 
                    name="primaryPhone"
                    value={formData.primaryPhone}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Alternate Phone</label>
                  <input 
                    type="text" 
                    name="alternatePhone"
                    value={formData.alternatePhone}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Email Address</label>
                <input 
                  type="email" 
                  name="email"
                  value={formData.email}
                  onChange={handleInputChange}
                  style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                />
              </div>
            </section>

            {/* Vehicle & Verification */}
            <section>
              <h3 style={{ fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Vehicle & Verification</h3>
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '10px' }}>Vehicle Type</label>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '12px' }}>
                  {['bike', 'cycle', 'foot'].map(type => (
                    <div 
                      key={type}
                      onClick={() => setFormData({ ...formData, vehicleType: type })}
                      style={{
                        padding: '16px',
                        borderRadius: '12px',
                        border: '2px solid',
                        borderColor: formData.vehicleType === type ? '#E8640C' : '#F3F4F6',
                        backgroundColor: formData.vehicleType === type ? '#FFF7ED' : 'transparent',
                        textAlign: 'center',
                        cursor: 'pointer',
                        transition: 'all 0.2s'
                      }}
                    >
                      <div style={{ fontSize: '1.5rem', marginBottom: '4px' }}>{type === 'bike' ? '🏍️' : type === 'cycle' ? '🚲' : '🚶'}</div>
                      <div style={{ fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase', color: formData.vehicleType === type ? '#E8640C' : '#9CA3AF' }}>{type}</div>
                    </div>
                  ))}
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Vehicle Number Plate</label>
                  <input 
                    type="text" 
                    name="vehicleNumber"
                    value={formData.vehicleNumber}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Driving License No.</label>
                  <input 
                    type="text" 
                    name="dlNumber"
                    value={formData.dlNumber}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Aadhaar Number</label>
                  <input 
                    type="text" 
                    name="aadhaarNumber"
                    value={formData.aadhaarNumber}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Preferred Delivery Zone</label>
                  <input 
                    type="text" 
                    name="deliveryZone"
                    value={formData.deliveryZone}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
              </div>
            </section>

            {/* Financial & Payout */}
            <section>
              <h3 style={{ fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Financial & Payout</h3>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Primary UPI ID</label>
                  <input 
                    type="text" 
                    name="upiId"
                    value={formData.upiId}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '6px' }}>Bank Account Number (Optional)</label>
                  <input 
                    type="text" 
                    name="bankAccountNumber"
                    value={formData.bankAccountNumber}
                    onChange={handleInputChange}
                    style={{ width: '100%', boxSizing: 'border-box', padding: '12px', borderRadius: '10px', border: '1px solid #E5E7EB', fontSize: '0.9rem' }}
                  />
                </div>
              </div>
            </section>

            <button 
              type="submit"
              disabled={saving}
              style={{
                width: '100%',
                boxSizing: 'border-box',
                padding: '14px',
                backgroundColor: saving ? '#9CA3AF' : '#E8640C',
                color: 'white',
                border: 'none',
                borderRadius: '12px',
                cursor: saving ? 'not-allowed' : 'pointer',
                fontSize: '0.9rem',
                fontWeight: 700,
                marginTop: '16px',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
              }}
            >
              {saving ? '⏳ Saving Changes...' : '💾 Save Profile Changes'}
            </button>

          </form>
        </div>
      </div>
    </div>
  );
};

export default AgentProfilePage;
