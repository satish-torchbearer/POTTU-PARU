import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import BanModal from '../../../components/admin/BanModal';

const AdminUsersPage = () => {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const statusParam = activeTab === 'all' ? '' : `status=${activeTab}&`;
      const searchParam = search ? `search=${search}&` : '';
      const res = await api.get(`/admin/users?${statusParam}${searchParam}limit=50`);
      if (res.data.success) {
        setUsers(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch users', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchUsers();
    }, 300);
    return () => clearTimeout(timer);
  }, [activeTab, search]);

  const openBanModal = (user) => {
    setSelectedUser(user);
    setBanModalOpen(true);
  };

  const handleBan = async (reason) => {
    if (!selectedUser) return;
    try {
      await api.patch(`/admin/users/${selectedUser._id}/ban`, { reason });
      setBanModalOpen(false);
      fetchUsers();
    } catch (error) {
      alert('Failed to suspend user');
    }
  };

  const handleUnban = async (id) => {
    if(!window.confirm('Reactivate this user?')) return;
    try {
      await api.patch(`/admin/users/${id}/unban`);
      fetchUsers();
    } catch (error) {
      alert('Failed to reactivate user');
    }
  };

  const handleAwardCoins = async (id) => {
    const amount = window.prompt('Enter amount of coins to award:');
    if (!amount || isNaN(amount)) return;
    const reason = window.prompt('Enter reason for bonus:');
    try {
      await api.patch(`/admin/users/${id}/award-coins`, { amount: Number(amount), reason });
      fetchUsers();
      alert(`Awarded ${amount} coins!`);
    } catch (error) {
      alert('Failed to award coins');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">👥</span> User Management
          </h1>
          <p className="text-gray-600">Manage customers, view profiles, and handle moderation.</p>
        </div>
        
        <div className="flex bg-gray-100 p-1 rounded-xl w-full md:w-auto">
          {['all', 'active', 'banned'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 md:px-6 py-2 rounded-lg text-sm font-bold capitalize transition-colors ${activeTab === tab ? 'bg-white text-[#1A1208] shadow-sm' : 'text-gray-500 hover:text-gray-800'}`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search by name, email, or phone..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-3 bg-white border border-gray-200 rounded-xl focus:ring-2 focus:ring-[#E8640C] focus:border-transparent"
          />
          <span className="absolute left-4 top-3.5 text-gray-400">🔍</span>
        </div>
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-500 text-xs uppercase tracking-wider font-bold">
                <th className="px-6 py-4 border-b border-gray-200">Customer</th>
                <th className="px-6 py-4 border-b border-gray-200">Contact</th>
                <th className="px-6 py-4 border-b border-gray-200">Dietary Profile</th>
                <th className="px-6 py-4 border-b border-gray-200">Coins</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">Loading data...</td></tr>
              ) : users.length === 0 ? (
                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-500">No users found.</td></tr>
              ) : (
                users.map(u => (
                  <tr key={u._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-orange-100 text-orange-600 flex items-center justify-center font-bold">
                          {u.name.charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-bold text-gray-900">{u.name}</div>
                          <div className="text-gray-400 text-xs">Joined {new Date(u.createdAt).toLocaleDateString()}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-gray-700">{u.email}</div>
                      <div className="text-gray-500 text-xs">{u.phone}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {u.dietaryProfile?.length > 0 ? u.dietaryProfile.map(tag => (
                          <span key={tag} className="bg-gray-100 text-gray-600 text-[10px] px-2 py-0.5 rounded-full font-bold">{tag}</span>
                        )) : <span className="text-gray-400 text-xs italic">None</span>}
                      </div>
                    </td>
                    <td className="px-6 py-4 font-bold text-yellow-600 flex items-center gap-1 mt-2">
                      <span>🪙</span> {u.loyaltyCoins}
                    </td>
                    <td className="px-6 py-4">
                      {u.isActive ? 
                        <span className="bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-md font-bold text-xs">Active</span> :
                        <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-md font-bold text-xs">Banned</span>
                      }
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button onClick={() => handleAwardCoins(u._id)} className="px-2 py-1 bg-yellow-50 text-yellow-700 rounded text-xs font-bold hover:bg-yellow-100 border border-yellow-200" title="Award Coins">🪙 +</button>
                        {u.isActive ? (
                          <button onClick={() => openBanModal(u)} className="px-2 py-1 bg-red-50 text-red-700 rounded text-xs font-bold hover:bg-red-100 border border-red-200">Suspend</button>
                        ) : (
                          <button onClick={() => handleUnban(u._id)} className="px-2 py-1 bg-green-50 text-green-700 rounded text-xs font-bold hover:bg-green-100 border border-green-200">Reactivate</button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      <BanModal 
        isOpen={isBanModalOpen} 
        onClose={() => setBanModalOpen(false)} 
        onConfirm={handleBan} 
        actionType="ban" 
      />
    </div>
  );
};

export default AdminUsersPage;
