import React, { useState, useEffect } from 'react';
import api from '../../utils/api';

const DIETARY_OPTIONS = [
  { id: 'diabetic', label: 'Diabetic', icon: '🩺', desc: 'Avoids sugar, maida, white rice' },
  { id: 'keto', label: 'Keto', icon: '🥩', desc: 'Avoids grains, high-carb items' },
  { id: 'jain', label: 'Jain', icon: '🌿', desc: 'Avoids onion, garlic, root veg' },
  { id: 'gluten-free', label: 'Gluten-Free', icon: '🌾', desc: 'Avoids wheat, maida, barley' },
  { id: 'dairy-free', label: 'Dairy-Free', icon: '🐄', desc: 'Avoids milk, cheese, butter' },
  { id: 'vegan', label: 'Vegan', icon: '🌱', desc: 'Avoids all animal products' },
  { id: 'low-sodium', label: 'Low Sodium', icon: '🧂', desc: 'Avoids high-salt dishes' },
  { id: 'nut-allergy', label: 'Nut Allergy', icon: '🥜', desc: 'Avoids nuts and nut oils' },
  { id: 'avoid-spicy', label: 'Avoid Spicy', icon: '🌶️', desc: 'Avoids highly spiced dishes' }
];

const DietaryProfileSelector = () => {
  const [selected, setSelected] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    // Fetch current user profile to get existing dietaryProfile
    const fetchProfile = async () => {
      try {
        const res = await api.get('/customer/dashboard'); // Use dashboard to get user data
        if (res.data.success && res.data.user.dietaryProfile) {
          setSelected(res.data.user.dietaryProfile);
        }
      } catch (error) {
        console.error('Failed to load dietary profile', error);
      } finally {
        setLoading(false);
      }
    };
    fetchProfile();
  }, []);

  const toggleOption = (id) => {
    setSelected(prev =>
      prev.includes(id) ? prev.filter(item => item !== id) : [...prev, id]
    );
  };

  const saveProfile = async () => {
    setSaving(true);
    try {
      await api.patch('/customer/dietary-profile', { dietaryProfile: selected });
      setMessage('Dietary profile updated successfully!');
      setTimeout(() => setMessage(''), 3000);
    } catch (error) {
      setMessage('Failed to save profile. Please try again.');
      setTimeout(() => setMessage(''), 3000);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div style={{
        padding: '24px',
        textAlign: 'center',
        color: '#9C9189',
        fontSize: '0.875rem',
      }}>Loading dietary profile...</div>
    );
  }

  return (
    <div style={{
      backgroundColor: 'white',
      borderRadius: '16px',
      border: '1px solid #EDE8E0',
      overflow: 'hidden',
    }}>
      {/* Header */}
      <div style={{
        padding: '18px 20px',
        borderBottom: '1px solid #F0EDE8',
        backgroundColor: '#F8F5F0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '12px',
      }}>
        <div>
          <h3 style={{
            fontSize: '1.05rem',
            fontWeight: 800,
            color: '#1A1208',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            marginBottom: '4px',
          }}>🛡️ AI Dietary Safety Profile</h3>
          <p style={{ fontSize: '0.75rem', color: '#9C9189', margin: 0 }}>
            Select your restrictions. Our AI will automatically flag unsafe items.
          </p>
        </div>
        <button
          onClick={saveProfile}
          disabled={saving}
          style={{
            padding: '8px 18px',
            backgroundColor: '#E8640C',
            color: 'white',
            border: 'none',
            borderRadius: '10px',
            fontWeight: 700,
            fontSize: '0.85rem',
            cursor: saving ? 'not-allowed' : 'pointer',
            opacity: saving ? 0.6 : 1,
            fontFamily: 'inherit',
            transition: 'all 0.15s',
          }}
        >{saving ? 'Saving...' : 'Save Profile'}</button>
      </div>

      {/* Body */}
      <div style={{ padding: '20px' }}>
        {message && (
          <div style={{
            marginBottom: '16px',
            padding: '10px 14px',
            borderRadius: '10px',
            fontSize: '0.85rem',
            fontWeight: 600,
            ...(message.includes('Failed')
              ? { backgroundColor: '#FEF2F2', color: '#B91C1C', border: '1px solid #FECACA' }
              : { backgroundColor: '#E8F5EE', color: '#065F46', border: '1px solid #A7F3D0' }
            ),
          }}>{message}</div>
        )}

        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(220px, 1fr))',
          gap: '12px',
        }}>
          {DIETARY_OPTIONS.map((option) => {
            const isSelected = selected.includes(option.id);
            return (
              <button
                key={option.id}
                onClick={() => toggleOption(option.id)}
                style={{
                  padding: '14px',
                  borderRadius: '12px',
                  border: isSelected ? '2px solid #E8640C' : '2px solid #F0EDE8',
                  backgroundColor: isSelected ? '#FFF5EE' : 'white',
                  textAlign: 'left',
                  cursor: 'pointer',
                  fontFamily: 'inherit',
                  transition: 'all 0.15s ease',
                }}
              >
                <div style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  marginBottom: '6px',
                }}>
                  <span style={{ fontSize: '1.5rem' }}>{option.icon}</span>
                  <span style={{ fontWeight: 700, color: '#1A1208', fontSize: '0.9rem' }}>{option.label}</span>
                </div>
                <p style={{
                  fontSize: '0.75rem',
                  color: '#9C9189',
                  lineHeight: 1.4,
                  margin: 0,
                }}>{option.desc}</p>
                {isSelected && (
                  <div style={{ marginTop: '8px', display: 'flex', justifyContent: 'flex-end' }}>
                    <span style={{
                      backgroundColor: '#E8640C',
                      color: 'white',
                      fontSize: '0.6rem',
                      fontWeight: 700,
                      padding: '2px 8px',
                      borderRadius: '4px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                    }}>Active</span>
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default DietaryProfileSelector;
