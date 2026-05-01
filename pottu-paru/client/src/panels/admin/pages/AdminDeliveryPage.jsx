import React, { useState, useEffect } from "react";
import { db } from '../../../firebase/config';
import { collection, query, where, updateDoc, doc, onSnapshot, getDoc, setDoc } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';
import DeliveryMap from '../../../components/shared/DeliveryMap';

const tabs = [
  "Agent Network",
  "Restaurant Routing",
  "Live Operations & OTP",
  "Global Settings",
];

export default function AdminDeliveryPage() {
  const [activeTab, setActiveTab] = useState("Agent Network");
  const toast = useToast();

  const [agents, setAgents] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [liveOrders, setLiveOrders] = useState([]);
  const [settings, setSettings] = useState({ globalMode: 'hybrid', autoOverride: false, failedOtpAlerts: true });
  const [loading, setLoading] = useState(true);
  const [agentFilter, setAgentFilter] = useState('all'); // all, active, pending, suspended
  const [agentSearch, setAgentSearch] = useState('');

  const [assignModal, setAssignModal] = useState({ isOpen: false, agent: null, form: { agentType: 'universal', assignedRestaurantId: '' } });
  const [suspendModal, setSuspendModal] = useState({ isOpen: false, agent: null });
  const [overrideModal, setOverrideModal] = useState({ isOpen: false, order: null, form: { newAgentId: '' } });
  const [profileModal, setProfileModal] = useState({ isOpen: false, agent: null });

  useEffect(() => {
    const unsubAgents = onSnapshot(query(collection(db, 'users'), where('role', '==', 'agent')), (snap) => setAgents(snap.docs.map(d => ({ _id: d.id, ...d.data() }))));
    const unsubRests = onSnapshot(collection(db, 'restaurants'), (snap) => setRestaurants(snap.docs.map(d => ({ id: d.id, ...d.data() }))));
    const unsubOrders = onSnapshot(query(collection(db, 'orders'), where('status', 'in', ['ready', 'picked-up', 'delivered', 'failed'])), (snap) => setLiveOrders(snap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() })).sort((a,b) => b.createdAt - a.createdAt)));
    const unsubSettings = onSnapshot(doc(db, 'systemSettings', 'deliveryConfig'), (docSnap) => {
      if (docSnap.exists()) setSettings({ ...settings, ...docSnap.data() });
      setLoading(false);
    }, () => setLoading(false));

    return () => { unsubAgents(); unsubRests(); unsubOrders(); unsubSettings(); };
  }, []);

  const handleApprove = async (agent) => {
    if(!window.confirm('Approve this delivery agent?')) return;
    try {
      await updateDoc(doc(db, 'users', agent._id), { isApproved: true, isActive: true, isSuspended: false, verificationStatus: 'approved', status: 'active', approvedAt: new Date().toISOString(), approvedBy: 'Super Admin' });
      toast.success('Agent approved successfully');
    } catch (e) { toast.error('Failed to approve agent'); }
  };

  const handleSuspend = async () => {
    if (!suspendModal.agent) return;
    try {
      await updateDoc(doc(db, 'users', suspendModal.agent._id), { isActive: false, isSuspended: true, verificationStatus: 'suspended', status: 'suspended' });
      toast.success('Agent suspended successfully');
      setSuspendModal({ isOpen: false, agent: null });
    } catch (e) { toast.error('Failed to suspend agent'); }
  };

  const handleReactivate = async (agent) => {
    if(!window.confirm('Reactivate this agent?')) return;
    try {
      await updateDoc(doc(db, 'users', agent._id), { isActive: true, isSuspended: false, verificationStatus: 'approved', status: 'active' });
      toast.success('Agent reactivated');
    } catch (e) { toast.error('Failed to reactivate agent'); }
  };

  const handleAssignSubmit = async (e) => {
    e.preventDefault();
    const { agent, form } = assignModal;
    if (!agent) return;
    try {
      let restName = null;
      if (form.agentType === 'restaurant_specific') {
        if (!form.assignedRestaurantId) return toast.error('Select a restaurant');
        restName = restaurants.find(r => r.id === form.assignedRestaurantId)?.name;
      }
      await updateDoc(doc(db, 'users', agent._id), { agentType: form.agentType, assignedRestaurantId: form.agentType === 'restaurant_specific' ? form.assignedRestaurantId : null, assignedRestaurantName: form.agentType === 'restaurant_specific' ? restName : null });
      if (form.agentType === 'restaurant_specific' && form.assignedRestaurantId) {
        await updateDoc(doc(db, 'restaurants', form.assignedRestaurantId), { hasOwnDeliveryAgent: true, assignedDeliveryAgentId: agent._id, assignedDeliveryAgentName: agent.name || 'Agent' });
      }
      toast.success('Routing assigned successfully');
      setAssignModal({ isOpen: false, agent: null, form: { agentType: 'universal', assignedRestaurantId: '' } });
    } catch (e) { toast.error('Failed to assign routing'); }
  };

  const handleToggleRestDelivery = async (rest) => {
    if(!window.confirm(`Force change delivery toggle for ${rest.name}?`)) return;
    try {
      await updateDoc(doc(db, 'restaurants', rest.id), { useOwnDeliveryAgent: !rest.useOwnDeliveryAgent });
      toast.success('Restaurant routing updated');
    } catch (e) { toast.error('Failed to update toggle'); }
  };

  const handleSaveSettings = async (newSettings, isSecurityPolicy = false) => {
    try {
      const docRef = doc(db, 'systemSettings', 'deliveryConfig');
      const docSnap = await getDoc(docRef);
      
      if (docSnap.exists()) {
        await updateDoc(docRef, {
          ...newSettings,
          updatedAt: new Date().toISOString()
        });
      } else {
        await setDoc(docRef, {
          globalMode: "hybrid",
          autoOverride: true,
          failedOtpAlerts: true,
          reassignmentTimeoutMinutes: 15,
          maxOtpFailureLimit: 3,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          ...newSettings
        });
      }
      toast.success(isSecurityPolicy ? 'Security policies updated successfully' : 'Delivery engine settings updated successfully');
    } catch (e) { 
      console.error(e);
      toast.error('Failed to save settings'); 
    }
  };

  const handleOverrideSubmit = async (e) => {
    e.preventDefault();
    const { order, form } = overrideModal;
    if (!order || !form.newAgentId) return;
    try {
      const newAgent = agents.find(a => a._id === form.newAgentId);
      if(!newAgent) return toast.error('Agent not found');
      await updateDoc(doc(db, 'orders', order._id), { deliveryAgentId: newAgent._id, deliveryAgentName: newAgent.name || 'Emergency Agent', status: 'picked-up', adminOverride: true, overrideAt: new Date().toISOString() });
      toast.success('Order reassigned successfully');
      setOverrideModal({ isOpen: false, order: null, form: { newAgentId: '' } });
    } catch (e) { toast.error('Failed to override order'); }
  };

  if (loading) return <div style={{ padding: 40, textAlign: 'center' }}>Loading...</div>;

  const deliveredToday = liveOrders.filter(o => o.status === 'delivered').length;
  const failedToday = liveOrders.filter(o => o.status === 'failed').length;
  const otpFlagged = liveOrders.filter(o => o.otpFraudFlag).length;

  const summaryCards = [
    { title: "Total Fleet", value: agents.length, icon: '👥', color: '#3B82F6', bg: '#EFF6FF' },
    { title: "Active & Approved", value: agents.filter(a => a.isApproved && !a.isSuspended).length, icon: '✅', color: '#2D6A4F', bg: '#ECFDF5' },
    { title: "Pending Approval", value: agents.filter(a => !a.isApproved).length, icon: '⏳', color: '#D97706', bg: '#FEF3C7' },
    { title: "Universal Pool", value: agents.filter(a => a.agentType !== 'restaurant_specific').length, icon: '🌐', color: '#7C3AED', bg: '#F5F3FF' },
    { title: "Restaurant Specific", value: agents.filter(a => a.agentType === 'restaurant_specific').length, icon: '🏪', color: '#E8640C', bg: '#FFF5EE' },
    { title: "Active Deliveries", value: liveOrders.filter(o => o.status === 'picked-up').length, icon: '🚴', color: '#0891B2', bg: '#ECFEFF' },
    { title: "Delivered Today", value: deliveredToday, icon: '📦', color: '#059669', bg: '#D1FAE5' },
    { title: "OTP Flags/Failures", value: failedToday + otpFlagged, icon: '🚨', color: '#DC2626', bg: '#FEF2F2' },
  ];

  // Filtered agents
  const filteredAgents = agents
    .filter(a => {
      if (agentFilter === 'active') return a.isApproved && !a.isSuspended;
      if (agentFilter === 'pending') return !a.isApproved;
      if (agentFilter === 'suspended') return a.isSuspended;
      return true;
    })
    .filter(a => {
      if (!agentSearch.trim()) return true;
      const q = agentSearch.toLowerCase();
      return (a.name || '').toLowerCase().includes(q) || (a.phone || '').includes(q) || (a.email || '').toLowerCase().includes(q);
    });

  return (
    <div className="w-full min-w-0 pb-10">
      {/* Header */}
      <div style={{ marginBottom: 28 }}>
        <h1 style={{ fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', fontWeight: 800, marginBottom: 8, color: 'var(--text-primary)' }}>
          Delivery Management Hub
        </h1>
        <p style={{ fontSize: 'clamp(0.85rem, 1.5vw, 1.1rem)', color: 'var(--text-muted)', fontWeight: 500 }}>
          Master Control Center for Fleet, Routing, Delivery Operations & OTP Management
        </p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 mb-8">
        {summaryCards.map((card, index) => (
          <div key={index} style={{
            background: 'var(--bg-card)', border: '1px solid var(--border-color)',
            borderRadius: '16px', padding: '20px',
            boxShadow: '0 2px 10px rgba(0,0,0,0.04)',
            transition: 'transform 0.2s, box-shadow 0.2s',
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
              <div style={{
                width: 42, height: 42, borderRadius: '12px', backgroundColor: card.bg,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem',
              }}>{card.icon}</div>
              <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{card.title}</span>
            </div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: card.color, lineHeight: 1 }}>
              {card.value}
            </h2>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-3 mb-6">
        {tabs.map((tab) => (
          <button key={tab} onClick={() => setActiveTab(tab)} style={{
            padding: '10px 22px', borderRadius: '999px',
            border: activeTab === tab ? '2px solid #E8640C' : '1.5px solid var(--border-color)',
            background: activeTab === tab ? 'rgba(232,100,12,0.08)' : 'var(--bg-card)',
            color: activeTab === tab ? '#E8640C' : 'var(--text-secondary)',
            fontWeight: 700, cursor: 'pointer', whiteSpace: 'nowrap', outline: 'none',
            fontSize: '0.875rem', fontFamily: 'inherit', transition: 'all 0.2s',
          }}>{tab}</button>
        ))}
      </div>

      {/* Agent Card */}
      {activeTab === "Agent Network" && (
        <div>
          {/* Search + Filter Bar */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '20px', flexWrap: 'wrap' }}>
            <input
              type="text" value={agentSearch}
              onChange={e => setAgentSearch(e.target.value)}
              placeholder="🔍 Search agents by name, phone, email..."
              style={{
                flex: '1 1 280px', padding: '12px 16px', borderRadius: '12px',
                border: '1.5px solid var(--border-color)', fontSize: '0.875rem',
                outline: 'none', backgroundColor: 'var(--bg-card)', color: 'var(--text-primary)',
                fontFamily: 'inherit',
              }}
              onFocus={e => e.target.style.borderColor = '#E8640C'}
              onBlur={e => e.target.style.borderColor = 'var(--border-color)'}
            />
            {['all', 'active', 'pending', 'suspended'].map(f => (
              <button key={f} onClick={() => setAgentFilter(f)} style={{
                padding: '10px 18px', borderRadius: '10px',
                border: agentFilter === f ? '2px solid #E8640C' : '1.5px solid var(--border-color)',
                background: agentFilter === f ? 'rgba(232,100,12,0.08)' : 'var(--bg-card)',
                color: agentFilter === f ? '#E8640C' : 'var(--text-secondary)',
                fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem',
                textTransform: 'capitalize', fontFamily: 'inherit',
              }}>{f === 'all' ? `All (${agents.length})` : f}</button>
            ))}
          </div>

          <div style={{ display: 'grid', gap: '16px' }}>
          {filteredAgents.length === 0 ? (
            <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)', background: 'var(--bg-card)', borderRadius: '20px', border: '1px solid var(--border-color)' }}>No agents match your filters.</div>
          ) : filteredAgents.map(a => {
            const isActive = a.isActive !== false && !a.isSuspended;
            const statusColor = !a.isApproved ? '#D97706' : isActive ? '#059669' : '#DC2626';
            const statusLabel = !a.isApproved ? 'Pending Approval' : isActive ? 'Active' : 'Suspended';
            const statusBg = !a.isApproved ? '#FEF3C7' : isActive ? '#D1FAE5' : '#FEE2E2';
            return (
              <div key={a._id} style={{
                background: 'var(--bg-card)', borderRadius: '16px', padding: '24px',
                border: '1px solid var(--border-color)', boxShadow: '0 2px 8px rgba(0,0,0,0.04)',
              }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                  {/* Left */}
                  <div style={{ flex: '1 1 300px' }}>
                    <div style={{ display: 'flex', gap: '14px', alignItems: 'center', marginBottom: '14px' }}>
                      <div style={{
                        width: 56, height: 56, borderRadius: '14px', background: '#FFF0E6',
                        display: 'flex', alignItems: 'center', justifyContent: 'center',
                        fontSize: 24, fontWeight: 700, color: '#E8640C', overflow: 'hidden', flexShrink: 0,
                      }}>
                        {a.photoUrl ? <img src={a.photoUrl} alt="DP" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (a.name || 'A').charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>{a.name || 'Unnamed Agent'}</h2>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', marginTop: '4px' }}>
                          <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189' }}>DP-{a._id.substring(0,8)}</span>
                          <span style={{ fontSize: '0.65rem', fontWeight: 800, padding: '2px 10px', borderRadius: '8px', backgroundColor: statusBg, color: statusColor }}>{statusLabel}</span>
                        </div>
                      </div>
                    </div>
                    <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.8 }}>
                      <p>📞 {a.phone || 'No Phone'} &nbsp;&nbsp; ✉️ {a.email || 'No Email'}</p>
                      <p>🏍️ {a.vehicleType || a.agentProfile?.vehicleType || 'Bike'} • {a.agentType === 'restaurant_specific' ? '🏪 Restaurant Specific' : '🌐 Universal Pool'}</p>
                    </div>
                  </div>
                </div>

                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px', marginTop: '16px' }}>
                  {!a.isApproved && (
                    <button onClick={() => handleApprove(a)} style={{ padding: '9px 18px', borderRadius: '10px', border: 'none', background: '#059669', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit' }}>✅ Approve</button>
                  )}
                  <button onClick={() => setAssignModal({ isOpen: true, agent: a, form: { agentType: a.agentType || 'universal', assignedRestaurantId: a.assignedRestaurantId || '' } })} style={{ padding: '9px 18px', borderRadius: '10px', border: '1.5px solid var(--border-color)', background: 'var(--bg-card)', color: 'var(--text-secondary)', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit' }}>🔀 Assign Routing</button>
                  {a.isApproved && isActive && (
                    <button onClick={() => setSuspendModal({ isOpen: true, agent: a })} style={{ padding: '9px 18px', borderRadius: '10px', border: 'none', background: '#FEE2E2', color: '#DC2626', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit' }}>⛔ Suspend</button>
                  )}
                  {a.isApproved && !isActive && (
                    <button onClick={() => handleReactivate(a)} style={{ padding: '9px 18px', borderRadius: '10px', border: 'none', background: '#D1FAE5', color: '#059669', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', fontFamily: 'inherit' }}>🔄 Reactivate</button>
                  )}
                  <button onClick={() => setProfileModal({ isOpen: true, agent: a })} style={{ padding: '9px 18px', borderRadius: '10px', border: '1.5px solid var(--border-color)', background: 'var(--bg-secondary)', color: 'var(--text-secondary)', fontWeight: 700, cursor: 'pointer', fontSize: '0.8rem', marginLeft: 'auto', fontFamily: 'inherit' }}>👤 Profile</button>
                </div>
              </div>
            )
          })}
          </div>
        </div>
      )}

      {/* Routing Tab */}
      {activeTab === "Restaurant Routing" && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          {restaurants.map(r => {
            const restCoords = r.location?.coordinates ? {
              lat: r.location.coordinates[1],
              lng: r.location.coordinates[0]
            } : null;

            return (
            <div key={r.id} style={{ background: "#fff", borderRadius: "20px", padding: "28px", border: "1px solid #eee", boxShadow: "0 4px 16px rgba(0,0,0,0.04)" }}>
              <h2 style={{ fontSize: "24px", fontWeight: 700, marginBottom: 8, color: "#111" }}>{r.name}</h2>
              <p style={{ color: '#888', marginBottom: 12 }}>ID: {r.id.substring(0,8)}</p>

              {/* Restaurant Location Map */}
              {restCoords ? (
                <div style={{ marginBottom: 16 }}>
                  <DeliveryMap
                    restaurantCoords={restCoords}
                    height="180px"
                  />
                  <div style={{ marginTop: 6, fontSize: '0.7rem', color: '#2D6A4F', fontWeight: 600 }}>
                    ✅ Location verified: {restCoords.lat.toFixed(5)}, {restCoords.lng.toFixed(5)}
                  </div>
                </div>
              ) : (
                <div style={{ padding: 16, background: '#FEF3C7', borderRadius: 12, marginBottom: 16, fontSize: '0.8rem', color: '#92400E', fontWeight: 500 }}>
                  ⚠️ No location pinned — restaurant needs to update their map pin
                </div>
              )}
              
              <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 12, marginBottom: 16 }}>
                <p style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Assigned Dedicated Agent</p>
                <p style={{ fontWeight: 600, color: r.hasOwnDeliveryAgent ? '#16a34a' : '#888' }}>{r.hasOwnDeliveryAgent ? `✅ ${r.assignedDeliveryAgentName}` : '❌ None / Universal Only'}</p>
              </div>

              <div style={{ background: '#f9f9f9', padding: 16, borderRadius: 12, marginBottom: 24 }}>
                <p style={{ fontSize: 14, color: '#666', marginBottom: 4 }}>Active Routing Mode</p>
                <p style={{ fontWeight: 600, color: '#333' }}>{r.useOwnDeliveryAgent && r.hasOwnDeliveryAgent ? 'Dedicated Priority' : 'Universal Pool Routed'}</p>
              </div>

              {r.hasOwnDeliveryAgent ? (
                <button onClick={() => handleToggleRestDelivery(r)} style={{ width: '100%', padding: '14px', borderRadius: '12px', border: r.useOwnDeliveryAgent ? '1px solid #ddd' : 'none', background: r.useOwnDeliveryAgent ? '#fff' : '#ff6b00', color: r.useOwnDeliveryAgent ? '#333' : '#fff', fontWeight: 700, cursor: 'pointer' }}>
                  {r.useOwnDeliveryAgent ? 'Switch to Universal Pool' : 'Enable Dedicated Agent'}
                </button>
              ) : (
                <button disabled style={{ width: '100%', padding: '14px', borderRadius: '12px', border: 'none', background: '#f1f1f1', color: '#999', fontWeight: 700, cursor: 'not-allowed' }}>
                  Assign Agent to Enable
                </button>
              )}
            </div>
          )})
          }
        </div>
      )}

      {/* Live Operations & OTP Tab */}
      {activeTab === "Live Operations & OTP" && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
        {liveOrders.map(o => {
            const restCoords = o.restaurantId?.location?.coordinates ? {
              lat: o.restaurantId.location.coordinates[1],
              lng: o.restaurantId.location.coordinates[0]
            } : null;
            const custCoords = o.deliveryAddress?.location?.coordinates ? {
              lat: o.deliveryAddress.location.coordinates[1],
              lng: o.deliveryAddress.location.coordinates[0]
            } : null;

            return (
            <div key={o._id} style={{ background: "#fff", borderRadius: "20px", padding: "28px", border: "1px solid #eee", boxShadow: "0 4px 16px rgba(0,0,0,0.04)" }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 }}>
                <span style={{ background: '#f1f1f1', padding: '6px 12px', borderRadius: 8, fontWeight: 700, color: '#333' }}>#{o._id.substring(o._id.length-6).toUpperCase()}</span>
                <span style={{ fontWeight: 700, color: o.status === 'delivered' ? '#16a34a' : '#ff6b00', textTransform: 'uppercase', fontSize: 14 }}>{o.status}</span>
              </div>

              {/* Live Delivery Map */}
              {(restCoords || custCoords) && (
                <div style={{ marginBottom: 16 }}>
                  <DeliveryMap
                    restaurantCoords={restCoords}
                    customerCoords={custCoords}
                    showRoute={true}
                    height="200px"
                  />
                </div>
              )}

              <div style={{ marginBottom: 24, lineHeight: 1.8, color: '#444' }}>
                <p><strong>🏪 Rest:</strong> {o.restaurantName || 'Unknown'}</p>
                <p><strong>👤 Cust:</strong> {o.deliveryAddress?.name || 'Customer'}</p>
                <p><strong>🛵 Agent:</strong> {o.deliveryAgentId ? o.deliveryAgentName : 'Unassigned'}</p>
              </div>

              <div style={{ background: '#fff4ec', padding: 16, borderRadius: 12, display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: o.status !== 'delivered' ? 16 : 0 }}>
                <span style={{ color: '#ff6b00', fontWeight: 600 }}>Delivery OTP</span>
                <span style={{ fontSize: 20, fontWeight: 800, color: '#ff6b00', letterSpacing: 2 }}>{o.deliveryOtp || '—'}</span>
              </div>

              {o.status !== 'delivered' && o.status !== 'failed' && (
                <button onClick={() => setOverrideModal({ isOpen: true, order: o, form: { newAgentId: '' } })} style={{ width: '100%', padding: '12px', borderRadius: '12px', border: '1px solid #fca5a5', background: '#fef2f2', color: '#ef4444', fontWeight: 700, cursor: 'pointer' }}>
                  Emergency Reassign
                </button>
              )}
            </div>
          )})
          }
          {liveOrders.length === 0 && <div style={{ padding: 40, textAlign: 'center', color: '#666', background: '#fff', borderRadius: '20px', border: '1px solid #eee', gridColumn: '1 / -1' }}>No active deliveries.</div>}
        </div>
      )}

      {/* Global Settings Tab */}
      {activeTab === "Global Settings" && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '20px' }}>
          <div style={{ background: "#fff", borderRadius: "20px", padding: "28px", border: "1px solid #eee", boxShadow: "0 4px 16px rgba(0,0,0,0.04)" }}>
            <h2 style={{ fontSize: "24px", fontWeight: 700, marginBottom: 24, color: "#111" }}>Platform Delivery Mode</h2>
            
            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: 20, borderRadius: 16, border: settings.globalMode === 'hybrid' ? '2px solid #ff6b00' : '1px solid #ddd', background: settings.globalMode === 'hybrid' ? '#fff4ec' : '#fff', cursor: 'pointer', marginBottom: 16 }}>
              <input type="radio" checked={settings.globalMode === 'hybrid'} onChange={() => setSettings({...settings, globalMode: 'hybrid'})} style={{ marginTop: 4, width: 20, height: 20, accentColor: '#ff6b00' }} />
              <div>
                <div style={{ fontWeight: 700, color: '#111', fontSize: 18, marginBottom: 6 }}>Smart Hybrid Mode</div>
                <div style={{ color: '#666', lineHeight: 1.5 }}>Platform supports both Universal delivery agents and Dedicated restaurant agents.</div>
              </div>
            </label>

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 16, padding: 20, borderRadius: 16, border: settings.globalMode === 'universal' ? '2px solid #ff6b00' : '1px solid #ddd', background: settings.globalMode === 'universal' ? '#fff4ec' : '#fff', cursor: 'pointer', marginBottom: 24 }}>
              <input type="radio" checked={settings.globalMode === 'universal'} onChange={() => setSettings({...settings, globalMode: 'universal'})} style={{ marginTop: 4, width: 20, height: 20, accentColor: '#ff6b00' }} />
              <div>
                <div style={{ fontWeight: 700, color: '#111', fontSize: 18, marginBottom: 6 }}>Universal Pool Only</div>
                <div style={{ color: '#666', lineHeight: 1.5 }}>Force all platform orders to the universal pool. Disables dedicated agents globally.</div>
              </div>
            </label>

            <button onClick={() => handleSaveSettings(settings, false)} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: '#ff6b00', color: '#fff', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Save Engine Settings</button>
          </div>

          <div style={{ background: "#fff", borderRadius: "20px", padding: "28px", border: "1px solid #eee", boxShadow: "0 4px 16px rgba(0,0,0,0.04)" }}>
            <h2 style={{ fontSize: "24px", fontWeight: 700, marginBottom: 24, color: "#111" }}>Security & Automation</h2>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 24, borderBottom: '1px solid #eee', marginBottom: 24 }}>
              <div>
                <div style={{ fontWeight: 700, color: '#111', fontSize: 18, marginBottom: 6 }}>Auto Reassignment Engine</div>
                <div style={{ color: '#666' }}>Reassign orders if agent is idle for 15 mins.</div>
              </div>
              <input type="checkbox" checked={settings.autoOverride} onChange={(e) => setSettings({...settings, autoOverride: e.target.checked})} style={{ width: 24, height: 24, accentColor: '#ff6b00' }} />
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 24, marginBottom: 24 }}>
              <div>
                <div style={{ fontWeight: 700, color: '#111', fontSize: 18, marginBottom: 6 }}>Failed OTP Auto-Alerts</div>
                <div style={{ color: '#666' }}>Flag suspicious deliveries with 3+ failed OTPs.</div>
              </div>
              <input type="checkbox" checked={settings.failedOtpAlerts} onChange={(e) => setSettings({...settings, failedOtpAlerts: e.target.checked})} style={{ width: 24, height: 24, accentColor: '#ff6b00' }} />
            </div>

            <button onClick={() => handleSaveSettings(settings, true)} style={{ width: '100%', padding: '16px', borderRadius: '12px', border: 'none', background: '#111', color: '#fff', fontWeight: 700, fontSize: 16, cursor: 'pointer' }}>Update Security Policies</button>
          </div>
        </div>
      )}

      {/* MODALS */}

      {suspendModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '480px', textAlign: 'center', boxSizing: 'border-box', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#fee2e2', color: '#ef4444', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, margin: '0 auto 20px' }}>
              ⚠️
            </div>
            <h2 style={{ fontSize: 24, fontWeight: 700, marginBottom: 12, color: '#111' }}>Suspend Agent?</h2>
            <p style={{ color: '#666', marginBottom: 24, lineHeight: 1.5, fontSize: '0.875rem' }}>
              Are you sure you want to suspend this delivery agent? They will not be able to login, accept orders, or receive deliveries.
            </p>
            <div style={{ display: 'flex', gap: 12 }}>
              <button onClick={() => setSuspendModal({ isOpen: false, agent: null })} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #EDE8E0', background: '#fff', color: '#5C5249', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }}>Cancel</button>
              <button onClick={handleSuspend} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#D62828', color: '#fff', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }}>Confirm Suspend</button>
            </div>
          </div>
        </div>
      )}

      {/* Profile Modal */}
      {profileModal.isOpen && profileModal.agent && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '480px', maxHeight: '90vh', overflowY: 'auto', boxSizing: 'border-box', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 24 }}>
              <h2 style={{ fontSize: 24, fontWeight: 700, color: '#1A1208' }}>Agent Profile</h2>
              <button onClick={() => setProfileModal({ isOpen: false, agent: null })} style={{ background: 'transparent', border: 'none', fontSize: 24, cursor: 'pointer', color: '#9C9189' }}>✕</button>
            </div>
            
            <div style={{ display: 'flex', gap: 20, marginBottom: 28, alignItems: 'center' }}>
              <div style={{ width: 80, height: 80, borderRadius: 16, background: '#fff3ea', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32, fontWeight: 700, color: '#ff6b00', overflow: 'hidden', flexShrink: 0 }}>
                {profileModal.agent.photoUrl ? <img src={profileModal.agent.photoUrl} alt="DP" style={{ width: '100%', height: '100%', objectFit: 'cover' }} /> : (profileModal.agent.name || 'A').charAt(0).toUpperCase()}
              </div>
              <div style={{ minWidth: 0 }}>
                <h3 style={{ fontSize: 20, fontWeight: 700, marginBottom: 4, color: '#1A1208', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{profileModal.agent.name || 'Unnamed Agent'}</h3>
                <p style={{ color: '#9C9189', fontWeight: 600, fontSize: '0.8rem' }}>ID: {profileModal.agent._id.substring(0,12)}...</p>
                <div style={{ marginTop: 8, display: 'inline-block', padding: '4px 12px', background: profileModal.agent.isSuspended ? '#fee2e2' : profileModal.agent.isApproved ? '#dcfce7' : '#fef9c3', color: profileModal.agent.isSuspended ? '#ef4444' : profileModal.agent.isApproved ? '#16a34a' : '#ca8a04', borderRadius: 20, fontSize: 12, fontWeight: 700 }}>
                  {profileModal.agent.isSuspended ? 'Suspended' : profileModal.agent.isApproved ? 'Active & Approved' : 'Pending Approval'}
                </div>
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16, marginBottom: 28 }}>
              <div style={{ background: '#f9f9f9', padding: 14, borderRadius: 12 }}>
                <p style={{ fontSize: 11, color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Contact</p>
                <p style={{ fontWeight: 600, fontSize: '0.8rem', marginBottom: 4, color: '#1A1208' }}>📞 {profileModal.agent.phone || 'N/A'}</p>
                <p style={{ fontWeight: 600, fontSize: '0.8rem', color: '#1A1208', overflow: 'hidden', textOverflow: 'ellipsis' }}>✉ {profileModal.agent.email || 'N/A'}</p>
              </div>
              <div style={{ background: '#f9f9f9', padding: 14, borderRadius: 12 }}>
                <p style={{ fontSize: 11, color: '#9C9189', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>Vehicle</p>
                <p style={{ fontWeight: 600, fontSize: '0.8rem', marginBottom: 4, color: '#1A1208' }}>{profileModal.agent.vehicleType || 'Bike'}</p>
                <p style={{ fontWeight: 600, fontSize: '0.8rem', color: '#1A1208' }}>{profileModal.agent.vehicleNumber || 'N/A'}</p>
              </div>
            </div>

            <div style={{ borderTop: '1px solid #F0EDE8', paddingTop: 20 }}>
              <h4 style={{ fontSize: 16, fontWeight: 700, marginBottom: 16, color: '#1A1208' }}>Performance Metrics</h4>
              {[
                { label: 'Completed Deliveries', value: profileModal.agent.completedDeliveries || 0 },
                { label: 'Total Earnings', value: `₹${profileModal.agent.totalEarnings || 0}`, color: '#16a34a' },
                { label: 'Failed OTPs', value: profileModal.agent.failedOtpAttempts || 0, color: profileModal.agent.failedOtpAttempts > 0 ? '#ef4444' : '#1A1208' }
              ].map((m, i) => (
                <div key={i} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 10 }}>
                  <span style={{ color: '#5C5249', fontSize: '0.875rem' }}>{m.label}:</span>
                  <span style={{ fontWeight: 600, color: m.color || '#1A1208', fontSize: '0.875rem' }}>{m.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {assignModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '480px', boxSizing: 'border-box', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 20, color: '#1A1208' }}>Routing: {assignModal.agent?.name}</h2>
            <form onSubmit={handleAssignSubmit}>
              <div style={{ marginBottom: 16 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 8, color: '#5C5249', textTransform: 'uppercase' }}>Network Type</label>
                <select value={assignModal.form.agentType} onChange={e => setAssignModal({...assignModal, form: {...assignModal.form, agentType: e.target.value}})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #EDE8E0', fontSize: '0.875rem', outline: 'none' }}>
                  <option value="universal">Universal Pool</option>
                  <option value="restaurant_specific">Restaurant Specific</option>
                </select>
              </div>
              {assignModal.form.agentType === 'restaurant_specific' && (
                <div style={{ marginBottom: 20 }}>
                  <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 8, color: '#5C5249', textTransform: 'uppercase' }}>Select Restaurant</label>
                  <select required value={assignModal.form.assignedRestaurantId} onChange={e => setAssignModal({...assignModal, form: {...assignModal.form, assignedRestaurantId: e.target.value}})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #EDE8E0', fontSize: '0.875rem', outline: 'none' }}>
                    <option value="">-- Choose --</option>
                    {restaurants.map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                  </select>
                </div>
              )}
              <div style={{ display: 'flex', gap: 12, marginTop: 28 }}>
                <button type="button" onClick={() => setAssignModal({isOpen: false, agent: null, form: {agentType: 'universal', assignedRestaurantId: ''}})} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #EDE8E0', background: '#fff', color: '#5C5249', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#E8640C', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>Save Routing</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {overrideModal.isOpen && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.6)', backdropFilter: 'blur(4px)', zIndex: 1000, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ background: '#fff', borderRadius: '16px', padding: '28px', width: '100%', maxWidth: '480px', boxSizing: 'border-box', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: '#D62828' }}>Emergency Override</h2>
            <p style={{ color: '#9C9189', marginBottom: 24, fontSize: '0.875rem' }}>Order #{overrideModal.order?._id.substring(0,12)}...</p>
            <form onSubmit={handleOverrideSubmit}>
              <div style={{ marginBottom: 24 }}>
                <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 600, marginBottom: 8, color: '#5C5249', textTransform: 'uppercase' }}>Force Assign To Agent</label>
                <select required value={overrideModal.form.newAgentId} onChange={e => setOverrideModal({...overrideModal, form: {newAgentId: e.target.value}})} style={{ width: '100%', padding: '12px', borderRadius: '10px', border: '1.5px solid #EDE8E0', fontSize: '0.875rem', outline: 'none' }}>
                  <option value="">-- Select Available Agent --</option>
                  {agents.filter(a => a.isActive && !a.isSuspended).map(a => <option key={a._id} value={a._id}>{a.name}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', gap: 12, marginTop: 32 }}>
                <button type="button" onClick={() => setOverrideModal({isOpen: false, order: null, form: {newAgentId: ''}})} style={{ flex: 1, padding: '12px', borderRadius: '10px', border: '1px solid #EDE8E0', background: '#fff', color: '#5C5249', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>Cancel</button>
                <button type="submit" style={{ flex: 1, padding: '12px', borderRadius: '10px', border: 'none', background: '#D62828', color: '#fff', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>Force Reassign</button>
              </div>
            </form>
          </div>
        </div>
      )}

    </div>
  );
}
