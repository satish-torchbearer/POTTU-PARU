import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import ChefProfilePreview from '../../../components/restaurant/ChefProfilePreview';

const RestaurantChefProfilePage = () => {
  const [formData, setFormData] = useState({
    name: '',
    photo: '',
    experience: '',
    hometown: '',
    bio: '',
    signatureDish: ''
  });
  
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      try {
        const dashboardRes = await api.get('/restaurant/dashboard');
        if (dashboardRes.data.success && dashboardRes.data.data.restaurantId) {
          const resId = dashboardRes.data.data.restaurantId;
          const pubRes = await api.get(`/restaurants/${resId}`);
          if (pubRes.data.success && pubRes.data.data.chefProfile) {
            setFormData(prev => ({ ...prev, ...pubRes.data.data.chefProfile }));
          }
        }
        
        const menuRes = await api.get('/restaurant/menu');
        if (menuRes.data.success) {
          setMenuItems(menuRes.data.data.filter(item => item.isSignatureDish));
        }
      } catch (error) {
        console.error('Failed to load chef profile', error);
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    try {
      const { data } = await api.patch('/restaurant/chef-profile', formData);
      if (data.success) {
        setSuccessMsg('Chef Profile updated and published successfully!');
      }
    } catch (error) {
      alert('Failed to update chef profile');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 border-b border-gray-200 pb-6">
        <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
          <span className="text-[#E8640C]">👨‍🍳</span> Chef Profile
        </h1>
        <p className="text-gray-600">
          Personalize your restaurant's story. This card appears on your public menu page.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-12 items-start">
        
        {/* Form */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          
          {successMsg && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6 text-sm font-bold flex items-center gap-2">
              <span>✅</span> {successMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-5">
            
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Chef Name *</label>
              <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Photo URL (Cloudinary)</label>
              <input type="url" name="photo" value={formData.photo} onChange={handleChange} placeholder="https://..." className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Years of Experience</label>
                <input type="number" name="experience" value={formData.experience} onChange={handleChange} min="0" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-1">Hometown</label>
                <input type="text" name="hometown" value={formData.hometown} onChange={handleChange} placeholder="e.g. Lucknow" className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1 flex justify-between">
                Cooking Philosophy
                <span className="text-gray-400 font-normal">{formData.bio.length}/200</span>
              </label>
              <textarea 
                name="bio" 
                value={formData.bio} 
                onChange={handleChange} 
                maxLength="200" 
                rows="3" 
                placeholder="Every dish is made with the same love..."
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]"
              ></textarea>
            </div>

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-1">Signature Dish</label>
              <select 
                name="signatureDish" 
                value={formData.signatureDish} 
                onChange={handleChange}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]"
              >
                <option value="">-- Select a Signature Dish --</option>
                {menuItems.map(item => (
                  <option key={item._id} value={item.name}>{item.name}</option>
                ))}
              </select>
              <p className="text-xs text-gray-500 mt-1">Populated from menu items marked "⭐ Set as Signature Dish".</p>
            </div>

            <div className="pt-4 border-t border-gray-100">
              <button 
                type="submit" 
                disabled={loading}
                className="w-full bg-[#1A1208] text-white py-4 rounded-xl font-bold text-lg hover:bg-black transition-colors shadow-md disabled:opacity-50"
              >
                {loading ? 'Saving...' : 'Publish Profile'}
              </button>
            </div>

          </form>
        </div>

        {/* Live Preview */}
        <div className="sticky top-24">
          <h2 className="text-lg font-bold text-[#1A1208] mb-6 text-center">Live Preview</h2>
          <ChefProfilePreview chefProfile={formData} />
        </div>

      </div>
    </div>
  );
};

export default RestaurantChefProfilePage;
