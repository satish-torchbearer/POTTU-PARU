import React, { useState, useEffect } from 'react';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';
import ChefProfilePreview from '../../../components/restaurant/ChefProfilePreview';
import { uploadToFirebase } from '../../../utils/firebaseUpload';

const RestaurantChefProfilePage = () => {
  const [formData, setFormData] = useState({
    name: '',
    photo: '',
    experience: '',
    hometown: '',
    bio: '',
    signatureDish: ''
  });
  
  const [menuItems, setMenuItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [fetching, setFetching] = useState(true);
  const [successMsg, setSuccessMsg] = useState('');
  const [restaurantId, setRestaurantId] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) { setFetching(false); return; }

        // Get restaurant for this owner
        const restaurantQuery = query(
          collection(db, 'restaurants'),
          where('ownerId', '==', uid)
        );
        const snap = await getDocs(restaurantQuery);

        if (!snap.empty) {
          const restaurant = snap.docs[0].data();
          setRestaurantId(snap.docs[0].id);

          if (restaurant.chefProfile) {
            setFormData(prev => ({ ...prev, ...restaurant.chefProfile }));
          }

          // Get menu items marked as signature dish
          try {
            const menuQuery = query(
              collection(db, 'menuItems'),
              where('restaurantId', '==', snap.docs[0].id),
              where('isSignatureDish', '==', true)
            );
            const menuSnap = await getDocs(menuQuery);
            setMenuItems(menuSnap.docs.map(d => ({ id: d.id, ...d.data() })));
          } catch (e) {
            console.warn('Could not fetch menu items:', e);
          }
        }
      } catch (error) {
        console.error('Failed to load chef profile', error);
      } finally {
        setFetching(false);
      }
    };
    fetchData();
  }, []);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const url = await uploadToFirebase(file, 'chef-profile', setUploadProgress);
      setFormData(prev => ({ ...prev, photo: url }));
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setLoading(true);
    setSuccessMsg('');
    try {
      if (!restaurantId) {
        alert('No restaurant found. Please set up your restaurant first.');
        return;
      }
      await updateDoc(doc(db, 'restaurants', restaurantId), {
        chefProfile: formData
      });
      setSuccessMsg('Chef Profile updated and published successfully!');
    } catch (error) {
      alert('Failed to update chef profile');
    } finally {
      setLoading(false);
    }
  };

  if (fetching) return <div className="p-8 text-center text-gray-500">Loading profile...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ marginBottom: '32px', borderBottom: '1px solid #E5E7EB', paddingBottom: '24px' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: '#EA580C' }}>👨‍🍳</span> Chef Profile
        </h1>
        <p style={{ color: '#4B5563', margin: 0, fontSize: '1rem' }}>
          Personalize your restaurant's story. This card appears on your public menu page to build connection with customers.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '24px' }}>
        
        {/* Editor Form */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '32px', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', border: '1px solid #E5E7EB' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: '0 0 24px 0' }}>Profile Details</h2>
          
          {successMsg && (
            <div style={{ backgroundColor: '#F0FDF4', color: '#15803D', padding: '12px 16px', borderRadius: '8px', border: '1px solid #DCFCE7', marginBottom: '24px', fontWeight: 700, fontSize: '0.875rem' }}>
              ✅ {successMsg}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Chef's Name</label>
              <input 
                type="text" name="name" value={formData.name} onChange={handleChange} required
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s' }}
                onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
              />
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Profile Photo (Firebase Storage)</label>
              <div style={{
                border: '2px dashed #D1D5DB', borderRadius: '12px', padding: '16px',
                textAlign: 'center', backgroundColor: '#F9FAFB', cursor: 'pointer', position: 'relative',
              }} onClick={() => document.getElementById('chef-photo-input').click()}>
                {formData.photo ? (
                  <img src={formData.photo} alt="Preview" style={{ maxHeight: '120px', borderRadius: '8px', margin: '0 auto', display: 'block' }} />
                ) : (
                  <div>
                    <div style={{ fontSize: '2rem', marginBottom: '6px' }}>📸</div>
                    <p style={{ fontSize: '0.8rem', color: '#6B7280', margin: 0 }}>Click to upload chef photo</p>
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
                <input id="chef-photo-input" type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: 'none' }} />
              </div>
              <input 
                type="url" name="photo" value={formData.photo} onChange={handleChange} placeholder="Or paste image URL"
                style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s', marginTop: '8px' }}
                onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
              />
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 200px), 1fr))', gap: '16px' }}>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Years of Experience</label>
                <input 
                  type="number" name="experience" value={formData.experience} onChange={handleChange} placeholder="e.g. 15"
                  style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s' }}
                  onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                  onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
                />
              </div>
              <div>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Hometown / Origin</label>
                <input 
                  type="text" name="hometown" value={formData.hometown} onChange={handleChange} placeholder="e.g. Madurai"
                  style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s' }}
                  onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                  onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
                />
              </div>
            </div>

            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Chef's Bio (Story)</label>
              <textarea 
                name="bio" value={formData.bio} onChange={handleChange} rows="4" required
                placeholder="Tell the story behind the food..."
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s', resize: 'vertical' }}
                onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
              ></textarea>
            </div>

            <button 
              type="submit" 
              disabled={loading}
              style={{
                width: '100%', padding: '16px', backgroundColor: '#111827', color: '#FFFFFF', borderRadius: '12px', fontWeight: 800, fontSize: '1rem',
                border: 'none', cursor: loading ? 'not-allowed' : 'pointer', opacity: loading ? 0.7 : 1, transition: 'background-color 0.2s', marginTop: '8px'
              }}
              onMouseEnter={(e) => !loading && (e.currentTarget.style.backgroundColor = '#000000')}
              onMouseLeave={(e) => !loading && (e.currentTarget.style.backgroundColor = '#111827')}
            >
              {loading ? 'Saving Profile...' : 'Publish Profile'}
            </button>
          </form>
        </div>

        {/* Live Preview */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ position: 'sticky', top: '100px' }}>
            <h3 style={{ fontSize: '1rem', fontWeight: 800, color: '#4B5563', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '16px' }}>Live Preview</h3>
            
            <div style={{ border: '1px solid #E5E7EB', borderRadius: '16px', padding: '16px', backgroundColor: '#F9FAFB' }}>
              <ChefProfilePreview profile={formData} menuItems={menuItems} />
            </div>

            <div style={{ backgroundColor: '#EFF6FF', padding: '24px', borderRadius: '16px', border: '1px solid #BFDBFE', marginTop: '24px' }}>
              <h4 style={{ margin: '0 0 12px 0', color: '#1E40AF', fontSize: '1rem', fontWeight: 800 }}>Pro Tip 💡</h4>
              <p style={{ margin: 0, color: '#1E3A8A', fontSize: '0.875rem', lineHeight: 1.5 }}>
                Customers love knowing who cooks their food. A strong chef profile with a great backstory increases average order value by up to 22%.
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RestaurantChefProfilePage;
