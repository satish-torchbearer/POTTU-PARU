import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const RestaurantLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/restaurant/dashboard', icon: '📊' },
    { name: 'Orders', path: '/restaurant/orders', icon: '🛎️' },
    { name: 'Menu', path: '/restaurant/menu', icon: '📋' },
    { name: 'Kitchen Cam', path: '/restaurant/kitchen-cam', icon: '📹' },
    { name: 'Chef Profile', path: '/restaurant/chef-profile', icon: '👨‍🍳' },
    { name: 'Meal Plans', path: '/restaurant/meal-plans', icon: '🍱' },
    { name: 'Analytics', path: '/restaurant/analytics', icon: '📈' },
  ];

  return (
    <div className="min-h-screen bg-[#FDF6EC] flex flex-col md:flex-row font-sans">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 bg-[#1A1208] text-white flex-col shadow-xl z-20">
        <div className="p-6 border-b border-gray-800">
          <h1 className="text-2xl font-extrabold text-[#E8640C] tracking-tight flex items-center gap-2">
            <span>🥘</span> Pottu Paru
          </h1>
          <p className="text-xs text-gray-400 font-medium mt-1 uppercase tracking-widest">Restaurant Partner</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto custom-scrollbar">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-all duration-200 ${
                  isActive ? 'bg-[#E8640C] text-white shadow-lg shadow-[#E8640C]/20' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-800 bg-[#1A1208] relative z-30">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-gray-800 border border-gray-700 flex items-center justify-center text-white font-bold shrink-0">
              {user?.name?.charAt(0) || 'R'}
            </div>
            <div className="truncate">
              <div className="font-bold text-white text-sm truncate">{user?.name}</div>
              <div className="text-xs text-[#2D6A4F] font-bold">● Online</div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 text-sm font-medium text-red-400 hover:bg-red-900/30 rounded-lg transition-colors flex items-center gap-2"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0 relative z-10">
        <div className="md:hidden bg-[#1A1208] p-4 shadow-sm border-b border-gray-800 flex justify-between items-center sticky top-0 z-20 text-white">
          <h1 className="text-xl font-extrabold text-[#E8640C]">Pottu Paru</h1>
          <button onClick={handleLogout} className="text-sm font-bold text-gray-300 bg-gray-800 px-3 py-1.5 rounded-lg">Logout</button>
        </div>
        <Outlet />
      </main>

      {/* Bottom Nav for Mobile */}
      <nav className="md:hidden fixed bottom-0 w-full bg-[#1A1208] border-t border-gray-800 flex justify-around p-2 pb-safe z-30 shadow-[0_-4px_20px_rgba(0,0,0,0.3)] overflow-x-auto custom-scrollbar">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) => 
              `flex flex-col items-center p-2 rounded-lg min-w-[4.5rem] transition-colors ${
                isActive ? 'text-[#E8640C]' : 'text-gray-500 hover:text-gray-300'
              }`
            }
          >
            <span className="text-xl mb-1">{item.icon}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider">{item.name.split(' ')[0]}</span>
          </NavLink>
        ))}
      </nav>

    </div>
  );
};

export default RestaurantLayout;
