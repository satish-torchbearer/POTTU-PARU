import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import BanModal from '../../../components/admin/BanModal';

const AdminAgentsPage = () => {
  const [agents, setAgents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);

  const fetchAgents = async () => {
    setLoading(true);
    try {
      const searchParam = search ? `search=${search}&` : '';
      const res = await api.get(`/admin/agents?${searchParam}limit=50`);
      if (res.data.success) {
        setAgents(res.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch agents', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAgents();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const openBanModal = (agent) => {
    setSelectedAgent(agent);
    setBanModalOpen(true);
  };

  const handleSuspend = async (reason) => {
    if (!selectedAgent) return;
    try {
      await api.patch(`/admin/agents/${selectedAgent._id}/suspend`, { reason });
      setBanModalOpen(false);
      fetchAgents();
    } catch (error) {
      alert('Failed to suspend agent');
    }
  };

  const handleReactivate = async (id) => {
    if(!window.confirm('Reactivate this agent?')) return;
    try {
      await api.patch(`/admin/agents/${id}/reactivate`);
      fetchAgents();
    } catch (error) {
      alert('Failed to reactivate agent');
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">🛵</span> Delivery Agents
          </h1>
          <p className="text-gray-600">Manage the delivery fleet and their status.</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-extrabold text-[#1A1208]">{agents.length}</div>
          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Total Agents</div>
        </div>
        <div className="bg-white p-4 rounded-xl shadow-sm border border-gray-100 text-center">
          <div className="text-2xl font-extrabold text-green-600">{agents.filter(a => a.isActive).length}</div>
          <div className="text-[10px] text-gray-500 font-bold uppercase tracking-widest mt-1">Active Fleet</div>
        </div>
      </div>

      <div className="mb-6 flex gap-4">
        <div className="flex-1 relative">
          <input 
            type="text" 
            placeholder="Search by name or phone..."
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
                <th className="px-6 py-4 border-b border-gray-200">Agent</th>
                <th className="px-6 py-4 border-b border-gray-200">Phone</th>
                <th className="px-6 py-4 border-b border-gray-200">Joined</th>
                <th className="px-6 py-4 border-b border-gray-200">Status</th>
                <th className="px-6 py-4 border-b border-gray-200 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 text-sm">
              {loading ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">Loading data...</td></tr>
              ) : agents.length === 0 ? (
                <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No agents found.</td></tr>
              ) : (
                agents.map(a => (
                  <tr key={a._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                          {a.name.charAt(0).toUpperCase()}
                        </div>
                        <div className="font-bold text-gray-900">{a.name}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{a.phone}</td>
                    <td className="px-6 py-4 text-gray-500 text-xs">{new Date(a.createdAt).toLocaleDateString()}</td>
                    <td className="px-6 py-4">
                      {a.isActive ? 
                        <span className="bg-green-50 text-green-700 border border-green-200 px-2 py-1 rounded-md font-bold text-xs flex items-center w-max gap-1">
                          <span className="w-1.5 h-1.5 bg-green-500 rounded-full"></span> Active
                        </span> :
                        <span className="bg-red-50 text-red-700 border border-red-200 px-2 py-1 rounded-md font-bold text-xs flex items-center w-max gap-1">
                          <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span> Suspended
                        </span>
                      }
                    </td>
                    <td className="px-6 py-4 text-right">
                      {a.isActive ? (
                        <button onClick={() => openBanModal(a)} className="px-3 py-1.5 bg-red-50 text-red-700 rounded-lg text-xs font-bold hover:bg-red-100 border border-red-200">Suspend</button>
                      ) : (
                        <button onClick={() => handleReactivate(a._id)} className="px-3 py-1.5 bg-green-50 text-green-700 rounded-lg text-xs font-bold hover:bg-green-100 border border-green-200">Reactivate</button>
                      )}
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
        onConfirm={handleSuspend} 
        actionType="ban" 
      />
    </div>
  );
};

export default AdminAgentsPage;
