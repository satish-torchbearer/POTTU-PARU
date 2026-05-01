import React from 'react';

const OrderDrawer = ({ order, onClose, onRefund, onForceComplete }) => {
  if (!order) return null;

  const getStatusColor = (status) => {
    const map = {
      pending: { bg: '#FEE2E2', text: '#B91C1C' },
      confirmed: { bg: '#DBEAFE', text: '#1D4ED8' },
      preparing: { bg: '#FEF3C7', text: '#B45309' },
      ready: { bg: '#FFEDD5', text: '#C2410C' },
      'picked-up': { bg: '#F3E8FF', text: '#7E22CE' },
      delivered: { bg: '#D1FAE5', text: '#047857' },
      cancelled: { bg: '#F3F4F6', text: '#374151' }
    };
    return map[status] || map.pending;
  };

  const statusStyle = getStatusColor(order.status);
  const isPaid = order.paymentStatus === 'paid';
  const isRefunded = order.paymentStatus === 'refunded';

  return (
    <>
      {/* Backdrop */}
      <div 
        onClick={onClose}
        style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.4)', zIndex: 40, backdropFilter: 'blur(2px)' }} 
      />
      
      {/* Drawer */}
      <div style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: '480px', maxWidth: '100%',
        backgroundColor: '#FFFFFF', boxShadow: '-10px 0 40px rgba(0,0,0,0.1)', zIndex: 50,
        display: 'flex', flexDirection: 'column', transition: 'transform 0.3s ease'
      }}>
        
        {/* Header */}
        <div style={{ padding: '24px', borderBottom: '1px solid #E5E7EB', backgroundColor: '#F9FAFB', display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div style={{ flex: 1, paddingRight: '16px' }}>
            <div style={{ fontSize: '0.6875rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Order Details</div>
            <h2 style={{ margin: '0 0 8px 0', fontSize: '1.25rem', fontWeight: 800, color: '#111827', fontFamily: 'monospace', letterSpacing: '-0.05em' }}>
              #{order._id.substring(order._id.length - 8).toUpperCase()}
            </h2>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              <span style={{ backgroundColor: statusStyle.bg, color: statusStyle.text, fontSize: '0.625rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                {order.status}
              </span>
              <span style={{ backgroundColor: '#E5E7EB', color: '#374151', fontSize: '0.625rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                {order.paymentMethod}
              </span>
              <span style={{ backgroundColor: isPaid ? '#D1FAE5' : isRefunded ? '#F3E8FF' : '#FEF3C7', color: isPaid ? '#047857' : isRefunded ? '#7E22CE' : '#B45309', fontSize: '0.625rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>
                {order.paymentStatus}
              </span>
            </div>
          </div>
          <button 
            onClick={onClose} 
            style={{ background: 'none', border: 'none', fontSize: '1.75rem', fontWeight: 700, color: '#9CA3AF', cursor: 'pointer', lineHeight: 1, padding: '4px' }}
          >
            &times;
          </button>
        </div>

        {/* Content (Scrollable) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '24px' }}>
          
          {/* Metadata Card */}
          <div style={{ backgroundColor: '#FFFFFF', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#6B7280' }}>Date</span>
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>{new Date(order.createdAt).toLocaleString()}</span>
            </div>
            <div style={{ height: '1px', backgroundColor: '#F3F4F6' }}></div>
            {order.paymentDetails?.razorpayPaymentId && (
              <>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#6B7280' }}>Payment ID</span>
                  <span style={{ fontSize: '0.75rem', fontWeight: 600, color: '#111827', fontFamily: 'monospace' }}>{order.paymentDetails.razorpayPaymentId}</span>
                </div>
                <div style={{ height: '1px', backgroundColor: '#F3F4F6' }}></div>
              </>
            )}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#6B7280' }}>Coins Earned</span>
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#D97706' }}>+{order.coinsEarned} 🪙</span>
            </div>
          </div>

          {/* Involved Parties */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
              {/* Customer */}
              <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                <div style={{ fontSize: '0.625rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Customer</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>{order.userId?.name || order.customerInfo?.name || 'Unknown'}</div>
                <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '2px' }}>{order.userId?.phone || order.customerInfo?.phone || ''}</div>
              </div>

              {/* Restaurant */}
              <div style={{ backgroundColor: '#FFF7ED', padding: '12px', borderRadius: '12px', border: '1px solid #FFEDD5' }}>
                <div style={{ fontSize: '0.625rem', fontWeight: 800, color: '#F97316', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Restaurant</div>
                <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>{order.restaurantId?.name || order.restaurantInfo?.name || 'Unknown'}</div>
              </div>
            </div>

            {/* Agent */}
            {order.agentId && (
              <div style={{ backgroundColor: '#EFF6FF', padding: '12px', borderRadius: '12px', border: '1px solid #DBEAFE' }}>
                <div style={{ fontSize: '0.625rem', fontWeight: 800, color: '#3B82F6', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>Agent</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>{order.agentId.name || 'Unknown'}</span>
                  <span style={{ fontSize: '0.8125rem', color: '#4B5563', fontWeight: 600 }}>📞 {order.agentId.phone || ''}</span>
                </div>
              </div>
            )}
          </div>

          {/* Items */}
          <div>
            <h3 style={{ margin: '0 0 16px 0', fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Order Items</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {(order.items || []).map((item, idx) => (
                <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div style={{ display: 'flex', gap: '12px' }}>
                    <div style={{ backgroundColor: '#F3F4F6', width: '28px', height: '28px', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, color: '#374151', flexShrink: 0 }}>
                      {item.quantity}x
                    </div>
                    <div>
                      <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>{item.name}</div>
                      {item.price && <div style={{ fontSize: '0.75rem', color: '#6B7280', marginTop: '4px', fontWeight: 500 }}>₹{item.price} each</div>}
                    </div>
                  </div>
                  <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>
                    ₹{(item.price * item.quantity).toLocaleString()}
                  </div>
                </div>
              ))}
            </div>
            
            <div style={{ marginTop: '24px', paddingTop: '24px', borderTop: '2px dashed #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827' }}>Total</span>
              <span style={{ fontSize: '1.5rem', fontWeight: 800, color: '#EA580C' }}>₹{order.totalAmount?.toLocaleString()}</span>
            </div>
          </div>

        </div>

        {/* Actions Footer */}
        <div style={{ padding: '24px', borderTop: '1px solid #E5E7EB', backgroundColor: '#F9FAFB', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {order.paymentStatus === 'paid' && order.paymentMethod === 'online' && order.status !== 'delivered' && (
            <button 
              onClick={() => onRefund(order)} 
              style={{ width: '100%', backgroundColor: '#FFFFFF', color: '#DC2626', border: '1px solid #FECACA', fontWeight: 800, padding: '12px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
            >
              Issue Refund via Razorpay
            </button>
          )}
          {['pending', 'confirmed', 'preparing', 'ready', 'picked-up'].includes(order.status) && (
            <button 
              onClick={() => onForceComplete(order._id)} 
              style={{ width: '100%', backgroundColor: '#111827', color: '#FFFFFF', border: 'none', fontWeight: 800, padding: '12px', borderRadius: '8px', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(0,0,0,0.1)' }}
            >
              Force Complete Order
            </button>
          )}
        </div>

      </div>
    </>
  );
};

export default OrderDrawer;
