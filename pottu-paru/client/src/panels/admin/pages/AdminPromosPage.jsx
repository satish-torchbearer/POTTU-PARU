import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import PromoModal from '../../../components/admin/PromoModal';

const AdminPromosPage = () => {
  const [promos, setPromos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setModalOpen] = useState(false);
  const [editingPromo, setEditingPromo] = useState(null);

  const fetchPromos = async () => {
    setLoading(true);
    try {
      const res = await api.get('/admin/promos');
      if (res.data.success) {
        setPromos(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch promos', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPromos();
  }, []);

  const handleSave = async (formData) => {
    try {
      if (editingPromo) {
        await api.put(`/admin/promos/${editingPromo._id}`, formData);
      } else {
        await api.post('/admin/promos', formData);
      }
      setModalOpen(false);
      fetchPromos();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save promo code');
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this promo code permanently?')) return;
    try {
      await api.delete(`/admin/promos/${id}`);
      fetchPromos();
    } catch (error) {
      alert('Failed to delete');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">🎟️</span> Promo Codes
          </h1>
          <p className="text-gray-600">Create discounts to drive sales and track usage.</p>
        </div>
        <button 
          onClick={() => { setEditingPromo(null); setModalOpen(true); }}
          className="bg-[#1A1208] text-white px-6 py-3 rounded-xl font-bold hover:bg-black transition-colors shadow-sm"
        >
          + Create Promo
        </button>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 border-b border-gray-200">Code</th>
                <th className="px-6 py-4 border-b border-gray-200">Value</th>
                <th className="px-6 py-4 border-b border-gray-200">Min Order</th>
                <th className="px-6 py-4 border-b border-gray-200">Usage</th>
                <th className="px-6 py-4 border-b border-gray-200">Validity</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-500">Loading data...</td></tr>
              ) : promos.length === 0 ? (
                <tr><td colSpan="7" className="px-6 py-8 text-center text-gray-500">No promo codes created yet.</td></tr>
              ) : (
                promos.map(p => {
                  const now = new Date();
                  const isExpired = new Date(p.validTo) < now;
                  const isDepleted = p.usedCount >= p.maxUses;
                  
                  let statusBadge = <span className="bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-md font-bold text-xs">Active</span>;
                  if (!p.isActive) statusBadge = <span className="bg-gray-100 text-gray-600 border border-gray-200 px-2 py-1 rounded-md font-bold text-xs">Inactive</span>;
                  else if (isExpired) statusBadge = <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-md font-bold text-xs">Expired</span>;
                  else if (isDepleted) statusBadge = <span className="bg-amber-50 text-amber-700 border border-amber-200 px-2 py-1 rounded-md font-bold text-xs">Depleted</span>;

                  return (
                    <tr key={p._id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-6 py-4 font-mono font-bold text-lg text-[#1A1208]">{p.code}</td>
                      <td className="px-6 py-4 font-bold text-gray-900">
                        {p.discountType === 'flat' ? `₹${p.discountValue}` : `${p.discountValue}%`}
                      </td>
                      <td className="px-6 py-4 text-gray-600">₹{p.minOrderValue}</td>
                      <td className="px-6 py-4">
                        <div className="font-bold text-gray-900">{p.usedCount} <span className="text-gray-400 font-normal">/ {p.maxUses}</span></div>
                        <div className="w-full bg-gray-200 rounded-full h-1.5 mt-2 overflow-hidden">
                          <div className="bg-[#E8640C] h-1.5 rounded-full" style={{ width: `${Math.min((p.usedCount / p.maxUses) * 100, 100)}%` }}></div>
                        </div>
                      </td>
                      <td className="px-6 py-4 text-xs text-gray-500">
                        {new Date(p.validFrom).toLocaleDateString()} <br/>
                        to {new Date(p.validTo).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4">{statusBadge}</td>
                      <td className="px-6 py-4 text-right">
                        <div className="flex justify-end gap-2">
                          <button onClick={() => { setEditingPromo(p); setModalOpen(true); }} className="px-3 py-1.5 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200 border border-gray-200">Edit</button>
                          <button onClick={() => handleDelete(p._id)} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-bold hover:bg-red-100 border border-red-200">Delete</button>
                        </div>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {isModalOpen && (
        <PromoModal 
          promo={editingPromo} 
          onClose={() => setModalOpen(false)} 
          onSave={handleSave} 
        />
      )}
    </div>
  );
};

export default AdminPromosPage;
