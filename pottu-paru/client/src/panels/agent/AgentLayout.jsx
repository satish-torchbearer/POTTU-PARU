import React from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const AgentLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const navItems = [
    { name: 'Dashboard', path: '/agent/dashboard', icon: '📊' },
    { name: 'Pickups', path: '/agent/pickups', icon: '📍' },
    { name: 'Active', path: '/agent/active-delivery', icon: '🛵' },
    { name: 'History', path: '/agent/history', icon: '📝' },
    { name: 'Profile', path: '/agent/profile', icon: '👤' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col md:flex-row font-sans">
      
      {/* Sidebar for Desktop */}
      <aside className="hidden md:flex w-64 bg-white shadow-sm border-r border-gray-100 flex-col">
        <div className="p-6 border-b border-gray-100">
          <h1 className="text-2xl font-extrabold text-brand-primary tracking-tight">P² Agent</h1>
          <p className="text-sm text-gray-500 font-medium mt-1">Delivery Partner</p>
        </div>
        
        <nav className="flex-1 p-4 space-y-2">
          {navItems.map((item) => (
            <NavLink
              key={item.name}
              to={item.path}
              className={({ isActive }) => 
                `flex items-center gap-3 px-4 py-3 rounded-lg font-medium transition-colors ${
                  isActive ? 'bg-brand-light/30 text-brand-primary' : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`
              }
            >
              <span className="text-xl">{item.icon}</span>
              {item.name}
            </NavLink>
          ))}
        </nav>

        <div className="p-4 border-t border-gray-100">
          <div className="flex items-center gap-3 mb-4 px-2">
            <div className="w-10 h-10 rounded-full bg-brand-primary flex items-center justify-center text-white font-bold">
              {user?.name?.charAt(0) || 'A'}
            </div>
            <div>
              <div className="font-bold text-gray-900 text-sm">{user?.name}</div>
              <div className="text-xs text-gray-500">{user?.agentProfile?.vehicleType || 'Vehicle Pending'}</div>
            </div>
          </div>
          <button 
            onClick={handleLogout}
            className="w-full text-left px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 rounded-lg transition-colors flex items-center gap-2"
          >
            <span>🚪</span> Logout
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto pb-20 md:pb-0">
        <div className="md:hidden bg-white p-4 shadow-sm border-b border-gray-100 flex justify-between items-center sticky top-0 z-20">
          <h1 className="text-xl font-extrabold text-brand-primary">P² Agent</h1>
          <button onClick={handleLogout} className="text-sm font-bold text-gray-500 bg-gray-100 px-3 py-1.5 rounded-lg">Logout</button>
        </div>
        <Outlet />
      </main>

      {/* Bottom Nav for Mobile */}
      <nav className="md:hidden fixed bottom-0 w-full bg-white border-t border-gray-200 flex justify-around p-2 pb-safe z-30 shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.05)]">
        {navItems.map((item) => (
          <NavLink
            key={item.name}
            to={item.path}
            className={({ isActive }) => 
              `flex flex-col items-center p-2 rounded-lg min-w-[4rem] transition-colors ${
                isActive ? 'text-brand-primary' : 'text-gray-400 hover:text-gray-600'
              }`
            }
          >
            <span className={`text-2xl mb-1 ${item.name === 'Active' ? 'animate-bounce' : ''}`}>{item.icon}</span>
            <span className="text-[10px] font-bold uppercase tracking-wider">{item.name}</span>
          </NavLink>
        ))}
      </nav>

    </div>
  );
};

export default AgentLayout;
