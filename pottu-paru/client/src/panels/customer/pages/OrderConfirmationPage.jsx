import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useCart } from '../../../context/CartContext';
import api from '../../../utils/api';

const OrderConfirmationPage = () => {
  const { orderId } = useParams();
  const { clearCart } = useCart();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Clear cart immediately on successful landing
    clearCart();

    // Fetch order details
    const fetchOrder = async () => {
      try {
        const { data } = await api.get(`/customer/orders/${orderId}`);
        if (data.success) {
          setOrder(data.data);
        }
      } catch (err) {
        console.error("Failed to load order", err);
      } finally {
        setLoading(false);
      }
    };

    fetchOrder();
  }, [orderId, clearCart]);

  if (loading) {
    return <div className="min-h-[60vh] flex items-center justify-center">Loading...</div>;
  }

  if (!order) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-center p-4">
        <h2 className="text-2xl font-bold mb-2">Order Not Found</h2>
        <Link to="/" className="text-brand-primary font-medium">Return Home</Link>
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-gray-50 flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full bg-white rounded-2xl shadow-sm border border-gray-100 p-8 text-center animate-fade-in-up">
        
        {/* Animated Checkmark */}
        <div className="w-20 h-20 mx-auto bg-green-100 rounded-full flex items-center justify-center mb-6">
          <svg className="w-10 h-10 text-green-500 animate-bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h2 className="text-3xl font-extrabold text-gray-900 mb-2">Order Placed!</h2>
        <p className="text-gray-500 mb-6">Your food is being prepared.</p>

        <div className="bg-gray-50 rounded-xl p-4 text-left mb-6 border border-gray-100">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-gray-500 font-bold uppercase tracking-wider">Order ID</span>
            <span className="text-sm font-mono text-gray-900 font-medium bg-gray-200 px-2 py-0.5 rounded">{order._id.substring(0, 8).toUpperCase()}</span>
          </div>
          
          <div className="mb-3">
            <div className="text-xs text-gray-500 font-bold uppercase tracking-wider mb-1">From</div>
            <div className="font-bold text-gray-900">{order.restaurantId?.name || 'Restaurant'}</div>
          </div>

          <div className="flex justify-between items-center pt-3 border-t border-gray-200">
            <span className="font-bold text-gray-900">Total Paid</span>
            <span className="font-extrabold text-brand-primary text-lg">₹{order.totalAmount}</span>
          </div>
          <div className="text-right text-xs text-gray-500 mt-1 uppercase font-medium">
            Via {order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Online Payment'}
          </div>
        </div>

        <div className="flex flex-col gap-2 mb-8 text-left">
          <div className="bg-yellow-50 text-yellow-800 text-sm font-medium px-3 py-2 rounded-lg flex items-center gap-2">
            <span>🪙</span> +{order.coinsEarned || 0} coins added to wallet
          </div>
          <div className="bg-green-50 text-green-800 text-sm font-medium px-3 py-2 rounded-lg flex items-center gap-2">
            <span>🌿</span> {order.carbonFootprint || 0}g CO₂ for this order
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <Link to={`/orders/${order._id}/track`} className="w-full bg-brand-primary text-white font-bold py-3 rounded-lg hover:bg-brand-dark transition-colors">
            Track Order
          </Link>
          <Link to="/" className="w-full bg-gray-100 text-gray-900 font-bold py-3 rounded-lg hover:bg-gray-200 transition-colors">
            Back to Home
          </Link>
        </div>
      </div>
    </div>
  );
};

export default OrderConfirmationPage;
