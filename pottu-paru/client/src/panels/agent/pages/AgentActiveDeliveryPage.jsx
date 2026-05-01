import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { db, auth } from '../../../firebase/config';
import {
  collection, query, where, onSnapshot,
  doc, updateDoc, getDoc, increment, addDoc, serverTimestamp
} from 'firebase/firestore';

/* ─── Helpers ─── */
const haversine = (a, b) => {
  if (!a || !b) return null;
  const R = 6371, toR = v => v * Math.PI / 180;
  const dLat = toR(b.lat - a.lat), dLon = toR(b.lng - a.lng);
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(toR(a.lat)) * Math.cos(toR(b.lat)) * Math.sin(dLon / 2) ** 2;
  return (R * 2 * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x))).toFixed(1);
};

const mapsUrl = (coords, addr) => {
  if (coords) return `https://www.google.com/maps/dir/?api=1&destination=${coords.lat},${coords.lng}&travelmode=driving`;
  if (addr) return `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(addr)}&travelmode=driving`;
  return null;
};

const statusLabel = s => ({
  'ready': 'Awaiting Pickup', 'confirmed': 'Confirmed', 'preparing': 'Preparing',
  'picked-up': 'Picked Up', 'out-for-delivery': 'Out for Delivery',
  'pending-restaurant-decision': 'Issue Reported', 'pending_settlement': 'Pending Settlement'
}[s] || s);

const statusColor = s => {
  if (['picked-up', 'out-for-delivery'].includes(s)) return '#2D6A4F';
  if (s === 'ready') return '#E8640C';
  if (s.includes('pending')) return '#D97706';
  return '#6B7280';
};

/* ─── Notification helper ─── */
const sendNotification = async (userId, title, message) => {
  try {
    await addDoc(collection(db, 'users', userId, 'notifications'), {
      title, message, isRead: false, createdAt: serverTimestamp()
    });
  } catch (e) { console.warn('Notification failed:', e); }
};

/* ═══════ SINGLE ORDER CARD ═══════ */
const OrderCard = ({ order, agentLocation, agentData, onOrderUpdate }) => {
  const [otpInput, setOtpInput] = useState('');
  const [otpError, setOtpError] = useState('');
  const [otpAttempts, setOtpAttempts] = useState(0);
  const [verifying, setVerifying] = useState(false);
  const [delivered, setDelivered] = useState(false);
  const [cancelStep, setCancelStep] = useState(0); // 0=none, 1=reason, 2=confirm
  const [cancelReason, setCancelReason] = useState('');
  const [cancelNotes, setCancelNotes] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const navigate = useNavigate();

  const isPickedUp = ['picked-up', 'out-for-delivery'].includes(order.status);
  const isPending = order.status.includes('pending');
  const isCOD = order.paymentMethod?.toLowerCase() === 'cod';

  const restCoords = order.restaurantId?.location?.coordinates
    ? { lat: order.restaurantId.location.coordinates[1], lng: order.restaurantId.location.coordinates[0] } : null;
  const custCoords = order.deliveryAddress?.location?.coordinates
    ? { lat: order.deliveryAddress.location.coordinates[1], lng: order.deliveryAddress.location.coordinates[0] } : null;

  const target = isPickedUp ? custCoords : restCoords;
  const dist = haversine(agentLocation, target);
  const eta = dist ? Math.max(2, Math.round(dist * 3.5)) : null;

  const navUrl = mapsUrl(target, isPickedUp
    ? [order.deliveryAddress?.street, order.deliveryAddress?.city].filter(Boolean).join(', ')
    : order.restaurantName);

  /* ── Pickup / Deliver ── */
  const handleAction = async (newStatus) => {
    if (newStatus === 'delivered') {
      const entered = String(otpInput).trim();
      const correct = String(order.deliveryOtp || order.deliveryOTP || '').trim();
      if (!entered) { setOtpError('Enter the OTP from customer.'); return; }
      if (entered !== correct) {
        const n = otpAttempts + 1; setOtpAttempts(n);
        if (n >= 5) {
          setOtpError('Max attempts reached. Contact admin.');
          await updateDoc(doc(db, 'orders', order.id), { otpFraudFlag: true, failedOtpAttempts: n }).catch(() => {});
          return;
        }
        setOtpError(`Invalid OTP. ${5 - n} left.`); return;
      }
    }
    setOtpError(''); setVerifying(true);
    try {
      const payload = { status: newStatus, updatedAt: new Date().toISOString() };
      if (newStatus === 'delivered') {
        payload.deliveredAt = new Date().toISOString();
        payload.otpVerifiedAt = new Date().toISOString();
        payload.otpVerifiedBy = auth.currentUser.uid;
        if (isCOD) { payload.paymentStatus = 'collected'; payload.cashCollectedAt = new Date().toISOString(); }
      }
      await updateDoc(doc(db, 'orders', order.id), payload);
      if (newStatus === 'delivered') {
        await updateDoc(doc(db, 'users', auth.currentUser.uid), {
          completedDeliveries: increment(1), lastDeliveryAt: new Date().toISOString()
        }).catch(() => {});
        setDelivered(true);
      }
    } catch (e) { console.error(e); alert('Update failed.'); }
    finally { setVerifying(false); }
  };

  /* ── DIRECT CANCEL (no admin/restaurant approval) ── */
  const handleDirectCancel = async () => {
    if (!cancelReason) return;
    setCancelling(true);
    try {
      await updateDoc(doc(db, 'orders', order.id), {
        status: 'cancelled_by_agent',
        cancelledAt: serverTimestamp(),
        cancelledBy: auth.currentUser.uid,
        cancelReason,
        cancelNotes: cancelNotes.trim(),
        deliveryAgentId: '',
        updatedAt: new Date().toISOString()
      });
      // Notify restaurant
      if (order.restaurantOwnerId) {
        await sendNotification(order.restaurantOwnerId,
          '🚫 Order Cancelled by Agent',
          `Order #${order.id.slice(-6).toUpperCase()} was cancelled. Reason: ${cancelReason}`
        );
      }
      // Notify customer
      if (order.customerId) {
        await sendNotification(order.customerId,
          '😔 Delivery Cancelled',
          `Your order from ${order.restaurantName || 'Restaurant'} was cancelled. Reason: ${cancelReason}`
        );
      }
      setCancelStep(0);
    } catch (e) { console.error(e); alert('Cancel failed.'); }
    finally { setCancelling(false); }
  };

  const cancelReasons = ['Customer not reachable', 'Wrong address', 'Customer refused order', 'Safety issue', 'Customer unavailable', 'Other'];

  /* ── Styles ── */
  const card = { background: 'var(--bg-secondary, white)', borderRadius: 16, border: '1px solid var(--border-color, #EDE8E0)', padding: 20, marginBottom: 16 };
  const badge = { display: 'inline-block', padding: '4px 10px', borderRadius: 8, fontSize: '0.65rem', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em', color: 'white', backgroundColor: statusColor(order.status), marginBottom: 8 };
  const btn = (bg, c = 'white') => ({ width: '100%', padding: 14, borderRadius: 12, border: 'none', backgroundColor: bg, color: c, fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit', textTransform: 'uppercase', letterSpacing: '0.05em' });

  if (delivered) return (
    <div style={{ ...card, backgroundColor: '#D1FAE5', border: '2px solid #A7F3D0', textAlign: 'center', padding: 32 }}>
      <div style={{ fontSize: '3rem', marginBottom: 8 }}>🎉</div>
      <div style={{ fontSize: '1.1rem', fontWeight: 800, color: '#065F46' }}>Delivered!</div>
      <div style={{ fontSize: '0.8rem', color: '#059669' }}>Order #{order.id.slice(-6).toUpperCase()}</div>
    </div>
  );

  if (isPending) return (
    <div style={{ ...card, backgroundColor: '#FFFBEB', border: '1.5px solid #FDE68A', textAlign: 'center' }}>
      <div style={{ fontSize: '2rem', marginBottom: 8 }}>{order.status === 'pending_settlement' ? '📦' : '⏳'}</div>
      <div style={{ fontWeight: 800, color: '#92400E', marginBottom: 4 }}>{statusLabel(order.status)}</div>
      <div style={{ fontSize: '0.8rem', color: '#B45309' }}>Order #{order.id.slice(-6).toUpperCase()} • {order.restaurantName}</div>
    </div>
  );

  return (
    <div style={card}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 12 }}>
        <div>
          <span style={badge}>{statusLabel(order.status)}</span>
          <h3 style={{ margin: 0, fontSize: '1rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>
            {order.restaurantName || 'Restaurant'}
          </h3>
          <div style={{ fontSize: '0.75rem', color: '#9C9189', marginTop: 2 }}>#{order.id.slice(-6).toUpperCase()}</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ fontSize: '1.1rem', fontWeight: 800, color: isCOD ? '#D62828' : '#2D6A4F' }}>₹{order.totalAmount || 0}</div>
          <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 600 }}>{isCOD ? 'COD' : 'Paid'}</div>
        </div>
      </div>

      {/* Pickup/Dropoff Row */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, marginBottom: 12 }}>
        <div style={{ padding: 10, borderRadius: 10, border: !isPickedUp ? '2px solid #E8640C' : '1px solid #EDE8E0', backgroundColor: !isPickedUp ? '#FFF5EE' : 'transparent' }}>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>🏪 Pickup</div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.restaurantName || 'Restaurant'}</div>
        </div>
        <div style={{ padding: 10, borderRadius: 10, border: isPickedUp ? '2px solid #E8640C' : '1px solid #EDE8E0', backgroundColor: isPickedUp ? '#FFF5EE' : 'transparent' }}>
          <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>👤 Dropoff</div>
          <div style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{order.customerName || order.deliveryAddress?.street || 'Customer'}</div>
        </div>
      </div>

      {/* Items */}
      {order.items?.length > 0 && (
        <div style={{ fontSize: '0.75rem', color: '#92400E', fontWeight: 600, backgroundColor: '#FFF7ED', padding: '6px 10px', borderRadius: 8, marginBottom: 12 }}>
          📋 {order.items.map(i => `${i.quantity}× ${i.name}`).join(' • ')}
        </div>
      )}

      {/* Distance + Navigate */}
      <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
        <div style={{ flex: 1, padding: '8px 12px', borderRadius: 10, border: '1px solid #EDE8E0', display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: '1rem' }}>{isPickedUp ? '👤' : '🏪'}</span>
          <div>
            <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>{isPickedUp ? 'Dropoff' : 'Pickup'}</div>
            <span style={{ fontWeight: 800, fontSize: '0.9rem' }}>{dist ? `${dist} km` : '—'}</span>
            {eta && <span style={{ fontSize: '0.7rem', color: '#E8640C', fontWeight: 600, marginLeft: 6 }}>~{eta} min</span>}
          </div>
        </div>
        {navUrl && (
          <a href={navUrl} target="_blank" rel="noopener noreferrer" style={{ display: 'flex', alignItems: 'center', gap: 6, backgroundColor: '#1A1208', color: 'white', padding: '10px 16px', borderRadius: 10, fontWeight: 700, fontSize: '0.7rem', textTransform: 'uppercase', textDecoration: 'none', whiteSpace: 'nowrap' }}>
            🧭 Navigate
          </a>
        )}
      </div>

      {/* ACTION BUTTONS */}
      {!isPickedUp ? (
        <button onClick={() => handleAction('picked-up')} style={btn('#1A1208')}>✅ Confirm Pickup</button>
      ) : (
        <>
          {/* OTP */}
          <div style={{ marginBottom: 10 }}>
            <label style={{ display: 'block', fontSize: '0.65rem', fontWeight: 700, color: '#5C5249', textTransform: 'uppercase', marginBottom: 4 }}>Delivery OTP</label>
            <input type="text" inputMode="numeric" pattern="[0-9]*" placeholder="4-digit OTP" value={otpInput}
              onChange={e => { setOtpInput(e.target.value.replace(/[^0-9]/g, '')); setOtpError(''); }} maxLength={4}
              disabled={otpAttempts >= 5 || verifying}
              style={{ width: '100%', padding: 12, borderRadius: 10, border: otpError ? '2px solid #EF4444' : '1.5px solid #EDE8E0', fontSize: '1.3rem', fontWeight: 800, textAlign: 'center', letterSpacing: '0.6em', outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit' }} />
            {otpError && <div style={{ color: '#D62828', fontSize: '0.7rem', fontWeight: 600, marginTop: 4, textAlign: 'center', padding: 6, backgroundColor: '#FEF2F2', borderRadius: 6 }}>⚠️ {otpError}</div>}
          </div>
          <button onClick={() => handleAction('delivered')} disabled={verifying || otpAttempts >= 5 || !otpInput.trim()}
            style={{ ...btn(verifying || otpAttempts >= 5 || !otpInput.trim() ? '#9CA3AF' : '#2D6A4F'), cursor: verifying ? 'wait' : 'pointer', marginBottom: 8 }}>
            {verifying ? '⏳ Verifying...' : '🔐 Verify & Complete'}
          </button>
        </>
      )}

      {/* CANCEL BUTTON — DOUBLE CONFIRMATION */}
      {cancelStep === 0 && (
        <button onClick={() => setCancelStep(1)} style={{ ...btn('transparent', '#DC2626'), border: '2px solid #DC2626', marginTop: 4 }}>
          ⚠️ Cancel Order
        </button>
      )}

      {/* STEP 1: Choose reason */}
      {cancelStep === 1 && (
        <div style={{ marginTop: 12, padding: 16, borderRadius: 12, border: '2px solid #FCA5A5', backgroundColor: '#FEF2F2' }}>
          <h4 style={{ margin: '0 0 8px', fontSize: '0.9rem', fontWeight: 800, color: '#DC2626' }}>Step 1: Select Reason</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginBottom: 10 }}>
            {cancelReasons.map(r => (
              <button key={r} onClick={() => setCancelReason(r)} style={{ padding: '10px 12px', borderRadius: 8, textAlign: 'left', border: cancelReason === r ? '2px solid #DC2626' : '1px solid #E5E7EB', backgroundColor: cancelReason === r ? '#FEE2E2' : 'white', color: '#1A1208', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit', fontSize: '0.8rem' }}>{r}</button>
            ))}
          </div>
          <textarea placeholder="Notes (optional)..." value={cancelNotes} onChange={e => setCancelNotes(e.target.value)}
            style={{ width: '100%', padding: 10, borderRadius: 8, border: '1px solid #E5E7EB', fontFamily: 'inherit', resize: 'none', height: 50, outline: 'none', boxSizing: 'border-box', fontSize: '0.8rem' }} />
          <div style={{ display: 'flex', gap: 8, marginTop: 10 }}>
            <button onClick={() => { setCancelStep(0); setCancelReason(''); }} style={{ ...btn('#F3F4F6', '#1A1208'), flex: 1 }}>Back</button>
            <button onClick={() => { if (cancelReason) setCancelStep(2); }} disabled={!cancelReason}
              style={{ ...btn(cancelReason ? '#DC2626' : '#9CA3AF'), flex: 1 }}>Next →</button>
          </div>
        </div>
      )}

      {/* STEP 2: Final confirm */}
      {cancelStep === 2 && (
        <div style={{ marginTop: 12, padding: 16, borderRadius: 12, border: '2px solid #DC2626', backgroundColor: '#FEF2F2' }}>
          <h4 style={{ margin: '0 0 4px', fontSize: '0.9rem', fontWeight: 800, color: '#DC2626' }}>⚠️ Final Confirmation</h4>
          <p style={{ fontSize: '0.8rem', color: '#7F1D1D', margin: '0 0 8px' }}>
            This will <strong>immediately cancel</strong> the order and notify the restaurant & customer.
          </p>
          <div style={{ backgroundColor: 'white', padding: 10, borderRadius: 8, marginBottom: 10, fontSize: '0.8rem' }}>
            <strong>Reason:</strong> {cancelReason}<br />
            {cancelNotes && <><strong>Notes:</strong> {cancelNotes}</>}
          </div>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={() => setCancelStep(1)} style={{ ...btn('#F3F4F6', '#1A1208'), flex: 1 }}>← Back</button>
            <button onClick={handleDirectCancel} disabled={cancelling}
              style={{ ...btn(cancelling ? '#9CA3AF' : '#DC2626'), flex: 1 }}>
              {cancelling ? '⏳ Cancelling...' : '🚫 Confirm Cancel'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

/* ═══════ MAIN PAGE ═══════ */
const AgentActiveDeliveryPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [agentLocation, setAgentLocation] = useState(null);
  const [agentData, setAgentData] = useState(null);
  const navigate = useNavigate();
  const watchIdRef = useRef(null);
  const lastWriteRef = useRef(0);

  // Fetch ALL active orders for this agent (multi-order support)
  useEffect(() => {
    const uid = auth.currentUser?.uid;
    if (!uid) { setLoading(false); return; }

    const fetchAgent = async () => {
      const d = await getDoc(doc(db, 'users', uid));
      if (d.exists()) setAgentData(d.data());
    };
    fetchAgent();

    const q = query(
      collection(db, 'orders'),
      where('deliveryAgentId', '==', uid),
      where('status', 'in', ['picked-up', 'ready', 'confirmed', 'preparing', 'out-for-delivery', 'pending-restaurant-decision', 'pending_settlement'])
    );

    const unsub = onSnapshot(q, snap => {
      const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      // Sort: picked-up first, then by distance
      list.sort((a, b) => {
        const aActive = ['picked-up', 'out-for-delivery'].includes(a.status) ? 0 : 1;
        const bActive = ['picked-up', 'out-for-delivery'].includes(b.status) ? 0 : 1;
        return aActive - bActive;
      });
      setOrders(list);
      setLoading(false);
    }, err => { console.error(err); setLoading(false); });

    return () => unsub();
  }, []);

  // Geolocation tracking
  useEffect(() => {
    if (orders.length === 0 || !navigator.geolocation) return;
    const cb = pos => {
      const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
      setAgentLocation(loc);
      // Throttle writes to first active order
      const now = Date.now();
      if (now - lastWriteRef.current < 10000 || !orders[0]) return;
      lastWriteRef.current = now;
      updateDoc(doc(db, 'orders', orders[0].id), {
        deliveryTracking: { agentLat: loc.lat, agentLng: loc.lng, lastUpdated: new Date().toISOString() }
      }).catch(() => {});
    };
    watchIdRef.current = navigator.geolocation.watchPosition(cb, () => {}, { enableHighAccuracy: true, maximumAge: 10000, timeout: 5000 });
    navigator.geolocation.getCurrentPosition(cb, () => {});
    return () => { if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current); };
  }, [orders.length]);

  if (loading) return (
    <div style={{ height: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', flexDirection: 'column', gap: 12 }}>
      <div style={{ width: 32, height: 32, border: '3px solid #E8640C', borderTopColor: 'transparent', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
      <span style={{ fontWeight: 700, color: '#9C9189', fontSize: '0.9rem' }}>Loading Deliveries...</span>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (orders.length === 0) return (
    <div style={{ minHeight: '60vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-secondary, #F8F5F0)', padding: 24, textAlign: 'center', borderRadius: 20 }}>
      <div style={{ fontSize: '4rem', marginBottom: 20 }}>🚴‍♂️</div>
      <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: 12 }}>No Active Deliveries</h2>
      <p style={{ color: '#9C9189', maxWidth: 300, lineHeight: 1.6, marginBottom: 24 }}>
        You don't have any orders in progress. Head to Pickups to find your next mission!
      </p>
      <button onClick={() => navigate('/agent/pickups')} style={{ padding: '12px 24px', backgroundColor: '#E8640C', color: 'white', border: 'none', borderRadius: 12, fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(232,100,12,0.2)' }}>
        View Available Pickups
      </button>
    </div>
  );

  const activeCount = orders.filter(o => !o.status.includes('pending')).length;

  return (
    <div style={{ width: '100%', maxWidth: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
        <div>
          <h1 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>
            Active Deliveries <span style={{ color: '#E8640C' }}>({activeCount})</span>
          </h1>
          <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#9C9189' }}>Manage all your current orders below</p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, color: '#9C9189', fontSize: '0.7rem', fontWeight: 600 }}>
          <div style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: '#2D6A4F', animation: 'pulse 1.5s infinite' }} />
          Live
        </div>
      </div>

      {/* Order Cards */}
      {orders.map(order => (
        <OrderCard key={order.id} order={order} agentLocation={agentLocation} agentData={agentData} />
      ))}

      <style>{`@keyframes pulse { 0%,100% { opacity:1; } 50% { opacity:0.4; } }`}</style>
    </div>
  );
};

export default AgentActiveDeliveryPage;
