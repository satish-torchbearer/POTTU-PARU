import React, { useState, useEffect } from 'react';

const MealPlanModal = ({ plan, menuItems, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    duration: 5,
    price: '',
    isActive: true,
    schedule: []
  });

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name,
        duration: plan.duration,
        price: plan.price,
        isActive: plan.isActive,
        schedule: plan.schedule || Array(plan.duration).fill({ day: 1, menuItemId: '', deliveryTime: '12:30' }).map((_, i) => ({ day: i + 1, menuItemId: '', deliveryTime: '12:30' }))
      });
    } else {
      setFormData(prev => ({
        ...prev,
        schedule: Array(5).fill(null).map((_, i) => ({ day: i + 1, menuItemId: '', deliveryTime: '12:30' }))
      }));
    }
  }, [plan]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleDurationChange = (duration) => {
    setFormData(prev => {
      let newSchedule = [...prev.schedule];
      if (duration > prev.schedule.length) {
        for (let i = prev.schedule.length; i < duration; i++) {
          newSchedule.push({ day: i + 1, menuItemId: '', deliveryTime: '12:30' });
        }
      } else {
        newSchedule = newSchedule.slice(0, duration);
      }
      return { ...prev, duration, schedule: newSchedule };
    });
  };

  const handleScheduleChange = (index, field, value) => {
    setFormData(prev => {
      const newSchedule = [...prev.schedule];
      newSchedule[index] = { ...newSchedule[index], [field]: value };
      return { ...prev, schedule: newSchedule };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    onSave(formData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-xl font-extrabold text-[#1A1208]">
            {plan ? 'Edit Meal Plan' : 'Create Meal Plan'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Plan Name *</label>
                <input required type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Office Lunch Week Plan" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Total Price (₹) *</label>
                <input required type="number" name="price" value={formData.price} onChange={handleChange} min="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">Duration</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="duration" value={5} checked={Number(formData.duration) === 5} onChange={() => handleDurationChange(5)} className="text-[#E8640C] focus:ring-[#E8640C]" />
                    <span className="font-bold">5 Days (Mon-Fri)</span>
                  </label>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input type="radio" name="duration" value={7} checked={Number(formData.duration) === 7} onChange={() => handleDurationChange(7)} className="text-[#E8640C] focus:ring-[#E8640C]" />
                    <span className="font-bold">7 Days</span>
                  </label>
                </div>
              </div>

              <div className="pt-2">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} className="w-5 h-5 text-[#E8640C] rounded focus:ring-[#E8640C]" />
                  <span className="font-bold text-gray-900">Plan is Active & Visible</span>
                </label>
              </div>
            </div>

            {/* Schedule Config */}
            <div className="space-y-3 max-h-[300px] overflow-y-auto custom-scrollbar p-2 bg-gray-50 border border-gray-200 rounded-xl">
              <h3 className="font-bold text-[#1A1208] mb-2 sticky top-0 bg-gray-50 pb-2 border-b border-gray-200">Daily Configuration</h3>
              {formData.schedule.map((dayConfig, index) => (
                <div key={index} className="bg-white p-3 rounded-lg border border-gray-200 shadow-sm">
                  <div className="font-bold text-sm text-[#E8640C] mb-2">Day {dayConfig.day}</div>
                  <div className="grid grid-cols-3 gap-2">
                    <div className="col-span-2">
                      <select 
                        required
                        value={dayConfig.menuItemId} 
                        onChange={(e) => handleScheduleChange(index, 'menuItemId', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-[#E8640C]"
                      >
                        <option value="">Select Item</option>
                        {menuItems.map(item => (
                          <option key={item._id} value={item._id}>{item.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-1">
                      <input 
                        type="time" 
                        required
                        value={dayConfig.deliveryTime} 
                        onChange={(e) => handleScheduleChange(index, 'deliveryTime', e.target.value)}
                        className="w-full px-2 py-1.5 text-sm border border-gray-300 rounded focus:ring-[#E8640C]"
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

          </div>

          <div className="border-t border-gray-100 pt-6 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-lg font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg font-bold text-white bg-[#1A1208] hover:bg-black transition-colors">Save Plan</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MealPlanModal;
