import React from 'react';

const RestaurantDrawer = ({ restaurant, onClose, onApprove, onSuspend, onReactivate }) => {
  if (!restaurant) return null;

  const { stats } = restaurant;

  return (
    <>
      <div className="fixed inset-0 bg-black/40 z-40 transition-opacity" onClick={onClose}></div>
      <div className="fixed inset-y-0 right-0 w-full md:w-[480px] bg-white shadow-2xl z-50 transform transition-transform duration-300 ease-in-out flex flex-col">
        
        {/* Header */}
        <div className="p-6 border-b border-gray-100 flex justify-between items-start bg-gray-50">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <h2 className="text-2xl font-extrabold text-[#1A1208]">{restaurant.name}</h2>
              {restaurant.isApproved ? (
                restaurant.isActive ? 
                  <span className="bg-green-100 text-green-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Active</span> :
                  <span className="bg-red-100 text-red-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Suspended</span>
              ) : (
                <span className="bg-amber-100 text-amber-700 text-[10px] font-bold px-2 py-0.5 rounded uppercase">Pending Approval</span>
              )}
            </div>
            <p className="text-gray-500 text-sm">{restaurant.address?.street}, {restaurant.address?.city}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-900 text-2xl font-bold leading-none">&times;</button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-8 custom-scrollbar">
          
          {/* Owner Info */}
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Owner Information</h3>
            <div className="bg-gray-50 p-4 rounded-xl border border-gray-100">
              <div className="font-bold text-gray-900 mb-1">{restaurant.ownerId?.name || 'N/A'}</div>
              <div className="text-sm text-gray-600 flex justify-between">
                <span>✉️ {restaurant.ownerId?.email}</span>
                <span>📞 {restaurant.ownerId?.phone}</span>
              </div>
            </div>
          </div>

          {/* Stats */}
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Performance Stats</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="border border-gray-200 p-4 rounded-xl">
                <div className="text-xs text-gray-500 font-bold mb-1">Total Orders</div>
                <div className="text-xl font-extrabold text-[#1A1208]">{stats?.totalOrders || 0}</div>
              </div>
              <div className="border border-gray-200 p-4 rounded-xl">
                <div className="text-xs text-gray-500 font-bold mb-1">Total Revenue</div>
                <div className="text-xl font-extrabold text-[#1A1208]">₹{stats?.totalRevenue?.toLocaleString() || 0}</div>
              </div>
              <div className="border border-gray-200 p-4 rounded-xl col-span-2 bg-orange-50">
                <div className="text-xs text-orange-800 font-bold mb-1">Commission Paid to Platform</div>
                <div className="text-2xl font-extrabold text-[#E8640C]">₹{stats?.commissionPaid?.toLocaleString() || 0}</div>
                <div className="text-[10px] text-orange-600 font-bold mt-1">Current Rate: {restaurant.commissionRate || 15}%</div>
              </div>
            </div>
          </div>

          {/* Trust Features */}
          <div>
            <h3 className="text-xs font-bold text-gray-400 uppercase tracking-widest mb-3">Trust & Profile Features</h3>
            <div className="space-y-2">
              <div className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                <span className="text-sm font-bold text-gray-700">Kitchen Cam</span>
                {restaurant.kitchenCamUrl ? <span className="text-green-600 text-sm font-bold">Configured ✅</span> : <span className="text-gray-400 text-sm font-bold">Not Setup ❌</span>}
              </div>
              <div className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                <span className="text-sm font-bold text-gray-700">Chef Profile</span>
                {restaurant.chefProfile?.name ? <span className="text-green-600 text-sm font-bold">Configured ✅</span> : <span className="text-gray-400 text-sm font-bold">Not Setup ❌</span>}
              </div>
              <div className="flex justify-between items-center p-3 border border-gray-100 rounded-lg">
                <span className="text-sm font-bold text-gray-700">Green Badge</span>
                {restaurant.hasGreenBadge ? <span className="text-green-600 text-sm font-bold">Awarded 🌱</span> : <span className="text-gray-400 text-sm font-bold">None</span>}
              </div>
            </div>
          </div>

        </div>

        {/* Actions Footer */}
        <div className="p-6 border-t border-gray-100 bg-gray-50 space-y-3">
          {!restaurant.isApproved && (
            <button onClick={() => onApprove(restaurant._id)} className="w-full bg-[#E8640C] text-white font-bold py-3 rounded-xl shadow-md hover:bg-orange-600 transition-colors">
              Approve Restaurant
            </button>
          )}
          {restaurant.isApproved && restaurant.isActive && (
            <button onClick={() => onSuspend(restaurant._id)} className="w-full bg-red-100 text-red-700 font-bold py-3 rounded-xl hover:bg-red-200 transition-colors">
              Suspend Restaurant
            </button>
          )}
          {restaurant.isApproved && !restaurant.isActive && (
            <button onClick={() => onReactivate(restaurant._id)} className="w-full bg-green-600 text-white font-bold py-3 rounded-xl shadow-md hover:bg-green-700 transition-colors">
              Reactivate Restaurant
            </button>
          )}
        </div>

      </div>
    </>
  );
};

export default RestaurantDrawer;
