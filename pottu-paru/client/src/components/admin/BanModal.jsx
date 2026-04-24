import React, { useState } from 'react';

const BanModal = ({ isOpen, onClose, onConfirm, actionType }) => {
  const [reason, setReason] = useState('');

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(reason);
    setReason('');
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in-up">
        <div className={`p-4 border-b ${actionType === 'ban' ? 'bg-red-50 border-red-100' : 'bg-gray-50 border-gray-100'}`}>
          <h2 className={`text-lg font-extrabold ${actionType === 'ban' ? 'text-red-700' : 'text-gray-900'}`}>
            {actionType === 'ban' ? 'Suspend User' : 'Other Action'}
          </h2>
        </div>
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Reason for Suspension *</label>
            <textarea
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-red-500 focus:border-red-500"
              rows="3"
              placeholder="Violation of terms..."
            ></textarea>
            {actionType === 'ban' && (
              <p className="text-xs text-red-500 mt-2 font-bold">⚠️ User will be notified and lose access immediately.</p>
            )}
          </div>
          <div className="flex justify-end gap-3 pt-2">
            <button type="button" onClick={onClose} className="px-4 py-2 font-bold text-gray-600 hover:bg-gray-100 rounded-lg transition-colors">Cancel</button>
            <button type="submit" className={`px-4 py-2 font-bold text-white rounded-lg transition-colors shadow-sm ${actionType === 'ban' ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1A1208] hover:bg-black'}`}>
              Confirm Action
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default BanModal;
