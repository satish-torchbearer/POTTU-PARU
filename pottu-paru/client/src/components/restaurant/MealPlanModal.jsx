import React, { useState, useEffect } from 'react';
import ResponsiveModal from '../shared/ResponsiveModal';

const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'All Day'];
const SUBSCRIPTION_TYPES = ['Weekly', 'Monthly', 'Quarterly'];
const RENEWAL_TYPES = ['Auto-Renew', 'Manual Renewal'];

const MealPlanModal = ({ plan, menuItems, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    duration: 5,
    price: '',
    discountPercent: '',
    mealType: 'Lunch',
    subscriptionType: 'Weekly',
    renewalType: 'Auto-Renew',
    customNotes: '',
    refundPolicy: 'No refunds after 1st delivery',
    isActive: true,
    isRecommended: false,
    hasTrial: false,
    allowPause: false,
    limitedSeats: false,
    schedule: []
  });

  useEffect(() => {
    if (plan) {
      setFormData({
        name: plan.name || '',
        description: plan.description || '',
        duration: plan.duration || 5,
        price: plan.price || '',
        discountPercent: plan.discountPercent || '',
        mealType: plan.mealType || 'Lunch',
        subscriptionType: plan.subscriptionType || 'Weekly',
        renewalType: plan.renewalType || 'Auto-Renew',
        customNotes: plan.customNotes || '',
        refundPolicy: plan.refundPolicy || 'No refunds after 1st delivery',
        isActive: plan.isActive ?? true,
        isRecommended: plan.isRecommended || false,
        hasTrial: plan.hasTrial || false,
        allowPause: plan.allowPause || false,
        limitedSeats: plan.limitedSeats || false,
        schedule: plan.schedule || Array(plan.duration || 5).fill({ day: 1, menuItemId: '', deliveryTime: '12:30' }).map((_, i) => ({ day: i + 1, menuItemId: '', deliveryTime: '12:30' }))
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
    <ResponsiveModal isOpen={true} onClose={onClose} title={plan ? 'Edit Meal Plan Subscription' : 'Create Meal Plan Subscription'} maxWidth="1000px">
      <form id="meal-plan-form" onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '24px' }}>
        
        {/* Left Col - Plan Details */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Plan Name *</label>
            <input required type="text" name="name" value={formData.name} onChange={handleChange} placeholder="e.g. Office Lunch Week Plan" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }} />
          </div>
          
          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Description</label>
            <textarea name="description" value={formData.description} onChange={handleChange} rows="2" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem', resize: 'vertical' }}></textarea>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Total Price (₹) *</label>
              <input required type="number" name="price" value={formData.price} onChange={handleChange} min="0" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }} />
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Offer Discount (%)</label>
              <input type="number" name="discountPercent" value={formData.discountPercent} onChange={handleChange} min="0" max="100" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }} />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(100px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Duration</label>
              <select value={formData.duration} onChange={(e) => handleDurationChange(Number(e.target.value))} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}>
                <option value={5}>5 Days</option>
                <option value={7}>7 Days</option>
                <option value={14}>14 Days</option>
                <option value={30}>30 Days</option>
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Meal Type</label>
              <select name="mealType" value={formData.mealType} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}>
                {MEAL_TYPES.map(m => <option key={m} value={m}>{m}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Sub Type</label>
              <select name="subscriptionType" value={formData.subscriptionType} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}>
                {SUBSCRIPTION_TYPES.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: '12px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Renewal Type</label>
              <select name="renewalType" value={formData.renewalType} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}>
                {RENEWAL_TYPES.map(r => <option key={r} value={r}>{r}</option>)}
              </select>
            </div>
            <div>
              <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Refund Policy</label>
              <input type="text" name="refundPolicy" value={formData.refundPolicy} onChange={handleChange} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }} />
            </div>
          </div>

          <div>
            <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', marginBottom: '8px' }}>Custom Notes for Customers</label>
            <input type="text" name="customNotes" value={formData.customNotes} onChange={handleChange} placeholder="e.g. Delivery between 12 PM - 2 PM only" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }} />
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', marginTop: '8px', padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#111827' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>Plan is Active</span>
            </label>
            
            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" name="isRecommended" checked={formData.isRecommended} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#16A34A' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>👍 Recommended</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" name="hasTrial" checked={formData.hasTrial} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#EA580C' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>1-Day Trial Available</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" name="allowPause" checked={formData.allowPause} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#3B82F6' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>Allow Pause (Vacation)</span>
            </label>

            <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
              <input type="checkbox" name="limitedSeats" checked={formData.limitedSeats} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#DC2626' }} />
              <span style={{ fontSize: '0.875rem', fontWeight: 800, color: '#111827' }}>Limited Seats Left</span>
            </label>
          </div>

        </div>

        {/* Right Col - Schedule Config */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '12px', padding: '16px', display: 'flex', flexDirection: 'column', height: '100%', maxHeight: '500px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#111827', margin: '0 0 16px 0', paddingBottom: '16px', borderBottom: '1px solid #E5E7EB' }}>Daily Configuration</h3>
            
            <div style={{ flex: 1, overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '12px', paddingRight: '8px' }}>
              {formData.schedule.map((dayConfig, index) => (
                <div key={index} style={{ backgroundColor: '#FFFFFF', padding: '16px', borderRadius: '12px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}>
                  <div style={{ fontSize: '0.875rem', fontWeight: 800, color: '#EA580C', marginBottom: '12px' }}>Day {dayConfig.day}</div>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: '12px' }}>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.625rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', marginBottom: '4px' }}>Menu Item</label>
                      <select 
                        required
                        value={dayConfig.menuItemId} 
                        onChange={(e) => handleScheduleChange(index, 'menuItemId', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}
                      >
                        <option value="">Select Item...</option>
                        {menuItems.map(item => (
                          <option key={item._id} value={item._id}>{item.name}</option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.625rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', marginBottom: '4px' }}>Delivery Time</label>
                      <input 
                        type="time" 
                        required
                        value={dayConfig.deliveryTime} 
                        onChange={(e) => handleScheduleChange(index, 'deliveryTime', e.target.value)}
                        style={{ width: '100%', padding: '8px 12px', borderRadius: '6px', border: '1px solid #D1D5DB', fontSize: '0.875rem' }}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Form Footer Action Area inside Modal Body */}
        <div style={{ gridColumn: '1 / -1', display: 'flex', justifyContent: 'flex-end', gap: '12px', marginTop: '16px', paddingTop: '16px', borderTop: '1px solid #E5E7EB' }}>
          <button type="button" onClick={onClose} style={{ padding: '12px 24px', borderRadius: '8px', fontWeight: 800, color: '#4B5563', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', cursor: 'pointer' }}>
            Cancel
          </button>
          <button type="submit" form="meal-plan-form" style={{ padding: '12px 32px', borderRadius: '8px', fontWeight: 800, color: '#FFFFFF', backgroundColor: '#111827', border: 'none', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}>
            Save Plan
          </button>
        </div>
      </form>
    </ResponsiveModal>
  );
};

export default MealPlanModal;
