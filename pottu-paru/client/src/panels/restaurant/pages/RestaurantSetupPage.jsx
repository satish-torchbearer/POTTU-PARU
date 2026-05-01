import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { auth, db } from '../../../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import LocationPicker from '../../../components/shared/LocationPicker';

const cuisineOptions = [
  'South Indian', 'North Indian', 'Chinese', 'Italian', 'Continental',
  'Biryani', 'Street Food', 'Desserts', 'Bakery', 'Beverages',
  'Fast Food', 'Healthy', 'Seafood', 'Tandoori', 'Other'
];

const inputStyle = {
  width: '100%',
  padding: '12px 16px',
  backgroundColor: '#FFFFFF',
  border: '1.5px solid #EDE8E0',
  borderRadius: 10,
  fontSize: '0.9375rem',
  color: '#1A1208',
  fontFamily: 'inherit',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  boxSizing: 'border-box',
};

const labelStyle = {
  display: 'block',
  fontSize: '0.75rem',
  fontWeight: 500,
  color: '#5C5249',
  marginBottom: 6,
  textTransform: 'uppercase',
  letterSpacing: '0.05em',
};

const RestaurantSetupPage = () => {
  const [formData, setFormData] = useState({
    name: '',
    cuisineTypes: [],
    address: '',
    phone: '',
    openingHours: '9:00 AM - 10:00 PM',
    description: '',
    location: null,
  });
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const toggleCuisine = (cuisine) => {
    setFormData(prev => ({
      ...prev,
      cuisineTypes: prev.cuisineTypes.includes(cuisine)
        ? prev.cuisineTypes.filter(c => c !== cuisine)
        : [...prev.cuisineTypes, cuisine]
    }));
  };

  const handleFocus = (e) => {
    e.target.style.borderColor = '#E8640C';
    e.target.style.boxShadow = '0 0 0 3px rgba(232,100,12,0.12)';
  };
  const handleBlur = (e) => {
    e.target.style.borderColor = '#EDE8E0';
    e.target.style.boxShadow = 'none';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!formData.name.trim()) return setError('Restaurant name is required');
    if (!formData.address.trim()) return setError('Address is required');
    if (!formData.phone.trim()) return setError('Phone number is required');
    if (formData.cuisineTypes.length === 0) return setError('Select at least one cuisine type');

    setIsLoading(true);

    try {
      const uid = auth.currentUser?.uid;
      if (!uid) {
        setError('You must be logged in');
        return;
      }

      await addDoc(collection(db, 'restaurants'), {
        ownerId: uid,
        ownerName: auth.currentUser.displayName || 'Owner',
        restaurantName: formData.name.trim(),
        cuisines: formData.cuisineTypes,
        address: {
          street: formData.address.trim(),
          city: '',
          pincode: ''
        },
        location: formData.location ? {
          type: 'Point',
          coordinates: [formData.location.lng, formData.location.lat]
        } : null,
        phone: formData.phone.trim(),
        openingHours: formData.openingHours,
        description: formData.description.trim(),
        approvalStatus: 'pending',
        isActive: false,
        rating: 4.0,
        deliveryTime: 30,
        bannerImage: '',
        profileImage: '',
        totalOrders: 0,
        createdAt: serverTimestamp(),
      });

      setSuccess(true);
      setTimeout(() => {
        navigate('/restaurant/dashboard');
      }, 2500);
    } catch (err) {
      console.error('Restaurant setup failed:', err);
      setError('Failed to create restaurant profile. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  if (success) {
    return (
      <div style={{ maxWidth: 600, margin: '0 auto', padding: '64px 24px', textAlign: 'center' }}>
        <div style={{
          backgroundColor: '#FFFFFF', borderRadius: 20, padding: '48px 32px',
          boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
        }}>
          <div style={{ fontSize: '3.5rem', marginBottom: 20 }}>🎉</div>
          <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 12 }}>
            Restaurant Created!
          </h2>
          <p style={{ color: '#5C5249', marginBottom: 24, lineHeight: 1.6 }}>
            Your restaurant profile is pending admin approval. You can set up your menu while you wait!
          </p>
          <div style={{
            padding: '14px 24px', backgroundColor: '#FEF3C7', borderRadius: 12,
            border: '1px solid #FDE68A', color: '#92400E', fontSize: '0.875rem', fontWeight: 500,
          }}>
            ⏳ Pending admin approval — Redirecting to dashboard...
          </div>
        </div>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 640, margin: '0 auto', padding: '32px 16px' }}>
      <div style={{
        backgroundColor: '#FFFFFF', borderRadius: 20, padding: 'clamp(24px, 5vw, 40px) clamp(16px, 4vw, 32px)',
        boxShadow: '0 8px 40px rgba(0,0,0,0.08)',
      }}>
        <div style={{ textAlign: 'center', marginBottom: 32 }}>
          <div style={{ fontSize: '2.5rem', marginBottom: 12 }}>🍽️</div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 700, color: '#1A1208', marginBottom: 6 }}>
            Set Up Your Restaurant
          </h1>
          <p style={{ color: '#5C5249', fontSize: '0.875rem' }}>
            Tell us about your kitchen so customers can find you
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          {error && (
            <div style={{
              background: '#FDEAEA', color: '#D62828', fontSize: '0.8125rem',
              padding: 12, borderRadius: 12, marginBottom: 20, textAlign: 'center',
              fontWeight: 500, border: '1px solid #F8D7D7',
            }}>
              {error}
            </div>
          )}

          <div style={{ marginBottom: 18 }}>
            <label style={labelStyle}>Restaurant Name *</label>
            <input
              type="text" name="name" required value={formData.name}
              onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
              style={inputStyle} placeholder="e.g. Amma's Kitchen"
            />
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={labelStyle}>Cuisine Type * (select one or more)</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
              {cuisineOptions.map(cuisine => {
                const isSelected = formData.cuisineTypes.includes(cuisine);
                return (
                  <button
                    key={cuisine} type="button"
                    onClick={() => toggleCuisine(cuisine)}
                    style={{
                      padding: '6px 14px', borderRadius: 20, fontSize: '0.8125rem',
                      fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit',
                      border: isSelected ? '2px solid #E8640C' : '1.5px solid #EDE8E0',
                      backgroundColor: isSelected ? '#FFF5EE' : '#FFFFFF',
                      color: isSelected ? '#E8640C' : '#5C5249',
                      transition: 'all 0.2s',
                    }}
                  >
                    {cuisine}
                  </button>
                );
              })}
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={labelStyle}>Address *</label>
            <textarea
              name="address" required value={formData.address}
              onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
              style={{ ...inputStyle, minHeight: 80, resize: 'vertical' }}
              placeholder="Full address including area, city"
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 220px), 1fr))', gap: 12, marginBottom: 18 }}>
            <div>
              <label style={labelStyle}>Phone *</label>
              <input
                type="tel" name="phone" required value={formData.phone}
                onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
                style={inputStyle} placeholder="9876543210"
              />
            </div>
            <div>
              <label style={labelStyle}>Opening Hours</label>
              <input
                type="text" name="openingHours" value={formData.openingHours}
                onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
                style={inputStyle} placeholder="9:00 AM - 10:00 PM"
              />
            </div>
          </div>

          <div style={{ marginBottom: 18 }}>
            <label style={labelStyle}>Description (optional)</label>
            <textarea
              name="description" value={formData.description}
              onChange={handleChange} onFocus={handleFocus} onBlur={handleBlur}
              style={{ ...inputStyle, minHeight: 70, resize: 'vertical' }}
              placeholder="Tell customers what makes your food special..."
            />
          </div>

          {/* Location Picker Map */}
          <LocationPicker
            value={formData.location}
            onChange={(loc) => setFormData({ ...formData, location: loc })}
            label="Restaurant Location *"
            placeholder="Search your restaurant address..."
            height="280px"
          />

          <button
            type="submit"
            disabled={isLoading}
            style={{
              width: '100%', padding: '14px 24px', backgroundColor: '#E8640C',
              color: '#FFFFFF', border: 'none', borderRadius: 12, fontWeight: 700,
              fontSize: '1rem', cursor: isLoading ? 'not-allowed' : 'pointer',
              opacity: isLoading ? 0.6 : 1, fontFamily: 'inherit',
              boxShadow: '0 4px 16px rgba(232,100,12,0.3)',
              transition: 'all 0.2s',
            }}
          >
            {isLoading ? 'Creating Profile...' : 'Create Restaurant Profile'}
          </button>
        </form>
      </div>
    </div>
  );
};

export default RestaurantSetupPage;
