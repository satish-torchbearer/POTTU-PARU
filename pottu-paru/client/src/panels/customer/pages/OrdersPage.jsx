import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { collection, query, where, orderBy, onSnapshot } from 'firebase/firestore';
import { db, auth } from '../../../firebase/config';
import useAuth from '../../../hooks/useAuth';

const statusConfig = {
  'pending':      { bg: '#F8F5F0', color: '#5C5249', label: 'Pending', icon: '⏳', step: 0 },
  'confirmed':    { bg: '#EFF6FF', color: '#1E40AF', label: 'Confirmed', icon: '✅', step: 1 },
  'preparing':    { bg: '#FFF7ED', color: '#92400E', label: 'Preparing', icon: '👨‍🍳', step: 2 },
  'ready':        { bg: '#FFF0E6', color: '#C4500A', label: 'Ready', icon: '📦', step: 3 },
  'picked-up':    { bg: '#F5F3FF', color: '#5B21B6', label: 'Picked Up', icon: '🏍️', step: 4 },
  'out-for-delivery': { bg: '#F5F3FF', color: '#5B21B6', label: 'On the Way', icon: '🚴', step: 4 },
  'delivered':    { bg: '#E8F5EE', color: '#065F46', label: 'Delivered', icon: '🎉', step: 5 },
  'cancelled':    { bg: '#FEF2F2', color: '#B91C1C', label: 'Cancelled', icon: '❌', step: -1 },
};

const statusSteps = ['Confirmed', 'Preparing', 'Ready', 'Picked Up', 'Delivered'];

const OrdersPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [diningBookings, setDiningBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('active'); // active, past, dining

  useEffect(() => {
    if (!auth.currentUser) {
      setLoading(false);
      return;
    }

    // Real-time listener for ALL orders of this user
    const ordersQ = query(
      collection(db, 'orders'),
      where('customerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeOrders = onSnapshot(ordersQ, (snapshot) => {
      const fetchedOrders = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setOrders(fetchedOrders);
      // Don't set loading false yet, wait for dining bookings too
    }, (error) => {
      console.error("Error fetching customer orders:", error);
    });

    // Real-time listener for ALL dining bookings of this user
    const diningQ = query(
      collection(db, 'diningBookings'),
      where('customerId', '==', auth.currentUser.uid),
      orderBy('createdAt', 'desc')
    );

    const unsubscribeDining = onSnapshot(diningQ, (snapshot) => {
      const fetchedDining = snapshot.docs.map(doc => ({
        id: doc.id,
        ...doc.data()
      }));
      setDiningBookings(fetchedDining);
      setLoading(false);
    }, (error) => {
      console.error("Error fetching dining bookings:", error);
      setLoading(false);
    });

    return () => {
      unsubscribeOrders();
      unsubscribeDining();
    };
  }, []);

  const activeOrders = orders.filter(o =>
    !['delivered', 'cancelled', 'rejected', 'refunded', 'failed'].includes(o.status)
  );
  const pastOrders = orders.filter(o =>
    ['delivered', 'cancelled', 'rejected', 'refunded', 'failed'].includes(o.status)
  );

  const displayOrders = activeTab === 'active' ? activeOrders : pastOrders;

  if (loading) {
    return (
      <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px 16px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
          <div className="animate-shimmer" style={{ height: '36px', width: '200px', borderRadius: '8px' }} />
          <div className="animate-shimmer" style={{ height: '32px', width: '100px', borderRadius: '8px' }} />
        </div>
        {[1, 2, 3].map(i => (
          <div key={i} className="animate-shimmer" style={{ height: '160px', borderRadius: '16px', marginBottom: '12px' }} />
        ))}
      </div>
    );
  }

  return (
    <div style={{ maxWidth: '900px', margin: '0 auto', padding: '24px 16px', width: '100%', boxSizing: 'border-box' }}>

      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <h1 style={{ fontSize: 'clamp(1.5rem, 4vw, 2rem)', fontWeight: 800, color: '#1A1208', letterSpacing: '-0.02em' }}>
          My Orders
        </h1>
        <Link to="/restaurants" style={{
          padding: '8px 16px', backgroundColor: '#E8640C', color: 'white', borderRadius: '10px',
          fontWeight: 600, fontSize: '0.875rem', textDecoration: 'none', transition: 'all 0.15s',
        }}>+ New Order</Link>
      </div>

      {/* Main Feature Tabs */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px', borderBottom: '1.5px solid #EDE8E0', paddingBottom: '4px' }}>
        {[
          { key: 'food', label: '🍕 Food Orders', isMain: true },
          { key: 'dining', label: '🍽️ Dining Bookings', isMain: true },
        ].map(tab => {
          const isFoodTab = (activeTab === 'active' || activeTab === 'past') && tab.key === 'food';
          const isDiningTab = activeTab === 'dining' && tab.key === 'dining';
          const isActive = isFoodTab || isDiningTab;
          
          return (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key === 'food' ? 'active' : 'dining')}
              style={{
                padding: '8px 16px',
                border: 'none',
                background: 'none',
                fontSize: '1rem',
                fontWeight: isActive ? 800 : 500,
                color: isActive ? '#E8640C' : '#9C9189',
                borderBottom: isActive ? '3px solid #E8640C' : '3px solid transparent',
                cursor: 'pointer',
                fontFamily: 'inherit',
                transition: 'all 0.2s',
                marginBottom: '-5.5px'
              }}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Food Order Banner */}
      {(activeTab === 'active' || activeTab === 'past') && activeOrders.length > 0 && (
        <div className="active-order-card" style={{ marginBottom: '20px', cursor: 'pointer' }}
          onClick={() => setActiveTab('active')}
        >
          <div style={{ position: 'relative', zIndex: 1, display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '48px', height: '48px', borderRadius: '14px', backgroundColor: '#E8640C',
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.4rem', flexShrink: 0,
            }}>🔔</div>
            <div>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208', marginBottom: '2px' }}>
                {activeOrders.length} Active Order{activeOrders.length > 1 ? 's' : ''}
              </h3>
              <p style={{ fontSize: '0.8rem', color: '#5C5249', margin: 0 }}>
                {activeOrders[0]?.restaurantName || 'Your order'} — {statusConfig[activeOrders[0]?.status]?.label || 'Processing'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Sub-tabs for Food Orders */}
      {(activeTab === 'active' || activeTab === 'past') && (
        <div style={{ display: 'flex', gap: '4px', marginBottom: '20px', backgroundColor: '#F0EDE8', borderRadius: '12px', padding: '4px' }}>
          {[
            { key: 'active', label: `Active (${activeOrders.length})` },
            { key: 'past', label: `Past Orders (${pastOrders.length})` },
          ].map(tab => (
            <button
              key={tab.key}
              onClick={() => setActiveTab(tab.key)}
              style={{
                flex: 1, padding: '10px 16px', borderRadius: '10px', border: 'none',
                backgroundColor: activeTab === tab.key ? 'white' : 'transparent',
                color: activeTab === tab.key ? '#1A1208' : '#9C9189',
                fontWeight: activeTab === tab.key ? 700 : 500,
                fontSize: '0.85rem', cursor: 'pointer', fontFamily: 'inherit',
                transition: 'all 0.2s', boxShadow: activeTab === tab.key ? '0 1px 4px rgba(0,0,0,0.08)' : 'none',
              }}
            >{tab.label}</button>
          ))}
        </div>
      )}

      {/* Orders list */}
      {(activeTab === 'active' || activeTab === 'past') && (
        displayOrders.length === 0 ? (
          <div style={{
            backgroundColor: 'white', borderRadius: '20px', border: '1px solid #EDE8E0',
            padding: '64px 24px', textAlign: 'center',
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>
              {activeTab === 'active' ? '🎯' : '📦'}
            </div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208', marginBottom: '8px' }}>
              {activeTab === 'active' ? 'No active orders' : 'No past orders yet'}
            </h2>
            <p style={{ color: '#9C9189', marginBottom: '24px', fontSize: '0.9375rem' }}>
              {activeTab === 'active'
                ? 'Your active orders will appear here with live tracking.'
                : "You haven't placed any orders with Pottu Paru yet."}
            </p>
            <Link to="/restaurants" style={{
              display: 'inline-block', padding: '12px 24px', backgroundColor: '#E8640C', color: 'white',
              borderRadius: '12px', fontWeight: 600, textDecoration: 'none', fontSize: '0.9375rem',
              boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
            }}>
              Explore Restaurants
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {displayOrders.map((order, idx) => {
              const status = statusConfig[order.status] || { bg: '#F8F5F0', color: '#5C5249', label: order.status || 'Pending', icon: '⏳', step: 0 };
              const isActive = !['delivered', 'cancelled'].includes(order.status);

              return (
                <div
                  key={order.id}
                  style={{
                    backgroundColor: 'white', borderRadius: '16px', padding: '18px 20px',
                    border: isActive ? '2px solid #E8640C20' : '1px solid #EDE8E0',
                    transition: 'box-shadow 0.2s, transform 0.2s',
                    animation: `slideUp 0.3s ease ${idx * 60}ms both`,
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.boxShadow = '0 4px 16px rgba(26,18,8,0.08)';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.boxShadow = 'none';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  {/* Top row */}
                  <div style={{
                    display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start',
                    gap: '16px', marginBottom: '14px', flexWrap: 'wrap',
                  }}>
                    <div style={{ minWidth: 0 }}>
                      <div style={{
                        fontSize: '0.65rem', color: '#9C9189', fontWeight: 700,
                        textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: '4px',
                      }}>
                        ORDER #{order.id.substring(0, 8).toUpperCase()}
                      </div>
                      <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#1A1208', marginBottom: '2px' }}>
                        {order.restaurantName || 'Restaurant'}
                      </h3>
                      <div style={{ fontSize: '0.8rem', color: '#9C9189' }}>
                        {order.createdAt?.toDate
                          ? order.createdAt.toDate().toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
                          : 'Recent'}
                      </div>
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: '6px' }}>
                      <span style={{
                        padding: '4px 12px', borderRadius: '9999px', fontSize: '0.65rem',
                        fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em',
                        backgroundColor: status.bg, color: status.color,
                        display: 'flex', alignItems: 'center', gap: '4px',
                      }}>
                        <span>{status.icon}</span> {status.label}
                      </span>
                      <div style={{ fontWeight: 800, color: '#E8640C', fontSize: '1.1rem' }}>₹{order.totalAmount}</div>
                    </div>
                  </div>

                  {/* Mini status timeline for active orders */}
                  {isActive && (
                    <div style={{
                      display: 'flex', alignItems: 'center', gap: '0', marginBottom: '14px',
                      padding: '10px 12px', backgroundColor: '#FAFAF8', borderRadius: '10px',
                    }}>
                      {statusSteps.map((step, i) => {
                        const isCompleted = status.step > i + 1;
                        const isCurrent = status.step === i + 1;
                        return (
                          <React.Fragment key={step}>
                            <div style={{
                              width: '24px', height: '24px', borderRadius: '50%', flexShrink: 0,
                              display: 'flex', alignItems: 'center', justifyContent: 'center',
                              fontSize: '0.6rem', fontWeight: 700,
                              backgroundColor: isCompleted ? '#E8640C' : isCurrent ? '#E8640C' : '#EDE8E0',
                              color: isCompleted || isCurrent ? 'white' : '#9C9189',
                              boxShadow: isCurrent ? '0 0 0 3px rgba(232,100,12,0.2)' : 'none',
                              transition: 'all 0.3s',
                            }}>
                              {isCompleted ? '✓' : i + 1}
                            </div>
                            {i < statusSteps.length - 1 && (
                              <div style={{
                                flex: 1, height: '3px',
                                backgroundColor: isCompleted ? '#E8640C' : '#EDE8E0',
                                transition: 'background 0.3s',
                              }} />
                            )}
                          </React.Fragment>
                        );
                      })}
                    </div>
                  )}

                  {/* Items preview */}
                  {order.items && order.items.length > 0 && (
                    <div style={{
                      fontSize: '0.8rem', color: '#9C9189', marginBottom: '14px',
                      whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                    }}>
                      {order.items.map(item => `${item.quantity}× ${item.name}`).join(', ')}
                    </div>
                  )}

                  {/* Payment & delivery info */}
                  <div style={{
                    display: 'flex', gap: '8px', marginBottom: '14px', flexWrap: 'wrap',
                  }}>
                    <span style={{
                      fontSize: '0.7rem', fontWeight: 600, color: '#5C5249',
                      backgroundColor: '#F8F5F0', padding: '3px 8px', borderRadius: '6px',
                    }}>
                      {order.paymentMethod === 'ONLINE' || order.paymentId ? '💳 Paid Online' : '💵 Cash on Delivery'}
                    </span>
                    {order.deliveryAgent?.name && (
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 600, color: '#5B21B6',
                        backgroundColor: '#F5F3FF', padding: '3px 8px', borderRadius: '6px',
                      }}>
                        🏍️ {order.deliveryAgent.name}
                      </span>
                    )}
                    {order.estimatedDelivery && (
                      <span style={{
                        fontSize: '0.7rem', fontWeight: 600, color: '#065F46',
                        backgroundColor: '#E8F5EE', padding: '3px 8px', borderRadius: '6px',
                      }}>
                        ⏰ ETA {
                          (() => {
                            try {
                              const d = order.estimatedDelivery.toDate ? order.estimatedDelivery.toDate() : new Date(order.estimatedDelivery);
                              return isNaN(d.getTime()) ? 'Soon' : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                            } catch(e) { return 'Soon'; }
                          })()
                        }
                      </span>
                    )}
                  </div>

                  {/* Action buttons */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                    {isActive && (
                      <Link
                        to={`/orders/${order.id}/track`}
                        style={{
                          padding: '8px 16px', backgroundColor: '#E8640C', color: 'white',
                          borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600,
                          textDecoration: 'none', boxShadow: '0 2px 8px rgba(232,100,12,0.2)',
                          display: 'flex', alignItems: 'center', gap: '4px',
                        }}
                      >
                        📍 Track Live
                      </Link>
                    )}
                    <Link
                      to={`/order-confirmation/${order.id}`}
                      style={{
                        padding: '8px 16px', backgroundColor: '#F8F5F0', color: '#5C5249',
                        borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600, textDecoration: 'none',
                      }}
                    >
                      View Details
                    </Link>
                    {order.status === 'delivered' && (
                      <button
                        onClick={() => navigate(`/restaurants/${order.restaurantId}`)}
                        style={{
                          padding: '8px 16px', backgroundColor: '#FFF0E6', color: '#E8640C',
                          borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600,
                          border: '1px solid #E8640C30', cursor: 'pointer', fontFamily: 'inherit',
                        }}
                      >
                        🔄 Reorder
                      </button>
                    )}
                    <button
                      onClick={() => window.open('mailto:support@pottuparu.com', '_blank')}
                      style={{
                        padding: '8px 12px', backgroundColor: 'transparent', color: '#9C9189',
                        borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600,
                        border: '1px solid #EDE8E0', cursor: 'pointer', fontFamily: 'inherit',
                      }}
                    >
                      💬 Help
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}

      {/* Dining Bookings list */}
      {activeTab === 'dining' && (
        diningBookings.length === 0 ? (
          <div style={{
            backgroundColor: 'white', borderRadius: '20px', border: '1px solid #EDE8E0',
            padding: '64px 24px', textAlign: 'center',
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🪑</div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208', marginBottom: '8px' }}>
              No Dining Bookings
            </h2>
            <p style={{ color: '#9C9189', marginBottom: '24px', fontSize: '0.9375rem' }}>
              Book a table at your favorite restaurant to see it here.
            </p>
            <Link to="/restaurants" style={{
              display: 'inline-block', padding: '12px 24px', backgroundColor: '#E8640C', color: 'white',
              borderRadius: '12px', fontWeight: 600, textDecoration: 'none', fontSize: '0.9375rem',
              boxShadow: '0 4px 12px rgba(232,100,12,0.2)',
            }}>
              Browse Restaurants
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
            {diningBookings.map((booking, idx) => {
              const statusColors = {
                'pending': { bg: '#FEF3C7', color: '#D97706', label: 'Pending Approval' },
                'approved': { bg: '#E8F5EE', color: '#065F46', label: 'Confirmed' },
                'rejected': { bg: '#FEF2F2', color: '#B91C1C', label: 'Rejected' },
                'completed': { bg: '#EFF6FF', color: '#1E40AF', label: 'Completed' },
              };
              const s = statusColors[booking.status] || { bg: '#F3F4F6', color: '#6B7280', label: booking.status };

              return (
                <div key={booking.id} style={{
                  backgroundColor: 'white', borderRadius: '16px', padding: '20px',
                  border: '1px solid #EDE8E0', position: 'relative',
                  animation: `slideUp 0.3s ease ${idx * 60}ms both`,
                }}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                    <div>
                      <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', margin: '0 0 4px' }}>
                        {booking.restaurantName}
                      </h3>
                      <div style={{ fontSize: '0.85rem', color: '#5C5249', display: 'flex', alignItems: 'center', gap: '8px' }}>
                        📅 {new Date(booking.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} • 🕐 {booking.time}
                      </div>
                    </div>
                    <span style={{
                      padding: '4px 12px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800,
                      backgroundColor: s.bg, color: s.color, textTransform: 'uppercase'
                    }}>
                      {s.label}
                    </span>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px', backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px', marginBottom: '16px' }}>
                    <div>
                      <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase' }}>Guests</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.guests} People</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase' }}>Seating</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.seating} ({booking.environment || 'Any'})</div>
                    </div>
                    <div>
                      <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase' }}>Occasion</div>
                      <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.occasion || 'Casual'}</div>
                    </div>
                  </div>

                  {booking.decoration && (
                    <div style={{ marginBottom: '12px', fontSize: '0.8rem', color: '#D97706', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '6px' }}>
                      ✨ Special Decoration Requested
                    </div>
                  )}

                  {booking.requests && (
                    <div style={{ marginBottom: '16px' }}>
                      <div style={{ fontSize: '0.65rem', color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>Special Request</div>
                      <p style={{ margin: 0, fontSize: '0.8rem', color: '#5C5249', lineHeight: 1.4 }}>{booking.requests}</p>
                    </div>
                  )}

                  <div style={{ display: 'flex', gap: '8px' }}>
                    <button 
                      onClick={() => navigate(`/restaurants/${booking.restaurantId}`)}
                      style={{ padding: '8px 16px', backgroundColor: '#F3F4F6', color: '#1A1208', border: 'none', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >View Restaurant</button>
                    <button 
                      onClick={() => window.open(`tel:${booking.restaurantPhone || ''}`, '_blank')}
                      style={{ padding: '8px 16px', backgroundColor: 'transparent', color: '#9C9189', border: '1px solid #EDE8E0', borderRadius: '10px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                    >📞 Help</button>
                  </div>
                </div>
              );
            })}
          </div>
        )
      )}
    </div>
  );
};

export default OrdersPage;
