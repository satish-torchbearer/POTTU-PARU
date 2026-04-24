import React, { useState } from 'react';

const RefundModal = ({ isOpen, onClose, onConfirm, maxRefundAmount }) => {
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(Number(amount), reason);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in-up">
        <div className="p-4 border-b bg-blue-50 border-blue-100">
          <h2 className="text-lg font-extrabold text-blue-800 flex items-center gap-2">
            <span>💸</span> Issue Refund
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100 flex justify-between items-center mb-2">
            <span className="text-sm font-bold text-gray-500">Max Refundable:</span>
            <span className="font-extrabold text-gray-900">₹{maxRefundAmount}</span>
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Refund Amount (₹) *</label>
            <input
              type="number"
              required
              min="1"
              max={maxRefundAmount}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              placeholder="e.g. 150"
            />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Reason for Refund *</label>
            <textarea
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-blue-500 focus:border-blue-500"
              rows="3"
              placeholder="Customer complained about..."
            ></textarea>
          </div>

          <div className="pt-2 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-4 py-2.5 font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
            <button type="submit" className="px-5 py-2.5 font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors shadow-sm">
              Process via Razorpay
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RefundModal;
