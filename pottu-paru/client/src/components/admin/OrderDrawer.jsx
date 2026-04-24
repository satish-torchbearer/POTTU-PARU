import React from 'react';

const OrderDrawer = ({ order, onClose, onRefund, onForceComplete }) => {
  if (!order) return null;

  const STATUS_COLORS = {
    pending: 'bg-red-100 text-red-700 border-red-200',
    confirmed: 'bg-blue-100 text-blue-700 border-blue-200',
    preparing: 'bg-yellow-100 text-yellow-700 border-yellow-200',
    ready: 'bg-orange-100 text-orange-700 border-orange-200',
    'picked-up': 'bg-purple-100 text-purple-700 border-purple-200',
    delivered: 'bg-green-100 text-green-700 border-green-200',
    cancelled: 'bg-gray-100 text-gray-700 border-gray-200'
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 transition-opacity" onClick={onClose}></div>
      <div className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
          <div>
            <div className="text-xs font-bold text-gray-400 uppercase mb-1">Order Details</div>
            <h2 className="text-xl font-extrabold text-[#1A1208] font-mono tracking-tighter">
              #{order._id.substring(18).toUpperCase()}
            </h2>
            <div className="mt-2 flex gap-2">
              <span className={`px-2 py-0.5 border rounded text-[10px] font-bold uppercase ${STATUS_COLORS[order.status]}`}>
                {order.status}
              </span>
              <span className="px-2 py-0.5 bg-gray-200 text-gray-700 rounded text-[10px] font-bold uppercase">
                {order.paymentMethod}
              </span>
              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${order.paymentStatus === 'paid' ? 'bg-green-100 text-green-700' : order.paymentStatus === 'refunded' ? 'bg-purple-100 text-purple-700' : 'bg-amber-100 text-amber-700'}`}>
                {order.paymentStatus}
              </span>
            </div>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 text-2xl font-bold leading-none">&times;</button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
          
          <div className="bg-white border border-gray-100 rounded-xl shadow-sm p-4 text-sm space-y-3">
            <div className="flex justify-between items-center border-b border-gray-50 pb-2">
              <span className="font-bold text-gray-500">Date</span>
              <span className="font-bold text-gray-900">{new Date(order.createdAt).toLocaleString()}</span>
            </div>
            {order.paymentDetails?.razorpayPaymentId && (
              <div className="flex justify-between items-center border-b border-gray-50 pb-2">
                <span className="font-bold text-gray-500">Payment ID</span>
                <span className="font-mono text-gray-900 text-xs">{order.paymentDetails.razorpayPaymentId}</span>
              </div>
            )}
            <div className="flex justify-between items-center">
              <span className="font-bold text-gray-500">Coins Earned</span>
              <span className="font-bold text-yellow-600">+{order.coinsEarned} 🪙</span>
            </div>
          </div>

          {/* Involved Parties */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
              <div className="text-[10px] font-bold text-gray-400 uppercase tracking-widest mb-1">Customer</div>
              <div className="font-bold text-gray-900">{order.userId?.name || 'Unknown'}</div>
              <div className="text-xs text-gray-500">{order.userId?.phone}</div>
            </div>
            <div className="bg-orange-50 p-3 rounded-xl border border-orange-100">
              <div className="text-[10px] font-bold text-orange-400 uppercase tracking-widest mb-1">Restaurant</div>
              <div className="font-bold text-gray-900">{order.restaurantId?.name || 'Unknown'}</div>
            </div>
            {order.agentId && (
              <div className="bg-blue-50 p-3 rounded-xl border border-blue-100 col-span-2">
                <div className="text-[10px] font-bold text-blue-400 uppercase tracking-widest mb-1">Agent</div>
                <div className="font-bold text-gray-900 flex justify-between">
                  <span>{order.agentId.name}</span>
                  <span>📞 {order.agentId.phone}</span>
                </div>
              </div>
            )}
          </div>

          {/* Items */}
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Order Items</h3>
            <div className="space-y-3">
              {order.items.map((item, idx) => (
                <div key={idx} className="flex justify-between items-start text-sm">
                  <div className="flex gap-2">
                    <div className="bg-gray-100 w-6 h-6 rounded flex items-center justify-center font-bold text-xs">{item.quantity}x</div>
                    <div>
                      <div className="font-bold text-gray-800">{item.name}</div>
                      {item.price && <div className="text-xs text-gray-500">₹{item.price} each</div>}
                    </div>
                  </div>
                  <div className="font-bold text-gray-900">₹{(item.price * item.quantity).toLocaleString()}</div>
                </div>
              ))}
            </div>
            <div className="mt-4 pt-4 border-t border-dashed border-gray-200">
              <div className="flex justify-between items-center text-lg">
                <span className="font-bold text-gray-900">Total</span>
                <span className="font-extrabold text-[#E8640C]">₹{order.totalAmount?.toLocaleString()}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 space-y-3">
          {order.paymentStatus === 'paid' && order.paymentMethod === 'online' && order.status !== 'delivered' && (
            <button onClick={() => onRefund(order)} className="w-full bg-white text-red-600 border border-red-200 font-bold py-3 rounded-xl hover:bg-red-50 transition-colors shadow-sm">
              Issue Refund via Razorpay
            </button>
          )}
          {['pending', 'confirmed', 'preparing', 'ready', 'picked-up'].includes(order.status) && (
            <button onClick={() => onForceComplete(order._id)} className="w-full bg-[#1A1208] text-white font-bold py-3 rounded-xl hover:bg-black transition-colors shadow-md">
              Force Complete Order
            </button>
          )}
        </div>

      </div>
    </>
  );
};

export default OrderDrawer;
