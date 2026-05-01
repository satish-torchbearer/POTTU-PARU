import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import MealPlanModal from '../../../components/restaurant/MealPlanModal';

const RestaurantMealPlansPage = () => {
  const [plans, setPlans] = useState([]);
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState(null);

  const fetchPlans = async () => {
    try {
      const { data } = await api.get('/restaurant/meal-plans');
      if (data.success) {
        setPlans(data.data);
      }
    } catch (error) {
      console.error('Failed to load meal plans', error);
    }
  };

  const fetchMenu = async () => {
    try {
      const { data } = await api.get('/restaurant/menu');
      if (data.success) {
        setMenuItems(data.data);
      }
    } catch (error) {
      console.error('Failed to load menu', error);
    }
  };

  useEffect(() => {
    Promise.all([fetchPlans(), fetchMenu()]).finally(() => setLoading(false));
  }, []);

  const openModal = (plan = null) => {
    setEditingPlan(plan);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingPlan(null);
    setIsModalOpen(false);
  };

  const handleSave = async (formData) => {
    try {
      if (editingPlan) {
        await api.put(`/restaurant/meal-plans/${editingPlan._id}`, formData);
      } else {
        await api.post('/restaurant/meal-plans', formData);
      }
      closeModal();
      fetchPlans();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save plan');
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/restaurant/meal-plans/${id}/toggle`);
      fetchPlans();
    } catch (error) {
      alert('Failed to toggle status');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading meal plans...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', borderBottom: '1px solid #E5E7EB', paddingBottom: '24px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ color: '#EA580C' }}>🍱</span> Meal Plans
          </h1>
          <p style={{ color: '#4B5563', margin: 0, fontSize: '1rem' }}>
            Create and manage subscription menus to guarantee recurring revenue.
          </p>
        </div>
        <button 
          onClick={() => openModal()}
          style={{ backgroundColor: '#111827', color: '#FFFFFF', padding: '12px 24px', borderRadius: '8px', fontWeight: 800, border: 'none', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)' }}
        >
          + Create Plan
        </button>
      </div>

      {plans.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '80px 24px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
          <div style={{ fontSize: '4rem', marginBottom: '24px' }}>🍽️</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: '0 0 12px 0' }}>No Meal Plans yet</h2>
          <p style={{ color: '#6B7280', maxWidth: '400px', margin: '0 0 32px 0', lineHeight: 1.5 }}>Offer 5-day or 7-day subscriptions to guarantee recurring revenue and help your customers plan their week efficiently.</p>
          <button 
            onClick={() => openModal()} 
            style={{ backgroundColor: '#EA580C', color: '#FFFFFF', padding: '14px 32px', borderRadius: '8px', fontWeight: 800, border: 'none', cursor: 'pointer', boxShadow: '0 4px 6px -1px rgba(234, 88, 12, 0.2)' }}
          >
            Create your first plan
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
          {plans.map(plan => (
            <div key={plan._id} style={{ 
              backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', 
              boxShadow: plan.isActive ? '0 4px 6px -1px rgba(0,0,0,0.05)' : 'none', 
              opacity: plan.isActive ? 1 : 0.65, display: 'flex', flexDirection: 'column', overflow: 'hidden',
              transition: 'all 0.2s ease'
            }}>
              
              {/* Card Header */}
              <div style={{ padding: '20px', borderBottom: '1px solid #E5E7EB', backgroundColor: plan.isActive ? '#FFF7ED' : '#F9FAFB' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                  <h3 style={{ margin: 0, fontWeight: 800, fontSize: '1.125rem', color: '#111827' }}>{plan.name}</h3>
                  <div style={{ fontWeight: 800, color: '#EA580C', fontSize: '1.25rem' }}>₹{plan.price}</div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', fontWeight: 700, color: '#6B7280' }}>
                  <span>📅</span> {plan.duration} Days Plan
                </div>
              </div>
              
              {/* Card Content */}
              <div style={{ padding: '20px', flex: 1 }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 800, textTransform: 'uppercase', letterSpacing: '0.05em', color: '#9CA3AF', marginBottom: '16px' }}>Daily Schedule</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                  {plan.schedule?.slice(0,3).map((s, idx) => {
                    const item = menuItems.find(m => m._id === s.menuItemId);
                    return (
                      <div key={idx} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                        <span style={{ fontSize: '0.875rem', color: '#374151', display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          <span style={{ fontWeight: 800, color: '#9CA3AF' }}>D{s.day}</span> 
                          <span style={{ fontWeight: 600 }}>{item ? item.name : 'Unknown Item'}</span>
                        </span>
                        <span style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 700, fontFamily: 'monospace' }}>{s.deliveryTime}</span>
                      </div>
                    );
                  })}
                  {plan.duration > 3 && (
                    <div style={{ fontSize: '0.75rem', textAlign: 'center', color: '#9CA3AF', fontWeight: 800, marginTop: '8px', fontStyle: 'italic' }}>
                      ... and {plan.duration - 3} more days
                    </div>
                  )}
                </div>
              </div>

              {/* Card Footer */}
              <div style={{ padding: '16px', borderTop: '1px solid #E5E7EB', backgroundColor: '#F9FAFB', display: 'flex', gap: '12px' }}>
                <button 
                  onClick={() => handleToggle(plan._id)}
                  style={{
                    flex: 1, padding: '10px', borderRadius: '8px', fontWeight: 800, fontSize: '0.875rem', cursor: 'pointer', transition: 'all 0.2s',
                    backgroundColor: plan.isActive ? '#FFFFFF' : '#EA580C',
                    color: plan.isActive ? '#374151' : '#FFFFFF',
                    border: plan.isActive ? '1px solid #D1D5DB' : '1px solid transparent'
                  }}
                >
                  {plan.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button 
                  onClick={() => openModal(plan)} 
                  style={{ padding: '10px 24px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', color: '#374151', borderRadius: '8px', fontSize: '0.875rem', fontWeight: 800, cursor: 'pointer', transition: 'background 0.2s' }}
                >
                  Edit
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {isModalOpen && (
        <MealPlanModal 
          plan={editingPlan} 
          menuItems={menuItems} 
          onClose={closeModal} 
          onSave={handleSave} 
        />
      )}
    </div>
  );
};

export default RestaurantMealPlansPage;
