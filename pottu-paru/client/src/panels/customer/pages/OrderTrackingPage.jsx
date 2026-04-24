import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { doc, onSnapshot } from 'firebase/firestore';
import { ref, onValue, off } from 'firebase/database';
import { db, rtdb } from '../../../firebase/config';
import StatusTimeline from '../../../components/shared/StatusTimeline';
import DeliveryMap from '../../../components/shared/DeliveryMap';

const OrderTrackingPage = () => {
  const { orderId } = useParams();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [agentLocation, setAgentLocation] = useState(null);

  useEffect(() => {
    if (!orderId) return;

    // Phase 3 Migration: Listen to Order Document directly in Firestore (replaces socket 'order:status_update')
    const orderDocRef = doc(db, 'orders', orderId);
    const unsubscribeOrder = onSnapshot(orderDocRef, (docSnap) => {
      if (docSnap.exists()) {
        setOrder({ _id: docSnap.id, ...docSnap.data() });
      }
      setLoading(false);
    }, (error) => {
      console.error("Firestore Order tracking error:", error);
      setLoading(false);
    });

    // Phase 3 Migration: Listen to Agent Location via RTDB (replaces socket 'agent:location_update')
    const agentLocationRef = ref(rtdb, `activeDeliveries/${orderId}/agentLocation`);
    onValue(agentLocationRef, (snapshot) => {
      if (snapshot.exists()) {
        const loc = snapshot.val();
        setAgentLocation({ lat: loc.lat, lng: loc.lng });
      }
    });

    return () => {
      unsubscribeOrder();
      off(agentLocationRef);
    };
  }, [orderId]);

  if (loading) return <div className="min-h-screen flex items-center justify-center">Loading Tracking...</div>;
  if (!order) return <div className="min-h-screen flex items-center justify-center">Order not found</div>;

  // Banner logic
  let bannerClass = "bg-gray-100 text-gray-800";
  let bannerText = "Waiting for restaurant...";
  
  switch(order.status) {
    case 'confirmed': bannerClass = "bg-blue-100 text-blue-800"; bannerText = "Restaurant confirmed your order!"; break;
    case 'preparing': bannerClass = "bg-amber-100 text-amber-800"; bannerText = "Your food is being prepared"; break;
    case 'ready': bannerClass = "bg-orange-100 text-orange-800"; bannerText = "Food ready — agent picking up"; break;
    case 'picked-up': bannerClass = "bg-purple-100 text-purple-800"; bannerText = "Agent is on the way!"; break;
    case 'delivered': bannerClass = "bg-green-100 text-green-800"; bannerText = "Delivered! Enjoy your meal 🎉"; break;
    default: break;
  }

  // Coordinates
  const restaurantCoords = order.restaurantId?.location?.coordinates ? {
    lat: order.restaurantId.location.coordinates[1],
    lng: order.restaurantId.location.coordinates[0]
  } : null;

  const customerCoords = order.deliveryAddress?.location?.coordinates ? {
    lat: order.deliveryAddress.location.coordinates[1],
    lng: order.deliveryAddress.location.coordinates[0]
  } : null;

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 pb-20">
      <div className="mb-6 flex items-center justify-between">
        <Link to="/orders" className="text-gray-500 hover:text-brand-primary">← Back to Orders</Link>
        <span className="bg-gray-200 text-gray-700 px-3 py-1 rounded-full text-xs font-bold uppercase">
          ORDER #{order._id.substring(0,8)}
        </span>
      </div>

      <div className={`p-4 rounded-xl text-center font-bold text-lg mb-8 shadow-sm transition-colors duration-500 ${bannerClass}`}>
        {bannerText}
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8 pb-12">
        <h2 className="text-xl font-bold text-gray-900 mb-2">Track Status</h2>
        <StatusTimeline currentStatus={order.status} />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden mb-8">
        <DeliveryMap 
          restaurantCoords={restaurantCoords}
          customerCoords={customerCoords}
          agentCoords={agentLocation}
          showRoute={order.status === 'picked-up' || order.status === 'ready'}
        />
      </div>

      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-6 mb-8">
        <div className="flex items-center gap-4 mb-6 pb-6 border-b border-gray-100">
          <div className="w-16 h-16 bg-brand-light rounded-xl flex items-center justify-center text-3xl shrink-0">
            🏪
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900">{order.restaurantId?.name || 'Restaurant'}</h3>
            <p className="text-gray-500 text-sm">Estimated Delivery: {order.estimatedDelivery ? new Date(order.estimatedDelivery).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}) : 'ASAP'}</p>
          </div>
          <div className="text-right">
            <div className="font-extrabold text-2xl text-brand-primary">₹{order.totalAmount}</div>
            <div className="text-xs text-gray-500 uppercase font-bold">{order.paymentMethod === 'cod' ? 'Cash on Delivery' : 'Paid Online'}</div>
          </div>
        </div>

        <div className="mb-6">
          <h4 className="font-bold text-gray-900 mb-3 text-sm uppercase tracking-wider">Order Items</h4>
          <div className="space-y-2">
            {order.items?.map((item, idx) => (
              <div key={idx} className="flex justify-between text-sm">
                <span className="text-gray-700">
                  <span className="font-medium mr-2">{item.quantity}x</span>
                  {item.name}
                </span>
                <span className="text-gray-500 font-medium">₹{item.price * item.quantity}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
           <div className="flex-1 bg-yellow-50 text-yellow-800 text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-2">
            <span className="text-xl">🪙</span> You earned {order.coinsEarned || 0} coins
          </div>
          <div className="flex-1 bg-green-50 text-green-800 text-sm font-medium px-4 py-3 rounded-xl flex items-center gap-2">
            <span className="text-xl">🌿</span> {order.carbonFootprint || 0}g CO₂ footprint
          </div>
        </div>
      </div>

    </div>
  );
};

export default OrderTrackingPage;
