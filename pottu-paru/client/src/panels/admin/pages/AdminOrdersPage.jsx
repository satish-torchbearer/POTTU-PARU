import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import OrderDrawer from '../../../components/admin/OrderDrawer';
import RefundModal from '../../../components/admin/RefundModal';

const AdminOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [isRefundModalOpen, setRefundModalOpen] = useState(false);

  const fetchOrders = async () => {
    setLoading(true);
    try {
      const searchParam = search ? `search=${search}&` : '';
      const res = await api.get(`/admin/orders?${searchParam}limit=50`);
      if (res.data.success) {
        setOrders(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch orders', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchOrders();
    }, 400);
    return () => clearTimeout(timer);
  }, [search]);

  const handleForceComplete = async (id) => {
    if(!window.confirm('Force complete this order? It will be marked as Delivered.')) return;
    try {
      await api.patch(`/admin/orders/${id}/force-complete`);
      setSelectedOrder(null);
      fetchOrders();
    } catch (error) {
      alert('Action failed');
    }
  };

  const openRefundModal = (order) => {
    setSelectedOrder(order);
    setRefundModalOpen(true);
  };

  const handleRefund = async (amount, reason) => {
    try {
      await api.post(`/admin/orders/${selectedOrder._id}/refund`, { amount, reason });
      setRefundModalOpen(false);
      setSelectedOrder(null);
      fetchOrders();
      alert('Refund processed successfully via Razorpay API');
    } catch (error) {
      alert(error.response?.data?.message || 'Refund failed');
    }
  };

  // Status badge coloring
  const statusColors = {
    pending: 'bg-red-50 text-red-700 border-red-200',
    confirmed: 'bg-blue-50 text-blue-700 border-blue-200',
    preparing: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    ready: 'bg-orange-50 text-orange-700 border-orange-200',
    'picked-up': 'bg-purple-50 text-purple-700 border-purple-200',
    delivered: 'bg-green-50 text-green-700 border-green-200',
    cancelled: 'bg-gray-50 text-gray-700 border-gray-200'
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">📦</span> Orders & Disputes
          </h1>
          <p className="text-gray-600">Track all platform orders, resolve disputes, and issue refunds.</p>
        </div>
      </div>

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search by Order ID..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#E8640C] focus:border-transparent"
          />
          <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 border-b border-gray-200">Order ID & Date</th>
                <th className="px-6 py-4 border-b border-gray-200">Customer</th>
                <th className="px-6 py-4 border-b border-gray-200">Restaurant</th>
                <th className="px-6 py-4 border-b border-gray-200">Amount</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading data...</td></tr>
              ) : orders.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">No orders found.</td></tr>
              ) : (
                orders.map(o => (
                  <tr key={o._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 font-mono tracking-tighter">#{o._id.substring(18).toUpperCase()}</div>
                      <div className="text-gray-500 text-xs">{new Date(o.createdAt).toLocaleString()}</div>
                    </td>
                    <td className="px-6 py-4 text-gray-800">{o.userId?.name || 'Unknown'}</td>
                    <td className="px-6 py-4 text-gray-800">{o.restaurantId?.name || 'Unknown'}</td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900">₹{o.totalAmount}</div>
                      <div className="text-[10px] text-gray-500 uppercase">{o.paymentMethod} • {o.paymentStatus}</div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`px-2 py-1 border rounded-md font-bold text-xs ${statusColors[o.status]}`}>
                        {o.status.replace('-', ' ')}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => setSelectedOrder(o)}
                        className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 border border-gray-200"
                      >
                        Details
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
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
