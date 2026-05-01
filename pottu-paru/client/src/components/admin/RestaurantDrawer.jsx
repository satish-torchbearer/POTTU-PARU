import React from 'react';

const RestaurantDrawer = ({ restaurant, onClose, onApprove, onSuspend, onReactivate }) => {
  if (!restaurant) return null;

  const { stats } = restaurant;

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
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px', flexWrap: 'wrap' }}>
              <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#111827', lineHeight: 1.2 }}>{restaurant.name}</h2>
              {restaurant.isSuspended ? (
                <span style={{ backgroundColor: '#FEE2E2', color: '#B91C1C', fontSize: '0.6875rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>Suspended</span>
              ) : restaurant.isApproved ? (
                <span style={{ backgroundColor: '#D1FAE5', color: '#047857', fontSize: '0.6875rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>Active</span>
              ) : (
                <span style={{ backgroundColor: '#FEF3C7', color: '#B45309', fontSize: '0.6875rem', fontWeight: 800, padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>Pending</span>
              )}
            </div>
            <p style={{ margin: 0, color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
              {typeof restaurant.address === 'string' ? restaurant.address : `${restaurant.address?.street || ''}, ${restaurant.address?.city || ''}`}
            </p>
          </div>
          <button 
            onClick={onClose} 
            style={{ background: 'none', border: 'none', fontSize: '1.75rem', fontWeight: 700, color: '#9CA3AF', cursor: 'pointer', lineHeight: 1, padding: '4px' }}
          >
            &times;
          </button>
        </div>

        {/* Content (Scrollable) */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px', display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Owner Info */}
          <div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Owner Information</h3>
            <div style={{ backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
              <div style={{ fontWeight: 700, color: '#111827', marginBottom: '8px' }}>{restaurant.ownerId?.name || 'N/A'}</div>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', fontSize: '0.875rem', color: '#4B5563' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>✉️ {restaurant.ownerId?.email || 'N/A'}</span>
                <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>📞 {restaurant.ownerId?.phone || 'N/A'}</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Performance Stats</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
              <div style={{ border: '1px solid #E5E7EB', padding: '16px', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 700, marginBottom: '4px' }}>Total Orders</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{stats?.totalOrders || 0}</div>
              </div>
              <div style={{ border: '1px solid #E5E7EB', padding: '16px', borderRadius: '12px' }}>
                <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 700, marginBottom: '4px' }}>Total Revenue</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>₹{stats?.totalRevenue?.toLocaleString() || 0}</div>
              </div>
              <div style={{ border: '1px solid #FFEDD5', padding: '16px', borderRadius: '12px', gridColumn: '1 / -1', backgroundColor: '#FFF7ED' }}>
                <div style={{ fontSize: '0.75rem', color: '#9A3412', fontWeight: 800, marginBottom: '4px' }}>Commission Paid to Platform</div>
                <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#EA580C' }}>₹{stats?.commissionPaid?.toLocaleString() || 0}</div>
                <div style={{ fontSize: '0.6875rem', color: '#C2410C', fontWeight: 800, marginTop: '4px' }}>Current Rate: {restaurant.commissionRate || 15}%</div>
              </div>
            </div>
          </div>

          {/* Trust Features */}
          <div>
            <h3 style={{ margin: '0 0 12px 0', fontSize: '0.75rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Trust & Profile Features</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>Kitchen Cam</span>
                {restaurant.kitchenCamUrl ? <span style={{ color: '#059669', fontSize: '0.875rem', fontWeight: 800 }}>Configured ✅</span> : <span style={{ color: '#9CA3AF', fontSize: '0.875rem', fontWeight: 800 }}>Not Setup ❌</span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>Chef Profile</span>
                {restaurant.chefProfile?.name ? <span style={{ color: '#059669', fontSize: '0.875rem', fontWeight: 800 }}>Configured ✅</span> : <span style={{ color: '#9CA3AF', fontSize: '0.875rem', fontWeight: 800 }}>Not Setup ❌</span>}
              </div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', border: '1px solid #E5E7EB', borderRadius: '8px' }}>
                <span style={{ fontSize: '0.875rem', fontWeight: 700, color: '#374151' }}>Green Badge</span>
                {restaurant.hasGreenBadge ? <span style={{ color: '#059669', fontSize: '0.875rem', fontWeight: 800 }}>Awarded 🌱</span> : <span style={{ color: '#9CA3AF', fontSize: '0.875rem', fontWeight: 800 }}>None</span>}
              </div>
            </div>
          </div>

        </div>

        {/* Actions Footer */}
        <div style={{ padding: '24px', borderTop: '1px solid #E5E7EB', backgroundColor: '#F9FAFB', display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {!restaurant.isApproved && !restaurant.isSuspended && (
            <button onClick={() => onApprove(restaurant._id)} style={{ width: '100%', backgroundColor: '#EA580C', color: '#FFFFFF', fontWeight: 800, padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(234, 88, 12, 0.2)' }}>
              Approve Restaurant
            </button>
          )}
          {restaurant.isApproved && !restaurant.isSuspended && (
            <button onClick={() => onSuspend(restaurant._id)} style={{ width: '100%', backgroundColor: '#FEE2E2', color: '#B91C1C', fontWeight: 800, padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer', transition: 'all 0.2s' }}>
              Suspend Restaurant
            </button>
          )}
          {restaurant.isSuspended && (
            <button onClick={() => onReactivate?.(restaurant._id)} style={{ width: '100%', backgroundColor: '#059669', color: '#FFFFFF', fontWeight: 800, padding: '12px', borderRadius: '8px', border: 'none', cursor: 'pointer', transition: 'all 0.2s', boxShadow: '0 2px 4px rgba(5, 150, 105, 0.2)' }}>
              Reactivate Restaurant
            </button>
          )}
        </div>

      </div>
    </>
  );
};

export default RestaurantDrawer;
