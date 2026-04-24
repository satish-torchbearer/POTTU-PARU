import React, { useEffect, useState } from 'react';
import api from '../../utils/api';

const OrderCard = ({ order, onStatusUpdate }) => {
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return 'bg-red-100 text-red-800';
      case 'confirmed': return 'bg-blue-100 text-blue-800';
      case 'preparing': return 'bg-yellow-100 text-yellow-800';
      case 'ready': return 'bg-orange-100 text-orange-800';
      case 'picked-up': return 'bg-purple-100 text-purple-800';
      case 'delivered': return 'bg-green-100 text-green-800';
      case 'cancelled': return 'bg-gray-100 text-gray-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const elapsedMins = Math.floor((new Date() - new Date(order.createdAt)) / 60000);

  const handleAction = (status) => {
    if (status === 'cancelled' && !rejectReason) {
      setShowRejectInput(true);
      return;
    }
    onStatusUpdate(order._id, status, rejectReason);
    setShowRejectInput(false);
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 mb-4">
      <div className="flex justify-between items-start mb-4 border-b border-gray-100 pb-4">
        <div>
          <div className="flex items-center gap-3 mb-1">
            <span className="font-extrabold text-lg text-gray-900">#{order._id.substring(order._id.length - 6).toUpperCase()}</span>
            <span className={`px-2 py-0.5 rounded text-xs font-bold uppercase ${getStatusColor(order.status)}`}>
              {order.status}
            </span>
          </div>
          <div className="text-sm text-gray-500">
            {new Date(order.createdAt).toLocaleTimeString()} • {elapsedMins} mins ago
          </div>
        </div>
        <div className="text-right">
          <div className="font-extrabold text-xl text-brand-primary">₹{order.totalAmount}</div>
          <div className="text-xs font-bold text-gray-500 uppercase">{order.paymentMethod}</div>
        </div>
      </div>

      <div className="mb-4">
        <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Customer</h4>
        <div className="text-sm font-medium text-gray-900">{order.customerId?.name || 'Customer'}</div>
      </div>

      <div className="mb-6">
        <h4 className="text-xs font-bold text-gray-500 uppercase mb-2">Items</h4>
        <ul className="space-y-1">
          {order.items.map((item, idx) => (
            <li key={idx} className="text-sm text-gray-700 flex justify-between">
              <span><span className="font-bold mr-2">{item.quantity}x</span> {item.name}</span>
              <span className="text-gray-500 font-medium">₹{item.price * item.quantity}</span>
            </li>
          ))}
        </ul>
      </div>

      {showRejectInput && (
        <div className="mb-4 p-3 bg-red-50 rounded-lg border border-red-100">
          <input 
            type="text" 
            placeholder="Reason for rejection..." 
            value={rejectReason}
            onChange={(e) => setRejectReason(e.target.value)}
            className="w-full px-3 py-2 border border-red-200 rounded mb-2 text-sm focus:outline-none focus:ring-1 focus:ring-red-500"
          />
          <div className="flex gap-2">
            <button onClick={() => handleAction('cancelled')} className="bg-red-600 text-white px-3 py-1.5 rounded text-sm font-bold">Confirm Reject</button>
            <button onClick={() => setShowRejectInput(false)} className="bg-gray-200 text-gray-700 px-3 py-1.5 rounded text-sm font-bold">Cancel</button>
          </div>
        </div>
      )}

      {/* Action Buttons based on status */}
      {!showRejectInput && (
        <div className="flex gap-2 flex-wrap">
          {order.status === 'pending' && (
            <>
              <button onClick={() => handleAction('confirmed')} className="bg-brand-primary text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm hover:bg-brand-dark">Confirm Order</button>
              <button onClick={() => handleAction('cancelled')} className="bg-gray-100 text-gray-700 px-4 py-2 rounded-lg font-bold text-sm hover:bg-red-50 hover:text-red-600 border border-gray-200">Reject</button>
            </>
          )}
          {order.status === 'confirmed' && (
            <button onClick={() => handleAction('preparing')} className="bg-blue-600 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm hover:bg-blue-700">Start Preparing</button>
          )}
          {order.status === 'preparing' && (
            <button onClick={() => handleAction('ready')} className="bg-orange-500 text-white px-4 py-2 rounded-lg font-bold text-sm shadow-sm hover:bg-orange-600">Mark as Ready</button>
          )}
          {(order.status === 'ready' || order.status === 'picked-up' || order.status === 'delivered') && (
            <div className="text-sm font-bold text-gray-400 italic">No action needed (Waiting on delivery agent)</div>
          )}
        </div>
      )}
    </div>
  );
};

export default OrderCard;
