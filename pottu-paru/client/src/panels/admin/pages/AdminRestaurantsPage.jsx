import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import RestaurantDrawer from '../../../components/admin/RestaurantDrawer';

const AdminRestaurantsPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  
  // AI Tag Review State
  const [flaggedItems, setFlaggedItems] = useState([]);

  const fetchRestaurants = async () => {
    if (activeTab === 'tag-review') return;
    setLoading(true);
    try {
      const statusParam = activeTab === 'all' ? '' : `status=${activeTab}&`;
      const searchParam = search ? `search=${search}&` : '';
      const res = await api.get(`/admin/restaurants?${statusParam}${searchParam}limit=50`);
      if (res.data.success) {
        setRestaurants(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch restaurants', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchFlaggedItems = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/menu-items/flagged');
      if (res.data.success) {
        setFlaggedItems(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch flagged items', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'tag-review') {
        fetchFlaggedItems();
      } else {
        fetchRestaurants();
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [activeTab, search]);

  const fetchRestaurantDetails = async (id) => {
    try {
      const res = await api.get(`/admin/restaurants/${id}`);
      if (res.data.success) {
        setSelectedRestaurant(res.data.data);
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleApprove = async (id) => {
    if(!window.confirm('Approve this restaurant?')) return;
    try {
      await api.patch(`/admin/restaurants/${id}/approve`);
      setSelectedRestaurant(null);
      fetchRestaurants();
    } catch (error) {
      alert('Action failed');
    }
  };

  const handleSuspend = async (id) => {
    const reason = window.prompt('Enter reason for suspension:');
    if (!reason) return;
    try {
      // In this version we just hit the endpoint. If we want reason we can send it in body.
      await api.patch(`/admin/restaurants/${id}/suspend`, { reason });
      setSelectedRestaurant(null);
      fetchRestaurants();
    } catch (error) {
      alert('Action failed');
    }
  };

  const handleReactivate = async (id) => {
    if(!window.confirm('Reactivate this restaurant?')) return;
    try {
      await api.patch(`/admin/restaurants/${id}/approve`); // Approve works as reactivate
      setSelectedRestaurant(null);
      fetchRestaurants();
    } catch (error) {
      alert('Action failed');
    }
  };

  const handleResolveTag = async (id, action, newTags = null) => {
    try {
      await api.patch(`/admin/menu-items/${id}/resolve-review`, { action, newTags });
      fetchFlaggedItems();
    } catch (error) {
      alert('Failed to resolve tag');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">🏪</span> Restaurant Management
          </h1>
          <p className="text-gray-600">Approve, suspend, and review partner restaurants.</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
          {['all', 'pending', 'active', 'suspended', 'tag-review'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 md:px-6 py-2 rounded-lg text-sm font-bold capitalize transition-colors ${activeTab === tab ? 'bg-white text-[#1A1208] shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {tab === 'tag-review' ? 'Menu Tags ⚠️' : tab}
            </button>
          ))}
        </div>
      </div>

      {/* Search Bar */}
      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search by name, cuisine, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#E8640C] focus:border-transparent"
          />
          <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 border-b border-gray-200">Restaurant</th>
                <th className="px-6 py-4 border-b border-gray-200">Location</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200">Comm. %</th>
                <th className="px-6 py-4 border-b border-gray-200">Trust Badges</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading data...</td></tr>
              ) : activeTab === 'tag-review' ? (
                flaggedItems.length === 0 ? (
                  <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">No items need review. Great!</td></tr>
                ) : (
                  flaggedItems.map(item => (
                    <tr key={item._id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">{item.name}</div>
                        <div className="text-gray-500 text-xs">By {item.restaurantId?.name}</div>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-600 max-w-xs truncate">{item.description}</td>
                      <td className="px-6 py-4">
                        <div className="text-xs font-bold text-gray-500">Current: {item.dietaryTags?.join(', ') || 'None'}</div>
                        <div className="text-xs font-bold text-red-600 mt-1">Suggested: {item.aiSuggestedTags?.join(', ') || 'None'}</div>
                      </td>
                      <td className="px-6 py-4 font-bold text-gray-900">{item.aiConfidence}</td>
                      <td colSpan="2" className="px-6 py-4 text-right space-x-2">
                        <button onClick={() => handleResolveTag(item._id, 'ignore')} className="px-3 py-1 bg-gray-100 text-gray-700 font-bold rounded hover:bg-gray-200">Ignore</button>
                        <button onClick={() => handleResolveTag(item._id, 'approve_suggested', item.aiSuggestedTags)} className="px-3 py-1 bg-green-100 text-green-700 font-bold rounded hover:bg-green-200">Accept Suggestion</button>
                      </td>
                    </tr>
                  ))
                )
              ) : restaurants.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">No restaurants found.</td></tr>
              ) : (
                restaurants.map(rest => (
                  <tr key={rest._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900">{rest.name}</div>
                      <div className="text-gray-500 text-xs">{rest.cuisines?.join(', ')}</div>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{rest.address?.city}</td>
                    <td className="px-6 py-4">
                      {rest.isApproved ? (
                        rest.isActive ? 
                          <span className="bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-md font-bold text-xs">Active</span> :
                          <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-md font-bold text-xs">Suspended</span>
                      ) : (
                        <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-bold text-xs">Pending</span>
                      )}
                    </td>
                    <td className="px-6 py-4 font-bold text-gray-900">{rest.commissionRate || 15}%</td>
                    <td className="px-6 py-4 flex gap-2 text-lg">
                      <span className={rest.hasGreenBadge ? 'opacity-100' : 'opacity-20 grayscale'} title="Green Badge">🌱</span>
                      <span className={rest.kitchenCamUrl ? 'opacity-100' : 'opacity-20 grayscale'} title="Kitchen Cam">🎥</span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button 
                        onClick={() => fetchRestaurantDetails(rest._id)}
                        className="text-[#E8640C] font-bold hover:underline px-3 py-1 bg-orange-50 rounded-lg"
                      >
                        Review
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <RestaurantDrawer 
        restaurant={selectedRestaurant} 
        onClose={() => setSelectedRestaurant(null)}
        onApprove={handleApprove}
        onSuspend={handleSuspend}
        onReactivate={handleReactivate}
      />
    </div>
  );
};

export default AdminRestaurantsPage;
