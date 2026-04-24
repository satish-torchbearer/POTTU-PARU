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
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex justify-between items-center mb-8 pb-6 border-b border-gray-200">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">🍱</span> Meal Plans
          </h1>
          <p className="text-gray-600">Create and manage 5-day or 7-day subscription menus for your customers.</p>
        </div>
        <button 
          onClick={() => openModal()}
          className="bg-[#1A1208] text-white px-6 py-3 rounded-xl font-bold hover:bg-black transition-colors shadow-sm"
        >
          + Create Plan
        </button>
      </div>

      {plans.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-12 text-center shadow-sm">
          <div className="text-6xl mb-4">🍽️</div>
          <h2 className="text-xl font-bold text-[#1A1208] mb-2">No Meal Plans yet</h2>
          <p className="text-gray-500 mb-6 max-w-md mx-auto">Offer subscriptions to guarantee recurring revenue and help customers plan their week.</p>
          <button onClick={() => openModal()} className="bg-[#E8640C] text-white px-6 py-2.5 rounded-lg font-bold shadow-sm hover:bg-orange-600 transition-colors">Create your first plan</button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {plans.map(plan => (
            <div key={plan._id} className={`bg-white rounded-2xl border ${plan.isActive ? 'border-orange-200 shadow-md' : 'border-gray-200 opacity-70'} overflow-hidden flex flex-col`}>
              <div className={`p-4 border-b ${plan.isActive ? 'bg-orange-50 border-orange-100' : 'bg-gray-50 border-gray-100'}`}>
                <div className="flex justify-between items-start mb-1">
                  <h3 className="font-extrabold text-lg text-gray-900 line-clamp-1">{plan.name}</h3>
                  <div className="font-extrabold text-[#E8640C] text-lg">₹{plan.price}</div>
                </div>
                <div className="flex items-center gap-2 text-sm font-bold text-gray-500">
                  <span>📅</span> {plan.duration} Days Plan
                </div>
              </div>
              
              <div className="p-4 flex-1">
                <div className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Daily Schedule</div>
                <div className="space-y-2">
                  {plan.schedule?.slice(0,3).map((s, idx) => {
                    const item = menuItems.find(m => m._id === s.menuItemId);
                    return (
                      <div key={idx} className="flex justify-between text-sm items-center">
                        <span className="text-gray-700 truncate mr-2"><span className="font-bold text-gray-400 mr-1">D{s.day}</span> {item ? item.name : 'Unknown Item'}</span>
                        <span className="text-gray-500 font-mono text-xs">{s.deliveryTime}</span>
                      </div>
                    );
                  })}
                  {plan.duration > 3 && (
                    <div className="text-xs text-center text-gray-400 font-bold italic pt-1">... and {plan.duration - 3} more days</div>
                  )}
                </div>
              </div>

              <div className="p-4 border-t border-gray-100 flex gap-2 mt-auto bg-gray-50">
                <button 
                  onClick={() => handleToggle(plan._id)}
                  className={`flex-1 text-xs font-bold py-2 rounded-lg border ${plan.isActive ? 'bg-white text-gray-700 border-gray-300 hover:bg-gray-100' : 'bg-[#E8640C] text-white border-[#E8640C] hover:bg-orange-600'}`}
                >
                  {plan.isActive ? 'Deactivate' : 'Activate'}
                </button>
                <button onClick={() => openModal(plan)} className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-100 shadow-sm">Edit</button>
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
