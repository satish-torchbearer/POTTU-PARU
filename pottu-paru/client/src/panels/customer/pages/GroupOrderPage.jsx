import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import useAuth from '../../../hooks/useAuth';
import { useCart } from '../../../context/CartContext';
import { doc, getDoc, updateDoc, setDoc, onSnapshot, collection } from 'firebase/firestore';
import { db } from '../../../firebase/config';

const GroupOrderPage = () => {
  const { token } = useParams();
  const { user } = useAuth();
  const { cart: localCart, getSubtotal } = useCart();
  const navigate = useNavigate();

  const [cart, setCart] = useState(null);
  const [participants, setParticipants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentMode, setPaymentMode] = useState('host-pays');
  const [isLocked, setIsLocked] = useState(false);
  const [isPaid, setIsPaid] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);

  useEffect(() => {
    const cartRef = doc(db, 'groupCarts', token);
    const unsubscribeCart = onSnapshot(cartRef, (docSnap) => {
      if (docSnap.exists()) {
        const updatedCart = { _id: docSnap.id, ...docSnap.data() };
        setCart(updatedCart);
        setIsLocked(updatedCart.status === 'locked' || updatedCart.status === 'checkout' || updatedCart.status === 'ordered');
        setPaymentMode(updatedCart.paymentMode || 'host-pays');
        setLoading(false);
      } else {
        setError('Group cart not found');
        setLoading(false);
      }
    }, () => {
      setError('Failed to sync group cart');
      setLoading(false);
    });

    const participantsRef = collection(db, 'groupCarts', token, 'participants');
    const unsubscribeParticipants = onSnapshot(participantsRef, (snapshot) => {
      const parts = [];
      snapshot.forEach(doc => {
        parts.push({ id: doc.id, ...doc.data() });
      });
      setParticipants(parts);
    });

    return () => {
      unsubscribeCart();
      unsubscribeParticipants();
    };
  }, [token]);

  const isHost = user && cart && cart.createdBy === user.uid;

  const handleLockCart = async () => {
    if (!isHost) return;
    try {
      await updateDoc(doc(db, 'groupCarts', token), { status: 'locked' });
    } catch (err) { console.error(err); }
  };

  const handlePaymentModeChange = async (mode) => {
    if (!isHost) return;
    try {
      await updateDoc(doc(db, 'groupCarts', token), { paymentMode: mode });
    } catch (err) { console.error(err); }
  };

  const handleCheckout = async () => {
    setIsPaid(true);
    if (isHost) {
      await updateDoc(doc(db, 'groupCarts', token), { status: 'ordered' });
    }
  };

  const handleSyncMyCart = async () => {
    if (localCart.restaurantId !== cart.restaurantId || localCart.items.length === 0) {
      alert('Your local cart is empty or from a different restaurant.');
      return;
    }
    try {
      const payloadItems = localCart.items.map(i => ({
        menuItemId: i.menuItemId, name: i.name, price: i.price, quantity: i.quantity
      }));
      const subtotal = getSubtotal();
      
      const userName = user.name || user.displayName || 'User';
      
      const participantRef = doc(db, 'groupCarts', token, 'participants', user.uid);
      await setDoc(participantRef, {
        userId: { uid: user.uid, name: userName },
        items: payloadItems,
        subtotal
      });
    } catch (err) {
      alert('Failed to sync items');
      console.error(err);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(`${window.location.origin}/group-order/${token}`);
    setLinkCopied(true);
    setTimeout(() => setLinkCopied(false), 2000);
  };

  /* ── Shared Styles ── */
  const card = {
    backgroundColor: '#FFFFFF',
    borderRadius: '20px',
    border: '1px solid #EDE8E0',
    boxShadow: '0 4px 16px rgba(26,18,8,0.06)',
    overflow: 'hidden',
  };

  if (loading) return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '60px 20px', textAlign: 'center' }}>
      <div style={{ fontSize: '2.5rem', marginBottom: 16, animation: 'pulse 1.5s ease-in-out infinite' }}>🍕</div>
      <p style={{ color: '#5C5249', fontWeight: 600 }}>Loading Group Cart...</p>
    </div>
  );
  if (error) return (
    <div style={{ maxWidth: 500, margin: '80px auto', textAlign: 'center', padding: '0 20px' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>⚠️</div>
      <h2 style={{ color: '#1A1208', fontWeight: 800, marginBottom: 8 }}>Group Cart Error</h2>
      <p style={{ color: '#5C5249' }}>{error}</p>
    </div>
  );
  if (!cart) return (
    <div style={{ maxWidth: 500, margin: '80px auto', textAlign: 'center' }}>
      <div style={{ fontSize: '3rem', marginBottom: 16 }}>🔍</div>
      <p style={{ color: '#9C9189', fontWeight: 600 }}>Cart not found</p>
    </div>
  );

  const totalAmount = participants.reduce((acc, p) => acc + (p.subtotal || 0), 0);
  const hostName = participants.find(p => (p.userId?.uid || p.userId) === cart.createdBy)?.userId?.name || 'Anonymous';

  /* ── Order Transmitted State ── */
  if (isPaid) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '80px 20px 160px', textAlign: 'center' }}>
        <div style={{ ...card, padding: '64px 32px' }}>
          <div style={{ fontSize: '4.5rem', marginBottom: 24 }}>🚀</div>
          <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#1A1208', marginBottom: 12 }}>Order Transmitted!</h2>
          <p style={{ color: '#5C5249', fontSize: '1.05rem', lineHeight: 1.6, marginBottom: 32, maxWidth: 400, margin: '0 auto 32px' }}>
            Your group order has been placed. Sit back while the restaurant prepares your feast.
          </p>
          <button onClick={() => navigate('/orders')} style={{
            padding: '14px 40px', backgroundColor: '#E8640C', color: '#fff', border: 'none',
            borderRadius: '14px', fontWeight: 700, fontSize: '1rem', cursor: 'pointer',
            boxShadow: '0 6px 20px rgba(232,100,12,0.3)',
          }}>Track My Order</button>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1100, margin: '0 auto', padding: '32px 20px 160px', boxSizing: 'border-box' }}>

      {/* ═══ HEADER BANNER ═══ */}
      <div style={{
        background: 'linear-gradient(135deg, #1A1208 0%, #2D1E0B 50%, #1A1208 100%)',
        borderRadius: '24px', padding: '32px 36px', color: '#fff', marginBottom: '32px',
        border: '1px solid rgba(232,100,12,0.2)', position: 'relative', overflow: 'hidden',
      }}>
        <div style={{
          position: 'absolute', top: '-40%', right: '-10%', width: '300px', height: '300px',
          background: 'radial-gradient(circle, rgba(232,100,12,0.12) 0%, transparent 70%)',
          pointerEvents: 'none',
        }} />
        <div style={{ position: 'relative', zIndex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '16px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '8px' }}>
              <div style={{
                width: 52, height: 52, borderRadius: '16px', backgroundColor: 'rgba(232,100,12,0.15)',
                border: '1px solid rgba(232,100,12,0.3)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem',
              }}>🍕</div>
              <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2.25rem)', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>Group Order</h1>
            </div>
            <p style={{ color: 'rgba(255,255,255,0.5)', fontSize: '0.9rem', fontWeight: 600, margin: 0 }}>
              Host: <span style={{ color: '#E8640C', fontWeight: 700 }}>{hostName}</span>
            </p>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '8px' }}>
            {isLocked ? (
              <div style={{ backgroundColor: 'rgba(245,166,35,0.15)', border: '1px solid rgba(245,166,35,0.3)', padding: '8px 18px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700, color: '#F5A623', display: 'flex', alignItems: 'center', gap: '6px' }}>
                🔒 Locked & Ready
              </div>
            ) : (
              <div style={{ backgroundColor: 'rgba(16,185,129,0.15)', border: '1px solid rgba(16,185,129,0.3)', padding: '8px 18px', borderRadius: '12px', fontSize: '0.8rem', fontWeight: 700, color: '#10B981', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ animation: 'pulse 1.5s infinite' }}>●</span> Accepting Items
              </div>
            )}
            <span style={{ fontSize: '0.65rem', color: 'rgba(255,255,255,0.3)', fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>REF: {token.slice(-6)}</span>
          </div>
        </div>
      </div>

      {/* ═══ MAIN 2-COLUMN GRID ═══ */}
      <div className="go-grid-layout" style={{
        display: 'grid',
        gridTemplateColumns: 'minmax(0, 2fr) minmax(300px, 1fr)',
        gap: '28px',
        alignItems: 'start',
      }}>

        {/* ══ LEFT COLUMN ══ */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', minWidth: 0 }}>

          {/* ── Invite / Share Link Card ── */}
          <div style={{ ...card, padding: '28px 32px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px', margin: '0 0 4px' }}>Invite Participants</h3>
                <p style={{ fontSize: '0.75rem', color: '#9C9189', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', margin: 0 }}>Share link to start group ordering</p>
              </div>
              <div style={{ width: 44, height: 44, backgroundColor: '#FFF0E6', borderRadius: '14px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', flexShrink: 0 }}>🔗</div>
            </div>

            <div style={{ backgroundColor: '#FAFAF8', padding: '14px 18px', borderRadius: '12px', border: '1px solid #EDE8E0', marginBottom: '16px' }}>
              <div style={{ fontSize: '0.6rem', fontWeight: 700, color: '#E8640C', textTransform: 'uppercase', letterSpacing: '0.12em', marginBottom: '4px' }}>RESTAURANT</div>
              <div style={{ fontSize: '1rem', fontWeight: 800, color: '#1A1208' }}>{cart.restaurantName || 'Pottu Paru Partner Restaurant'}</div>
            </div>

            <div style={{ display: 'flex', gap: '12px', alignItems: 'stretch' }}>
              <div style={{
                flex: 1, backgroundColor: '#F8F5F0', border: '1px solid #EDE8E0', borderRadius: '12px',
                padding: '12px 16px', fontFamily: 'monospace', fontSize: '0.8rem', color: '#5C5249',
                display: 'flex', alignItems: 'center', overflow: 'hidden', minWidth: 0,
              }}>
                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {window.location.origin}/group-order/{token}
                </span>
              </div>
              <button onClick={handleCopyLink} style={{
                padding: '12px 24px', backgroundColor: linkCopied ? '#059669' : '#E8640C', color: '#fff',
                border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '0.85rem',
                cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
                boxShadow: linkCopied ? '0 4px 12px rgba(5,150,105,0.25)' : '0 4px 12px rgba(232,100,12,0.25)',
                transition: 'all 0.2s',
              }}>
                {linkCopied ? '✓ Copied!' : 'Copy Link'}
              </button>
            </div>
          </div>

          {/* ── Participants Card ── */}
          <div style={card}>
            <div style={{
              padding: '24px 32px', borderBottom: '1px solid #EDE8E0', backgroundColor: '#FAFAF8',
              display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px',
            }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', margin: '0 0 4px' }}>Participants</h2>
                <p style={{ fontSize: '0.8rem', color: '#9C9189', fontWeight: 500, margin: 0 }}>Currently {participants.length} people joined</p>
              </div>
              {!isLocked && (
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button onClick={handleSyncMyCart} style={{
                    padding: '10px 20px', backgroundColor: '#E8640C', color: '#fff', border: 'none',
                    borderRadius: '12px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer',
                    display: 'flex', alignItems: 'center', gap: '6px',
                    boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
                  }}>
                    🔄 Sync My Cart
                  </button>
                  <button onClick={() => navigate(`/restaurants/${cart.restaurantId}`)} style={{
                    padding: '10px 20px', backgroundColor: '#fff', color: '#1A1208', 
                    border: '1.5px solid #EDE8E0', borderRadius: '12px', fontWeight: 700,
                    fontSize: '0.8rem', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '6px',
                  }}>
                    ➕ Add Items
                  </button>
                </div>
              )}
            </div>

            {/* Participant rows */}
            {participants.map((p, idx) => {
              const pUid = p.userId?.uid || p.userId;
              const pName = p.userId?.name || 'User';
              const isHostUser = cart.createdBy === pUid;
              const isMe = user?.uid === pUid;
              return (
                <div key={pUid} style={{
                  padding: '24px 32px',
                  borderBottom: idx < participants.length - 1 ? '1px solid #F0EDE8' : 'none',
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
                      <div style={{
                        width: 48, height: 48, borderRadius: '14px', 
                        background: 'linear-gradient(135deg, #E8640C, #F5A623)',
                        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: '1.1rem', fontWeight: 800, flexShrink: 0,
                      }}>
                        {pName.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <span style={{ fontWeight: 700, fontSize: '1rem', color: '#1A1208' }}>{pName}</span>
                          {isHostUser && <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#92400E', backgroundColor: '#FEF3C7', padding: '2px 8px', borderRadius: '6px', textTransform: 'uppercase' }}>HOST</span>}
                          {isMe && <span style={{ fontSize: '0.6rem', fontWeight: 800, color: '#065F46', backgroundColor: '#ECFDF5', padding: '2px 8px', borderRadius: '6px', textTransform: 'uppercase' }}>YOU</span>}
                        </div>
                        <p style={{ fontSize: '0.7rem', color: '#9C9189', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', margin: '2px 0 0' }}>{p.items?.length || 0} ITEMS IN TRAY</p>
                      </div>
                    </div>
                    <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208' }}>₹{p.subtotal || 0}</div>
                  </div>

                  {p.items && p.items.length > 0 ? (
                    <div style={{ backgroundColor: '#FAFAF8', borderRadius: '14px', padding: '16px 20px', border: '1px solid #EDE8E0', marginLeft: '62px' }}>
                      {p.items.map(item => (
                        <div key={item.menuItemId} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '6px 0', fontSize: '0.85rem' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                            <span style={{ backgroundColor: '#fff', border: '1px solid #EDE8E0', padding: '2px 8px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700, color: '#5C5249' }}>{item.quantity}×</span>
                            <span style={{ color: '#5C5249', fontWeight: 600 }}>{item.name}</span>
                          </div>
                          <span style={{ fontWeight: 700, color: '#1A1208' }}>₹{item.price * item.quantity}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <div style={{ marginLeft: '62px', backgroundColor: '#FEF3C7', color: '#92400E', padding: '10px 16px', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600, display: 'inline-block' }}>
                      No items added yet.
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* ══ RIGHT COLUMN (Sticky Payment) ══ */}
        <div style={{ position: 'sticky', top: '100px', display: 'flex', flexDirection: 'column', gap: '20px' }}>

          {/* Payment Summary */}
          <div style={{ ...card, padding: '28px 28px 32px' }}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: '24px', margin: '0 0 24px' }}>Payment Summary</h2>

            <div style={{ marginBottom: '24px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px', fontSize: '0.9rem' }}>
                <span style={{ color: '#5C5249', fontWeight: 500 }}>Subtotal ({participants.length} Users)</span>
                <span style={{ color: '#1A1208', fontWeight: 700 }}>₹{totalAmount}</span>
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '16px', fontSize: '0.9rem' }}>
                <span style={{ color: '#5C5249', fontWeight: 500 }}>Service Fee</span>
                <span style={{ color: '#059669', fontWeight: 700 }}>₹0</span>
              </div>
              <div style={{ height: '1px', backgroundColor: '#EDE8E0', margin: '0 0 16px' }} />
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208' }}>Grand Total</span>
                <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#E8640C' }}>₹{totalAmount}</span>
              </div>
            </div>

            {isHost && !isLocked && (
              <button onClick={handleLockCart} style={{
                width: '100%', padding: '14px', backgroundColor: '#1A1208', color: '#fff',
                border: 'none', borderRadius: '14px', fontWeight: 700, fontSize: '0.95rem',
                cursor: 'pointer', boxShadow: '0 6px 20px rgba(26,18,8,0.2)', marginBottom: '8px',
              }}>
                Lock Cart & Proceed
              </button>
            )}

            {(isLocked || (!isHost && isLocked)) && (
              <div style={{ borderTop: '1px solid #EDE8E0', paddingTop: '20px', marginTop: '8px' }}>
                <div style={{ fontSize: '0.65rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: '14px' }}>Settlement Method</div>

                {isHost ? (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '10px', marginBottom: '20px' }}>
                    {[
                      { key: 'host-pays', label: 'Host Pays All', desc: `You will clear the full ₹${totalAmount}` },
                      { key: 'split-payment', label: 'Individual Split', desc: 'Each pays their own share' },
                    ].map(opt => (
                      <label key={opt.key} onClick={() => handlePaymentModeChange(opt.key)} style={{
                        display: 'block', padding: '14px 16px', borderRadius: '14px', cursor: 'pointer',
                        border: paymentMode === opt.key ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                        backgroundColor: paymentMode === opt.key ? '#FFF7ED' : '#fff',
                      }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '4px' }}>
                          <span style={{ fontWeight: 700, color: '#1A1208' }}>{opt.label}</span>
                          <div style={{
                            width: 20, height: 20, borderRadius: '50%',
                            border: paymentMode === opt.key ? '6px solid #E8640C' : '2px solid #D1D5DB',
                            boxSizing: 'border-box',
                          }} />
                        </div>
                        <div style={{ fontSize: '0.75rem', color: '#9C9189', fontWeight: 500 }}>{opt.desc}</div>
                      </label>
                    ))}
                  </div>
                ) : (
                  <div style={{ backgroundColor: '#FFF7ED', padding: '16px', borderRadius: '14px', border: '1px solid #FED7AA', marginBottom: '20px' }}>
                    <div style={{ fontWeight: 700, color: '#1A1208', marginBottom: '4px' }}>
                      {paymentMode === 'host-pays' ? '🎁 Covered by Host' : '💳 Your Share Only'}
                    </div>
                    <p style={{ fontSize: '0.8rem', color: '#5C5249', lineHeight: 1.5, margin: 0 }}>
                      {paymentMode === 'host-pays'
                        ? 'Great news! The host is paying for this entire group order.'
                        : `Please proceed to pay your subtotal of ₹${participants.find(p => (p.userId?.uid || p.userId) === user?.uid)?.subtotal || 0}`}
                    </p>
                  </div>
                )}

                {(isHost || (paymentMode === 'split-payment' && !isHost)) && (
                  <button onClick={handleCheckout} style={{
                    width: '100%', padding: '14px', backgroundColor: '#E8640C', color: '#fff',
                    border: 'none', borderRadius: '14px', fontWeight: 700, fontSize: '0.95rem',
                    cursor: 'pointer', boxShadow: '0 6px 20px rgba(232,100,12,0.3)',
                    display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px',
                  }}>
                    ⚡ {paymentMode === 'host-pays' && !isHost ? 'Order Ready' : 'Checkout Order'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Group Rules */}
          <div style={{ ...card, padding: '24px 28px' }}>
            <h4 style={{ fontWeight: 800, color: '#1A1208', margin: '0 0 14px', display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.95rem' }}>
              <span style={{ color: '#E8640C' }}>🛡️</span> Group Order Rules
            </h4>
            <ul style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
              {[
                'Items are synced in real-time.',
                'Only the Host can lock the cart.',
                'Once locked, no more items can be added.',
                'Payment method depends on host selection.',
              ].map((rule, i) => (
                <li key={i} style={{ fontSize: '0.8rem', color: '#5C5249', fontWeight: 500, lineHeight: 1.5 }}>{rule}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      {/* Responsive: convert to single column on mobile */}
      <style>{`
        @media (max-width: 768px) {
          .go-grid-layout {
            grid-template-columns: 1fr !important;
          }
          .go-grid-layout > div:last-child {
            position: static !important;
          }
        }
      `}</style>
    </div>
  );
};

export default GroupOrderPage;
