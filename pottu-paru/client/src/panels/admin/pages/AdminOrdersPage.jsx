import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, orderBy, limit, getDocs, updateDoc, doc } from 'firebase/firestore';
import OrderDrawer from '../../../components/admin/OrderDrawer';
import RefundModal from '../../../components/admin/RefundModal';
import { useToast } from '../../../components/shared/Toast';

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [allOrders, setAllOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isRefundModalOpen, setRefundModalOpen] = useState(false);
  const toast = useToast();

  const fetchOrders = async () => {
    setLoading(true);
    try {
      let list = [];
      try {
        const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'), limit(100));
        const snap = await getDocs(q);
        list = snap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() }));
      } catch (indexErr) {
        const q = query(collection(db, 'orders'), limit(100));
        const snap = await getDocs(q);
        list = snap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() }));
        list.sort((a,b) => {
          const tA = a.createdAt?.seconds || 0;
          const tB = b.createdAt?.seconds || 0;
          return tB - tA;
        });
      }
      setAllOrders(list);
    } catch (error) {
      console.error('Failed to fetch orders', error);
      toast.error('Failed to load orders');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    if (search.trim()) {
      const s = search.toLowerCase();
      setOrders(allOrders.filter(o => 
        o._id.toLowerCase().includes(s) || 
        o.userId?.name?.toLowerCase().includes(s) ||
        o.restaurantId?.name?.toLowerCase().includes(s)
      ));
    } else {
      setOrders(allOrders);
    }
  }, [search, allOrders]);

  const handleForceComplete = async (id) => {
    if(!window.confirm('Force complete this order? It will be marked as Delivered.')) return;
    try {
      await updateDoc(doc(db, 'orders', id), { status: 'delivered' });
      toast.success('Order marked as delivered');
      setSelectedOrder(null);
      fetchOrders();
    } catch (error) {
      toast.error('Action failed');
    }
  };

  const openRefundModal = (order) => {
    setSelectedOrder(order);
    setRefundModalOpen(true);
  };

  const handleRefund = async (amount, reason) => {
    try {
      await updateDoc(doc(db, 'orders', selectedOrder._id), {
        paymentStatus: 'refunded',
        status: 'cancelled',
        refundAmount: amount,
        refundReason: reason
      });
      toast.success('Refund processed successfully');
      setRefundModalOpen(false);
      setSelectedOrder(null);
      fetchOrders();
    } catch (error) {
      toast.error('Refund failed');
    }
  };

  if (loading) return (
    <div style={{ padding: '64px 24px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
      Loading Orders...
    </div>
  );

  return (
    <div style={{ padding: '0 0 32px 0', width: '100%', boxSizing: 'border-box', overflowX: 'hidden' }}>
      
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '1.5rem', color: '#3B82F6' }}>📦</span> Orders & Disputes
        </h1>
        <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9375rem' }}>
          Track all platform orders, resolve disputes, and issue refunds.
        </p>
      </div>

      {/* Search */}
      <div style={{ marginBottom: '24px', position: 'relative', maxWidth: '400px' }}>
        <span style={{ position: 'absolute', left: '16px', top: '12px', fontSize: '1rem' }}>🔍</span>
        <input 
          type="text" 
          placeholder="Search by Order ID or Name..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ width: '100%', padding: '12px 16px 12px 48px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '0.9375rem', outline: 'none', boxSizing: 'border-box' }}
        />
      </div>

      {/* Table */}
      <div style={{
        width: '100%',
        overflowX: 'auto',
        borderRadius: '12px',
        border: '1px solid #EDE8E0',
        backgroundColor: 'white'
      }}>
        <table style={{
          width: '100%',
          minWidth: '800px',
          borderCollapse: 'collapse'
        }}>
          <thead>
            <tr style={{
              backgroundColor: '#F8F5F0',
              borderBottom: '1px solid #EDE8E0'
            }}>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Order ID & Date
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Customer
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Restaurant
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Amount
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Status
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'right', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Actions
              </th>
            </tr>
          </thead>
            <tbody>
              {orders.length === 0 ? (
                <tr>
                  <td colSpan="6" style={{ padding: '48px', textAlign: 'center' }}>
                    <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📦</div>
                    <div style={{ color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>No orders found.</div>
                  </td>
                </tr>
              ) : (
                orders.map((o, i) => {
                  const dt = o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString() : new Date(o.createdAt).toLocaleString();
                  return (
                  <tr key={o._id} style={{ 
                    borderBottom: i < orders.length - 1 ? '1px solid #F0EDE8' : 'none',
                    transition: 'background 0.15s'
                  }}>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 700, color: '#111827', fontSize: '0.875rem', fontFamily: 'monospace' }}>#{o._id.substring(o._id.length - 6).toUpperCase()}</div>
                      <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{dt}</div>
                    </td>
                    <td style={{ padding: '16px 24px', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>{o.userId?.name || o.customerInfo?.name || 'Unknown'}</td>
                    <td style={{ padding: '16px 24px', fontSize: '0.875rem', fontWeight: 500, color: '#4B5563' }}>{o.restaurantId?.name || o.restaurantInfo?.name || 'Unknown'}</td>
                    <td style={{ padding: '14px 16px' }}>
                      <div style={{ fontWeight: 800, color: '#111827', fontSize: '0.9375rem' }}>₹{o.totalAmount}</div>
                      <div style={{ fontSize: '0.6875rem', color: '#6B7280', textTransform: 'uppercase', fontWeight: 600 }}>{o.paymentMethod || 'CASH'} • {o.paymentStatus || 'pending'}</div>
                    </td>
                    <td style={{ padding: '14px 16px' }}>
                      <span style={{ 
                        display: 'inline-block', backgroundColor: '#F3F4F6', color: '#4B5563', 
                        padding: '4px 10px', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 700, textTransform: 'capitalize' 
                      }}>
                        {(o.status || 'pending').replace('-', ' ')}
                      </span>
                      {o.deliveryType === 'schedule' && (
                        <div style={{ marginTop: '6px', fontSize: '0.65rem', fontWeight: 800, color: '#D97706', backgroundColor: '#FFFBEB', padding: '2px 6px', borderRadius: '4px', display: 'inline-block', border: '1px solid #FDE68A' }}>
                          📅 {o.scheduleDate}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <button 
                        onClick={() => setSelectedOrder(o)}
                        style={{ padding: '6px 14px', backgroundColor: 'transparent', color: '#E8640C', border: '1.5px solid #E8640C', borderRadius: '8px', fontSize: '0.8rem', fontWeight: 600, cursor: 'pointer' }}
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                )})
              )}
            </tbody>
        </table>
      </div>

      <OrderDrawer 
        order={selectedOrder} 
        onClose={() => setSelectedOrder(null)} 
        onForceComplete={handleForceComplete}
        onRefund={openRefundModal}
      />

      <RefundModal 
        isOpen={isRefundModalOpen}
        onClose={() => setRefundModalOpen(false)}
        onConfirm={handleRefund}
        maxRefundAmount={selectedOrder?.totalAmount || 0}
      />
    </div>
  );
};

export default AdminOrdersPage;
