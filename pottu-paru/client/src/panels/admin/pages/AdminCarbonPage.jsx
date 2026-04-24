import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';

const AdminCarbonPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, awarded, unawarded

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const searchParam = search ? `search=${search}&` : '';
      const res = await api.get(`/admin/restaurants?${searchParam}limit=100`);
      if (res.data.success) {
        setRestaurants(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch restaurants', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRestaurants();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const toggleBadge = async (id, currentStatus) => {
    const award = !currentStatus;
    if (!window.confirm(`${award ? 'Award' : 'Revoke'} Green Badge for this restaurant?`)) return;
    try {
      await api.patch(`/admin/restaurants/${id}/green-badge`, { award });
      fetchRestaurants();
    } catch (error) {
      alert('Failed to update badge');
    }
  };

  const filteredRestaurants = restaurants.filter(r => {
    if (filter === 'awarded') return r.hasGreenBadge;
    if (filter === 'unawarded') return !r.hasGreenBadge;
    return true;
  });

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-green-600">🌱</span> Carbon Badges
          </h1>
          <p className="text-gray-600">Award Green Badges to sustainable restaurants to boost their visibility.</p>
        </div>
      </div>

      <div className="mb-6 flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search restaurants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-green-500 focus:border-transparent"
          />
          <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
        </div>
        <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
          {['all', 'awarded', 'unawarded'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`flex-1 md:px-6 py-2 rounded-lg text-sm font-bold capitalize transition-colors ${filter === tab ? 'bg-white text-[#1A1208] shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {loading ? (
          <div className="col-span-full py-12 text-center text-gray-500 font-bold">Loading...</div>
        ) : filteredRestaurants.length === 0 ? (
          <div className="col-span-full py-12 text-center text-gray-500 font-bold">No restaurants found.</div>
        ) : (
          filteredRestaurants.map(r => (
            <div key={r._id} className="bg-white rounded-2xl p-5 border border-gray-200 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden flex flex-col h-full">
              {r.hasGreenBadge && (
                <div className="absolute -top-6 -right-6 w-20 h-20 bg-green-100 rounded-full flex items-end justify-start p-4">
                  <span className="text-2xl" title="Green Badge Awarded">🌱</span>
                </div>
              )}
              
              <div className="mb-4 pr-10">
                <h3 className="font-bold text-lg text-gray-900 leading-tight">{r.name}</h3>
                <p className="text-sm text-gray-500">{r.address?.city}</p>
              </div>
              
              <div className="flex-1">
                <div className="text-xs text-gray-400 mb-2 font-bold uppercase tracking-widest">Sustainability Features</div>
                <ul className="text-sm space-y-1 text-gray-600 mb-4">
                  <li className="flex items-center gap-2"><span>{r.hasGreenBadge ? '✅' : '❌'}</span> Eco-friendly Packaging</li>
                  <li className="flex items-center gap-2"><span>{r.hasGreenBadge ? '✅' : '❌'}</span> Local Sourcing</li>
                  <li className="flex items-center gap-2"><span>{r.hasGreenBadge ? '✅' : '❌'}</span> Zero Waste Policy</li>
                </ul>
              </div>

              <button 
                onClick={() => toggleBadge(r._id, r.hasGreenBadge)}
                className={`w-full py-2.5 rounded-xl font-bold transition-colors ${
                  r.hasGreenBadge 
                    ? 'bg-red-50 text-red-600 hover:bg-red-100 border border-red-200' 
                    : 'bg-green-600 text-white hover:bg-green-700 shadow-sm'
                }`}
              >
                {r.hasGreenBadge ? 'Revoke Badge' : 'Award Green Badge'}
              </button>
            </div>
          ))
        )}
      </div>

    </div>
  );
};

export default AdminCarbonPage;
