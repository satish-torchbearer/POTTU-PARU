import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, getDocs, orderBy, updateDoc, doc } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const AdminDiningPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  useEffect(() => {
    const fetchBookings = async () => {
      try {
        const bookingsQ = query(collection(db, 'diningBookings'));
        const bookingsSnap = await getDocs(bookingsQ);
        const fetchedBookings = bookingsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        fetchedBookings.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
        setBookings(fetchedBookings);
      } catch (err) {
        console.error('Failed to fetch dining bookings', err);
        toast.error('Failed to load dining bookings');
      } finally {
        setLoading(false);
      }
    };
    fetchBookings();
  }, [toast]);

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this booking permanently?')) return;
    try {
      // In a real app we might soft-delete or use a server function
      // For now we'll just update it to "deleted" so it doesn't break analytics
      await updateDoc(doc(db, 'diningBookings', id), { status: 'deleted' });
      setBookings(prev => prev.map(b => b.id === id ? { ...b, status: 'deleted' } : b));
      toast.success('Booking deleted');
    } catch (err) {
      toast.error('Failed to delete booking');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return { bg: '#FEF3C7', color: '#D97706' };
      case 'approved': return { bg: '#ECFDF5', color: '#059669' };
      case 'rejected': return { bg: '#FEF2F2', color: '#DC2626' };
      case 'completed': return { bg: '#EFF6FF', color: '#2563EB' };
      case 'rescheduled': return { bg: '#F3E8FF', color: '#9333EA' };
      case 'deleted': return { bg: '#F3F4F6', color: '#9CA3AF' };
      default: return { bg: '#F3F4F6', color: '#6B7280' };
    }
  };

  return (
    <div style={{ padding: '0 0 32px 0', maxWidth: '1400px', margin: '0 auto' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '32px' }}>
        <div>
          <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ color: '#E8640C' }}>🪑</span> Dining Reservations
          </h1>
          <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>
            Monitor and manage all restaurant dining and event bookings across the platform.
          </p>
        </div>
      </div>

      {/* Stats */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px', marginBottom: '32px' }}>
        {[
          { label: 'Total Bookings', value: bookings.length, icon: '📅', bg: '#EFF6FF' },
          { label: 'Pending Approval', value: bookings.filter(b => b.status === 'pending').length, icon: '⏳', bg: '#FEF3C7' },
          { label: 'Upcoming', value: bookings.filter(b => b.status === 'approved').length, icon: '✅', bg: '#ECFDF5' },
          { label: 'Completed', value: bookings.filter(b => b.status === 'completed').length, icon: '🍽️', bg: '#F3E8FF' },
        ].map((s, i) => (
          <div key={i} style={{ backgroundColor: '#FFF', padding: '20px', borderRadius: '16px', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ width: '48px', height: '48px', borderRadius: '12px', backgroundColor: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
              {s.icon}
            </div>
            <div>
              <div style={{ fontSize: '0.7rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>{s.label}</div>
              <div style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208' }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      <div style={{ backgroundColor: '#FFF', borderRadius: '16px', overflow: 'hidden', border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', textAlign: 'left', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB' }}>
                {['Restaurant', 'Customer', 'Date & Time', 'Guests', 'Occasion', 'Status', 'Actions'].map(h => (
                  <th key={h} style={{ padding: '16px 20px', borderBottom: '1px solid #E5E7EB', fontSize: '0.7rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {loading ? (
                <tr><td colSpan="7" style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>Loading dining reservations...</td></tr>
              ) : bookings.length === 0 ? (
                <tr><td colSpan="7" style={{ padding: '60px', textAlign: 'center', color: '#6B7280' }}>No dining bookings found across the platform.</td></tr>
              ) : (
                bookings.map(b => {
                  const statusStyle = getStatusColor(b.status);
                  return (
                    <tr key={b.id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ fontWeight: 700, color: '#1A1208', fontSize: '0.9rem' }}>{b.restaurantName}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>ID: {b.restaurantId?.substring(0,6)}...</div>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ fontWeight: 700, color: '#1A1208', fontSize: '0.9rem' }}>{b.name}</div>
                        <div style={{ fontSize: '0.75rem', color: '#6B7280' }}>{b.phone}</div>
                      </td>
                      <td style={{ padding: '16px 20px', color: '#374151', fontSize: '0.85rem', fontWeight: 600 }}>
                        {b.date} <br/><span style={{ color: '#6B7280', fontWeight: 500 }}>at {b.time}</span>
                      </td>
                      <td style={{ padding: '16px 20px', color: '#111827', fontWeight: 700 }}>
                        {b.guests}
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <div style={{ fontSize: '0.85rem', color: '#374151' }}>{b.occasion}</div>
                        {b.decoration && <span style={{ fontSize: '0.7rem', color: '#D97706', fontWeight: 600 }}>+ Decoration</span>}
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <span style={{ padding: '4px 10px', borderRadius: '6px', fontWeight: 700, fontSize: '0.7rem', backgroundColor: statusStyle.bg, color: statusStyle.color, textTransform: 'uppercase' }}>
                          {b.status}
                        </span>
                      </td>
                      <td style={{ padding: '16px 20px' }}>
                        <button onClick={() => handleDelete(b.id)} style={{ padding: '6px 12px', borderRadius: '8px', border: '1px solid #FECACA', backgroundColor: '#FEF2F2', cursor: 'pointer', fontSize: '0.75rem', fontWeight: 600, color: '#DC2626' }}>
                          Delete
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminDiningPage;
