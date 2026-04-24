import React, { useState } from 'react';

const CoinsCampaignModal = ({ isOpen, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    amount: '',
    targetAll: true,
  });

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave({
      name: formData.name,
      amount: Number(formData.amount),
      userIds: formData.targetAll ? [] : null // if targetAll is true, send empty array to target all users. If false, we aren't supporting specific user selection in this MVP UI, so we could just say "targetAll only" for now.
    });
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md overflow-hidden animate-fade-in-up">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-yellow-50">
          <h2 className="text-xl font-extrabold text-yellow-800 flex items-center gap-2">
            <span>🪙</span> Launch Coins Campaign
          </h2>
          <button onClick={onClose} className="text-yellow-600 hover:text-yellow-900 text-2xl font-bold leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Campaign Name *</label>
            <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-yellow-500 focus:border-yellow-500" placeholder="e.g. Diwali Bonus 2026" />
          </div>

          <div>
            <label className="block text-sm font-bold text-gray-700 mb-2">Bonus Amount (Coins) *</label>
            <input required type="number" name="amount" value={formData.amount} onChange={handleChange} min="1" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-yellow-500 focus:border-yellow-500" placeholder="e.g. 500" />
          </div>

          <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" name="targetAll" checked={formData.targetAll} disabled className="w-5 h-5 text-yellow-500 rounded focus:ring-yellow-500" />
              <div>
                <span className="font-bold text-gray-900 block">Target All Active Customers</span>
                <span className="text-xs text-gray-500">Currently limited to platform-wide campaigns.</span>
              </div>
            </label>
          </div>

          <div className="border-t border-gray-100 pt-4 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-lg font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg font-bold text-yellow-900 bg-yellow-400 hover:bg-yellow-500 transition-colors shadow-sm">Launch Campaign</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CoinsCampaignModal;
