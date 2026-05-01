import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, query, orderBy, limit, onSnapshot } from 'firebase/firestore';

const ActivityFeed = () => {
  const [feed, setFeed] = useState([]);

  useEffect(() => {
    // We will listen to the 50 most recent orders to create a pseudo-activity feed
    const q = query(
      collection(db, 'orders'),
      orderBy('createdAt', 'desc'),
      limit(50)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const activities = snapshot.docs.map(doc => {
        const data = doc.data();
        let message = `Order ${doc.id.substring(doc.id.length-6).toUpperCase()} updated.`;
        if (data.status === 'pending') message = `New order placed at ${data.restaurantName || 'Restaurant'}`;
        if (data.status === 'accepted') message = `Order accepted by ${data.restaurantName || 'Restaurant'}`;
        if (data.status === 'ready') message = `Order ready for pickup at ${data.restaurantName || 'Restaurant'}`;
        if (data.status === 'picked-up') message = `Agent ${data.deliveryAgentName || ''} picked up order.`;
        if (data.status === 'delivered') message = `Order successfully delivered to customer.`;

        return {
          id: doc.id,
          message,
          timestamp: data.createdAt?.toDate ? data.createdAt.toDate() : new Date(),
        };
      });
      setFeed(activities);
    });

    return () => unsubscribe();
  }, []);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="p-4 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
        <h3 className="font-extrabold text-[#1A1208] flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
          Live Activity Radar
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar h-[400px]">
        {feed.length === 0 ? (
          <div className="text-gray-400 text-sm italic text-center py-8">Waiting for network activity...</div>
        ) : (
          feed.map((item, idx) => (
            <div key={`${item.id}-${idx}`} className="flex gap-3 text-sm animate-fade-in-down border-b border-gray-50 pb-2">
              <div className="text-gray-400 text-xs font-mono w-12 pt-0.5">
                {item.timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
              </div>
              <div className="text-gray-700 flex-1">{item.message}</div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default ActivityFeed;
