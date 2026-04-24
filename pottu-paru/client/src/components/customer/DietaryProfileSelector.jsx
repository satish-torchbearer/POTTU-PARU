import React, { useState, useEffect } from 'react';
import api from '../../utils/api';

const DIETARY_OPTIONS = [
  { id: 'diabetic', label: 'Diabetic', icon: '🩺', desc: 'Avoids sugar, maida, white rice' },
  { id: 'keto', label: 'Keto', icon: '🥩', desc: 'Avoids grains, high-carb items' },
  { id: 'jain', label: 'Jain', icon: '🌿', desc: 'Avoids onion, garlic, root veg' },
  { id: 'gluten-free', label: 'Gluten-Free', icon: '🌾', desc: 'Avoids wheat, maida, barley' },
  { id: 'dairy-free', label: 'Dairy-Free', icon: '🐄', desc: 'Avoids milk, cheese, butter' },
  { id: 'vegan', label: 'Vegan', icon: '🌱', desc: 'Avoids all animal products' },
  { id: 'low-sodium', label: 'Low Sodium', icon: '🧂', desc: 'Avoids high-salt dishes' },
  { id: 'nut-allergy', label: 'Nut Allergy', icon: '🥜', desc: 'Avoids nuts and nut oils' },
  { id: 'avoid-spicy', label: 'Avoid Spicy', icon: '🌶️', desc: 'Avoids highly spiced dishes' }
];

const DietaryProfileSelector = () => {
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Fetch current user profile to get existing dietaryProfile
    const fetchProfile = async () => {
      try {
        const res = await api.get('/customer/dashboard'); // Use dashboard to get user data
        if (res.data.success && res.data.user.dietaryProfile) {
          setSelected(res.data.user.dietaryProfile);
        }
      } catch (error) {
        console.error('Failed to load dietary profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const toggleOption = (id) => {
    setSelected(prev => 
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.patch('/customer/dietary-profile', { dietaryProfile: selected });
      setMessage('Dietary profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to save profile. Please try again.');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-4 text-center text-gray-500">Loading dietary profile...</div>;

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
      <div className="p-5 border-b border-gray-100 bg-gray-50 flex justify-between items-center">
        <div>
          <h3 className="font-extrabold text-[#1A1208] text-lg flex items-center gap-2">
            <span>🛡️</span> AI Dietary Safety Profile
          </h3>
          <p className="text-xs text-gray-500 mt-1">Select your restrictions. Our AI will automatically flag unsafe items across all menus.</p>
        </div>
        <button 
          onClick={saveProfile} 
          disabled={saving}
          className="bg-[#E8640C] text-white px-4 py-2 rounded-xl font-bold text-sm hover:bg-[#CC5500] transition-colors disabled:opacity-50"
        >
          {saving ? 'Saving...' : 'Save Profile'}
        </button>
      </div>

      <div className="p-6">
        {message && (
          <div className={`mb-4 p-3 rounded-lg text-sm font-bold ${message.includes('Failed') ? 'bg-red-50 text-red-700' : 'bg-green-50 text-green-700'}`}>
            {message}
          </div>
        )}
        
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
          {DIETARY_OPTIONS.map((option) => {
            const isSelected = selected.includes(option.id);
            return (
              <button
                key={option.id}
                onClick={() => toggleOption(option.id)}
                className={`p-4 rounded-xl border-2 text-left transition-all ${
                  isSelected 
                    ? 'border-[#E8640C] bg-orange-50/50' 
                    : 'border-gray-100 hover:border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-center gap-3 mb-2">
                  <span className="text-2xl">{option.icon}</span>
                  <span className="font-bold text-gray-900">{option.label}</span>
                </div>
                <p className="text-xs text-gray-500 leading-snug">{option.desc}</p>
                
                {isSelected && (
                  <div className="mt-3 flex justify-end">
                    <span className="bg-[#E8640C] text-white text-[10px] px-2 py-0.5 rounded font-bold uppercase tracking-widest">Active</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DietaryProfileSelector;
