import React, { useState, useEffect } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs, updateDoc, doc, orderBy } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const RestaurantDiningPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [restaurantId, setRestaurantId] = useState(null);
  const toast = useToast();

  useEffect(() => {
    const fetchRestaurantAndBookings = async () => {
      const uid = auth.currentUser?.uid;
      if (!uid) return;

      try {
        const restQ = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
        const restSnap = await getDocs(restQ);
        if (restSnap.empty) {
          setLoading(false);
          return;
        }
        
        const rId = restSnap.docs[0].id;
        setRestaurantId(rId);

        const bookingsQ = query(
          collection(db, 'diningBookings'),
          where('restaurantId', '==', rId)
        );
        const bookingsSnap = await getDocs(bookingsQ);
        const fetchedBookings = bookingsSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        // Sort client side since we don't have a composite index right now
        fetchedBookings.sort((a, b) => b.createdAt?.toMillis() - a.createdAt?.toMillis());
        setBookings(fetchedBookings);
      } catch (err) {
        console.error('Failed to fetch bookings', err);
        toast.error('Failed to load dining bookings');
      } finally {
        setLoading(false);
      }
    };
    fetchRestaurantAndBookings();
  }, []); // Removed 'toast' from dependencies to prevent infinite loops

  const handleUpdateStatus = async (bookingId, newStatus) => {
    try {
      await updateDoc(doc(db, 'diningBookings', bookingId), {
        status: newStatus
      });
      setBookings(prev => prev.map(b => b.id === bookingId ? { ...b, status: newStatus } : b));
      toast.success(`Booking marked as ${newStatus}`);
    } catch (err) {
      toast.error('Failed to update booking status');
    }
  };

  const getStatusColor = (status) => {
    switch(status) {
      case 'pending': return { bg: '#FEF3C7', color: '#D97706' };
      case 'approved': return { bg: '#ECFDF5', color: '#059669' };
      case 'rejected': return { bg: '#FEF2F2', color: '#DC2626' };
      case 'completed': return { bg: '#EFF6FF', color: '#2563EB' };
      case 'rescheduled': return { bg: '#F3E8FF', color: '#9333EA' };
      default: return { bg: '#F3F4F6', color: '#6B7280' };
    }
  };

  if (loading) {
    return <div style={{ padding: '40px', textAlign: 'center', color: '#6B7280' }}>Loading dining bookings...</div>;
  }

  return (
    <div style={{ padding: '0 0 40px 0', maxWidth: '1200px', margin: '0 auto' }}>
      <h1 style={{ fontSize: '1.75rem', fontWeight: 800, color: '#1A1208', marginBottom: '8px' }}>Dining Bookings</h1>
      <p style={{ color: '#6B7280', fontSize: '0.875rem', marginBottom: '32px' }}>
        Manage table reservations and special event bookings.
      </p>

      {bookings.length === 0 ? (
        <div style={{ backgroundColor: '#FFF', borderRadius: '16px', padding: '60px 20px', textAlign: 'center', border: '1px solid #E5E7EB' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🪑</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208', marginBottom: '8px' }}>No Bookings Yet</h2>
          <p style={{ color: '#6B7280', fontSize: '0.875rem' }}>When customers book a table, it will appear here.</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '20px' }}>
          {bookings.map(booking => {
            const statusStyle = getStatusColor(booking.status);
            return (
              <div key={booking.id} style={{
                backgroundColor: '#FFF', borderRadius: '16px', padding: '20px',
                border: '1px solid #E5E7EB', boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
                display: 'flex', flexDirection: 'column'
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '16px' }}>
                  <div>
                    <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', margin: '0 0 4px' }}>{booking.name}</h3>
                    <div style={{ fontSize: '0.8rem', color: '#6B7280', display: 'flex', alignItems: 'center', gap: '6px' }}>
                      📞 {booking.phone}
                    </div>
                  </div>
                  <span style={{
                    backgroundColor: statusStyle.bg, color: statusStyle.color,
                    padding: '4px 10px', borderRadius: '8px', fontSize: '0.7rem', fontWeight: 800, textTransform: 'uppercase'
                  }}>
                    {booking.status}
                  </span>
                </div>

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 140px), 1fr))', gap: '12px', marginBottom: '16px', backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px' }}>
                  <div>
                    <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Date & Time</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.date} at {booking.time}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Guests</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.guests} People</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Occasion</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.occasion}</div>
                  </div>
                  <div>
                    <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase' }}>Seating</div>
                    <div style={{ fontSize: '0.85rem', fontWeight: 600, color: '#111827' }}>{booking.seating} ({booking.environment})</div>
                  </div>
                </div>

                {booking.decoration && (
                  <div style={{ marginBottom: '12px', fontSize: '0.8rem', color: '#D97706', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
                    ✨ Special Decoration Requested
                  </div>
                )}

                {booking.requests && (
                  <div style={{ marginBottom: '20px' }}>
                    <div style={{ fontSize: '0.65rem', color: '#9CA3AF', fontWeight: 700, textTransform: 'uppercase', marginBottom: '4px' }}>Special Requests</div>
                    <p style={{ margin: 0, fontSize: '0.8rem', color: '#4B5563', lineHeight: 1.5 }}>{booking.requests}</p>
                  </div>
                )}

                <div style={{ marginTop: 'auto', display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
                  {booking.status === 'pending' && (
                    <>
                      <button onClick={() => handleUpdateStatus(booking.id, 'approved')} style={{ flex: 1, padding: '8px', backgroundColor: '#10B981', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>Approve</button>
                      <button onClick={() => handleUpdateStatus(booking.id, 'rejected')} style={{ flex: 1, padding: '8px', backgroundColor: '#EF4444', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>Reject</button>
                    </>
                  )}
                  {booking.status === 'approved' && (
                    <button onClick={() => handleUpdateStatus(booking.id, 'completed')} style={{ width: '100%', padding: '8px', backgroundColor: '#3B82F6', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer' }}>Mark Completed</button>
                  )}
                  <a href={`tel:${booking.phone}`} style={{ width: '100%', padding: '8px', backgroundColor: '#F3F4F6', color: '#374151', border: 'none', borderRadius: '8px', fontWeight: 600, fontSize: '0.8rem', cursor: 'pointer', textAlign: 'center', textDecoration: 'none', boxSizing: 'border-box' }}>📞 Contact Customer</a>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default RestaurantDiningPage;
