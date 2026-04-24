import React, { useEffect, useState } from 'react';
import api from '../../../utils/api';

const AgentHistoryPage = () => {
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const { data } = await api.get('/agent/history');
        if (data.success) {
          setHistory(data.data);
        }
      } catch (error) {
        console.error('Failed to fetch history', error);
      } finally {
        setLoading(false);
      }
    };
    fetchHistory();
  }, []);

  if (loading) return <div className="p-8 text-center text-gray-500">Loading history...</div>;

  const totalEarnings = history.reduce((acc, order) => acc + (order.deliveryFee || 40), 0);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
        <h1 className="text-2xl font-extrabold text-gray-900">Delivery History</h1>
        <div className="bg-green-50 border border-green-200 text-green-800 px-4 py-2 rounded-xl font-bold flex items-center gap-2">
          <span className="text-xl">💰</span> Lifetime Earnings: ₹{totalEarnings}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="text-6xl mb-4">📝</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No deliveries yet</h2>
          <p className="text-gray-500">Your completed deliveries will appear here.</p>
        </div>
      ) : (
        <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-gray-50 border-b border-gray-100">
                  <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Date</th>
                  <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Restaurant</th>
                  <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider">Customer Area</th>
                  <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-right">Earnings</th>
                  <th className="p-4 text-xs font-bold text-gray-500 uppercase tracking-wider text-center">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {history.map(order => (
                  <tr key={order._id} className="hover:bg-gray-50/50 transition-colors">
                    <td className="p-4 text-sm text-gray-900 font-medium">
                      {new Date(order.createdAt).toLocaleDateString()}<br/>
                      <span className="text-gray-500 font-normal">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                    </td>
                    <td className="p-4 text-sm text-gray-900 font-bold">{order.restaurantId?.name || 'Unknown'}</td>
                    <td className="p-4 text-sm text-gray-600">{order.deliveryAddress?.city} - {order.deliveryAddress?.pincode}</td>
                    <td className="p-4 text-sm font-extrabold text-brand-primary text-right">₹{order.deliveryFee || 40}</td>
                    <td className="p-4 text-center">
                      <span className="inline-block bg-green-100 text-green-800 text-xs px-2 py-1 rounded font-bold uppercase">
                        {order.status}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AgentHistoryPage;
