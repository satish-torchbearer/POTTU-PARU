import React, { useState, useEffect } from 'react';

const PromoModal = ({ promo, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    code: '',
    discountType: 'flat',
    discountValue: '',
    minOrderValue: 0,
    maxUses: 100,
    validFrom: new Date().toISOString().split('T')[0],
    validTo: new Date(Date.now() + 30*24*60*60*1000).toISOString().split('T')[0],
    isActive: true
  });

  useEffect(() => {
    if (promo) {
      setFormData({
        ...promo,
        validFrom: new Date(promo.validFrom).toISOString().split('T')[0],
        validTo: new Date(promo.validTo).toISOString().split('T')[0],
      });
    }
  }, [promo]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-lg overflow-hidden my-8">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-xl font-extrabold text-[#1A1208]">
            {promo ? 'Edit Promo Code' : 'Create Promo Code'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Promo Code *</label>
            <input required type="text" name="code" value={formData.code} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C] uppercase" placeholder="e.g. WELCOME50" />
          </div>
          
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Type *</label>
              <select required name="discountType" value={formData.discountType} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]">
                <option value="flat">Flat Amount (₹)</option>
                <option value="percentage">Percentage (%)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Value *</label>
              <input required type="number" name="discountValue" value={formData.discountValue} onChange={handleChange} min="1" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Min Order (₹)</label>
              <input type="number" name="minOrderValue" value={formData.minOrderValue} onChange={handleChange} min="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Max Uses</label>
              <input type="number" name="maxUses" value={formData.maxUses} onChange={handleChange} min="1" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]" />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Valid From *</label>
              <input required type="date" name="validFrom" value={formData.validFrom} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]" />
            </div>
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Valid To *</label>
              <input required type="date" name="validTo" value={formData.validTo} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C]" />
            </div>
          </div>

          <div className="pt-2">
            <label className="flex items-center gap-3 cursor-pointer">
              <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} className="w-5 h-5 text-[#E8640C] rounded focus:ring-[#E8640C]" />
              <span className="font-bold text-gray-900">Code is Active</span>
            </label>
          </div>

          <div className="border-t border-gray-100 pt-6 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-lg font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg font-bold text-white bg-[#1A1208] hover:bg-black transition-colors">Save Promo</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default PromoModal;
