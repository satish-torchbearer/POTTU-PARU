import React, { useEffect, useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../../utils/api';
import { doc, updateDoc } from 'firebase/firestore';
import { ref, set } from 'firebase/database';
import { db, rtdb } from '../../../firebase/config';
import DeliveryMap from '../../../components/shared/DeliveryMap';

const AgentActiveDeliveryPage = () => {
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agentLocation, setAgentLocation] = useState(null);
  
  const [agentLocation, setAgentLocation] = useState(null);
  const navigate = useNavigate();
  const watchIdRef = useRef(null);

  const fetchActiveOrder = async () => {
    try {
      const { data } = await api.get('/agent/active-order');
      if (data.success && data.data) {
        setOrder(data.data);
      } else {
        // No active order, go back to pickups
        navigate('/agent/pickups', { replace: true });
      }
    } catch (error) {
      navigate('/agent/pickups', { replace: true });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchActiveOrder();
  }, []);

  // Geolocation tracking & broadcasting
  useEffect(() => {
    if (order && navigator.geolocation) {
      
      const successCb = (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        setAgentLocation({ lat, lng });

        // Phase 3 Migration: Write to RTDB instead of Socket.io
        const agentLocationRef = ref(rtdb, `activeDeliveries/${order._id}/agentLocation`);
        set(agentLocationRef, { lat, lng, updatedAt: new Date().toISOString() }).catch(err => console.error("RTDB Update Error:", err));
      };

      const errorCb = (err) => {
        console.warn('Geolocation error:', err);
      };

      // Watch position continuously
      watchIdRef.current = navigator.geolocation.watchPosition(successCb, errorCb, {
        enableHighAccuracy: true,
        maximumAge: 10000,
        timeout: 5000
      });

      // Also get initial position immediately
      navigator.geolocation.getCurrentPosition(successCb, errorCb);
    }

    return () => {
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [order]);

  const handleUpdateStatus = async (newStatus) => {
    try {
      // Phase 3 Migration: Update status directly in Firestore
      const orderRef = doc(db, 'orders', order._id);
      await updateDoc(orderRef, { status: newStatus });
      
      if (newStatus === 'delivered') {
        navigate('/agent/dashboard', { replace: true });
      } else {
        setOrder({ ...order, status: newStatus });
      }
    } catch (error) {
      console.error(error);
      alert('Failed to update status');
    }
  };

  if (loading) return <div className="h-screen flex items-center justify-center">Loading...</div>;
  if (!order) return null; // Handled by redirect

  const restaurantCoords = order.restaurantId?.location?.coordinates ? {
    lat: order.restaurantId.location.coordinates[1],
    lng: order.restaurantId.location.coordinates[0]
  } : null;

  const customerCoords = order.deliveryAddress?.location?.coordinates ? {
    lat: order.deliveryAddress.location.coordinates[1],
    lng: order.deliveryAddress.location.coordinates[0]
  } : null;

  const isPickedUp = order.status === 'picked-up';

  return (
    <div className="relative h-[calc(100vh-64px)] md:h-screen w-full flex flex-col bg-gray-100 overflow-hidden">
      
      {/* Full Map Area */}
      <div className="flex-1 w-full relative">
        <DeliveryMap 
          restaurantCoords={restaurantCoords}
          customerCoords={customerCoords}
          agentCoords={agentLocation}
          showRoute={true}
        />

        {/* Floating Status Badge */}
        <div className="absolute top-4 left-4 right-4 md:left-auto md:right-4 bg-white px-4 py-3 rounded-xl shadow-lg border border-gray-100 flex items-center justify-between z-10">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-500 animate-pulse"></span>
            <span className="font-bold text-gray-900 text-sm">LIVE TRACKING ACTIVE</span>
          </div>
          <span className="text-brand-primary font-extrabold">{isPickedUp ? 'EN ROUTE' : 'AT RESTAURANT'}</span>
        </div>
      </div>

      {/* Slide-up Action Sheet */}
      <div className="bg-white rounded-t-3xl shadow-[0_-10px_40px_rgba(0,0,0,0.1)] w-full max-h-[50vh] overflow-y-auto relative z-20">
        <div className="w-12 h-1.5 bg-gray-300 rounded-full mx-auto my-3"></div>
        
        <div className="p-6 pt-2">
          
          <h2 className="text-xl font-extrabold text-gray-900 mb-6">
            {isPickedUp ? 'Phase 2: Deliver to Customer' : 'Phase 1: Pick up from Restaurant'}
          </h2>

          <div className="space-y-4 mb-6">
            
            {/* Restaurant Details */}
            <div className={`p-4 rounded-xl border ${!isPickedUp ? 'border-brand-primary bg-brand-light/20' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-orange-100 flex items-center justify-center text-xl shrink-0">🏪</div>
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase mb-1">Pickup Location</div>
                  <div className="font-bold text-gray-900">{order.restaurantId?.name}</div>
                  <div className="text-sm text-gray-600 line-clamp-2">{order.restaurantId?.address || 'Unknown Address'}</div>
                </div>
              </div>
            </div>

            {/* Customer Details */}
            <div className={`p-4 rounded-xl border ${isPickedUp ? 'border-brand-primary bg-brand-light/20' : 'border-gray-200 bg-gray-50'}`}>
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-full bg-green-100 flex items-center justify-center text-xl shrink-0">👤</div>
                <div>
                  <div className="text-xs text-gray-500 font-bold uppercase mb-1">Dropoff Location</div>
                  <div className="font-bold text-gray-900">Customer</div>
                  <div className="text-sm text-gray-600 line-clamp-2">{order.deliveryAddress?.street}, {order.deliveryAddress?.city}</div>
                </div>
              </div>
            </div>

          </div>

          {/* Action Button */}
          {!isPickedUp ? (
            <button 
              onClick={() => handleUpdateStatus('picked-up')}
              className="w-full bg-gray-900 text-white py-4 rounded-xl font-bold text-lg hover:bg-black transition-colors shadow-md"
            >
              Mark as Picked Up
            </button>
          ) : (
            <button 
              onClick={() => handleUpdateStatus('delivered')}
              className="w-full bg-green-500 text-white py-4 rounded-xl font-bold text-lg hover:bg-green-600 transition-colors shadow-md flex items-center justify-center gap-2"
            >
              <span>✅</span> Mark as Delivered
            </button>
          )}

        </div>
      </div>

    </div>
  );
};

export default AgentActiveDeliveryPage;
