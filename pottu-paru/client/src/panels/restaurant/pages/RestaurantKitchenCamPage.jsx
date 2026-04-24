import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';

const RestaurantKitchenCamPage = () => {
  const [formData, setFormData] = useState({
    kitchenCamUrl: '',
    isLive: false
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [fetching, setFetching] = useState(true);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const { data } = await api.get('/restaurant/dashboard');
        if (data.success && data.data.restaurantId) {
          // A bit hacky to get it from another endpoint, but it works, or we can fetch a specific profile endpoint
          // Let's assume we can fetch the profile directly, wait, there is no GET /api/restaurant/profile
          // Let's use the first item in the menu or orders to get it? No, Dashboard returns restaurantId.
          // Let's just create a quick fetch to the public API since we know the ID
          const pubRes = await api.get(`/restaurants/${data.data.restaurantId}`);
          if (pubRes.data.success) {
            setFormData({
              kitchenCamUrl: pubRes.data.data.kitchenCamUrl || '',
              isLive: pubRes.data.data.isLive || false
            });
          }
        }
      } catch (error) {
        console.error('Failed to load kitchen cam settings', error);
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    try {
      const { data } = await api.patch('/restaurant/kitchen-cam', formData);
      if (data.success) {
        setSuccessMsg('Kitchen Cam settings updated successfully!');
      }
    } catch (error) {
      alert('Failed to update kitchen cam');
    } finally {
      setLoading(false);
    }
  };

  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      return url.replace('watch?v=', 'embed/');
    }
    if (url.includes('youtu.be/')) {
      return url.replace('youtu.be/', 'youtube.com/embed/');
    }
    return url;
  };

  if (fetching) return <div className="p-8 text-center text-gray-500">Loading settings...</div>;

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8 border-b border-gray-200 pb-6">
        <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
          <span className="text-[#E8640C]">📹</span> Kitchen Cam
        </h1>
        <p className="text-gray-600">
          Pottu Paru's most unique trust feature. Show customers exactly how their food is prepared.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
        
        {/* Form Settings */}
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-fit">
          <h2 className="text-lg font-bold text-gray-900 mb-6">Stream Configuration</h2>
          
          {successMsg && (
            <div className="bg-green-50 border border-green-200 text-green-700 px-4 py-3 rounded-lg mb-6 text-sm font-bold flex items-center gap-2">
              <span>✅</span> {successMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="space-y-6">
            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">Live Stream URL or Video File</label>
              <input 
                type="url" 
                name="kitchenCamUrl" 
                value={formData.kitchenCamUrl} 
                onChange={handleChange}
                placeholder="https://youtube.com/live/..." 
                className="w-full px-4 py-3 rounded-lg border border-gray-300 focus:ring-[#E8640C] focus:border-[#E8640C]"
              />
              <p className="text-xs text-gray-500 mt-2">
                Paste a YouTube Live URL, an HLS stream (.m3u8), or a Cloudinary MP4 link (max 60s looping timelapse recommended).
              </p>
            </div>

            <div className="bg-gray-50 p-4 rounded-xl border border-gray-200">
              <label className="flex items-center justify-between cursor-pointer">
                <div>
                  <div className="font-bold text-gray-900 text-lg">Kitchen Cam ON / OFF</div>
                  <div className="text-xs text-gray-500 mt-1">When ON, a green badge shows on your restaurant profile.</div>
                </div>
                <div className="relative">
                  <input type="checkbox" name="isLive" checked={formData.isLive} onChange={handleChange} className="sr-only" />
                  <div className={`block w-14 h-8 rounded-full transition-colors ${formData.isLive ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                  <div className={`absolute left-1 top-1 bg-white w-6 h-6 rounded-full transition-transform ${formData.isLive ? 'translate-x-6' : ''}`}></div>
                </div>
              </label>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              className="w-full bg-[#1A1208] text-white py-3 rounded-xl font-bold hover:bg-black transition-colors shadow-md disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save & Go Live'}
            </button>
          </form>
        </div>

        {/* Live Preview & Tips */}
        <div className="space-y-6">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center justify-between">
              Live Preview
              {formData.isLive && <span className="bg-red-100 text-red-600 text-[10px] uppercase tracking-widest px-2 py-1 rounded font-bold animate-pulse">● LIVE</span>}
            </h3>
            
            <div className="aspect-video bg-gray-100 rounded-xl overflow-hidden border border-gray-200 relative flex items-center justify-center">
              {formData.kitchenCamUrl ? (
                formData.kitchenCamUrl.includes('youtube.com') || formData.kitchenCamUrl.includes('youtu.be') ? (
                  <iframe 
                    src={getEmbedUrl(formData.kitchenCamUrl)} 
                    className="w-full h-full"
                    allowFullScreen
                    title="Kitchen Cam Preview"
                  />
                ) : (
                  <video src={formData.kitchenCamUrl} className="w-full h-full object-cover" controls autoPlay muted loop />
                )
              ) : (
                <div className="text-gray-400 text-center">
                  <div className="text-4xl mb-2">📷</div>
                  <div className="text-sm font-medium">No Stream Configured</div>
                </div>
              )}
            </div>
            {formData.isLive && (
              <div className="mt-4 flex items-center justify-center gap-2 text-sm text-gray-500 font-bold bg-gray-50 py-2 rounded-lg border border-gray-100">
                <span className="text-green-500">👁</span> ~12 customers watching right now
              </div>
            )}
          </div>

          <div className="bg-orange-50 p-6 rounded-2xl border border-orange-100">
            <h4 className="font-extrabold text-[#E8640C] mb-3">How to get the best results</h4>
            <ul className="space-y-3 text-sm text-gray-700">
              <li className="flex gap-2">
                <span className="text-[#E8640C] font-bold">1.</span>
                <span>Point the camera at the active cooking area, not storage or blank walls.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#E8640C] font-bold">2.</span>
                <span>Good lighting equals more trust from customers.</span>
              </li>
              <li className="flex gap-2">
                <span className="text-[#E8640C] font-bold">3.</span>
                <span>Don't have a live stream? Even a high-quality 30-second loop timelapse works great!</span>
              </li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RestaurantKitchenCamPage;
