import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, serverTimestamp } from 'firebase/firestore';
import { uploadToFirebase } from '../../../utils/firebaseUpload';

const RestaurantOffersPage = () => {
  const [offers, setOffers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restaurantData, setRestaurantData] = useState(null);
  
  const [menuItems, setMenuItems] = useState([]);
  
  // Dashboard Tabs State
  const [activeTab, setActiveTab] = useState('active'); // active, upcoming, expired

  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  // Form State
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [formData, setFormData] = useState({
    offerTitle: '',
    offerDescription: '',
    offerType: 'General Discount',
    offerCategory: 'Discount',
    discountType: 'Percentage', // Percentage, Flat Amount, Free Item
    offerValue: '',
    minOrderValue: '',
    maxDiscountLimit: '',
    offerCode: '',
    bannerImage: '',
    startDate: '',
    endDate: '',
    startTime: '',
    endTime: '',
    applicableItems: [], // Changed to array
    comboItems: [], // Changed to array
    selectedDays: [], // Added for special days
    comboPrice: '',
    isFreeDelivery: false,
    usageLimit: '',
    priorityLevel: 'Medium',
    autoExpiry: true,
    isActive: true,
    customerVisibility: true,
    featuredOffer: false
  });

  const offerTypes = [
    'General Discount',
    'Item-Specific Offer',
    'Combo Offer',
    'Special Day Offer',
    'Happy Hours Offer',
    'Free Delivery Offer',
    'Membership / Loyalty Offer',
    'Custom Special Offer'
  ];

  const fetchOffers = async () => {
    setLoading(true);
    try {
      const uid = auth.currentUser?.uid;
      if (!uid) return;

      const restQuery = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
      const restSnap = await getDocs(restQuery);
      if (restSnap.empty) return;
      
      const restData = { id: restSnap.docs[0].id, ...restSnap.docs[0].data() };
      setRestaurantData(restData);

      // Fetch Menu Items for selection
      const menuQuery = query(collection(db, 'restaurants', restData.id, 'menuItems'));
      const menuSnap = await getDocs(menuQuery);
      setMenuItems(menuSnap.docs.map(d => ({ id: d.id, ...d.data() })));

      const offersQuery = query(collection(db, 'offers'), where('restaurantId', '==', restData.id));
      const offersSnap = await getDocs(offersQuery);
      
      const fetchedOffers = offersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
      fetchedOffers.sort((a, b) => (b.createdAt?.toMillis?.() || Date.now()) - (a.createdAt?.toMillis?.() || Date.now()));
      setOffers(fetchedOffers);
    } catch (e) {
      console.error("Failed to fetch offers", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOffers();
  }, []);

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleBannerUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const url = await uploadToFirebase(file, 'offers', setUploadProgress);
      setFormData(prev => ({ ...prev, bannerImage: url }));
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSaveOffer = async (e) => {
    e.preventDefault();
    if (!restaurantData) return;

    try {
      const payload = {
        ...formData,
        offerValue: Number(formData.offerValue) || 0,
        minOrderValue: Number(formData.minOrderValue) || 0,
        maxDiscountLimit: Number(formData.maxDiscountLimit) || 0,
        comboPrice: Number(formData.comboPrice) || 0,
        usageLimit: Number(formData.usageLimit) || 0,
        restaurantId: restaurantData.id,
        restaurantName: restaurantData.name || restaurantData.restaurantName,
        visibilityStatus: formData.customerVisibility ? 'public' : 'hidden',
        approvalStatus: editingId ? undefined : 'pending', // New offers require admin approval
        updatedAt: serverTimestamp()
      };

      if (!editingId) {
        payload.usageCount = 0;
        payload.totalRevenueGenerated = 0;
        payload.createdAt = serverTimestamp();
        await addDoc(collection(db, 'offers'), payload);
      } else {
        await updateDoc(doc(db, 'offers', editingId), payload);
      }

      setShowForm(false);
      setEditingId(null);
      resetForm();
      fetchOffers();
    } catch (error) {
      console.error("Failed to save offer", error);
      alert("Failed to save offer. Please try again.");
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this offer?")) return;
    try {
      await deleteDoc(doc(db, 'offers', id));
      fetchOffers();
    } catch (error) {
      console.error("Delete failed", error);
    }
  };

  const handleEdit = (offer) => {
    setFormData({
      offerTitle: offer.offerTitle || '',
      offerDescription: offer.offerDescription || '',
      offerType: offer.offerType || 'General Discount',
      offerCategory: offer.offerCategory || 'Discount',
      discountType: offer.discountType || 'Percentage',
      offerValue: offer.offerValue || '',
      minOrderValue: offer.minOrderValue || '',
      maxDiscountLimit: offer.maxDiscountLimit || '',
      offerCode: offer.offerCode || '',
      bannerImage: offer.bannerImage || '',
      startDate: offer.startDate || '',
      endDate: offer.endDate || '',
      startTime: offer.startTime || '',
      endTime: offer.endTime || '',
      applicableItems: Array.isArray(offer.applicableItems) ? offer.applicableItems : (offer.applicableItems ? offer.applicableItems.split(',').map(i => i.trim()) : []),
      comboItems: Array.isArray(offer.comboItems) ? offer.comboItems : (offer.comboItems ? offer.comboItems.split(',').map(i => i.trim()) : []),
      selectedDays: offer.selectedDays || [],
      comboPrice: offer.comboPrice || '',
      isFreeDelivery: offer.isFreeDelivery || false,
      usageLimit: offer.usageLimit || '',
      priorityLevel: offer.priorityLevel || 'Medium',
      autoExpiry: offer.autoExpiry ?? true,
      isActive: offer.isActive ?? true,
      customerVisibility: offer.customerVisibility ?? true,
      featuredOffer: offer.featuredOffer ?? false
    });
    setEditingId(offer.id);
    setShowForm(true);
  };

  const toggleStatus = async (offer) => {
    try {
      const newStatus = !offer.isActive;
      await updateDoc(doc(db, 'offers', offer.id), { 
        isActive: newStatus
      });
      fetchOffers();
    } catch (e) {
      console.error(e);
    }
  };

  const resetForm = () => {
    setFormData({
      offerTitle: '', offerDescription: '', offerType: 'General Discount', offerCategory: 'Discount',
      discountType: 'Percentage', offerValue: '', minOrderValue: '', maxDiscountLimit: '', offerCode: '',
      bannerImage: '', startDate: '', endDate: '', startTime: '', endTime: '',
      applicableItems: [], comboItems: [], selectedDays: [], comboPrice: '', isFreeDelivery: false,
      usageLimit: '', priorityLevel: 'Medium', autoExpiry: true, isActive: true, customerVisibility: true, featuredOffer: false
    });
  };

  const getFilteredOffers = () => {
    const now = new Date();
    return offers.filter(offer => {
      const start = offer.startDate ? new Date(offer.startDate) : null;
      const end = offer.endDate ? new Date(offer.endDate) : null;
      
      if (activeTab === 'active') {
        return offer.isActive && (!end || end >= now) && (!start || start <= now);
      }
      if (activeTab === 'upcoming') {
        return offer.isActive && start && start > now;
      }
      if (activeTab === 'expired') {
        return end && end < now;
      }
      return true;
    });
  };

  const filteredOffers = getFilteredOffers();

  // Performance Stats
  const totalActive = offers.filter(o => o.isActive && (!o.endDate || new Date(o.endDate) >= new Date())).length;
  const totalUpcoming = offers.filter(o => o.isActive && o.startDate && new Date(o.startDate) > new Date()).length;
  const totalExpired = offers.filter(o => o.endDate && new Date(o.endDate) < new Date()).length;
  const totalFeatured = offers.filter(o => o.featuredOffer).length;
  const totalUsage = offers.reduce((sum, o) => sum + (o.usageCount || 0), 0);
  const totalRevenue = offers.reduce((sum, o) => sum + (o.totalRevenueGenerated || 0), 0);

  if (loading) return <div style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>Loading advanced offers module...</div>;

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)', fontFamily: 'Inter, sans-serif' }}>
      
      {/* Page Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px', flexWrap: 'wrap', gap: '16px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 800, color: '#111827', margin: 0 }}>Advanced Offer Engine</h1>
          <p style={{ color: '#6B7280', margin: '8px 0 0 0', fontSize: '1rem' }}>Create targeted promotions and dynamic discounts to boost your sales.</p>
        </div>
        {!showForm && (
          <button 
            onClick={() => { resetForm(); setEditingId(null); setShowForm(true); }}
            style={{ backgroundColor: '#10B981', color: '#FFFFFF', padding: '12px 24px', borderRadius: '12px', fontWeight: 800, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '8px', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)', transition: 'transform 0.2s', fontSize: '1rem' }}
            onMouseEnter={e => e.currentTarget.style.transform = 'translateY(-2px)'}
            onMouseLeave={e => e.currentTarget.style.transform = 'translateY(0)'}
          >
            <span>➕</span> Create Advanced Offer
          </button>
        )}
      </div>

      {!showForm ? (
        <>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 180px), 1fr))', gap: '16px', marginBottom: '32px' }}>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#ECFDF5', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#10B981' }}>📈</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Active</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{totalActive}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#EFF6FF', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#3B82F6' }}>📅</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Upcoming</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{totalUpcoming}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#FEF3C7', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#F59E0B' }}>⭐</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Featured</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{totalFeatured}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#F3F4F6', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#6B7280' }}>⌛</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Expired</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{totalExpired}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#FFF7ED', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#EA580C' }}>🎟️</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Total Redeems</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>{totalUsage}</div>
              </div>
            </div>
            <div style={{ backgroundColor: '#FFFFFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', display: 'flex', alignItems: 'center', gap: '12px' }}>
              <div style={{ width: '40px', height: '40px', backgroundColor: '#F0FDF4', borderRadius: '10px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.25rem', color: '#16A34A' }}>💰</div>
              <div>
                <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase' }}>Revenue</div>
                <div style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827' }}>₹{totalRevenue.toLocaleString()}</div>
              </div>
            </div>
          </div>

          {/* Tabs */}
          <div style={{ display: 'flex', gap: '12px', marginBottom: '24px', borderBottom: '2px solid #E5E7EB', paddingBottom: '16px' }}>
            {['active', 'upcoming', 'expired'].map(tab => (
              <button
                key={tab}
                onClick={() => setActiveTab(tab)}
                style={{
                  padding: '8px 24px', borderRadius: '24px', fontWeight: 800, fontSize: '0.875rem', textTransform: 'capitalize', cursor: 'pointer',
                  backgroundColor: activeTab === tab ? '#111827' : 'transparent',
                  color: activeTab === tab ? '#FFFFFF' : '#6B7280',
                  border: activeTab === tab ? 'none' : '1px solid transparent',
                  transition: 'all 0.2s'
                }}
              >
                {tab} Offers
              </button>
            ))}
          </div>

          {/* Offer Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 340px), 1fr))', gap: '20px' }}>
            {filteredOffers.length === 0 ? (
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '64px', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px dashed #D1D5DB' }}>
                <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📭</div>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0' }}>No {activeTab} offers</h3>
                <p style={{ color: '#6B7280', margin: 0 }}>Create dynamic promotions to boost your restaurant's visibility.</p>
              </div>
            ) : (
              filteredOffers.map(offer => {
                const isExpired = offer.endDate && new Date(offer.endDate) < new Date();
                const badgeColor = isExpired ? '#9CA3AF' : (offer.isActive ? '#10B981' : '#F59E0B');
                const badgeText = isExpired ? 'Expired' : (offer.isActive ? 'Active' : 'Paused');

                return (
                  <div key={offer.id} style={{ backgroundColor: '#FFFFFF', borderRadius: '20px', border: '1px solid #E5E7EB', overflow: 'hidden', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column' }}>
                    <div style={{ padding: '24px', borderBottom: '1px solid #F3F4F6', position: 'relative' }}>
                      {offer.featuredOffer && <div style={{ position: 'absolute', top: '16px', right: '16px', backgroundColor: '#FEF3C7', color: '#D97706', fontSize: '0.65rem', fontWeight: 800, padding: '4px 8px', borderRadius: '12px', textTransform: 'uppercase', boxShadow: '0 2px 4px rgba(217, 119, 6, 0.1)' }}>Featured</div>}
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
                        <span style={{ backgroundColor: badgeColor, width: '12px', height: '12px', borderRadius: '50%' }}></span>
                        <span style={{ fontSize: '0.75rem', fontWeight: 800, color: badgeColor, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{badgeText}</span>
                        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', fontWeight: 800, color: '#4F46E5', backgroundColor: '#EEF2FF', padding: '4px 10px', borderRadius: '12px' }}>{offer.offerType}</span>
                      </div>
                      <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', paddingRight: '60px' }}>{offer.offerTitle}</h3>
                      <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: 0, lineHeight: 1.5 }}>{offer.offerDescription}</p>
                    </div>
                    
                    <div style={{ padding: '20px 24px', backgroundColor: '#F9FAFB', flex: 1 }}>
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 130px), 1fr))', gap: '16px', marginBottom: '20px' }}>
                        <div>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Discount Type</div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#374151' }}>{offer.discountType}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Value</div>
                          <div style={{ fontSize: '1rem', fontWeight: 800, color: '#10B981' }}>
                            {offer.discountType === 'Percentage' ? `${offer.offerValue}%` : offer.discountType === 'Flat Amount' ? `₹${offer.offerValue}` : 'Free Item'}
                          </div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Min Order</div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#374151' }}>₹{offer.minOrderValue || 0}</div>
                        </div>
                        <div>
                          <div style={{ fontSize: '0.65rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Max Discount</div>
                          <div style={{ fontSize: '0.9rem', fontWeight: 700, color: '#374151' }}>{offer.maxDiscountLimit ? `₹${offer.maxDiscountLimit}` : 'No limit'}</div>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                        {offer.offerCode && <div style={{ border: '1px dashed #6B7280', padding: '4px 10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800, color: '#4B5563', letterSpacing: '1px' }}>{offer.offerCode}</div>}
                        {offer.isFreeDelivery && <div style={{ backgroundColor: '#DC2626', color: '#FFFFFF', padding: '4px 10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>Free Delivery</div>}
                        <div style={{ backgroundColor: '#E5E7EB', color: '#4B5563', padding: '4px 10px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 800 }}>Used: {offer.usageCount || 0} times</div>
                      </div>
                    </div>

                    <div style={{ display: 'flex', borderTop: '1px solid #E5E7EB' }}>
                      <button onClick={() => toggleStatus(offer)} style={{ flex: 1, padding: '16px', background: 'none', border: 'none', borderRight: '1px solid #E5E7EB', fontWeight: 800, color: offer.isActive ? '#F59E0B' : '#10B981', cursor: 'pointer', transition: 'background-color 0.2s' }} onMouseEnter={e => e.target.style.backgroundColor = '#F9FAFB'} onMouseLeave={e => e.target.style.backgroundColor = 'transparent'}>
                        {offer.isActive ? 'Pause Offer' : 'Activate Offer'}
                      </button>
                      <button onClick={() => handleEdit(offer)} style={{ flex: 1, padding: '16px', background: 'none', border: 'none', borderRight: '1px solid #E5E7EB', fontWeight: 800, color: '#3B82F6', cursor: 'pointer', transition: 'background-color 0.2s' }} onMouseEnter={e => e.target.style.backgroundColor = '#F9FAFB'} onMouseLeave={e => e.target.style.backgroundColor = 'transparent'}>
                        Edit
                      </button>
                      <button onClick={() => handleDelete(offer.id)} style={{ flex: 1, padding: '16px', background: 'none', border: 'none', fontWeight: 800, color: '#EF4444', cursor: 'pointer', transition: 'background-color 0.2s' }} onMouseEnter={e => e.target.style.backgroundColor = '#FEF2F2'} onMouseLeave={e => e.target.style.backgroundColor = 'transparent'}>
                        Delete
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </>
      ) : (
        /* Offer Creation Form */
        <div style={{ backgroundColor: '#FFFFFF', padding: '40px', borderRadius: '24px', border: '1px solid #E5E7EB', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.1)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px' }}>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#111827', margin: 0 }}>{editingId ? 'Edit Advanced Offer' : 'Create Advanced Offer'}</h2>
            <button onClick={() => setShowForm(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#9CA3AF' }}>×</button>
          </div>
          
          <form onSubmit={handleSaveOffer} style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
            
            {/* Section 1: Basic Info */}
            <div style={{ backgroundColor: '#F9FAFB', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#374151', margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>1. Basic Details</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Offer Title *</label>
                  <input required name="offerTitle" value={formData.offerTitle} onChange={handleInputChange} placeholder="e.g. Mega Weekend Fest" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Offer Category</label>
                  <select name="offerCategory" value={formData.offerCategory} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', backgroundColor: '#FFF', outline: 'none' }}>
                    <option value="Discount">Standard Discount</option>
                    <option value="BOGO">Buy 1 Get 1 (BOGO)</option>
                    <option value="Combo">Combo Meal</option>
                    <option value="Event">Special Event</option>
                    <option value="Loyalty">Loyalty Reward</option>
                  </select>
                </div>
                <div style={{ gridColumn: '1 / -1' }}>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Offer Description *</label>
                  <textarea required name="offerDescription" value={formData.offerDescription} onChange={handleInputChange} placeholder="Describe the offer rules and benefits to customers..." rows="3" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', resize: 'vertical', outline: 'none' }} />
                </div>
              </div>
            </div>

            {/* Section 2: Offer Mechanics */}
            <div style={{ backgroundColor: '#F9FAFB', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#374151', margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>2. Offer Mechanics</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Offer Type *</label>
                  <select name="offerType" value={formData.offerType} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', backgroundColor: '#FFF', outline: 'none' }}>
                    {offerTypes.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Discount Type</label>
                  <select name="discountType" value={formData.discountType} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', backgroundColor: '#FFF', outline: 'none' }}>
                    <option value="Percentage">Percentage (%)</option>
                    <option value="Flat Amount">Flat Amount (₹)</option>
                    <option value="Free Item">Free Item</option>
                  </select>
                </div>

                {/* Conditional Fields Based on Type */}
                {(formData.offerType === 'Item-Specific Offer' || formData.offerType === 'Custom Special Offer') && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Select Menu Items</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #D1D5DB', minHeight: '44px' }}>
                      {menuItems.map(item => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => {
                            const current = formData.applicableItems;
                            if (current.includes(item.name)) {
                              setFormData({...formData, applicableItems: current.filter(i => i !== item.name)});
                            } else {
                              setFormData({...formData, applicableItems: [...current, item.name]});
                            }
                          }}
                          style={{
                            padding: '6px 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                            backgroundColor: formData.applicableItems.includes(item.name) ? '#111827' : '#F3F4F6',
                            color: formData.applicableItems.includes(item.name) ? '#FFFFFF' : '#4B5563',
                            border: 'none', transition: 'all 0.2s'
                          }}
                        >
                          {item.name}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {formData.offerType === 'Combo Offer' && (
                  <>
                    <div style={{ gridColumn: '1 / -1' }}>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Combo Item Selection</label>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #D1D5DB', minHeight: '44px' }}>
                        {menuItems.map(item => (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => {
                              const current = formData.comboItems;
                              if (current.includes(item.name)) {
                                setFormData({...formData, comboItems: current.filter(i => i !== item.name)});
                              } else {
                                setFormData({...formData, comboItems: [...current, item.name]});
                              }
                            }}
                            style={{
                              padding: '6px 12px', borderRadius: '8px', fontSize: '0.75rem', fontWeight: 700, cursor: 'pointer',
                              backgroundColor: formData.comboItems.includes(item.name) ? '#EA580C' : '#F3F4F6',
                              color: formData.comboItems.includes(item.name) ? '#FFFFFF' : '#4B5563',
                              border: 'none', transition: 'all 0.2s'
                            }}
                          >
                            {item.name}
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Final Combo Price (₹)</label>
                      <input type="number" name="comboPrice" value={formData.comboPrice} onChange={handleInputChange} placeholder="e.g. 499" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                    </div>
                  </>
                )}

                {formData.offerType === 'Special Day Offer' && (
                  <div style={{ gridColumn: '1 / -1' }}>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Select Special Days</label>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                      {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'Weekend', 'Holiday'].map(day => (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            const current = formData.selectedDays;
                            if (current.includes(day)) {
                              setFormData({...formData, selectedDays: current.filter(d => d !== day)});
                            } else {
                              setFormData({...formData, selectedDays: [...current, day]});
                            }
                          }}
                          style={{
                            padding: '8px 16px', borderRadius: '12px', fontSize: '0.875rem', fontWeight: 700, cursor: 'pointer',
                            backgroundColor: formData.selectedDays.includes(day) ? '#3B82F6' : '#FFFFFF',
                            color: formData.selectedDays.includes(day) ? '#FFFFFF' : '#4B5563',
                            border: '1px solid #E5E7EB', transition: 'all 0.2s'
                          }}
                        >
                          {day}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {formData.discountType !== 'Free Item' && formData.offerType !== 'Combo Offer' && (
                  <div>
                    <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Discount Value ({formData.discountType === 'Percentage' ? '%' : '₹'}) *</label>
                    <input type="number" name="offerValue" value={formData.offerValue} onChange={handleInputChange} placeholder="e.g. 20" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                  </div>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Promo Code (Leave blank for auto-apply)</label>
                  <input name="offerCode" value={formData.offerCode} onChange={handleInputChange} placeholder="e.g. FESTIVAL50" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', textTransform: 'uppercase', outline: 'none' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Min Order Value (₹)</label>
                  <input type="number" name="minOrderValue" value={formData.minOrderValue} onChange={handleInputChange} placeholder="e.g. 299" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Max Discount Limit (₹)</label>
                  <input type="number" name="maxDiscountLimit" value={formData.maxDiscountLimit} onChange={handleInputChange} placeholder="e.g. 100" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>
              </div>
            </div>

            {/* Section 3: Scheduling */}
            <div style={{ backgroundColor: '#F9FAFB', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#374151', margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>3. Scheduling & Limits</h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Start Date</label>
                  <input type="date" required name="startDate" value={formData.startDate} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>End Date</label>
                  <input type="date" required name="endDate" value={formData.endDate} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>

                {formData.offerType === 'Happy Hours Offer' && (
                  <>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Start Time</label>
                      <input type="time" name="startTime" value={formData.startTime} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                    </div>
                    <div>
                      <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>End Time</label>
                      <input type="time" name="endTime" value={formData.endTime} onChange={handleInputChange} style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                    </div>
                  </>
                )}

                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Usage Limit (Total uses, 0 = unlimited)</label>
                  <input type="number" name="usageLimit" value={formData.usageLimit} onChange={handleInputChange} placeholder="e.g. 50" style={{ width: '100%', padding: '12px 16px', borderRadius: '12px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none' }} />
                </div>
                <div>
                  <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Banner Image (Firebase Storage)</label>
                  <div style={{
                    border: '2px dashed #D1D5DB', borderRadius: '12px', padding: '16px',
                    textAlign: 'center', backgroundColor: '#F9FAFB', cursor: 'pointer', position: 'relative',
                  }} onClick={() => document.getElementById('offer-banner-input').click()}>
                    {formData.bannerImage ? (
                      <img src={formData.bannerImage} alt="Preview" style={{ maxHeight: '120px', borderRadius: '8px', margin: '0 auto', display: 'block' }} />
                    ) : (
                      <div>
                        <div style={{ fontSize: '2rem', marginBottom: '6px' }}>🖼️</div>
                        <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: 0 }}>Click to upload offer banner</p>
                      </div>
                    )}
                    {uploading && (
                      <div style={{ marginTop: '8px' }}>
                        <div style={{ height: '4px', backgroundColor: '#E5E7EB', borderRadius: '2px', overflow: 'hidden' }}>
                          <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#EA580C', transition: 'width 0.3s' }} />
                        </div>
                        <p style={{ fontSize: '0.7rem', color: '#EA580C', marginTop: '4px' }}>Uploading... {uploadProgress}%</p>
                      </div>
                    )}
                    <input id="offer-banner-input" type="file" accept="image/*" onChange={handleBannerUpload} style={{ display: 'none' }} />
                  </div>
                  <input type="url" name="bannerImage" value={formData.bannerImage} onChange={handleInputChange} placeholder="Or paste image URL" style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', boxSizing: 'border-box', outline: 'none', marginTop: '8px', fontSize: '0.875rem' }} />
                </div>
              </div>
            </div>

            {/* Section 4: Visibility & Toggles */}
            <div style={{ backgroundColor: '#F9FAFB', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#374151', margin: '0 0 16px 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>4. Visibility & Settings</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '20px' }}>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontWeight: 800, color: '#374151', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <input type="checkbox" name="isActive" checked={formData.isActive} onChange={handleInputChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                  Active Status
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontWeight: 800, color: '#374151', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <input type="checkbox" name="customerVisibility" checked={formData.customerVisibility} onChange={handleInputChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                  Visible to Customers
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontWeight: 800, color: '#374151', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <input type="checkbox" name="featuredOffer" checked={formData.featuredOffer} onChange={handleInputChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                  Featured Offer
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontWeight: 800, color: '#374151', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <input type="checkbox" name="autoExpiry" checked={formData.autoExpiry} onChange={handleInputChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                  Auto-Expire on End Date
                </label>
                <label style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer', fontWeight: 800, color: '#374151', padding: '12px', backgroundColor: '#FFFFFF', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                  <input type="checkbox" name="isFreeDelivery" checked={formData.isFreeDelivery} onChange={handleInputChange} style={{ width: '20px', height: '20px', cursor: 'pointer' }} />
                  Includes Free Delivery
                </label>
              </div>
            </div>

            <div style={{ display: 'flex', gap: '16px', justifyContent: 'flex-end', marginTop: '16px', borderTop: '1px solid #E5E7EB', paddingTop: '24px' }}>
              <button type="button" onClick={() => setShowForm(false)} style={{ padding: '14px 28px', borderRadius: '12px', fontWeight: 800, color: '#4B5563', backgroundColor: '#F3F4F6', border: 'none', cursor: 'pointer', fontSize: '1rem' }}>Cancel</button>
              <button type="submit" style={{ padding: '14px 32px', borderRadius: '12px', fontWeight: 800, color: '#FFFFFF', backgroundColor: '#10B981', border: 'none', cursor: 'pointer', fontSize: '1rem', boxShadow: '0 4px 12px rgba(16, 185, 129, 0.2)' }}>{editingId ? 'Update Advanced Offer' : 'Publish Advanced Offer'}</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default RestaurantOffersPage;
