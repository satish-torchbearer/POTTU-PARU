import React, { useEffect, useState } from 'react';
import api from '../../../utils/api';
import { useSocket } from '../../../context/SocketContext';
import useAuth from '../../../hooks/useAuth';
import OrderCard from '../../../components/restaurant/OrderCard';

const TABS = [
  { id: 'all', label: 'All Orders' },
  { id: 'pending', label: 'Pending' },
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'delivered', label: 'Done' }
];

const RestaurantOrdersPage = () => {
  const [orders, setOrders] = useState([]);
  const [activeTab, setActiveTab] = useState('all');
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();
  const { user } = useAuth(); // ownerId

  const fetchOrders = async () => {
    try {
      const res = await api.get(`/restaurant/orders?status=${activeTab}&limit=50`);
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
    setLoading(true);
    fetchOrders();
  }, [activeTab]);

  useEffect(() => {
    if (socket) {
      // In App.js we don't have the restaurantId easily accessible inside this component (it's in user.restaurantId potentially, but we don't have that in AuthContext by default). 
      // Actually we do have a route to get restaurant profile, but let's just listen globally or fetch the dashboard first.
      // Assuming socket emits to `restaurant:id` and the dashboard joins it. We should probably join it here too if we are fetching restaurant details.
      
      socket.on('order:new_order', () => {
        fetchOrders();
      });

      return () => {
        socket.off('order:new_order');
      };
    }
  }, [socket, activeTab]);

  const handleStatusUpdate = async (orderId, status, rejectionReason) => {
    try {
      const res = await api.patch(`/restaurant/orders/${orderId}/status`, { status, rejectionReason });
      if (res.data.success) {
        fetchOrders(); // refresh list
      }
    } catch (error) {
      alert('Failed to update status');
    }
  };

  if (loading && orders.length === 0) return <div className="p-8 text-center text-gray-500">Loading orders...</div>;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24">
      <div className="flex justify-between items-center mb-6">
        <h1 className="text-2xl font-extrabold text-[#1A1208]">Orders Management</h1>
        <button onClick={fetchOrders} className="text-sm font-bold text-[#E8640C] bg-orange-50 px-3 py-1.5 rounded-lg border border-orange-200">
          Refresh List
        </button>
      </div>

      {/* Tabs */}
      <div className="flex overflow-x-auto custom-scrollbar gap-2 mb-6 pb-2">
        {TABS.map(tab => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`whitespace-nowrap px-4 py-2 rounded-lg font-bold text-sm transition-colors ${
              activeTab === tab.id 
                ? 'bg-[#1A1208] text-white' 
                : 'bg-white text-gray-600 border border-gray-200 hover:bg-gray-50'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {orders.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="text-6xl mb-4">🍽️</div>
          <h2 className="text-xl font-bold text-[#1A1208] mb-2">No orders found</h2>
          <p className="text-gray-500">There are no orders matching this status right now.</p>
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map(order => (
            <OrderCard 
              key={order._id} 
              order={order} 
              onStatusUpdate={handleStatusUpdate} 
            />
          ))}
        </div>
      )}
    </div>
  );
};

export default RestaurantOrdersPage;
