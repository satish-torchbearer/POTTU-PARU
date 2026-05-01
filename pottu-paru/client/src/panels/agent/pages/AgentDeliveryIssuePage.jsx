import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth, storage } from '../../../firebase/config';
import { collection, query, where, getDocs, addDoc, updateDoc, doc, serverTimestamp, limit } from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

const ISSUE_TYPES = [
  { value: 'customer-not-available', label: 'Customer Not Available', icon: '👤', color: '#F59E0B' },
  { value: 'phone-not-reachable', label: 'Phone Not Reachable', icon: '📵', color: '#EF4444' },
  { value: 'wrong-address', label: 'Wrong Address', icon: '📍', color: '#8B5CF6' },
  { value: 'customer-refused', label: 'Customer Refused Order', icon: '🚫', color: '#DC2626' },
  { value: 'restaurant-issue', label: 'Restaurant Issue', icon: '🏪', color: '#F97316' },
  { value: 'payment-problem', label: 'Payment Problem', icon: '💳', color: '#3B82F6' },
  { value: 'other', label: 'Other Issue', icon: '❓', color: '#6B7280' },
];

const ACTIONS = [
  { value: 'retry', label: 'Retry Delivery', icon: '🔄', desc: 'Attempt delivery again immediately' },
  { value: 'reattempt-later', label: 'Reattempt Later', icon: '⏰', desc: 'Schedule a re-delivery attempt' },
  { value: 'return-to-restaurant', label: 'Return to Restaurant', icon: '🏪', desc: 'Return order to the restaurant' },
  { value: 'cancel-delivery', label: 'Cancel Delivery', icon: '❌', desc: 'Cancel (requires restaurant approval)' },
];

const AgentDeliveryIssuePage = () => {
  const navigate = useNavigate();
  const [activeOrder, setActiveOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const [issueType, setIssueType] = useState('');
  const [selectedAction, setSelectedAction] = useState('');
  const [notes, setNotes] = useState('');
  const [proofImage, setProofImage] = useState(null);
  const [proofUrl, setProofUrl] = useState('');
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    const fetchActiveOrder = async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) { setLoading(false); return; }
      try {
        const q = query(
          collection(db, 'orders'),
          where('deliveryAgentId', '==', uid),
          where('status', 'in', ['picked-up', 'out-for-delivery', 'ready', 'confirmed', 'preparing']),
          limit(1)
        );
        const snap = await getDocs(q);
        if (!snap.empty) {
          setActiveOrder({ id: snap.docs[0].id, ...snap.docs[0].data() });
        }
      } catch (err) {
        console.error('Failed to fetch active order', err);
      } finally {
        setLoading(false);
      }
    };
    fetchActiveOrder();
  }, []);

  const handleProofUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setProofImage(file);
    try {
      const storageRef = ref(storage, `delivery-proofs/${Date.now()}_${file.name}`);
      const task = uploadBytesResumable(storageRef, file);
      task.on('state_changed',
        (snap) => setUploadProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
        (err) => { console.error(err); alert('Upload failed'); },
        async () => {
          const url = await getDownloadURL(task.snapshot.ref);
          setProofUrl(url);
          setUploadProgress(100);
        }
      );
    } catch (err) {
      alert('Upload failed: ' + err.message);
    }
  };

  const handleSubmit = async () => {
    if (!issueType || !selectedAction || !activeOrder) {
      alert('Please select an issue type and action');
      return;
    }
    setSubmitting(true);
    try {
      // Create delivery issue record
      await addDoc(collection(db, 'deliveryIssues'), {
        orderId: activeOrder.id,
        agentId: auth.currentUser.uid,
        restaurantId: activeOrder.restaurantId,
        customerId: activeOrder.customerId,
        issueType,
        action: selectedAction,
        notes: notes.trim(),
        proofImageUrl: proofUrl || '',
        status: 'pending-restaurant-decision',
        createdAt: serverTimestamp(),
      });

      // Update order status based on action
      const orderRef = doc(db, 'orders', activeOrder.id);
      const issueDetails = {
        deliveryIssue: issueType,
        issueAction: selectedAction,
        issueNotes: notes.trim(),
        issueProof: proofUrl || '',
        issueReportedAt: new Date().toISOString(),
        agentId: auth.currentUser.uid,
        agentName: auth.currentUser.displayName || 'Agent'
      };

      if (selectedAction === 'retry') {
        await updateDoc(orderRef, { status: 'pending-restaurant-decision', ...issueDetails, updatedAt: new Date().toISOString() });
      } else if (selectedAction === 'reattempt-later') {
        await updateDoc(orderRef, { status: 'pending-restaurant-decision', ...issueDetails, updatedAt: new Date().toISOString() });
      } else if (selectedAction === 'return-to-restaurant') {
        await updateDoc(orderRef, { status: 'pending-restaurant-decision', ...issueDetails, updatedAt: new Date().toISOString() });
      } else if (selectedAction === 'cancel-delivery') {
        await updateDoc(orderRef, { status: 'pending-restaurant-decision', ...issueDetails, updatedAt: new Date().toISOString() });
      }
      // 'retry' keeps the current status

      setSubmitted(true);
    } catch (err) {
      console.error('Failed to submit issue', err);
      alert('Failed to submit delivery issue');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div style={{ padding: '48px', textAlign: 'center', color: '#9C9189', fontWeight: 600 }}>Loading...</div>;

  if (!activeOrder) return (
    <div style={{ padding: '64px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📦</div>
      <h2 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '8px' }}>No Active Delivery</h2>
      <p style={{ color: '#9C9189', marginBottom: '24px' }}>You need an active delivery to report an issue.</p>
      <button onClick={() => navigate('/agent/dashboard')} style={{ padding: '12px 24px', backgroundColor: '#E8640C', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Back to Dashboard</button>
    </div>
  );

  if (submitted) return (
    <div style={{ padding: '64px 24px', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: '16px' }}>✅</div>
      <h2 style={{ fontWeight: 800, color: '#2D6A4F', marginBottom: '8px' }}>Issue Reported Successfully</h2>
      <p style={{ color: '#5C5249', marginBottom: '8px' }}>Issue: {ISSUE_TYPES.find(t => t.value === issueType)?.label}</p>
      <p style={{ color: '#5C5249', marginBottom: '24px' }}>Action: {ACTIONS.find(a => a.value === selectedAction)?.label}</p>
      {(selectedAction === 'cancel-delivery' || selectedAction === 'return-to-restaurant' || selectedAction === 'reattempt-later') && (
        <div style={{ backgroundColor: 'var(--bg-secondary)', padding: '12px 16px', borderRadius: '10px', border: '1px solid var(--border-color)', color: 'var(--text-primary)', fontSize: '0.85rem', fontWeight: 600, marginBottom: '24px', maxWidth: '400px', margin: '0 auto 24px' }}>
          ⏳ Restaurant will review this issue and notify you shortly.
        </div>
      )}
      <button onClick={() => navigate('/agent/dashboard')} style={{ padding: '12px 24px', backgroundColor: '#1A1208', color: 'white', border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Back to Dashboard</button>
    </div>
  );

  return (
    <div style={{ maxWidth: '700px', margin: '0 auto', padding: '32px 24px' }}>
      <div style={{ marginBottom: '28px' }}>
        <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>⚠️ Report Delivery Issue</h1>
        <p style={{ color: '#9C9189', fontSize: '0.875rem' }}>Order #{activeOrder.id?.slice(-6).toUpperCase()} • {activeOrder.restaurantName || 'Restaurant'}</p>
      </div>

      {/* Issue Type Selection */}
      <div style={{ marginBottom: '28px' }}>
        <h3 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>1. What's the issue?</h3>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: '10px' }}>
          {ISSUE_TYPES.map(type => (
            <button key={type.value} onClick={() => setIssueType(type.value)} style={{
              padding: '14px 16px', borderRadius: '12px', border: issueType === type.value ? `2px solid ${type.color}` : '1.5px solid #EDE8E0',
              backgroundColor: issueType === type.value ? `${type.color}10` : 'white', cursor: 'pointer', textAlign: 'left',
              fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '10px', transition: 'all 0.2s',
            }}>
              <span style={{ fontSize: '1.25rem' }}>{type.icon}</span>
              <span style={{ fontSize: '0.8rem', fontWeight: 700, color: issueType === type.value ? type.color : '#4B5563' }}>{type.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Action Selection */}
      {issueType && (
        <div style={{ marginBottom: '28px' }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>2. Choose action</h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {ACTIONS.map(action => (
              <button key={action.value} onClick={() => setSelectedAction(action.value)} style={{
                padding: '16px', borderRadius: '12px',
                border: selectedAction === action.value ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                backgroundColor: selectedAction === action.value ? '#FFF5EE' : 'white',
                cursor: 'pointer', textAlign: 'left', fontFamily: 'inherit', display: 'flex', alignItems: 'center', gap: '14px', transition: 'all 0.2s',
              }}>
                <span style={{ fontSize: '1.3rem' }}>{action.icon}</span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem', color: selectedAction === action.value ? '#E8640C' : '#1A1208' }}>{action.label}</div>
                  <div style={{ fontSize: '0.75rem', color: '#9C9189', marginTop: '2px' }}>{action.desc}</div>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Notes + Proof */}
      {selectedAction && (
        <div style={{ marginBottom: '28px' }}>
          <h3 style={{ fontSize: '0.8rem', fontWeight: 800, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>3. Add details & proof</h3>
          <textarea value={notes} onChange={e => setNotes(e.target.value)} placeholder="Add notes about the issue (optional)..." rows={3} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1.5px solid #EDE8E0', fontSize: '0.9rem', fontFamily: 'inherit', resize: 'vertical', outline: 'none', boxSizing: 'border-box', marginBottom: '12px' }} />

          <div style={{ border: '2px dashed #D1D5DB', borderRadius: '12px', padding: '20px', textAlign: 'center', cursor: 'pointer', backgroundColor: '#F9FAFB' }} onClick={() => document.getElementById('proof-upload').click()}>
            {proofUrl ? (
              <img src={proofUrl} alt="Proof" style={{ maxHeight: '120px', borderRadius: '8px' }} />
            ) : (
              <>
                <div style={{ fontSize: '2rem', marginBottom: '6px' }}>📷</div>
                <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: 0 }}>Click to upload proof photo (optional)</p>
              </>
            )}
            {uploadProgress > 0 && uploadProgress < 100 && (
              <div style={{ marginTop: '8px' }}>
                <div style={{ height: '4px', backgroundColor: '#E5E7EB', borderRadius: '2px', overflow: 'hidden' }}>
                  <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#E8640C', transition: 'width 0.3s' }} />
                </div>
              </div>
            )}
            <input id="proof-upload" type="file" accept="image/*" onChange={handleProofUpload} style={{ display: 'none' }} />
          </div>
        </div>
      )}

      {/* Submit */}
      {selectedAction && (
        <button onClick={handleSubmit} disabled={submitting} style={{
          width: '100%', padding: '16px', backgroundColor: submitting ? '#9CA3AF' : '#DC2626', color: 'white',
          border: 'none', borderRadius: '14px', fontWeight: 800, fontSize: '0.95rem', cursor: submitting ? 'not-allowed' : 'pointer',
          fontFamily: 'inherit', boxShadow: '0 4px 16px rgba(220,38,38,0.2)',
        }}>
          {submitting ? 'Submitting...' : '⚠️ Submit Delivery Issue'}
        </button>
      )}
    </div>
  );
};

export default AgentDeliveryIssuePage;
