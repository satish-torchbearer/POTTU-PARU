import React, { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';

const NAV_SECTIONS = [
  {
    title: 'OVERVIEW',
    items: [{ name: 'Dashboard', path: '/admin/dashboard', icon: '📊' }]
  },
  {
    title: 'PLATFORM',
    items: [
      { name: 'Restaurants', path: '/admin/restaurants', icon: '🏪' },
      { name: 'Users', path: '/admin/users', icon: '👥' },
      { name: 'Agents', path: '/admin/agents', icon: '🛵' },
      { name: 'Orders & Disputes', path: '/admin/orders', icon: '📦' }
    ]
  },
  {
    title: 'FINANCE',
    items: [
      { name: 'Commissions', path: '/admin/commissions', icon: '💰' },
      { name: 'Promo Codes', path: '/admin/promos', icon: '🎟️' }
    ]
  },
  {
    title: 'LOYALTY',
    items: [{ name: 'Coins Economy', path: '/admin/coins', icon: '🪙' }]
  },
  {
    title: 'TRUST',
    items: [{ name: 'Carbon Badges', path: '/admin/carbon', icon: '🌱' }]
  }
];

const AdminLayout = () => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-[#1A1208] text-white">
      {/* Logo */}
      <div className="h-16 flex items-center px-6 border-b border-gray-800">
        <span className="text-xl font-extrabold text-white tracking-tight flex items-center gap-2">
          Pottu Paru <span className="bg-[#E8640C] text-xs px-2 py-0.5 rounded text-white font-bold">P²</span>
        </span>
      </div>

      {/* Nav Links */}
      <div className="flex-1 overflow-y-auto py-6 px-4 space-y-8 custom-scrollbar">
        {NAV_SECTIONS.map((section, idx) => (
          <div key={idx}>
            <div className="text-[10px] font-bold text-gray-500 tracking-widest mb-3 px-3">
              {section.title}
            </div>
            <div className="space-y-1">
              {section.items.map((item) => (
                <NavLink
                  key={item.path}
                  to={item.path}
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 px-3 py-2.5 rounded-lg font-medium transition-colors ${
                      isActive 
                        ? 'bg-gray-800/50 text-white border-l-4 border-[#E8640C]' 
                        : 'text-gray-400 hover:text-white hover:bg-gray-800/30 border-l-4 border-transparent'
                    }`
                  }
                >
                  <span className="text-lg">{item.icon}</span>
                  {item.name}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Bottom Profile */}
      <div className="p-4 border-t border-gray-800 bg-black/20">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-10 h-10 rounded-full bg-[#E8640C] flex items-center justify-center text-white font-bold text-lg">
            {user?.name?.charAt(0).toUpperCase() || 'A'}
          </div>
          <div className="overflow-hidden">
            <div className="font-bold text-sm text-white truncate">{user?.name}</div>
            <div className="text-xs text-gray-400 truncate">Super Admin</div>
          </div>
        </div>
        <button 
          onClick={handleLogout}
          className="w-full py-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg text-sm font-bold transition-colors"
        >
          Logout
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F8F5F0] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-[260px] fixed inset-y-0 left-0 z-50">
        <SidebarContent />
      </aside>

      {/* Mobile Header & Hamburger */}
      <div className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-[#1A1208] text-white z-50 flex items-center justify-between px-4">
        <div className="font-extrabold text-lg flex items-center gap-2">
          Pottu Paru <span className="bg-[#E8640C] text-[10px] px-1.5 py-0.5 rounded">ADMIN</span>
        </div>
        <button onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)} className="text-2xl">
          {isMobileMenuOpen ? '✕' : '☰'}
        </button>
      </div>

      {/* Mobile Menu Drawer */}
      {isMobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40 flex">
          <div className="w-[260px] bg-[#1A1208] h-full pt-16 shadow-2xl">
            <SidebarContent />
          </div>
          <div className="flex-1 bg-black/50" onClick={() => setIsMobileMenuOpen(false)}></div>
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 lg:ml-[260px] pt-16 lg:pt-0 min-h-screen pb-12">
        <Outlet />
      </main>
    </div>
  );
};

export default AdminLayout;
