import React from 'react';
import { Link } from 'react-router-dom';

const AlertsPanel = ({ alerts }) => {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-red-100 h-full">
      <h3 className="font-extrabold text-[#1A1208] mb-4 flex items-center gap-2">
        <span className="text-red-500">⚠️</span> Action Needed
      </h3>
      
      <div className="space-y-3">
        {alerts.pendingApprovals > 0 ? (
          <Link to="/admin/restaurants?status=pending" className="block bg-orange-50 p-3 rounded-lg border border-orange-100 hover:bg-orange-100 transition-colors">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-orange-800">Pending Restaurants</span>
              <span className="bg-orange-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{alerts.pendingApprovals}</span>
            </div>
          </Link>
        ) : (
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 flex justify-between items-center opacity-60">
            <span className="text-sm font-bold text-gray-500">Pending Restaurants</span>
            <span className="bg-gray-200 text-gray-500 text-xs font-bold px-2 py-0.5 rounded-full">0</span>
          </div>
        )}

        {alerts.openDisputes > 0 ? (
          <Link to="/admin/orders?status=disputed" className="block bg-red-50 p-3 rounded-lg border border-red-100 hover:bg-red-100 transition-colors">
            <div className="flex justify-between items-center">
              <span className="text-sm font-bold text-red-800">Open Disputes</span>
              <span className="bg-red-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">{alerts.openDisputes}</span>
            </div>
          </Link>
        ) : (
          <div className="bg-gray-50 p-3 rounded-lg border border-gray-100 flex justify-between items-center opacity-60">
            <span className="text-sm font-bold text-gray-500">Open Disputes</span>
            <span className="bg-gray-200 text-gray-500 text-xs font-bold px-2 py-0.5 rounded-full">0</span>
          </div>
        )}
      </div>
    </div>
  );
};

export default AlertsPanel;
