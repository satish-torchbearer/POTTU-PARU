import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import { useSocket } from '../../../context/SocketContext';

const AgentPickupsPage = () => {
  const [pickups, setPickups] = useState([]);
  const [loading, setLoading] = useState(true);
  const [acceptingId, setAcceptingId] = useState(null);
  
  const { socket } = useSocket();
  const navigate = useNavigate();

  const fetchPickups = async () => {
    try {
      const { data } = await api.get('/agent/available-orders');
      if (data.success) {
        setPickups(data.data);
      }
    } catch (error) {
      console.error('Failed to fetch pickups', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPickups();

    // Listen for new orders becoming ready
    if (socket) {
      socket.on('order:available_for_pickup', () => {
        // Simple strategy: just refetch the list
        fetchPickups();
      });

      return () => {
        socket.off('order:available_for_pickup');
      };
    }
    
    // Fallback polling every 15s if socket isn't perfect
    const interval = setInterval(fetchPickups, 15000);
    return () => clearInterval(interval);
  }, [socket]);

  const handleAcceptOrder = async (orderId) => {
    try {
      setAcceptingId(orderId);
      const { data } = await api.patch(`/orders/${orderId}/assign-agent`);
      if (data.success) {
        navigate('/agent/active-delivery');
      }
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to accept order');
      fetchPickups(); // Refresh list as it might have been taken by someone else
    } finally {
      setAcceptingId(null);
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Scanning for nearby orders...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Available Pickups</h1>
        <button onClick={fetchPickups} className="text-sm font-bold text-brand-primary bg-brand-light/30 px-3 py-1.5 rounded-lg hover:bg-brand-light/50 transition-colors">
          Refresh
        </button>
      </div>

      {pickups.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 p-12 text-center shadow-sm">
          <div className="text-6xl mb-4">📍</div>
          <h2 className="text-xl font-bold text-gray-900 mb-2">No orders available right now</h2>
          <p className="text-gray-500 max-w-md mx-auto">Stay online! We will notify you as soon as a restaurant prepares an order near you.</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {pickups.map(order => (
            <div key={order._id} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-100 flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
              
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="bg-green-100 text-green-800 px-2 py-0.5 rounded text-xs font-bold uppercase tracking-wider">Ready for pickup</span>
                  <span className="text-xs text-gray-500 font-medium">{new Date(order.createdAt).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}</span>
                </div>
                
                <h3 className="text-lg font-bold text-gray-900 mb-1">{order.restaurantId?.name}</h3>
                <div className="text-sm text-gray-600 flex items-start gap-2 mb-2">
                  <span className="shrink-0 mt-0.5 text-gray-400">🏪</span>
                  <span className="line-clamp-2">{order.restaurantId?.address || 'Restaurant Address'}</span>
                </div>
                
                <div className="text-sm text-gray-600 flex items-start gap-2">
                  <span className="shrink-0 mt-0.5 text-gray-400">👤</span>
                  <span className="line-clamp-2">{order.deliveryAddress?.street}, {order.deliveryAddress?.city} {order.deliveryAddress?.pincode}</span>
                </div>
              </div>

              <div className="w-full md:w-auto flex flex-col gap-3 shrink-0">
                <div className="bg-gray-50 rounded-lg p-3 text-center border border-gray-100">
                  <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">Est. Delivery Payout</div>
                  <div className="text-2xl font-extrabold text-gray-900">₹{order.deliveryFee || 40}</div>
                </div>
                <button 
                  onClick={() => handleAcceptOrder(order._id)}
                  disabled={acceptingId === order._id}
                  className="w-full bg-brand-primary text-white py-3 px-6 rounded-lg font-bold hover:bg-brand-dark transition-colors shadow-sm disabled:opacity-50"
                >
                  {acceptingId === order._id ? 'Accepting...' : 'Accept Order'}
                </button>
              </div>

            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default AgentPickupsPage;
