import React, { useState, useEffect } from 'react';
import { auth, db, storage } from '../../../firebase/config';
import {
  collection, query, where, getDocs, updateDoc, doc, serverTimestamp
} from 'firebase/firestore';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';
import LocationPicker from '../../../components/shared/LocationPicker';

const cuisineOptions = [
  'South Indian', 'North Indian', 'Chinese', 'Italian', 'Continental',
  'Biryani', 'Street Food', 'Desserts', 'Bakery', 'Beverages',
  'Fast Food', 'Healthy', 'Seafood', 'Tandoori', 'Other'
];

const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday', 'None'];

const RestaurantProfilePage = () => {
  const [restaurant, setRestaurant] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    restaurantName: '',
    description: '',
    address: '',
    phone: '',
    upiId: '',
    cuisines: [],
    diningAvailable: false,
    seatingCapacity: 0,
    openingTime: '09:00',
    closingTime: '22:00',
    weeklyHoliday: 'None',
    isTemporarilyClosed: false,
    location: null,
    minimumOrder: 0,
  });

  const [images, setImages] = useState({
    logoUrl: '',
    bannerImage: '',
    galleryImages: [],
    coverImage: '',
    chefProfileImage: ''
  });

  const [uploading, setUploading] = useState({
    logoUrl: false,
    bannerImage: false,
    galleryImages: false,
    coverImage: false,
    chefProfileImage: false
  });

  const [uploadProgress, setUploadProgress] = useState({
    logoUrl: 0,
    bannerImage: 0,
    galleryImages: 0,
    coverImage: 0,
    chefProfileImage: 0
  });

  useEffect(() => {
    const fetchRestaurant = async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;
      try {
        const q = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
        const snap = await getDocs(q);
        if (!snap.empty) {
          const data = snap.docs[0].data();
          setRestaurant({ id: snap.docs[0].id, ...data });
          setFormData({
            restaurantName: data.restaurantName || '',
            description: data.description || '',
            address: data.address?.street || '',
            phone: data.phone || '',
            upiId: data.upiId || '',
            cuisines: data.cuisines || [],
            diningAvailable: data.diningAvailable || false,
            seatingCapacity: data.seatingCapacity || 0,
            openingTime: data.openingTime || '09:00',
            closingTime: data.closingTime || '22:00',
            weeklyHoliday: data.weeklyHoliday || 'None',
            isTemporarilyClosed: data.isTemporarilyClosed || false,
            location: data.location ? { lat: data.location.coordinates[1], lng: data.location.coordinates[0] } : null,
            minimumOrder: data.minimumOrder || 0,
          });
          setImages({
            logoUrl: data.logoUrl || data.restaurantLogo || '',
            bannerImage: data.bannerImage || data.restaurantBanner || '',
            galleryImages: data.galleryImages || [],
            coverImage: data.coverImage || data.bannerImage || '',
            chefProfileImage: data.chefProfileImage || data.chefProfile?.photo || ''
          });
        }
      } catch (err) {
        console.error('Failed to fetch restaurant', err);
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurant();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const toggleCuisine = (cuisine) => {
    setFormData(prev => ({
      ...prev,
      cuisines: prev.cuisines.includes(cuisine)
        ? prev.cuisines.filter(c => c !== cuisine)
        : [...prev.cuisines, cuisine]
    }));
  };

  const handleImageUpload = async (e, type) => {
    const file = e.target.files?.[0];
    if (!file || !restaurant) return;

    setUploading(prev => ({ ...prev, [type]: true }));
    setUploadProgress(prev => ({ ...prev, [type]: 0 }));

    try {
      const storageRef = ref(storage, `restaurants/${restaurant.id}/${type}_${Date.now()}`);
      const uploadTask = uploadBytesResumable(storageRef, file);

      uploadTask.on('state_changed',
        (snapshot) => {
          const progress = (snapshot.bytesTransferred / snapshot.totalBytes) * 100;
          setUploadProgress(prev => ({ ...prev, [type]: Math.round(progress) }));
        },
        (err) => {
          console.error(err);
          setUploading(prev => ({ ...prev, [type]: false }));
          alert(`Failed to upload ${type}`);
        },
        async () => {
          const url = await getDownloadURL(uploadTask.snapshot.ref);

          if (type === 'galleryImages') {
            setImages(prev => ({ ...prev, galleryImages: [...prev.galleryImages, url] }));
          } else {
            setImages(prev => ({ ...prev, [type]: url }));
            // Also sync coverImage with banner if cover is not set
            if (type === 'bannerImage' && !images.coverImage) {
              setImages(prev => ({ ...prev, coverImage: url }));
            }
          }

          setUploading(prev => ({ ...prev, [type]: false }));
          setUploadProgress(prev => ({ ...prev, [type]: 0 }));

          // Instant UI feedback note: we only update local state here. 
          // The user must click "Save Profile Details" to persist to Firestore.
        }
      );
    } catch (err) {
      console.error(err);
      setUploading(prev => ({ ...prev, [type]: false }));
    }
  };

  const removeGalleryImage = (index) => {
    setImages(prev => ({
      ...prev,
      galleryImages: prev.galleryImages.filter((_, i) => i !== index)
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!restaurant) return;
    setSaving(true);

    try {
      const updateData = {
        restaurantName: formData.restaurantName,
        description: formData.description,
        'address.street': formData.address,
        phone: formData.phone,
        upiId: formData.upiId,
        cuisines: formData.cuisines,
        diningAvailable: formData.diningAvailable,
        seatingCapacity: parseInt(formData.seatingCapacity) || 0,
        openingTime: formData.openingTime,
        closingTime: formData.closingTime,
        weeklyHoliday: formData.weeklyHoliday,
        isTemporarilyClosed: formData.isTemporarilyClosed,
        // Standardized image fields
        logoUrl: images.logoUrl,
        bannerImage: images.bannerImage,
        galleryImages: images.galleryImages,
        coverImage: images.coverImage || images.bannerImage,
        chefProfileImage: images.chefProfileImage,
        // Fallback fields for legacy support
        restaurantLogo: images.logoUrl,
        restaurantBanner: images.bannerImage,
        updatedAt: serverTimestamp(),
        minimumOrder: parseInt(formData.minimumOrder) || 0,
      };

      if (formData.location) {
        updateData.location = {
          type: 'Point',
          coordinates: [formData.location.lng, formData.location.lat]
        };
      }

      const restRef = doc(db, 'restaurants', restaurant.id);
      await updateDoc(restRef, updateData);

      // Update local restaurant state to reflect new data immediately
      setRestaurant(prev => ({ ...prev, ...updateData }));

      alert('Profile Saved Successfully! All images and details are now live.');
    } catch (err) {
      console.error('Update failed', err);
      alert('Failed to update profile. Please check your connection.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div style={{ padding: '80px', textAlign: 'center', color: 'var(--text-secondary)' }}>
    <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid var(--color-brand-primary)', borderTopColor: 'transparent', borderRadius: '50%', margin: '0 auto 16px' }}></div>
    Loading business profile...
  </div>;

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 768;

  return (
    <div style={{ maxWidth: '1000px', margin: '0 auto', padding: isMobile ? '16px 12px 100px' : 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '8px' }}>Restaurant Profile</h1>
        <p style={{ color: 'var(--text-secondary)' }}>Manage your branding, operational status, and kitchen details.</p>
      </div>

      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: isMobile ? '1fr' : '1fr 340px', gap: isMobile ? '20px' : '32px', alignItems: 'start' }}>

        {/* LEFT: Main Information */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

          {/* Basic Info */}
          <section style={sectionStyle}>
            <h3 style={sectionTitleStyle}><span>📝</span> Basic Information</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={labelStyle}>Restaurant Name</label>
                <input type="text" name="restaurantName" value={formData.restaurantName} onChange={handleChange} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} style={{ ...inputStyle, minHeight: '100px' }} placeholder="Describe your restaurant..." />
              </div>
              <div>
                <label style={labelStyle}>Cuisine Types</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px', marginTop: '8px' }}>
                  {cuisineOptions.map(cuisine => (
                    <button key={cuisine} type="button" onClick={() => toggleCuisine(cuisine)} style={{
                      padding: '8px 16px', borderRadius: '9999px', fontSize: '0.8rem', fontWeight: 700,
                      backgroundColor: formData.cuisines.includes(cuisine) ? 'var(--color-brand-primary)' : 'var(--bg-primary)',
                      color: formData.cuisines.includes(cuisine) ? 'white' : 'var(--text-secondary)',
                      border: '1px solid var(--border-color)', cursor: 'pointer', transition: 'all 0.2s'
                    }}>
                      {cuisine}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Contact & Location */}
          <section style={sectionStyle}>
            <h3 style={sectionTitleStyle}><span>📍</span> Contact & Location</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: '20px', marginBottom: '20px' }}>
              <div>
                <label style={labelStyle}>Contact Number</label>
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>UPI ID (for payments)</label>
                <input type="text" name="upiId" value={formData.upiId} onChange={handleChange} style={inputStyle} placeholder="merchant@upi" />
              </div>
            </div>
            <div style={{ marginBottom: '20px' }}>
              <label style={labelStyle}>Physical Address</label>
              <textarea name="address" value={formData.address} onChange={handleChange} style={{ ...inputStyle, minHeight: '80px' }} />
            </div>
            <LocationPicker value={formData.location} onChange={(loc) => setFormData(prev => ({ ...prev, location: loc }))} height={isMobile ? '200px' : '300px'} />
          </section>

          {/* Gallery Section */}
          <section style={sectionStyle}>
            <h3 style={sectionTitleStyle}><span>📸</span> Restaurant Gallery</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(120px, 1fr))', gap: '16px' }}>
              {images.galleryImages.map((url, index) => (
                <div key={url} style={{ position: 'relative', height: '120px', borderRadius: '12px', overflow: 'hidden', border: '1px solid var(--border-color)' }}>
                  <img src={url} alt="Gallery" style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
                  <button type="button" onClick={() => removeGalleryImage(index)} style={{ position: 'absolute', top: '4px', right: '4px', backgroundColor: 'rgba(220,38,38,0.8)', color: 'white', border: 'none', borderRadius: '50%', width: '24px', height: '24px', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>✕</button>
                </div>
              ))}
              <label style={uploadBoxStyle}>
                {uploading.galleryImages ? (
                  <div style={{ textAlign: 'center' }}>
                    <div style={{ fontSize: '0.8rem', fontWeight: 700 }}>{uploadProgress.galleryImages}%</div>
                    <div style={{ width: '40px', height: '2px', backgroundColor: '#EEE', marginTop: '4px' }}>
                      <div style={{ width: `${uploadProgress.galleryImages}%`, height: '100%', backgroundColor: 'var(--color-brand-primary)' }}></div>
                    </div>
                  </div>
                ) : (
                  <>
                    <span style={{ fontSize: '1.5rem' }}>+</span>
                    <span style={{ fontSize: '0.7rem', fontWeight: 700 }}>Add Photo</span>
                  </>
                )}
                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'galleryImages')} style={{ display: 'none' }} />
              </label>
            </div>
          </section>
        </div>

        {/* RIGHT: Sidebar Controls */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px', position: isMobile ? 'static' : 'sticky', top: '96px' }}>

          {/* Status Card */}
          <section style={{ ...sectionStyle, padding: '24px', boxShadow: 'var(--shadow-main)' }}>
            <h3 style={sidebarTitleStyle}>Operational Status</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px', borderRadius: '16px', backgroundColor: formData.isTemporarilyClosed ? 'rgba(220,38,38,0.05)' : 'rgba(5,150,105,0.05)', border: `1px solid ${formData.isTemporarilyClosed ? 'rgba(220,38,38,0.2)' : 'rgba(5,150,105,0.2)'}` }}>
                <div>
                  <div style={{ fontSize: '0.9rem', fontWeight: 800, color: formData.isTemporarilyClosed ? '#DC2626' : '#059669' }}>
                    {formData.isTemporarilyClosed ? '🚨 CLOSED' : '✅ OPEN'}
                  </div>
                  <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '2px' }}>Emergency toggle</div>
                </div>
                <label className="switch">
                  <input type="checkbox" name="isTemporarilyClosed" checked={formData.isTemporarilyClosed} onChange={handleChange} />
                  <span className="slider round"></span>
                </label>
              </div>
              <div>
                <label style={labelStyle}>Opening Time</label>
                <input type="time" name="openingTime" value={formData.openingTime} onChange={handleChange} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Closing Time</label>
                <input type="time" name="closingTime" value={formData.closingTime} onChange={handleChange} style={inputStyle} />
              </div>
              <div>
                <label style={labelStyle}>Weekly Holiday</label>
                <select name="weeklyHoliday" value={formData.weeklyHoliday} onChange={handleChange} style={inputStyle}>
                  {daysOfWeek.map(day => <option key={day} value={day}>{day}</option>)}
                </select>
              </div>
              <div>
                <label style={labelStyle}>Minimum Order Amount (₹)</label>
                <input type="number" name="minimumOrder" value={formData.minimumOrder} onChange={handleChange} style={inputStyle} placeholder="0 = No minimum" min="0" step="10" />
                <div style={{ fontSize: '0.65rem', color: 'var(--text-secondary)', marginTop: '4px' }}>Set ₹0 for no minimum. Customers below this amount won't be able to checkout.</div>
              </div>
            </div>
          </section>

          {/* Brand Assets */}
          <section style={{ ...sectionStyle, padding: '24px' }}>
            <h3 style={sidebarTitleStyle}>Brand Assets</h3>

            {/* Logo */}
            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>Restaurant Logo</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={imagePreviewCircleStyle}>
                  {images.logoUrl ? <img src={images.logoUrl} alt="Logo" style={imageFillStyle} /> : <div style={imagePlaceholderStyle}>🍽️</div>}
                </div>
                <div>
                  <label style={uploadLabelStyle}>
                    {uploading.logoUrl ? `Uploading ${uploadProgress.logoUrl}%` : 'Change Logo'}
                    <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'logoUrl')} style={{ display: 'none' }} />
                  </label>
                </div>
              </div>
            </div>

            {/* Banner */}
            <div style={{ marginBottom: '24px' }}>
              <label style={labelStyle}>Hero Banner Image</label>
              <div style={imagePreviewBannerStyle}>
                {images.bannerImage ? <img src={images.bannerImage} alt="Banner" style={imageFillStyle} /> : <div style={imagePlaceholderStyle}>🖼️</div>}
              </div>
              <label style={uploadLabelStyle}>
                {uploading.bannerImage ? `Uploading ${uploadProgress.bannerImage}%` : 'Upload New Banner'}
                <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'bannerImage')} style={{ display: 'none' }} />
              </label>
            </div>

            {/* Chef Profile */}
            <div>
              <label style={labelStyle}>Chef Profile Image</label>
              <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                <div style={imagePreviewCircleStyle}>
                  {images.chefProfileImage ? <img src={images.chefProfileImage} alt="Chef" style={imageFillStyle} /> : <div style={imagePlaceholderStyle}>👨‍🍳</div>}
                </div>
                <label style={uploadLabelStyle}>
                  {uploading.chefProfileImage ? `Uploading ${uploadProgress.chefProfileImage}%` : 'Upload Photo'}
                  <input type="file" accept="image/*" onChange={(e) => handleImageUpload(e, 'chefProfileImage')} style={{ display: 'none' }} />
                </label>
              </div>
            </div>
          </section>

          {/* Save Button */}
          <button type="submit" disabled={saving} style={{
            width: '100%', padding: isMobile ? '14px' : '16px',
            backgroundColor: 'var(--text-primary)', color: 'var(--bg-primary)',
            border: 'none', borderRadius: isMobile ? '12px' : '16px',
            fontWeight: 900, fontSize: isMobile ? '0.875rem' : '1rem',
            cursor: saving ? 'not-allowed' : 'pointer',
            boxShadow: 'var(--shadow-main)', transition: 'all 0.2s',
            textTransform: 'uppercase', letterSpacing: '0.05em',
            ...(isMobile ? { position: 'fixed', bottom: '0', left: '0', right: '0', borderRadius: '0', zIndex: 50, padding: '16px' } : {})
          }}>
            {saving ? 'Syncing with Firestore...' : 'Save Profile Details'}
          </button>
        </div>
      </form>

      <style>{`
        .switch { position: relative; display: inline-block; width: 44px; height: 24px; }
        .switch input { opacity: 0; width: 0; height: 0; }
        .slider { position: absolute; cursor: pointer; top: 0; left: 0; right: 0; bottom: 0; background-color: #ccc; transition: .4s; }
        .slider:before { position: absolute; content: ""; height: 18px; width: 18px; left: 3px; bottom: 3px; background-color: white; transition: .4s; }
        input:checked + .slider { background-color: #10B981; }
        input:checked + .slider:before { transform: translateX(20px); }
        .slider.round { border-radius: 34px; }
        .slider.round:before { border-radius: 50%; }
      `}</style>
    </div>
  );
};

const sectionStyle = { backgroundColor: 'var(--bg-secondary)', borderRadius: '20px', padding: typeof window !== 'undefined' && window.innerWidth < 768 ? '20px 16px' : '32px', border: '1px solid var(--border-color)' };
const sectionTitleStyle = { fontSize: '1.1rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '24px', display: 'flex', alignItems: 'center', gap: '10px' };
const sidebarTitleStyle = { fontSize: '0.9rem', fontWeight: 900, color: 'var(--text-primary)', marginBottom: '20px', textTransform: 'uppercase', letterSpacing: '0.05em' };
const labelStyle = { display: 'block', fontSize: '0.7rem', fontWeight: 900, color: 'var(--text-secondary)', marginBottom: '8px', textTransform: 'uppercase', letterSpacing: '0.05em' };
const inputStyle = { width: '100%', padding: '12px 16px', backgroundColor: 'var(--bg-primary)', border: '1.5px solid var(--border-color)', borderRadius: '12px', fontSize: '0.9375rem', color: 'var(--text-primary)', fontFamily: 'inherit', outline: 'none', boxSizing: 'border-box' };
const uploadBoxStyle = { height: '120px', borderRadius: '12px', border: '2px dashed var(--border-color)', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'var(--text-secondary)', transition: 'all 0.2s' };
const uploadLabelStyle = { fontSize: '0.75rem', fontWeight: 800, color: 'var(--color-brand-primary)', cursor: 'pointer' };
const imagePreviewCircleStyle = { width: '64px', height: '64px', borderRadius: '16px', overflow: 'hidden', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)' };
const imagePreviewBannerStyle = { width: '100%', height: '120px', borderRadius: '12px', overflow: 'hidden', backgroundColor: 'var(--bg-primary)', border: '1px solid var(--border-color)', marginBottom: '8px' };
const imageFillStyle = { width: '100%', height: '100%', objectFit: 'cover' };
const imagePlaceholderStyle = { width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' };

export default RestaurantProfilePage;
