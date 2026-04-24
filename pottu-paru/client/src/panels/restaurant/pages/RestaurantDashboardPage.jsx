import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip } from 'recharts';
import api from '../../../utils/api';
import { useSocket } from '../../../context/SocketContext';

const RestaurantDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { socket } = useSocket();

  const fetchDashboard = async () => {
    try {
      const res = await api.get('/restaurant/dashboard');
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboard();
  }, []);

  useEffect(() => {
    if (socket && data?.restaurantId) {
      socket.emit('join_room', { type: 'restaurant', id: data.restaurantId });

      socket.on('order:new_order', (newOrder) => {
        // Simple strategy: just refetch to get updated stats and list
        fetchDashboard();
        
        // In a real app we'd show a toast here
        const audio = new Audio('/notification.mp3');
        audio.play().catch(e => console.log('Audio play prevented', e));
      });

      return () => {
        socket.emit('leave_room', { type: 'restaurant', id: data.restaurantId });
        socket.off('order:new_order');
      };
    }
  }, [socket, data?.restaurantId]);

  const handleQuickAction = async (orderId, status) => {
    try {
      await api.patch(`/restaurant/orders/${orderId}/status`, { status });
      fetchDashboard();
    } catch (error) {
      alert('Failed to update status');
    }
  };

  if (loading) return <div className="p-8 text-center">Loading Dashboard...</div>;
  if (!data) return <div className="p-8 text-center text-red-500">Error loading dashboard</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-extrabold text-[#1A1208]">Dashboard Overview</h1>
          <p className="text-gray-500 text-sm mt-1">Here is what is happening today.</p>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Today's Orders</div>
          <div className="text-3xl font-extrabold text-[#1A1208]">{data.todaysOrders}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Today's Revenue</div>
          <div className="text-3xl font-extrabold text-[#E8640C]">₹{data.todaysRevenue}</div>
        </div>
        <div className={`p-6 rounded-2xl shadow-sm border ${data.pendingOrdersCount > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-orange-100'}`}>
          <div className={`text-xs font-bold uppercase tracking-wider mb-1 ${data.pendingOrdersCount > 0 ? 'text-red-600' : 'text-gray-500'}`}>Pending Action</div>
          <div className={`text-3xl font-extrabold ${data.pendingOrdersCount > 0 ? 'text-red-700' : 'text-[#1A1208]'}`}>{data.pendingOrdersCount}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-orange-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Average Rating</div>
          <div className="text-3xl font-extrabold text-yellow-500">{data.averageRating} ⭐</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
        
        {/* Incoming Orders Preview */}
        <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-orange-100 p-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-[#1A1208] flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-red-500 animate-pulse"></span>
              Live Incoming Orders
            </h2>
            <Link to="/restaurant/orders" className="text-[#E8640C] text-sm font-bold hover:underline">View All →</Link>
          </div>
          
          {data.recentOrders.length === 0 ? (
            <div className="text-center py-8 text-gray-500 bg-gray-50 rounded-xl border border-dashed border-gray-200">
              No pending orders right now.
            </div>
          ) : (
            <div className="space-y-4">
              {data.recentOrders.map(order => (
                <div key={order._id} className="border border-gray-100 rounded-xl p-4 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-orange-50/30 hover:bg-orange-50 transition-colors">
                  <div>
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-bold text-[#1A1208]">#{order._id.substring(order._id.length - 6).toUpperCase()}</span>
                      <span className="text-xs text-gray-500">{new Date(order.createdAt).toLocaleTimeString()}</span>
                    </div>
                    <div className="text-sm text-gray-700 mb-2">
                      {order.items.map(i => `${i.quantity}x ${i.name}`).join(', ')}
                    </div>
                    <div className="font-extrabold text-[#E8640C]">₹{order.totalAmount}</div>
                  </div>
                  <div className="flex gap-2 w-full sm:w-auto">
                    <button onClick={() => handleQuickAction(order._id, 'confirmed')} className="flex-1 sm:flex-none bg-[#2D6A4F] hover:bg-green-800 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm">Confirm</button>
                    <button onClick={() => handleQuickAction(order._id, 'cancelled')} className="flex-1 sm:flex-none bg-red-100 text-red-700 hover:bg-red-200 px-4 py-2 rounded-lg font-bold text-sm">Reject</button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Top Selling Items */}
        <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-6">
          <h2 className="text-lg font-bold text-[#1A1208] mb-6">Top Selling (This Week)</h2>
          {data.topSelling.length === 0 ? (
            <div className="text-center py-8 text-gray-500">Not enough data yet.</div>
          ) : (
            <div className="space-y-4">
              {data.topSelling.map((item, idx) => (
                <div key={item.id} className="flex items-center justify-between pb-4 border-b border-gray-50 last:border-0 last:pb-0">
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-orange-100 text-[#E8640C] font-bold flex items-center justify-center shrink-0">
                      #{idx + 1}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-[#1A1208] line-clamp-1">{item.name}</div>
                      <div className="text-xs text-gray-500">{item.count} orders</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-sm text-[#2D6A4F]">₹{item.revenue}</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

      </div>

      {/* Revenue Chart */}
      <div className="bg-white rounded-2xl shadow-sm border border-orange-100 p-6">
        <h2 className="text-lg font-bold text-[#1A1208] mb-6">Revenue (Last 7 Days)</h2>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data.revenueData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="day" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dx={-10} tickFormatter={(val) => `₹${val}`} />
              <Tooltip 
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                formatter={(value) => [`₹${value}`, 'Revenue']}
              />
              <Line type="monotone" dataKey="revenue" stroke="#E8640C" strokeWidth={3} dot={{r: 4, fill: '#E8640C'}} activeDot={{r: 6}} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};

export default RestaurantDashboardPage;
