import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, getDocs, doc, updateDoc } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const AdminCarbonPage = () => {
  const [allRestaurants, setAllRestaurants] = useState([]);
  const [restaurants, setRestaurants] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // all, awarded, unawarded
  const toast = useToast();

  const fetchRestaurants = async () => {
    setLoading(true);
    try {
      const snap = await getDocs(collection(db, 'restaurants'));
      const list = snap.docs.map(d => ({ _id: d.id, ...d.data() }));
      setAllRestaurants(list);
    } catch (error) {
      console.error('Failed to fetch restaurants', error);
      toast.error('Failed to load restaurants');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRestaurants();
  }, []);

  useEffect(() => {
    let filtered = [...allRestaurants];
    
    if (search.trim()) {
      const s = search.toLowerCase();
      filtered = filtered.filter(r => 
        r.name?.toLowerCase().includes(s) || 
        r.address?.city?.toLowerCase().includes(s) ||
        (typeof r.address === 'string' && r.address.toLowerCase().includes(s))
      );
    }

    if (filter === 'awarded') {
      filtered = filtered.filter(r => r.hasGreenBadge);
    } else if (filter === 'unawarded') {
      filtered = filtered.filter(r => !r.hasGreenBadge);
    }

    setRestaurants(filtered);
  }, [search, filter, allRestaurants]);

  const toggleBadge = async (id, currentStatus) => {
    const award = !currentStatus;
    if (!window.confirm(`${award ? 'Award' : 'Revoke'} Green Badge for this restaurant?`)) return;
    try {
      await updateDoc(doc(db, 'restaurants', id), { hasGreenBadge: award });
      toast.success(`Green badge ${award ? 'awarded' : 'revoked'}`);
      fetchRestaurants();
    } catch (error) {
      toast.error('Failed to update badge');
    }
  };

  if (loading) return (
    <div style={{ padding: '64px 24px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
      Loading Restaurants...
    </div>
  );

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 0 32px 0' }}>
      
      {/* Header */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '1.5rem', color: '#10B981' }}>🌱</span> Carbon Badges
        </h1>
        <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9375rem' }}>
          Award Green Badges to sustainable restaurants to boost their visibility.
        </p>
      </div>

      {/* Filters and Search */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div style={{ position: 'relative', flex: '1 1 300px', maxWidth: '400px' }}>
          <span style={{ position: 'absolute', left: '16px', top: '12px', fontSize: '1rem' }}>🔍</span>
          <input 
            type="text" 
            placeholder="Search restaurants..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', padding: '12px 16px 12px 48px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '0.9375rem', outline: 'none', boxSizing: 'border-box' }}
          />
        </div>
        
        <div style={{ display: 'flex', backgroundColor: '#F3F4F6', padding: '4px', borderRadius: '8px', flexWrap: 'wrap' }}>
          {['all', 'awarded', 'unawarded'].map(tab => (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              style={{
                padding: '8px 24px', backgroundColor: filter === tab ? '#FFFFFF' : 'transparent',
                color: filter === tab ? '#111827' : '#6B7280', border: 'none', borderRadius: '6px',
                fontWeight: filter === tab ? 700 : 500, fontSize: '0.8125rem', textTransform: 'capitalize',
                cursor: 'pointer', transition: 'all 0.15s', boxShadow: filter === tab ? '0 1px 2px rgba(0,0,0,0.05)' : 'none'
              }}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Grid of Badges */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '24px' }}>
        {restaurants.length === 0 ? (
          <div style={{ gridColumn: '1 / -1', padding: '48px', textAlign: 'center' }}>
            <div style={{ fontSize: '2rem', marginBottom: '8px' }}>🌱</div>
            <div style={{ color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>No restaurants found.</div>
          </div>
        ) : (
          restaurants.map(r => (
            <div key={r._id} style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', padding: '24px', display: 'flex', flexDirection: 'column', position: 'relative', overflow: 'hidden' }}>
              
              {r.hasGreenBadge && (
                <div style={{ position: 'absolute', top: '-16px', right: '-16px', width: '64px', height: '64px', backgroundColor: '#D1FAE5', borderRadius: '50%', display: 'flex', alignItems: 'flex-end', justifyContent: 'flex-start', padding: '12px' }}>
                  <span style={{ fontSize: '1.25rem' }}>🌱</span>
                </div>
              )}
              
              <div style={{ marginBottom: '16px', paddingRight: '32px' }}>
                <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: '0 0 4px 0' }}>{r.name}</h3>
                <p style={{ fontSize: '0.8125rem', color: '#6B7280', margin: 0 }}>
                  {typeof r.address === 'string' ? r.address : r.address?.city || 'No Location'}
                </p>
              </div>
              
              <div style={{ flex: 1, marginBottom: '24px' }}>
                <div style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '12px' }}>Sustainability Features</div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: '#4B5563' }}>
                    <span>{r.hasGreenBadge ? '✅' : '❌'}</span> Eco-friendly Packaging
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: '#4B5563' }}>
                    <span>{r.hasGreenBadge ? '✅' : '❌'}</span> Local Sourcing
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '0.875rem', color: '#4B5563' }}>
                    <span>{r.hasGreenBadge ? '✅' : '❌'}</span> Zero Waste Policy
                  </div>
                </div>
              </div>

              <button 
                onClick={() => toggleBadge(r._id, r.hasGreenBadge)}
                style={{
                  width: '100%', padding: '12px', borderRadius: '8px', fontWeight: 600, fontSize: '0.9375rem', cursor: 'pointer', transition: 'all 0.15s',
                  backgroundColor: r.hasGreenBadge ? '#FEF2F2' : '#10B981',
                  color: r.hasGreenBadge ? '#DC2626' : '#FFFFFF',
                  border: r.hasGreenBadge ? '1px solid #FECACA' : 'none'
                }}
              >
                {r.hasGreenBadge ? 'Revoke Badge' : 'Award Green Badge'}
              </button>
            </div>
          ))
        )}
      </div>

    </div>
  );
};

export default AdminCarbonPage;
