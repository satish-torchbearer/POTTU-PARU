import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, orderBy, limit, getDocs, updateDoc, doc, serverTimestamp } from 'firebase/firestore';
import useAuth from '../../../hooks/useAuth';
import RestaurantDrawer from '../../../components/admin/RestaurantDrawer';
import BanModal from '../../../components/admin/BanModal';

const AdminRestaurantsPage = () => {
  const [restaurants, setRestaurants] = useState([]);
  const [allRestaurants, setAllRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [search, setSearch] = useState('');
  
  const [selectedRestaurant, setSelectedRestaurant] = useState(null);
  const [isBanModalOpen, setBanModalOpen] = useState(false);
  const [modalActionType, setModalActionType] = useState('suspend_restaurant');
  const { user: currentUser } = useAuth();

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const q = query(collection(db, 'restaurants'), orderBy('createdAt', 'desc'), limit(100));
      const snap = await getDocs(q);
      const list = snap.docs.map(d => {
        const data = d.data();
        return { 
          _id: d.id, 
          ...data,
          // Backward compatibility normalization
          name: data.restaurantName || data.name,
          isApproved: data.approvalStatus === 'approved' || data.isApproved,
          isSuspended: data.approvalStatus === 'suspended' || data.isSuspended,
          cuisines: data.cuisines || data.cuisineTypes || data.cuisine || []
        };
      });
      setAllRestaurants(list);
    } catch (error) {
      console.error('Error fetching restaurants. Note: Composite index for isApproved might be missing. Using client-side filter instead.', error);
      // Fallback if index misses
      const fallbackSnap = await getDocs(collection(db, 'restaurants'));
      let list = fallbackSnap.docs.map(d => ({ _id: d.id, ...d.data() }));
      list.sort((a,b) => {
        const tA = a.createdAt?.seconds || 0;
        const tB = b.createdAt?.seconds || 0;
        return tB - tA;
      });
      setAllRestaurants(list);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, []);

  useEffect(() => {
    let filtered = [...allRestaurants];

    // Status Filter
    if (activeTab === 'pending') filtered = filtered.filter(r => (r.approvalStatus === 'pending' || r.approvalStatus === 'rejected' || (!r.isApproved && !r.isSuspended)));
    else if (activeTab === 'active') filtered = filtered.filter(r => (r.approvalStatus === 'approved' || (r.isApproved && !r.isSuspended)));
    else if (activeTab === 'suspended') filtered = filtered.filter(r => (r.approvalStatus === 'suspended' || r.isSuspended));

    // Search Filter
    if (search) {
      const s = search.toLowerCase();
      filtered = filtered.filter(r => 
        (r.name && r.name.toLowerCase().includes(s)) || 
        (r.address?.city && r.address.city.toLowerCase().includes(s)) ||
        (r.cuisine && Array.isArray(r.cuisine) && r.cuisine.join(',').toLowerCase().includes(s))
      );
    }
    setRestaurants(filtered);
  }, [search, activeTab, allRestaurants]);

  const handleApprove = async (id) => {
    try {
      await updateDoc(doc(db, 'restaurants', id), { 
        approvalStatus: 'approved',
        isActive: true,
        isApproved: true,
        isSuspended: false,
        status: 'active',
        approvedAt: serverTimestamp()
      });
      setSelectedRestaurant(null);
      fetchRestaurants();
      alert('Restaurant Approved Successfully');
    } catch (error) {
      alert('Failed to approve');
    }
  };

  const handleReject = async (id) => {
    const reason = window.prompt('Enter rejection reason (will be visible to restaurant owner):');
    if (!reason) return;
    try {
      await updateDoc(doc(db, 'restaurants', id), { 
        approvalStatus: 'rejected',
        isActive: false,
        isApproved: false,
        isSuspended: false,
        status: 'rejected',
        rejectionReason: reason,
        rejectedAt: serverTimestamp()
      });
      setSelectedRestaurant(null);
      fetchRestaurants();
      alert('Restaurant Rejected (data preserved)');
    } catch (error) {
      alert('Failed to reject');
    }
  };

  const handleSuspend = async (reason) => {
    if (!selectedRestaurant) return;
    try {
      await updateDoc(doc(db, 'restaurants', selectedRestaurant._id), { 
        approvalStatus: 'suspended',
        isActive: false,
        status: "suspended",
        isSuspended: true, 
        isApproved: false, 
        suspensionReason: reason,
        suspendedAt: serverTimestamp(),
        suspendedBy: currentUser?.email || 'System Admin'
      });
      setBanModalOpen(false);
      setSelectedRestaurant(null);
      fetchRestaurants();
      alert('Restaurant Suspended Successfully');
    } catch (error) {
      console.error('Suspend error:', error);
      alert('Failed to suspend restaurant');
    }
  };

  const handleReactivate = async () => {
    if (!selectedRestaurant) return;
    try {
      await updateDoc(doc(db, 'restaurants', selectedRestaurant._id), { 
        approvalStatus: 'approved',
        isActive: true,
        status: "active",
        isSuspended: false, 
        isApproved: true, 
        suspensionReason: null,
        suspendedAt: null,
        reactivatedAt: serverTimestamp()
      });
      setBanModalOpen(false);
      setSelectedRestaurant(null);
      fetchRestaurants();
      alert('Restaurant Reactivated Successfully');
    } catch (error) {
      console.error('Error reactivating restaurant:', error);
      alert('Failed to reactivate restaurant');
    }
  };

  const openSuspendModal = () => {
    setModalActionType('suspend_restaurant');
    setBanModalOpen(true);
  };

  const openReactivateModal = () => {
    setModalActionType('reactivate_restaurant');
    setBanModalOpen(true);
  };

  if (loading) return (
    <div className="p-16 text-center text-gray-500 font-bold">
      Loading Restaurants...
    </div>
  );

  return (
    <div className="max-w-[1600px] mx-auto py-8 px-4 sm:px-6">
      
      {/* Header */}
      <div className="mb-10">
        <h1 className="text-3xl font-800 text-gray-900 flex items-center gap-4">
          <span className="text-3xl">🏬</span> Restaurant Management
        </h1>
        <p className="text-gray-500 mt-2 font-500">
          Approve, suspend, and review partner restaurants across the platform.
        </p>
      </div>

      {/* Filters and Search */}
      <div style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '16px',
        marginBottom: '20px',
        flexWrap: 'wrap'
      }}>
        {/* Search */}
        <div style={{
          position: 'relative',
          flex: 1,
          minWidth: '240px',
          maxWidth: '460px'
        }}>
          <span style={{
            position: 'absolute',
            left: '12px',
            top: '50%',
            transform: 'translateY(-50%)',
            color: '#9C9189'
          }}>🔍</span>
          <input
            type="text"
            placeholder="Search by name, cuisine, or city..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: '100%',
              padding: '10px 16px 10px 40px',
              border: '1.5px solid #EDE8E0',
              borderRadius: '10px',
              fontSize: '0.875rem',
              outline: 'none',
              backgroundColor: 'white',
              boxSizing: 'border-box'
            }}
          />
        </div>

        {/* Status tabs */}
        <div style={{
          display: 'flex',
          gap: '4px',
          backgroundColor: '#F0EDE8',
          borderRadius: '10px',
          padding: '4px',
          flexShrink: 0
        }}>
          {['All', 'Pending', 'Active', 'Suspended'].map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab.toLowerCase())}
              style={{
                padding: '7px 14px',
                borderRadius: '7px',
                border: 'none',
                cursor: 'pointer',
                fontSize: '0.8rem',
                fontWeight: activeTab === tab.toLowerCase() ? 600 : 400,
                backgroundColor: activeTab === tab.toLowerCase()
                  ? 'white' : 'transparent',
                color: activeTab === tab.toLowerCase()
                  ? '#1A1208' : '#9C9189',
                boxShadow: activeTab === tab.toLowerCase()
                  ? '0 1px 3px rgba(0,0,0,0.1)' : 'none',
                transition: 'all 0.15s ease',
                whiteSpace: 'nowrap'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Table */}
      <div style={{
        width: '100%',
        overflowX: 'auto',
        borderRadius: '12px',
        border: '1px solid #EDE8E0',
        backgroundColor: 'white'
      }}>
        <table style={{
          width: '100%',
          minWidth: '800px',
          borderCollapse: 'collapse'
        }}>
          <thead>
            <tr style={{
              backgroundColor: '#F8F5F0',
              borderBottom: '1px solid #EDE8E0'
            }}>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Restaurant
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Location
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Status
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Rating
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'left', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Badges
              </th>
              <th style={{ padding: '12px 16px',
                textAlign: 'right', fontSize: '0.75rem',
                fontWeight: 600, color: '#9C9189',
                letterSpacing: '0.08em',
                textTransform: 'uppercase',
                whiteSpace: 'nowrap' }}>
                Actions
              </th>
            </tr>
          </thead>
          <tbody>
            {restaurants.length === 0 ? (
              <tr>
                <td colSpan="6" style={{ padding: '48px', textAlign: 'center' }}>
                  <div style={{ fontSize: '2rem', marginBottom: '16px' }}>🏬</div>
                  <div style={{ color: '#9C9189', fontWeight: 600 }}>No restaurants found in this category.</div>
                </td>
              </tr>
            ) : (
              restaurants.map((r, i) => (
                <tr key={r._id} style={{
                  borderBottom: i < restaurants.length-1
                    ? '1px solid #F0EDE8' : 'none',
                  transition: 'background 0.15s'
                }}>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{
                      fontWeight: 600,
                      fontSize: '0.9rem',
                      color: '#1A1208'
                    }}>{r.name}</div>
                    <div style={{
                      fontSize: '0.75rem',
                      color: '#9C9189',
                      marginTop: '2px'
                    }}>{r.cuisine?.slice(0,3).join(', ') || 'Global Cuisine'}</div>
                  </td>
                  <td style={{
                    padding: '14px 16px',
                    fontSize: '0.875rem',
                    color: '#5C5249',
                    whiteSpace: 'nowrap'
                  }}>{typeof r.address === 'string' ? r.address : r.address?.city || '—'}</td>
                  <td style={{ padding: '14px 16px' }}>
                    <span style={{
                      padding: '4px 10px',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 600,
                      backgroundColor: r.isApproved && !r.isSuspended
                        ? '#E8F5EE' : r.isSuspended ? '#FEE2E2' : r.approvalStatus === 'rejected' ? '#FEE2E2' : '#FEF3DC',
                      color: r.isApproved && !r.isSuspended
                        ? '#2D6A4F' : r.isSuspended ? '#991B1B' : r.approvalStatus === 'rejected' ? '#991B1B' : '#B45309'
                    }}>
                      {r.isSuspended ? 'Suspended' : r.approvalStatus === 'rejected' ? 'Rejected' : r.isApproved ? 'Active' : 'Pending'}
                    </span>
                  </td>
                  <td style={{
                    padding: '14px 16px',
                    fontSize: '0.875rem',
                    color: '#5C5249'
                  }}>
                    ⭐ {r.rating || 0}
                  </td>
                  <td style={{ padding: '14px 16px' }}>
                    <div style={{ display: 'flex', gap: '8px', fontSize: '1.2rem' }}>
                      {r.hasGreenBadge && <span title="Green Badge">🌿</span>}
                      {r.hasKitchenCam && <span title="Kitchen Cam">🎥</span>}
                      {!r.hasGreenBadge && !r.hasKitchenCam && <span style={{ color: '#9C9189', fontSize: '0.75rem' }}>None</span>}
                    </div>
                  </td>
                  <td style={{
                    padding: '14px 16px',
                    textAlign: 'right',
                    whiteSpace: 'nowrap'
                  }}>
                    <button
                      onClick={() => setSelectedRestaurant(r)}
                      style={{
                        padding: '6px 14px',
                        backgroundColor: 'transparent',
                        color: '#E8640C',
                        border: '1.5px solid #E8640C',
                        borderRadius: '8px',
                        cursor: 'pointer',
                        fontSize: '0.8rem',
                        fontWeight: 600,
                        marginRight: '6px'
                      }}>Review</button>
                    {r.isApproved && !r.isSuspended && (
                      <button
                        onClick={() => { setSelectedRestaurant(r); openSuspendModal(); }}
                        style={{
                          padding: '6px 14px',
                          backgroundColor: 'transparent',
                          color: '#D62828',
                          border: '1.5px solid #D62828',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>Suspend</button>
                    )}
                    {r.isSuspended && (
                      <button
                        onClick={() => { setSelectedRestaurant(r); openReactivateModal(); }}
                        style={{
                          padding: '6px 14px',
                          backgroundColor: 'transparent',
                          color: '#059669',
                          border: '1.5px solid #059669',
                          borderRadius: '8px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          fontWeight: 600
                        }}>Reactivate</button>
                    )}
                    {!r.isApproved && !r.isSuspended && (
                      <>
                        <button
                          onClick={() => handleApprove(r._id)}
                          style={{
                            padding: '6px 14px',
                            backgroundColor: '#2D6A4F',
                            color: 'white',
                            border: 'none',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: 600,
                            marginRight: '6px'
                          }}>Approve</button>
                        <button
                          onClick={() => handleReject(r._id)}
                          style={{
                            padding: '6px 14px',
                            backgroundColor: 'transparent',
                            color: '#DC2626',
                            border: '1.5px solid #DC2626',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                            fontWeight: 600
                          }}>Reject</button>
                      </>
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <RestaurantDrawer 
        restaurant={selectedRestaurant} 
        onClose={() => setSelectedRestaurant(null)}
        onApprove={handleApprove}
        onSuspend={openSuspendModal}
        onReactivate={openReactivateModal}
      />

      <BanModal 
        isOpen={isBanModalOpen} 
        onClose={() => setBanModalOpen(false)} 
        onConfirm={modalActionType === 'suspend_restaurant' ? handleSuspend : handleReactivate} 
        actionType={modalActionType}
        restaurantName={selectedRestaurant?.name}
      />
    </div>
  );
};

export default AdminRestaurantsPage;
