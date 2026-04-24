import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';

const AdminCommissionsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [defaultRateInput, setDefaultRateInput] = useState('');
  const [editRates, setEditRates] = useState({});

  const fetchCommissions = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/commissions');
      if (res.data.success) {
        setData(res.data.data);
        setDefaultRateInput(res.data.data.defaultRate);
      }
    } catch (error) {
      console.error('Failed to load commissions', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommissions();
  }, []);

  const handleUpdateDefault = async () => {
    if (!window.confirm(`Update default rate to ${defaultRateInput}%?`)) return;
    try {
      await api.patch('/admin/commissions/default-rate', { rate: Number(defaultRateInput) });
      fetchCommissions();
      alert('Default commission rate updated');
    } catch (error) {
      alert('Failed to update rate');
    }
  };

  const handleUpdateOverride = async (id, rate) => {
    try {
      await api.patch(`/admin/restaurants/${id}/commission`, { commissionRate: rate });
      setEditRates(prev => { const n = {...prev}; delete n[id]; return n; });
      fetchCommissions();
    } catch (error) {
      alert('Failed to update rate');
    }
  };

  if (loading || !data) return <div className="p-8 text-center">Loading Data...</div>;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6">
        <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
          <span className="text-[#E8640C]">💰</span> Commission Manager
        </h1>
        <p className="text-gray-600">Track platform revenue and adjust take rates per restaurant.</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-green-50 p-6 rounded-2xl shadow-sm border border-green-200">
          <div className="text-xs font-bold text-green-800 uppercase tracking-widest mb-2">Platform Revenue (All Time)</div>
          <div className="text-3xl font-extrabold text-green-700">₹{data.summary.platformRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits:2})}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Revenue (This Month)</div>
          <div className="text-3xl font-extrabold text-[#1A1208]">₹{data.summary.monthRevenue.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits:2})}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-col justify-center">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Avg Take Rate</div>
          <div className="text-3xl font-extrabold text-[#E8640C]">{data.summary.avgRate}%</div>
        </div>
      </div>

      {/* Default Rate Config */}
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200 mb-8 max-w-xl">
        <h3 className="font-bold text-gray-900 mb-2">Default Commission Rate</h3>
        <p className="text-sm text-gray-500 mb-4">This rate automatically applies to any newly approved restaurants unless overridden.</p>
        <div className="flex gap-3">
          <div className="relative flex-1">
            <input 
              type="number" 
              value={defaultRateInput} 
              onChange={e => setDefaultRateInput(e.target.value)} 
              className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-[#E8640C]"
            />
            <span className="absolute right-4 top-3.5 font-bold text-gray-400">%</span>
          </div>
          <button onClick={handleUpdateDefault} className="px-6 py-3 bg-[#1A1208] text-white font-bold rounded-lg hover:bg-black transition-colors">
            Save Default
          </button>
        </div>
      </div>

      {/* Restaurant Overrides */}
      <h3 className="font-bold text-gray-900 mb-4">Per-Restaurant Overrides</h3>
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 border-b border-gray-200">Restaurant</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200">Effective Rate</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Edit Override</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {data.restaurants.map(rest => {
                const isOverridden = rest.commissionRate !== undefined && rest.commissionRate !== null;
                const activeRate = isOverridden ? rest.commissionRate : data.defaultRate;
                const isEditing = editRates[rest._id] !== undefined;

                return (
                  <tr key={rest._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4 font-bold text-gray-900">{rest.name}</td>
                    <td className="px-6 py-4">
                      {rest.isApproved ? <span className="text-green-600 font-bold">Approved</span> : <span className="text-amber-600 font-bold">Pending</span>}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-lg">{activeRate}%</span>
                        {isOverridden ? 
                          <span className="bg-orange-100 text-orange-700 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Custom</span> : 
                          <span className="bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded font-bold uppercase">Default</span>
                        }
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      {isEditing ? (
                        <div className="flex justify-end gap-2 items-center">
                          <input 
                            type="number" 
                            value={editRates[rest._id]} 
                            onChange={e => setEditRates({...editRates, [rest._id]: e.target.value})}
                            className="w-20 px-2 py-1 border border-gray-300 rounded text-sm"
                          />
                          <button onClick={() => handleUpdateOverride(rest._id, Number(editRates[rest._id]))} className="text-green-600 font-bold px-2 py-1 bg-green-50 rounded">Save</button>
                          <button onClick={() => setEditRates(prev => { const n = {...prev}; delete n[rest._id]; return n; })} className="text-gray-500 hover:text-gray-700">Cancel</button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setEditRates({...editRates, [rest._id]: activeRate})}
                          className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 border border-gray-200"
                        >
                          Override
                        </button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCommissionsPage;
