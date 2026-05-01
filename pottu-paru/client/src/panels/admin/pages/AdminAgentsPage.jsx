import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, where, getDocs, updateDoc, doc } from 'firebase/firestore';
import BanModal from '../../../components/admin/BanModal';
import { useToast } from '../../../components/shared/Toast';

const AdminAgentsPage = () => {
  const [allAgents, setAllAgents] = useState([]);
  const [agents, setAgents] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  
  // Modals
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [selectedAgent, setSelectedAgent] = useState(null);
  
  const [isAssignModalOpen, setAssignModalOpen] = useState(false);
  const [assignForm, setAssignForm] = useState({ agentType: 'universal', assignedRestaurantId: '' });

  const toast = useToast();

  const fetchAgentsAndRestaurants = async () => {
    setLoading(true);
    try {
      const qAgents = query(collection(db, 'users'), where('role', '==', 'agent'));
      const snapAgents = await getDocs(qAgents);
      const listAgents = snapAgents.docs.map(d => ({ _id: d.id, ...d.data() }));
      setAllAgents(listAgents);

      const qRests = query(collection(db, 'restaurants'));
      const snapRests = await getDocs(qRests);
      const listRests = snapRests.docs.map(d => ({ id: d.id, ...d.data() }));
      setRestaurants(listRests);

    } catch (error) {
      console.error('Failed to fetch data', error);
      toast.error('Failed to load agents');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAgentsAndRestaurants();
  }, []);

  useEffect(() => {
    if (search.trim()) {
      const s = search.toLowerCase();
      setAgents(allAgents.filter(a => 
        (a.name || '').toLowerCase().includes(s) || 
        (a.phone || '').includes(s) ||
        (a.email || '').toLowerCase().includes(s)
      ));
    } else {
      setAgents(allAgents);
    }
  }, [search, allAgents]);

  const openBanModal = (agent) => {
    setSelectedAgent(agent);
    setBanModalOpen(true);
  };

  const handleSuspend = async (reason) => {
    if (!selectedAgent) return;
    try {
      await updateDoc(doc(db, 'users', selectedAgent._id), { 
        isActive: false, isSuspended: true, suspendReason: reason, verificationStatus: 'suspended'
      });
      toast.success('Agent suspended');
      setBanModalOpen(false);
      fetchAgentsAndRestaurants();
    } catch (error) {
      toast.error('Failed to suspend agent');
    }
  };

  const handleReactivate = async (id) => {
    if(!window.confirm('Reactivate this agent?')) return;
    try {
      await updateDoc(doc(db, 'users', id), { 
        isActive: true, isSuspended: false, verificationStatus: 'approved'
      });
      toast.success('Agent reactivated');
      fetchAgentsAndRestaurants();
    } catch (error) {
      toast.error('Failed to reactivate agent');
    }
  };

  const handleApprove = async (agent) => {
    if(!window.confirm('Approve this delivery agent?')) return;
    try {
      await updateDoc(doc(db, 'users', agent._id), { 
        isApproved: true,
        isActive: true,
        isSuspended: false,
        verificationStatus: 'approved',
        approvedAt: new Date().toISOString(),
        approvedBy: 'Super Admin'
      });
      toast.success('Agent approved successfully');
      fetchAgentsAndRestaurants();
    } catch (error) {
      console.error(error);
      toast.error('Failed to approve agent');
    }
  };

  const openAssignModal = (agent) => {
    setSelectedAgent(agent);
    setAssignForm({ 
      agentType: agent.agentType || 'universal', 
      assignedRestaurantId: agent.assignedRestaurantId || '' 
    });
    setAssignModalOpen(true);
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    if (!selectedAgent) return;
    
    if (assignForm.agentType === 'restaurant_specific' && !assignForm.assignedRestaurantId) {
      return toast.error('Please select a restaurant');
    }

    try {
      let assignedRestaurantName = null;
      if (assignForm.agentType === 'restaurant_specific') {
        const rest = restaurants.find(r => r.id === assignForm.assignedRestaurantId);
        if (rest) assignedRestaurantName = rest.name;
      }

      await updateDoc(doc(db, 'users', selectedAgent._id), {
        agentType: assignForm.agentType,
        assignedRestaurantId: assignForm.agentType === 'restaurant_specific' ? assignForm.assignedRestaurantId : null,
        assignedRestaurantName: assignForm.agentType === 'restaurant_specific' ? assignedRestaurantName : null,
      });

      // Also try to update deliveryAgents collection if it exists
      try {
        await updateDoc(doc(db, 'deliveryAgents', selectedAgent._id), {
          agentType: assignForm.agentType,
          assignedRestaurantId: assignForm.agentType === 'restaurant_specific' ? assignForm.assignedRestaurantId : null,
          assignedRestaurantName: assignForm.agentType === 'restaurant_specific' ? assignedRestaurantName : null,
        });
      } catch (err) { /* ignore if collection doc doesnt exist */ }

      // If restaurant specific, update restaurant doc too
      if (assignForm.agentType === 'restaurant_specific' && assignForm.assignedRestaurantId) {
        await updateDoc(doc(db, 'restaurants', assignForm.assignedRestaurantId), {
          hasOwnDeliveryAgent: true,
          assignedDeliveryAgentId: selectedAgent._id,
          assignedDeliveryAgentName: selectedAgent.name || 'Agent',
        });
      }

      toast.success('Agent assigned successfully');
      setAssignModalOpen(false);
      fetchAgentsAndRestaurants();
    } catch (error) {
      console.error(error);
      toast.error('Failed to assign agent');
    }
  };

  if (loading) return <div className="p-16 text-center text-gray-500 font-bold">Loading Delivery Fleet...</div>;

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8">
      
      {/* Header */}
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-gray-900 mb-2 flex items-center gap-3">
          <span>🛵</span> Delivery Agent Management
        </h1>
        <p className="text-gray-500 font-medium">
          Approve partners, suspend accounts, and configure Smart Hybrid Delivery assignments.
        </p>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
        <div className="bg-white p-6 rounded-[24px] border border-gray-100 shadow-sm flex flex-col justify-center text-center">
          <div className="text-4xl font-black text-gray-900">{allAgents.length}</div>
          <div className="text-[10px] font-extrabold text-gray-400 uppercase tracking-widest mt-2">Total Fleet</div>
        </div>
        <div className="bg-green-50 p-6 rounded-[24px] border border-green-100 flex flex-col justify-center text-center">
          <div className="text-4xl font-black text-green-700">{allAgents.filter(a => a.isApproved && a.isActive !== false && !a.isSuspended).length}</div>
          <div className="text-[10px] font-extrabold text-green-600 uppercase tracking-widest mt-2">Active Agents</div>
        </div>
        <div className="bg-orange-50 p-6 rounded-[24px] border border-orange-100 flex flex-col justify-center text-center">
          <div className="text-4xl font-black text-orange-600">{allAgents.filter(a => !a.isApproved).length}</div>
          <div className="text-[10px] font-extrabold text-orange-600 uppercase tracking-widest mt-2">Pending Approval</div>
        </div>
        <div className="bg-blue-50 p-6 rounded-[24px] border border-blue-100 flex flex-col justify-center text-center">
          <div className="text-4xl font-black text-blue-600">{allAgents.filter(a => a.agentType === 'restaurant_specific').length}</div>
          <div className="text-[10px] font-extrabold text-blue-600 uppercase tracking-widest mt-2">Restaurant Specific</div>
        </div>
      </div>

      {/* Search */}
      <div className="mb-6 relative max-w-md">
        <span className="absolute left-4 top-3.5 text-lg">🔍</span>
        <input 
          type="text" 
          placeholder="Search fleet by name, phone..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="w-full pl-12 pr-4 py-3 bg-white border border-gray-200 rounded-xl font-medium focus:ring-2 focus:ring-brand-primary outline-none transition-all shadow-sm"
        />
      </div>

      {/* Table */}
      <div className="bg-white rounded-[24px] shadow-sm border border-gray-100 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[1000px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="p-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">Delivery Partner</th>
                <th className="p-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">Contact & DL</th>
                <th className="p-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">Assignment Type</th>
                <th className="p-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider">Verification</th>
                <th className="p-4 text-xs font-extrabold text-gray-400 uppercase tracking-wider text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {agents.length === 0 ? (
                <tr>
                  <td colSpan="5" className="p-12 text-center text-gray-500 font-bold">No delivery agents found.</td>
                </tr>
              ) : (
                agents.map(a => {
                  const isActive = a.isActive !== false && !a.isSuspended;
                  return (
                  <tr key={a._id} className="hover:bg-gray-50/50 transition-colors">
                    
                    {/* Partner Identity */}
                    <td className="p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-brand-light flex items-center justify-center text-brand-primary font-bold overflow-hidden border border-brand-primary/20">
                          {a.photoUrl ? <img src={a.photoUrl} alt="DP" className="w-full h-full object-cover" /> : (a.name || 'A').charAt(0).toUpperCase()}
                        </div>
                        <div>
                          <div className="font-extrabold text-gray-900">{a.name || 'Unnamed Agent'}</div>
                          <div className="text-[10px] font-bold text-gray-400 uppercase tracking-wider mt-0.5">DP-{a._id.substring(0,6)}</div>
                        </div>
                      </div>
                    </td>

                    {/* Contact */}
                    <td className="p-4">
                      <div className="text-sm font-bold text-gray-900 mb-0.5">{a.phone || '—'}</div>
                      <div className="text-xs text-gray-500 font-medium">Vehicle: {a.vehicleNumber || a.agentProfile?.vehicleNumber || '—'}</div>
                    </td>

                    {/* Assignment Type */}
                    <td className="p-4">
                      {a.agentType === 'restaurant_specific' ? (
                        <div>
                          <span className="inline-block bg-blue-100 text-blue-800 text-[10px] px-2 py-1 rounded font-extrabold uppercase mb-1">Restaurant Specific</span>
                          <div className="text-xs font-bold text-gray-700">{a.assignedRestaurantName || 'Unknown Rest'}</div>
                        </div>
                      ) : (
                        <span className="inline-block bg-purple-100 text-purple-800 text-[10px] px-2 py-1 rounded font-extrabold uppercase">Universal Pool</span>
                      )}
                    </td>

                    {/* Status */}
                    <td className="p-4">
                      {!a.isApproved ? (
                        <span className="inline-flex items-center gap-1.5 bg-orange-100 text-orange-800 px-3 py-1.5 rounded-full text-xs font-extrabold">
                          <span className="w-2 h-2 rounded-full bg-orange-500"></span> Pending
                        </span>
                      ) : isActive ? (
                        <span className="inline-flex items-center gap-1.5 bg-green-100 text-green-800 px-3 py-1.5 rounded-full text-xs font-extrabold">
                          <span className="w-2 h-2 rounded-full bg-green-500"></span> Approved
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 bg-red-100 text-red-800 px-3 py-1.5 rounded-full text-xs font-extrabold">
                          <span className="w-2 h-2 rounded-full bg-red-500"></span> Suspended
                        </span>
                      )}
                    </td>

                    {/* Actions */}
                    <td className="p-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button 
                          onClick={() => openAssignModal(a)}
                          className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-extrabold uppercase transition-colors"
                        >
                          Assign Routing
                        </button>

                        {!a.isApproved && (
                          <button 
                            onClick={() => handleApprove(a)}
                            className="px-3 py-1.5 bg-green-600 hover:bg-green-700 text-white rounded-lg text-xs font-extrabold uppercase transition-colors"
                          >
                            Approve
                          </button>
                        )}
                        
                        {a.isApproved && isActive && (
                          <button 
                            onClick={() => openBanModal(a)}
                            className="px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg text-xs font-extrabold uppercase transition-colors"
                          >
                            Suspend
                          </button>
                        )}
                        
                        {a.isApproved && !isActive && (
                          <button 
                            onClick={() => handleReactivate(a._id)}
                            className="px-3 py-1.5 bg-green-100 hover:bg-green-200 text-green-700 rounded-lg text-xs font-extrabold uppercase transition-colors"
                          >
                            Reactivate
                          </button>
                        )}
                      </div>
                    </td>

                  </tr>
                )})}
            </tbody>
          </table>
        </div>
      </div>

      <BanModal 
        isOpen={isBanModalOpen} 
        onClose={() => setBanModalOpen(false)} 
        onConfirm={handleSuspend} 
        entityName={selectedAgent?.name || 'this agent'}
      />

      {/* Assignment Modal */}
      {isAssignModalOpen && (
        <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4 backdrop-blur-sm">
          <div className="bg-white rounded-[24px] shadow-2xl w-full max-w-md overflow-hidden">
            <div className="p-6 border-b border-gray-100">
              <h2 className="text-xl font-extrabold text-gray-900">Assign Delivery Routing</h2>
              <p className="text-xs font-bold text-gray-500 uppercase mt-1">For {selectedAgent?.name}</p>
            </div>
            
            <form onSubmit={handleAssignSubmit} className="p-6">
              
              <div className="mb-6">
                <label className="block text-xs font-extrabold text-gray-500 uppercase mb-3">Agent Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className={`border-2 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors text-center ${assignForm.agentType === 'universal' ? 'border-brand-primary bg-brand-light/20' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <input type="radio" name="agentType" value="universal" checked={assignForm.agentType === 'universal'} onChange={(e) => setAssignForm({...assignForm, agentType: e.target.value, assignedRestaurantId: ''})} className="sr-only" />
                    <span className="text-2xl mb-1">🌍</span>
                    <span className="text-xs font-extrabold text-gray-900">Universal Pool</span>
                  </label>
                  <label className={`border-2 rounded-xl p-3 flex flex-col items-center justify-center cursor-pointer transition-colors text-center ${assignForm.agentType === 'restaurant_specific' ? 'border-brand-primary bg-brand-light/20' : 'border-gray-200 hover:bg-gray-50'}`}>
                    <input type="radio" name="agentType" value="restaurant_specific" checked={assignForm.agentType === 'restaurant_specific'} onChange={(e) => setAssignForm({...assignForm, agentType: e.target.value})} className="sr-only" />
                    <span className="text-2xl mb-1">🏪</span>
                    <span className="text-xs font-extrabold text-gray-900">Restaurant Specific</span>
                  </label>
                </div>
              </div>

              {assignForm.agentType === 'restaurant_specific' && (
                <div className="mb-8">
                  <label className="block text-xs font-extrabold text-gray-500 uppercase mb-2">Select Restaurant</label>
                  <select 
                    value={assignForm.assignedRestaurantId}
                    onChange={(e) => setAssignForm({...assignForm, assignedRestaurantId: e.target.value})}
                    className="w-full px-4 py-3 rounded-xl border border-gray-200 bg-gray-50 focus:bg-white focus:ring-2 focus:ring-brand-primary outline-none font-bold text-gray-900"
                    required
                  >
                    <option value="">-- Choose a Restaurant --</option>
                    {restaurants.map(r => (
                      <option key={r.id} value={r.id}>{r.name} ({r.address?.substring(0,20)}...)</option>
                    ))}
                  </select>
                </div>
              )}

              <div className="flex gap-3 mt-4">
                <button type="button" onClick={() => setAssignModalOpen(false)} className="flex-1 px-4 py-3 rounded-xl border border-gray-200 font-bold text-gray-700 hover:bg-gray-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-brand-primary text-white font-extrabold hover:bg-brand-dark transition-colors shadow-lg shadow-brand-primary/20">Save Routing</button>
              </div>

            </form>
          </div>
        </div>
      )}

    </div>
  );
};

export default AdminAgentsPage;
