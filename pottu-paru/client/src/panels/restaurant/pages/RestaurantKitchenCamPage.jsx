import React, { useState, useEffect } from 'react';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, getDocs, doc, updateDoc } from 'firebase/firestore';

const RestaurantKitchenCamPage = () => {
  const [formData, setFormData] = useState({
    kitchenCamUrl: '',
    isLive: false
  });
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [fetching, setFetching] = useState(true);
  const [restaurantId, setRestaurantId] = useState(null);

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        const uid = auth.currentUser?.uid;
        if (!uid) { setFetching(false); return; }

        const restaurantQuery = query(
          collection(db, 'restaurants'),
          where('ownerId', '==', uid)
        );
        const snap = await getDocs(restaurantQuery);

        if (!snap.empty) {
          const restaurant = snap.docs[0].data();
          setRestaurantId(snap.docs[0].id);
          setFormData({
            kitchenCamUrl: restaurant.kitchenCamUrl || '',
            isLive: restaurant.isLive || false
          });
        }
      } catch (error) {
        console.error('Failed to load kitchen cam settings', error);
      } finally {
        setFetching(false);
      }
    };
    fetchSettings();
  }, []);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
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
        kitchenCamUrl: formData.kitchenCamUrl,
        isLive: formData.isLive,
      });
      setSuccessMsg('Kitchen Cam settings updated successfully!');
    } catch (error) {
      alert('Failed to update kitchen cam');
    } finally {
      setLoading(false);
    }
  };

  const getEmbedUrl = (url) => {
    if (!url) return '';
    if (url.includes('youtube.com/watch?v=')) {
      return url.replace('watch?v=', 'embed/');
    }
    if (url.includes('youtu.be/')) {
      return url.replace('youtu.be/', 'youtube.com/embed/');
    }
    return url;
  };

  if (fetching) return <div className="p-8 text-center text-gray-500">Loading settings...</div>;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      <div style={{ marginBottom: '32px', borderBottom: '1px solid #E5E7EB', paddingBottom: '24px' }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: '12px' }}>
          <span style={{ color: '#EA580C' }}>📹</span> Kitchen Cam
        </h1>
        <p style={{ color: '#4B5563', margin: 0, fontSize: '1rem' }}>
          Pottu Paru's most unique trust feature. Show customers exactly how their food is prepared.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: '24px' }}>
        
        {/* Form Settings */}
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)', border: '1px solid #E5E7EB', height: 'max-content' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: '0 0 24px 0' }}>Stream Configuration</h2>
          
          {successMsg && (
            <div style={{ backgroundColor: '#F0FDF4', color: '#15803D', padding: '12px 16px', borderRadius: '8px', border: '1px solid #DCFCE7', marginBottom: '24px', fontWeight: 700, fontSize: '0.875rem' }}>
              ✅ {successMsg}
            </div>
          )}

          <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
            <div>
              <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 800, color: '#374151', marginBottom: '8px' }}>Live Stream URL (YouTube Live / HLS)</label>
              <input
                type="text"
                name="kitchenCamUrl"
                value={formData.kitchenCamUrl}
                onChange={handleChange}
                placeholder="e.g. https://youtube.com/watch?v=..."
                style={{ width: '100%', padding: '12px 16px', borderRadius: '8px', border: '1px solid #D1D5DB', backgroundColor: '#F9FAFB', fontSize: '0.875rem', outline: 'none', transition: 'border-color 0.2s' }}
                onFocus={(e) => e.target.style.borderColor = '#EA580C'}
                onBlur={(e) => e.target.style.borderColor = '#D1D5DB'}
              />
              <p style={{ fontSize: '0.75rem', color: '#6B7280', margin: '6px 0 0 0' }}>Paste your YouTube Live link or any valid HLS stream URL.</p>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '8px', border: '1px solid #E5E7EB' }}>
              <button
                type="button"
                onClick={() => setFormData(p => ({ ...p, isLive: !p.isLive }))}
                style={{
                  position: 'relative', width: '48px', height: '28px', borderRadius: '14px', border: 'none', cursor: 'pointer', padding: 0,
                  backgroundColor: formData.isLive ? '#EA580C' : '#D1D5DB', transition: 'background-color 0.2s'
                }}
              >
                <div style={{
                  position: 'absolute', top: '2px', left: formData.isLive ? '22px' : '2px',
                  width: '24px', height: '24px', backgroundColor: '#FFFFFF', borderRadius: '50%', boxShadow: '0 2px 4px rgba(0,0,0,0.2)', transition: 'left 0.2s'
                }}></div>
              </button>
              <div>
                <div style={{ fontWeight: 800, color: '#111827', fontSize: '0.875rem' }}>Enable Public Broadcasting</div>
                <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>When enabled, customers can view the live feed on your profile.</div>
              </div>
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
              {loading ? 'Saving Settings...' : 'Save Configuration'}
            </button>
          </form>
        </div>

        {/* Preview Panel */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>
          <div style={{ backgroundColor: '#111827', borderRadius: '16px', overflow: 'hidden', border: '1px solid #374151', display: 'flex', flexDirection: 'column', boxShadow: '0 10px 25px -5px rgba(0,0,0,0.2)' }}>
            <div style={{ padding: '16px', borderBottom: '1px solid #374151', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <h2 style={{ fontSize: '1rem', fontWeight: 800, color: '#FFFFFF', margin: 0 }}>Stream Preview</h2>
              {formData.isLive ? (
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <span style={{ display: 'inline-block', width: '8px', height: '8px', backgroundColor: '#EF4444', borderRadius: '50%', animation: 'pulse 2s infinite' }}></span>
                  <span style={{ color: '#EF4444', fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>LIVE</span>
                </div>
              ) : (
                <span style={{ color: '#9CA3AF', fontWeight: 800, fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>OFFLINE</span>
              )}
            </div>
            
            <div style={{ width: '100%', aspectRatio: '16/9', backgroundColor: '#000000', position: 'relative' }}>
              {formData.kitchenCamUrl ? (
                <iframe 
                  src={getEmbedUrl(formData.kitchenCamUrl)} 
                  title="Kitchen Cam Preview"
                  style={{ width: '100%', height: '100%', border: 'none' }}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                  allowFullScreen
                ></iframe>
              ) : (
                <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: '#4B5563' }}>
                  <div style={{ fontSize: '3rem', marginBottom: '16px', opacity: 0.5 }}>📷</div>
                  <div style={{ fontWeight: 800 }}>No Feed Configured</div>
                  <div style={{ fontSize: '0.875rem', marginTop: '8px' }}>Add a URL to see preview</div>
                </div>
              )}
            </div>
          </div>

          <div style={{ backgroundColor: '#FFF7ED', border: '1px solid #FFEDD5', borderRadius: '12px', padding: '20px' }}>
            <h3 style={{ fontSize: '0.875rem', fontWeight: 800, color: '#9A3412', margin: '0 0 12px 0' }}>Why use Kitchen Cam?</h3>
            <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '12px' }}>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span style={{ color: '#EA580C', fontWeight: 800 }}>✓</span>
                <span style={{ fontSize: '0.875rem', color: '#78350F', lineHeight: 1.4 }}>Restaurants with active Kitchen Cams see a <strong style={{ fontWeight: 800 }}>34% higher</strong> order conversion rate.</span>
              </li>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span style={{ color: '#EA580C', fontWeight: 800 }}>✓</span>
                <span style={{ fontSize: '0.875rem', color: '#78350F', lineHeight: 1.4 }}>Builds extreme trust and demonstrates hygiene standards visually.</span>
              </li>
              <li style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <span style={{ color: '#EA580C', fontWeight: 800 }}>✓</span>
                <span style={{ fontSize: '0.875rem', color: '#78350F', lineHeight: 1.4 }}>Get automatically featured in the "Live Kitchens" section on the homepage.</span>
              </li>
            </ul>
          </div>
        </div>

      </div>
    </div>
  );
};

export default RestaurantKitchenCamPage;
