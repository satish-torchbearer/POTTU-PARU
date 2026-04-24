import React, { useState, useEffect } from 'react';
import useAuth from '../../../hooks/useAuth';
import api from '../../../utils/api';

const AgentProfilePage = () => {
  const { user, checkAuth } = useAuth();
  const [formData, setFormData] = useState({
    vehicleType: '',
    upiId: '',
    photoUrl: ''
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');

  useEffect(() => {
    if (user?.agentProfile) {
      setFormData({
        vehicleType: user.agentProfile.vehicleType || '',
        upiId: user.agentProfile.upiId || '',
        photoUrl: user.agentProfile.photoUrl || ''
      });
    }
  }, [user]);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    try {
      const { data } = await api.patch('/agent/profile', formData);
      if (data.success) {
        setSuccessMsg('Profile updated successfully!');
        checkAuth(); // Refresh user in context
      }
    } catch (error) {
      alert('Failed to update profile');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <h1 className="text-2xl font-extrabold text-gray-900 mb-8">Agent Profile</h1>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        
        {/* Left Col - Identity */}
        <div className="md:col-span-1 space-y-6">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 text-center">
            <div className="w-24 h-24 mx-auto rounded-full bg-brand-light flex items-center justify-center overflow-hidden mb-4 border-4 border-white shadow-md">
              {formData.photoUrl ? (
                <img src={formData.photoUrl} alt="Agent" className="w-full h-full object-cover" />
              ) : (
                <span className="text-4xl">👤</span>
              )}
            </div>
            <h2 className="text-xl font-bold text-gray-900">{user?.name}</h2>
            <div className="inline-block mt-2 bg-yellow-100 text-yellow-800 text-xs px-2 py-1 rounded font-bold uppercase tracking-wider">
              {user?.averageRating || 4.8} ⭐ Rating
            </div>
            <div className="mt-4 pt-4 border-t border-gray-100 text-sm text-gray-500">
              <div className="mb-1">{user?.email}</div>
              <div>{user?.phone}</div>
            </div>
          </div>
        </div>

        {/* Right Col - Settings */}
        <div className="md:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-6 border-b border-gray-100 pb-4">Work Settings</h3>
            
            {successMsg && (
              <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6 text-sm font-medium">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleSave} className="space-y-5">
              
              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Vehicle Type</label>
                <div className="grid grid-cols-3 gap-3">
                  {['bike', 'cycle', 'foot'].map(type => (
                    <label key={type} className={`border rounded-lg p-3 flex flex-col items-center justify-center cursor-pointer transition-colors ${formData.vehicleType === type ? 'border-brand-primary bg-brand-light/20 ring-1 ring-brand-primary' : 'border-gray-200 hover:border-gray-300'}`}>
                      <input type="radio" name="vehicleType" value={type} checked={formData.vehicleType === type} onChange={handleChange} className="sr-only" />
                      <span className="text-2xl mb-1">{type === 'bike' ? '🏍️' : type === 'cycle' ? '🚲' : '🚶'}</span>
                      <span className="text-xs font-bold uppercase text-gray-700">{type}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Payout UPI ID</label>
                <input 
                  type="text" 
                  name="upiId" 
                  value={formData.upiId} 
                  onChange={handleChange}
                  placeholder="e.g. 9999999999@ybl" 
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-brand-primary focus:border-brand-primary"
                />
                <p className="text-xs text-gray-500 mt-1">Earnings will be transferred to this UPI ID weekly.</p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">Profile Photo URL (Cloudinary)</label>
                <input 
                  type="url" 
                  name="photoUrl" 
                  value={formData.photoUrl} 
                  onChange={handleChange}
                  placeholder="https://res.cloudinary.com/..." 
                  className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-brand-primary focus:border-brand-primary"
                />
              </div>

              <div className="pt-4 border-t border-gray-100">
                <button 
                  type="submit" 
                  disabled={loading}
                  className="bg-brand-primary text-white px-6 py-3 rounded-lg font-bold hover:bg-brand-dark transition-colors disabled:opacity-50"
                >
                  {loading ? 'Saving...' : 'Save Changes'}
                </button>
              </div>

            </form>
          </div>
        </div>

      </div>
    </div>
  );
};

export default AgentProfilePage;
