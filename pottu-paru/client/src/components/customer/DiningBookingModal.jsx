import React, { useState } from 'react';
import { db } from '../../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import useAuth from '../../hooks/useAuth';

const DiningBookingModal = ({ isOpen, onClose, restaurantId, restaurantName, restaurantPhone }) => {
  const { user } = useAuth();
  const [formData, setFormData] = useState({
    name: user?.name || user?.displayName || '',
    phone: user?.phone || '',
    date: '',
    time: '',
    guests: '2',
    occasion: 'None',
    seating: 'Any',
    environment: 'AC',
    requests: '',
    decoration: false
  });
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);

  if (!isOpen) return null;

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.phone || !formData.date || !formData.time || !formData.guests) {
      alert('Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      await addDoc(collection(db, 'diningBookings'), {
        ...formData,
        guests: Number(formData.guests),
        restaurantId,
        restaurantName,
        restaurantPhone: restaurantPhone || '',
        customerId: user?.uid || 'guest',
        status: 'pending', // pending, approved, rejected, completed, rescheduled
        createdAt: serverTimestamp()
      });
      setSuccess(true);
    } catch (err) {
      console.error(err);
      alert('Failed to submit booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%', padding: '10px 14px', borderRadius: '10px',
    border: '1.5px solid #EDE8E0', fontSize: '0.875rem', fontFamily: 'inherit',
    boxSizing: 'border-box', outline: 'none'
  };

  const labelStyle = {
    display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#4B5563',
    textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px'
  };

  return (
    <div style={{
      position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.6)', zIndex: 9999,
      display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px'
    }}>
      <div style={{
        backgroundColor: '#FFF', borderRadius: '20px', width: '100%', maxWidth: '560px',
        maxHeight: '90vh', overflowY: 'auto', boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
      }}>
        {success ? (
          <div style={{ padding: '40px', textAlign: 'center' }}>
            <div style={{ fontSize: '4rem', marginBottom: '16px' }}>🎉</div>
            <h2 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>
              Booking Request Sent!
            </h2>
            <p style={{ color: '#5C5249', marginBottom: '24px', lineHeight: 1.6 }}>
              Your dining request for <strong>{restaurantName}</strong> has been sent. The restaurant will review and confirm your booking shortly.
            </p>
            <button onClick={onClose} style={{
              padding: '12px 32px', backgroundColor: '#1A1208', color: '#FFF',
              border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit'
            }}>Done</button>
          </div>
        ) : (
          <>
            <div style={{ padding: '24px 32px', borderBottom: '1px solid #EDE8E0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>Book Dining</h2>
                <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: 0 }}>Reserve a table at {restaurantName}</p>
              </div>
              <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer', color: '#9CA3AF' }}>×</button>
            </div>
            
            <form onSubmit={handleSubmit} style={{ padding: '32px' }}>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px', marginBottom: '20px' }}>
                <div>
                  <label style={labelStyle}>Full Name *</label>
                  <input name="name" value={formData.name} onChange={handleChange} required style={inputStyle} placeholder="John Doe" />
                </div>
                <div>
                  <label style={labelStyle}>Phone Number *</label>
                  <input name="phone" value={formData.phone} onChange={handleChange} required style={inputStyle} placeholder="+91 9876543210" />
                </div>
                <div>
                  <label style={labelStyle}>Date *</label>
                  <input type="date" name="date" value={formData.date} onChange={handleChange} required style={inputStyle} min={new Date().toISOString().split('T')[0]} />
                </div>
                <div>
                  <label style={labelStyle}>Time *</label>
                  <input type="time" name="time" value={formData.time} onChange={handleChange} required style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Number of Guests *</label>
                  <input type="number" name="guests" value={formData.guests} onChange={handleChange} required min="1" max="50" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Occasion</label>
                  <select name="occasion" value={formData.occasion} onChange={handleChange} style={inputStyle}>
                    <option value="None">None / Casual Dining</option>
                    <option value="Birthday">Birthday</option>
                    <option value="Anniversary">Anniversary</option>
                    <option value="Business Meeting">Business Meeting</option>
                    <option value="Date Night">Date Night</option>
                    <option value="Party">Party / Group Event</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Environment</label>
                  <select name="environment" value={formData.environment} onChange={handleChange} style={inputStyle}>
                    <option value="AC">AC</option>
                    <option value="Non-AC">Non-AC</option>
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Preferred Seating</label>
                  <select name="seating" value={formData.seating} onChange={handleChange} style={inputStyle}>
                    <option value="Any">Any Available</option>
                    <option value="Indoor">Indoor</option>
                    <option value="Outdoor">Outdoor / Rooftop</option>
                    <option value="Window">Window Seat</option>
                    <option value="Private">Private / Semi-Private</option>
                  </select>
                </div>
              </div>

              <div style={{ marginBottom: '20px' }}>
                <label style={labelStyle}>Special Requests / Allergies</label>
                <textarea name="requests" value={formData.requests} onChange={handleChange} style={{ ...inputStyle, resize: 'vertical', minHeight: '80px' }} placeholder="Any special requests..." />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '32px', backgroundColor: '#F9FAFB', padding: '16px', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                <input type="checkbox" name="decoration" id="decoration" checked={formData.decoration} onChange={handleChange} style={{ width: '18px', height: '18px', accentColor: '#E8640C' }} />
                <label htmlFor="decoration" style={{ fontSize: '0.875rem', fontWeight: 600, color: '#374151', cursor: 'pointer' }}>
                  Request special decoration for occasion (may incur extra charges)
                </label>
              </div>

              <div style={{ display: 'flex', gap: '12px' }}>
                <button type="button" onClick={onClose} style={{
                  flex: 1, padding: '14px', backgroundColor: '#F3F4F6', color: '#4B5563',
                  border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '0.9375rem', cursor: 'pointer', fontFamily: 'inherit'
                }}>Cancel</button>
                <button type="submit" disabled={loading} style={{
                  flex: 1, padding: '14px', backgroundColor: '#E8640C', color: '#FFF',
                  border: 'none', borderRadius: '12px', fontWeight: 700, fontSize: '0.9375rem', cursor: loading ? 'not-allowed' : 'pointer', fontFamily: 'inherit',
                  opacity: loading ? 0.7 : 1
                }}>{loading ? 'Submitting...' : 'Confirm Booking Request'}</button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  );
};

export default DiningBookingModal;
