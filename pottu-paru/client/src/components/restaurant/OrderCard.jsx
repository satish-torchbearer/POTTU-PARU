import React, { useState } from 'react';
import CancelOrderModal from './CancelOrderModal';

const OrderCard = ({ order, onStatusUpdate }) => {
  const [showCancelModal, setShowCancelModal] = useState(false);

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return { bg: '#FEE2E2', text: '#991B1B' }; // Red
      case 'confirmed': return { bg: '#DBEAFE', text: '#1E40AF' }; // Blue
      case 'preparing': return { bg: '#FEF3C7', text: '#92400E' }; // Yellow
      case 'ready': return { bg: '#FFEDD5', text: '#9A3412' }; // Orange
      case 'picked-up': return { bg: '#F3E8FF', text: '#6B21A8' }; // Purple
      case 'delivered': return { bg: '#D1FAE5', text: '#065F46' }; // Green
      case 'cancelled': return { bg: '#F3F4F6', text: '#374151' }; // Gray
      case 'pending-restaurant-decision': return { bg: '#FEF3C7', text: '#D97706' }; // Warning
      default: return { bg: '#F3F4F6', text: '#374151' };
    }
  };

  const statusColors = getStatusColor(order.status);
  const orderDate = order.createdAt?.toDate ? order.createdAt.toDate() : new Date(order.createdAt);
  const elapsedMins = Math.floor((new Date() - orderDate) / 60000);
  const orderTime = orderDate.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  const handleAction = (status) => {
    if (status === 'cancelled') {
      setShowCancelModal(true);
      return;
    }
    onStatusUpdate(order._id || order.id, status);
  };

  const handleConfirmCancel = (orderId, finalReason) => {
    onStatusUpdate(orderId, 'cancelled', {
      cancelReason: finalReason,
      cancelledBy: 'restaurant',
      cancelledAt: new Date().toISOString()
    });
    setShowCancelModal(false);
  };

  // Calculate actual item total without any platform/hidden fees
  const trueTotal = (order.items || []).reduce((sum, item) => sum + (item.price * item.quantity), 0);
  
  const statusBorderColors = {
    pending: '#F5A623',
    confirmed: '#3B82F6',
    preparing: '#E8640C',
    ready: '#2D6A4F',
    'picked-up': '#6B21A8',
    delivered: '#2D6A4F',
    'pending-restaurant-decision': '#D97706'
  };

  return (
    <div style={{ 
      backgroundColor: 'var(--bg-secondary)', 
      borderRadius: '0 12px 12px 0', 
      borderLeft: `4px solid ${statusBorderColors[order.status] || '#E5E7EB'}`, 
      padding: '20px', 
      display: 'flex', 
      flexDirection: 'column', 
      gap: '20px', 
      boxShadow: 'var(--shadow-main)', 
      position: 'relative' 
    }}>
      
      {/* Top Header - Basic Info */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', borderBottom: '1px solid var(--border-color)', paddingBottom: '16px', flexWrap: 'wrap', gap: '12px' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '4px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)' }}>#{String(order._id || order.id).substring(Math.max(0, String(order._id || order.id).length - 6)).toUpperCase()}</span>
            <span style={{ 
              padding: '4px 10px', 
              borderRadius: '6px', 
              fontSize: '0.65rem', 
              fontWeight: 700, 
              textTransform: 'uppercase', 
              backgroundColor: statusColors.bg, 
              color: statusColors.text,
              letterSpacing: '0.05em'
            }}>
              {order.status}
            </span>
            {order.deliveryType === 'schedule' && (
              <span style={{
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '0.65rem',
                fontWeight: 800,
                textTransform: 'uppercase',
                backgroundColor: 'var(--bg-primary)',
                color: '#D97706',
                border: '1px solid var(--border-color)',
                display: 'flex',
                alignItems: 'center',
                gap: '4px'
              }}>
                📅 Scheduled: {order.scheduleDate} at {order.scheduleTime}
              </span>
            )}
          </div>
          <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', fontWeight: 500 }}>
            {orderTime} • {elapsedMins >= 0 ? `${elapsedMins} mins ago` : 'Just now'}
          </div>
        </div>
        <div style={{ textAlign: 'right', minWidth: '120px', flex: '0 0 auto' }}>
          <div style={{ fontSize: '1.25rem', fontWeight: 800, color: 'var(--text-primary)', lineHeight: 1 }}>₹{order.totalAmount}</div>
          <div style={{ display: 'flex', gap: '6px', justifyContent: 'flex-end', marginTop: '6px', flexWrap: 'wrap' }}>
            <span style={{ 
              fontSize: '0.65rem', 
              fontWeight: 800, 
              backgroundColor: order.paymentMethod === 'COD' ? '#FEF2F2' : '#E8F5EE', 
              padding: '3px 8px', 
              borderRadius: '4px', 
              color: order.paymentMethod === 'COD' ? '#B91C1C' : '#065F46', 
              textTransform: 'uppercase' 
            }}>
              {order.paymentMethod || 'COD'}
            </span>
            {order.paymentMethod === 'UPI' && order.paymentStatus && (
              <span style={{
                fontSize: '0.6rem', fontWeight: 800, padding: '3px 8px', borderRadius: '4px', textTransform: 'uppercase',
                backgroundColor: order.paymentStatus === 'verified' ? '#D1FAE5'
                  : (order.paymentStatus === 'rejected' || order.paymentStatus === 'failed') ? '#FEE2E2'
                  : order.paymentStatus === 'verifying' ? '#FEF3C7'
                  : order.paymentStatus === 'recheck_requested' ? '#FFF7ED'
                  : '#EFF6FF',
                color: order.paymentStatus === 'verified' ? '#065F46'
                  : (order.paymentStatus === 'rejected' || order.paymentStatus === 'failed') ? '#991B1B'
                  : order.paymentStatus === 'verifying' ? '#92400E'
                  : order.paymentStatus === 'recheck_requested' ? '#9A3412'
                  : '#1E40AF',
              }}>
                {order.paymentStatus === 'verified' ? '✅ Received'
                  : (order.paymentStatus === 'rejected' || order.paymentStatus === 'failed') ? '❌ Not Received'
                  : order.paymentStatus === 'verifying' ? '🟡 Verifying'
                  : order.paymentStatus === 'recheck_requested' ? '🔄 Recheck'
                  : order.paymentStatus === 'verification_pending' ? '⏳ Verify'
                  : '🔵 Awaiting'}
              </span>
            )}
          </div>
          
          <div style={{ marginTop: '12px', borderTop: '1px dashed var(--border-color)', paddingTop: '8px' }}>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
              <span>Item Total:</span>
              <span style={{ fontWeight: 600 }}>₹{order.originalSubtotal || order.subtotal}</span>
            </div>
            
            {(order.promoDiscount > 0) && (
              <div style={{ fontSize: '0.7rem', color: '#E8640C', display: 'flex', justifyContent: 'space-between', marginBottom: '2px' }}>
                <span>Promo ({order.promoCode}):</span>
                <span style={{ fontWeight: 700 }}>-₹{order.promoDiscount}</span>
              </div>
            )}
            
            <div style={{ 
              fontSize: '0.75rem', 
              color: '#065F46', 
              display: 'flex', 
              justifyContent: 'space-between', 
              marginTop: '4px', 
              backgroundColor: 'rgba(6, 95, 70, 0.05)', 
              padding: '4px', 
              borderRadius: '4px' 
            }}>
              <span style={{ fontWeight: 700 }}>Settlement:</span>
              <span style={{ fontWeight: 800 }}>₹{order.restaurantSettlementAmount || order.totalAmount}</span>
            </div>
          </div>
        </div>
      </div>

      {/* Main Info */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ flex: 1 }}>
            <div style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '2px' }}>{order.customerName || 'Guest'}</div>
            <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
              {typeof order.deliveryAddress === 'string' 
                ? order.deliveryAddress 
                : (order.deliveryAddress?.street || 'Pick-up Order')}
            </div>
          </div>
          <div style={{ flex: 1, textAlign: 'right' }}>
            <div style={{ fontSize: '0.75rem', color: '#EA580C', fontWeight: 700 }}>
              {(order.items || []).map(i => `${i.quantity}× ${i.name}`).join(', ')}
            </div>
          </div>
        </div>

        {/* Delivery Issue Details Block */}
        {order.status === 'pending-restaurant-decision' && (
          <div style={{ 
            backgroundColor: 'rgba(217, 119, 6, 0.05)', 
            border: '1px solid rgba(217, 119, 6, 0.2)', 
            borderRadius: '12px', 
            padding: '16px',
            marginTop: '8px'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#D97706', textTransform: 'uppercase' }}>⚠️ Delivery Issue Reported</span>
              <span style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>{order.issueReportedAt ? new Date(order.issueReportedAt).toLocaleTimeString() : ''}</span>
            </div>
            
            <div style={{ display: 'grid', gridTemplateColumns: order.issueProof ? '1fr 80px' : '1fr', gap: '12px' }}>
              <div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                  {order.deliveryIssue?.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
                </div>
                <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.4 }}>
                  "{order.issueNotes || 'No notes provided by agent'}"
                </div>
                <div style={{ fontSize: '0.7rem', color: '#D97706', marginTop: '8px', fontWeight: 600 }}>
                  Agent: {order.agentName || 'Delivery Partner'}
                </div>
              </div>
              {order.issueProof && (
                <div style={{ width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <img 
                    src={order.issueProof} 
                    alt="Issue Proof" 
                    style={{ width: '100%', height: '100%', objectFit: 'cover', cursor: 'pointer' }}
                    onClick={() => window.open(order.issueProof, '_blank')}
                  />
                </div>
              )}
            </div>
            
            <div style={{ marginTop: '12px', paddingTop: '10px', borderTop: '1px dashed rgba(217, 119, 6, 0.2)', fontSize: '0.75rem', color: '#D97706' }}>
              <span style={{ fontWeight: 700 }}>Agent Suggestion:</span> {order.issueAction?.split('-').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ')}
            </div>
          </div>
        )}

        {/* ═══ PAYMENT VERIFICATION CARD — ALL STATES ═══ */}
        {order.paymentMethod === 'UPI' && (order.paymentStatus === 'verification_pending' || order.paymentStatus === 'verifying') && (
          <div style={{
            backgroundColor: order.paymentStatus === 'verifying' ? 'rgba(217, 119, 6, 0.04)' : 'rgba(232, 100, 12, 0.04)',
            border: `1.5px solid ${order.paymentStatus === 'verifying' ? 'rgba(217, 119, 6, 0.3)' : 'rgba(232, 100, 12, 0.25)'}`,
            borderRadius: '12px', padding: '16px', marginTop: '8px',
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
              <span style={{ fontSize: '0.75rem', fontWeight: 800, color: order.paymentStatus === 'verifying' ? '#D97706' : '#E8640C', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                {order.paymentStatus === 'verifying' ? '🟡 Under Verification' : '🔔 Payment Verification Required'}
              </span>
              <span style={{ fontSize: '0.6rem', fontWeight: 700, color: '#92400E', backgroundColor: '#FEF3C7', padding: '3px 8px', borderRadius: '6px' }}>ACTION NEEDED</span>
            </div>

            {/* Customer Info */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', padding: '8px 10px', backgroundColor: 'var(--bg-primary)', borderRadius: '8px', border: '1px solid var(--border-color)' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)' }}>Customer</div>
                <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-primary)' }}>{order.customerName || 'Guest'}</div>
              </div>
              {order.customerPhone && (
                <a href={`tel:${order.customerPhone}`} style={{ padding: '6px 12px', backgroundColor: '#E8F5EE', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 700, color: '#065F46', textDecoration: 'none', border: '1px solid #D1FAE5' }}>📞 Call</a>
              )}
            </div>

            {/* UTR + Screenshot */}
            <div style={{ display: 'grid', gridTemplateColumns: order.paymentScreenshot ? '1fr 80px' : '1fr', gap: '12px', marginBottom: '12px' }}>
              <div>
                <div style={{ fontSize: '0.7rem', color: 'var(--text-secondary)', marginBottom: '4px' }}>Transaction ID (UTR)</div>
                <div style={{ fontSize: '0.95rem', fontWeight: 800, color: 'var(--text-primary)', backgroundColor: 'var(--bg-primary)', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-color)', fontFamily: 'monospace', letterSpacing: '0.05em', wordBreak: 'break-all' }}>
                  {order.customerUTR || 'Not Provided'}
                </div>
                <div style={{ fontSize: '0.68rem', color: 'var(--text-secondary)', marginTop: '6px' }}>
                  💰 Amount: <span style={{ fontWeight: 700 }}>₹{order.totalAmount}</span> &nbsp;•&nbsp;
                  UPI: <span style={{ fontWeight: 700, color: '#E8640C' }}>{order.restaurantUpiId || 'N/A'}</span>
                </div>
                {order.paymentSubmittedAt && (
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
                    Submitted: {new Date(order.paymentSubmittedAt).toLocaleString()} • {Math.floor((Date.now() - new Date(order.paymentSubmittedAt).getTime()) / 60000)} min ago
                  </div>
                )}
              </div>
              {order.paymentScreenshot && (
                <div onClick={() => window.open(order.paymentScreenshot, '_blank')} style={{ width: '80px', height: '80px', borderRadius: '8px', overflow: 'hidden', border: '2px solid #E8640C', cursor: 'pointer', position: 'relative' }}>
                  <img src={order.paymentScreenshot} alt="Payment Proof" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, background: 'rgba(0,0,0,0.6)', color: '#fff', fontSize: '0.5rem', fontWeight: 700, textAlign: 'center', padding: '2px' }}>📸 PROOF</div>
                </div>
              )}
            </div>

            {/* Action Buttons */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))', gap: '8px' }}>
              <button onClick={() => onStatusUpdate(order._id || order.id, 'confirmed', { paymentStatus: 'verified', paymentVerified: true, verificationStatus: 'verified', verifiedAt: new Date().toISOString() })}
                style={{ backgroundColor: '#059669', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                ✅ Payment Received
              </button>
              <button onClick={() => onStatusUpdate(order._id || order.id, order.status, { paymentStatus: 'verifying', verificationStatus: 'verifying' })}
                style={{ backgroundColor: '#D97706', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit', opacity: order.paymentStatus === 'verifying' ? 0.5 : 1 }}
                disabled={order.paymentStatus === 'verifying'}>
                🟡 Under Verification
              </button>
              <button onClick={() => { const reason = prompt('Reason (e.g. payment not received, wrong UTR):'); if (reason) onStatusUpdate(order._id || order.id, 'pending', { paymentStatus: 'rejected', verificationStatus: 'rejected', rejectionReason: reason, rejectedAt: new Date().toISOString() }); }}
                style={{ backgroundColor: '#DC2626', color: '#fff', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800, cursor: 'pointer', fontFamily: 'inherit' }}>
                ❌ Not Received
              </button>
            </div>
          </div>
        )}

        {/* ═══ PAYMENT STATUS BADGES ═══ */}
        {order.paymentMethod === 'UPI' && order.paymentStatus === 'verified' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#ECFDF5', padding: '10px 14px', borderRadius: '10px', border: '1px solid #D1FAE5', marginTop: '8px' }}>
            <span style={{ fontSize: '1rem' }}>✅</span>
            <div style={{ flex: 1 }}>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#065F46' }}>Payment Received & Verified</div>
              <div style={{ fontSize: '0.65rem', color: '#059669' }}>UTR: {order.customerUTR} {order.verifiedAt ? `• Verified at ${new Date(order.verifiedAt).toLocaleTimeString()}` : ''}</div>
            </div>
          </div>
        )}

        {order.paymentMethod === 'UPI' && (order.paymentStatus === 'rejected' || order.paymentStatus === 'failed') && (
          <div style={{ backgroundColor: '#FEF2F2', padding: '10px 14px', borderRadius: '10px', border: '1px solid #FEE2E2', marginTop: '8px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '6px' }}>
              <span style={{ fontSize: '1rem' }}>❌</span>
              <div>
                <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#991B1B' }}>Payment Not Received</div>
                <div style={{ fontSize: '0.65rem', color: '#DC2626' }}>Reason: {order.rejectionReason || 'Payment not confirmed in bank'}</div>
              </div>
            </div>
            {order.customerPhone && (
              <a href={`tel:${order.customerPhone}`} style={{ display: 'inline-block', marginTop: '4px', padding: '5px 12px', backgroundColor: '#FEE2E2', borderRadius: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#991B1B', textDecoration: 'none', border: '1px solid #FECACA' }}>📞 Contact Customer</a>
            )}
          </div>
        )}

        {order.paymentMethod === 'UPI' && order.paymentStatus === 'recheck_requested' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', backgroundColor: '#FFF7ED', padding: '10px 14px', borderRadius: '10px', border: '1px solid #FED7AA', marginTop: '8px' }}>
            <span style={{ fontSize: '1rem' }}>🔄</span>
            <div>
              <div style={{ fontSize: '0.75rem', fontWeight: 800, color: '#92400E' }}>Recheck Requested</div>
              <div style={{ fontSize: '0.65rem', color: '#D97706' }}>Customer has been asked to re-submit payment proof</div>
            </div>
          </div>
        )}

        {/* ═══ GUARD: Block food prep until payment verified for UPI ═══ */}
        {order.paymentMethod === 'UPI' && order.paymentStatus !== 'verified' && order.status === 'confirmed' && (
          <div style={{ backgroundColor: '#FEF3C7', padding: '8px 12px', borderRadius: '8px', border: '1px solid #FDE68A', marginTop: '6px', fontSize: '0.68rem', fontWeight: 700, color: '#92400E', textAlign: 'center' }}>
            ⚠️ Do NOT start preparing food until payment is verified
          </div>
        )}
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap', borderTop: '1px solid var(--border-color)', paddingTop: '16px' }}>
        {order.status === 'pending' && (
          <>
            <button 
              onClick={() => handleAction('confirmed')} 
              style={{ backgroundColor: '#2D6A4F', color: '#FFFFFF', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: 'none', cursor: 'pointer', flex: 1 }}
            >
              Confirm Order
            </button>
            <button 
              onClick={() => handleAction('cancelled')} 
              style={{ backgroundColor: 'transparent', color: '#DC2626', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: '1px solid #DC2626', cursor: 'pointer' }}
            >
              Cancel Order
            </button>
          </>
        )}
        {(order.status === 'confirmed' || order.status === 'preparing') && (
          <>
            {order.status === 'confirmed' && (
              <button 
                onClick={() => handleAction('preparing')} 
                style={{ backgroundColor: '#E8640C', color: '#FFFFFF', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: 'none', cursor: 'pointer', flex: 1 }}
              >
                Start Preparing
              </button>
            )}
            {order.status === 'preparing' && (
              <button 
                onClick={() => handleAction('ready')} 
                style={{ backgroundColor: '#1A4D2E', color: '#FFFFFF', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: 'none', cursor: 'pointer', flex: 1 }}
              >
                Mark as Ready
              </button>
            )}
            <button 
              onClick={() => handleAction('cancelled')} 
              style={{ backgroundColor: 'transparent', color: '#DC2626', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: '1px solid #DC2626', cursor: 'pointer' }}
            >
              Cancel Order
            </button>
          </>
        )}
        {(order.status === 'ready' || order.status === 'picked-up' || order.status === 'delivered') && (
          <div style={{ backgroundColor: 'var(--bg-primary)', color: 'var(--text-secondary)', padding: '8px 16px', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', border: '1px dashed var(--border-color)', flex: 1, textAlign: 'center' }}>
            {order.status === 'delivered' ? '✓ Order Delivered' : 'Waiting for Agent'}
          </div>
        )}

        {(order.status === 'pending-restaurant-decision' || order.status === 'pending_settlement') && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', width: '100%' }}>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '8px' }}>
              <a 
                href={`tel:${order.customerPhone}`}
                style={{ backgroundColor: '#F3F4F6', color: '#111827', border: '1px solid #D1D5DB', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'none', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                📞 Call Customer
              </a>
              <a 
                href={`tel:${order.agentPhone || order.deliveryAgentPhone}`}
                style={{ backgroundColor: '#F3F4F6', color: '#111827', border: '1px solid #D1D5DB', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer', textDecoration: 'none', textAlign: 'center', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '6px' }}
              >
                🛵 Call Agent
              </a>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '8px' }}>
              <button 
                onClick={() => onStatusUpdate(order.id, 'picked-up', { resolution: 'retry', resolvedAt: new Date().toISOString() })}
                style={{ backgroundColor: '#2D6A4F', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Approve Retry
              </button>
              <button 
                onClick={() => onStatusUpdate(order.id, 'confirmed', { resolution: 'reattempt-later', resolvedAt: new Date().toISOString() })}
                style={{ backgroundColor: '#D97706', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Approve Reattempt
              </button>
              <button 
                onClick={() => onStatusUpdate(order.id, 'cancelled', { resolution: 'cancelled', resolvedAt: new Date().toISOString() })}
                style={{ backgroundColor: '#DC2626', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Approve Cancel
              </button>
              <button 
                onClick={() => onStatusUpdate(order.id, 'returned', { resolution: 'return-to-restaurant', resolvedAt: new Date().toISOString() })}
                style={{ backgroundColor: '#1A1208', color: 'white', border: 'none', padding: '10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer' }}
              >
                Return to Restaurant
              </button>
            </div>
          </div>
        )}
      </div>

      <CancelOrderModal 
        isOpen={showCancelModal} 
        onClose={() => setShowCancelModal(false)} 
        onConfirm={handleConfirmCancel}
        orderId={order._id || order.id}
      />
    </div>
  );
};

export default OrderCard;
