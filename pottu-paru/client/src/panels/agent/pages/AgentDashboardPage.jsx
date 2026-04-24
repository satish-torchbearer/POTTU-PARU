import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../../../utils/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

const AgentDashboardPage = () => {
  const [stats, setStats] = useState(null);
  const [earningsData, setEarningsData] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = async () => {
    try {
      const [statsRes, earningsRes] = await Promise.all([
        api.get('/agent/dashboard'),
        api.get('/agent/earnings')
      ]);
      
      if (statsRes.data.success) setStats(statsRes.data.data);
      if (earningsRes.data.success) setEarningsData(earningsRes.data.data);
    } catch (error) {
      console.error('Failed to load dashboard', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const toggleAvailability = async () => {
    try {
      const { data } = await api.patch('/agent/availability', { isAvailable: !stats.isAvailable });
      if (data.success) {
        setStats({ ...stats, isAvailable: data.data.isAvailable });
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to update status');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading Dashboard...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Dashboard</h1>
        
        <div className="flex items-center gap-3 bg-white px-4 py-2 rounded-xl shadow-sm border border-gray-100">
          <span className="text-sm font-bold text-gray-700">Status:</span>
          <button 
            onClick={toggleAvailability}
            className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none ${stats.isAvailable ? 'bg-green-500' : 'bg-gray-300'}`}
          >
            <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${stats.isAvailable ? 'translate-x-6' : 'translate-x-1'}`} />
          </button>
          <span className={`text-sm font-bold ${stats.isAvailable ? 'text-green-600' : 'text-gray-500'}`}>
            {stats.isAvailable ? 'Available' : 'Offline'}
          </span>
        </div>
      </div>

      {/* Top Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Today's Earnings</div>
          <div className="text-3xl font-extrabold text-brand-primary">₹{stats.todaysEarnings}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Today's Deliveries</div>
          <div className="text-3xl font-extrabold text-gray-900">{stats.todaysDeliveries}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-gray-500 text-xs font-bold uppercase tracking-wider mb-1">Average Rating</div>
          <div className="text-3xl font-extrabold text-yellow-500">{stats.averageRating} <span className="text-lg">⭐</span></div>
        </div>
      </div>

      {/* Active Order Banner */}
      {stats.activeOrder && (
        <div className="bg-brand-primary text-white rounded-2xl shadow-md p-6 mb-8 relative overflow-hidden">
          <div className="absolute -right-10 -top-10 text-9xl opacity-10">🛵</div>
          <div className="relative z-10">
            <span className="bg-white/20 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider mb-4 inline-block">Active Delivery</span>
            <h2 className="text-2xl font-bold mb-1">Order from {stats.activeOrder.restaurantId?.name}</h2>
            <p className="opacity-90 mb-6 max-w-md">You are currently handling an active delivery. Head over to the active map to manage it.</p>
            <Link to="/agent/active-delivery" className="bg-white text-brand-primary px-6 py-2.5 rounded-lg font-bold shadow-sm hover:bg-gray-50 transition-colors inline-flex items-center gap-2">
              View Map <span>→</span>
            </Link>
          </div>
        </div>
      )}

      {/* Earnings Chart */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-6">Earnings (Last 7 Days)</h3>
        <div className="h-[300px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={earningsData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
              <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
              <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dx={-10} tickFormatter={(value) => `₹${value}`} />
              <Tooltip 
                cursor={{fill: '#f3f4f6'}} 
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
              />
              <Bar dataKey="earnings" fill="#E8490F" radius={[4, 4, 0, 0]} barSize={40} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

    </div>
  );
};

export default AgentDashboardPage;
