import React, { useState, useEffect, useRef } from 'react';
import { io } from 'socket.io-client';

const ActivityFeed = () => {
  const [feed, setFeed] = useState([]);
  const feedEndRef = useRef(null);

  useEffect(() => {
    const socket = io(import.meta.env.VITE_API_URL || 'http://localhost:5000', {
      withCredentials: true
    });

    // Assume admin joins 'admin' room implicitly or backend adds admin users to it.
    // In our backend, socketHandler might not explicitly have logic to join 'admin' room on connection.
    // Let's emit an event to join admin room.
    socket.emit('join_room', { type: 'admin', id: 'admin' });

    socket.on('admin:activity_feed', (data) => {
      setFeed(prev => {
        const newFeed = [data, ...prev].slice(0, 50); // Keep last 50
        return newFeed;
      });
    });

    return () => socket.disconnect();
  }, []);

  useEffect(() => {
    // If we wanted auto scroll down, but newest is at top, so no scroll needed.
  }, [feed]);

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 h-full flex flex-col">
      <div className="p-4 border-b border-gray-100 bg-gray-50 rounded-t-2xl">
        <h3 className="font-extrabold text-[#1A1208] flex items-center gap-2">
          <span className="relative flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-green-500"></span>
          </span>
          Live Activity
        </h3>
      </div>
      <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar h-[400px]">
        {feed.length === 0 ? (
          <div className="text-gray-400 text-sm italic text-center py-8">Waiting for activity...</div>
        ) : (
          feed.map((item, idx) => (
            <div key={idx} className="flex gap-3 text-sm animate-fade-in-down border-b border-gray-50 pb-2">
              <div className="text-gray-400 text-xs font-mono w-12 pt-0.5">
                {new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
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
