import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import useAuth from '../../hooks/useAuth';
import { useCart } from '../../context/CartContext';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const { getItemCount } = useCart();
  const navigate = useNavigate();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const cartItemCount = getItemCount();

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Logo */}
          <div className="flex items-center">
            <Link to="/" className="flex-shrink-0 flex items-center gap-2">
              <span className="text-2xl font-extrabold text-brand-primary tracking-tight">P²</span>
              <span className="font-bold text-gray-900 hidden sm:block tracking-tight text-lg">Pottu Paru</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden sm:flex sm:items-center sm:space-x-8">
            <Link to="/" className="text-gray-600 hover:text-brand-primary font-medium transition-colors">
              Home
            </Link>
            <Link to="/restaurants" className="text-gray-600 hover:text-brand-primary font-medium transition-colors">
              Restaurants
            </Link>

            <div className="flex items-center space-x-4 border-l border-gray-200 pl-6 ml-2">
              
              {/* Cart Icon */}
              <button 
                onClick={() => navigate('/cart')}
                className="relative p-2 text-gray-500 hover:text-brand-primary transition-colors flex items-center justify-center mr-2"
                aria-label="View Cart"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                </svg>
                {cartItemCount > 0 && (
                  <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center translate-x-1 -translate-y-1">
                    {cartItemCount}
                  </span>
                )}
              </button>

              {isAuthenticated ? (
                <>
                  <span className="text-sm text-gray-500">
                    Hi, <strong className="text-gray-900">{user?.name?.split(' ')[0]}</strong>
                  </span>
                  <span className="bg-brand-light text-brand-primary px-2.5 py-0.5 rounded-full text-xs font-bold uppercase tracking-wider">
                    {user?.role}
                  </span>
                  
                  {/* Desktop Dropdown (simulated with links) */}
                  <Link to="/orders" className="text-gray-500 hover:text-gray-900 text-sm font-medium transition-colors">
                    My Orders
                  </Link>

                  <button 
                    onClick={handleLogout}
                    className="text-gray-500 hover:text-red-600 text-sm font-medium transition-colors"
                  >
                    Logout
                  </button>
                </>
              ) : (
                <>
                  <Link to="/login" className="text-gray-600 hover:text-gray-900 font-medium transition-colors">
                    Login
                  </Link>
                  <Link to="/register" className="bg-brand-primary hover:bg-brand-dark text-white px-4 py-2 rounded-lg font-medium transition-colors shadow-sm hover:shadow-md">
                    Register
                  </Link>
                </>
              )}
            </div>
          </div>

          {/* Mobile menu and cart button */}
          <div className="flex items-center sm:hidden gap-2">
            {/* Mobile Cart Icon */}
            <button 
              onClick={() => navigate('/cart')}
              className="relative p-2 text-gray-500 hover:text-brand-primary transition-colors"
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              {cartItemCount > 0 && (
                <span className="absolute top-0 right-0 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center translate-x-0 -translate-y-0">
                  {cartItemCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="inline-flex items-center justify-center p-2 rounded-md text-gray-400 hover:text-gray-500 hover:bg-gray-100 focus:outline-none focus:ring-2 focus:ring-inset focus:ring-brand-primary"
            >
              <span className="sr-only">Open main menu</span>
              {/* Hamburger icon */}
              <svg className={`${isMobileMenuOpen ? 'hidden' : 'block'} h-6 w-6`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              {/* Close icon */}
              <svg className={`${isMobileMenuOpen ? 'block' : 'hidden'} h-6 w-6`} xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu */}
      <div className={`${isMobileMenuOpen ? 'block' : 'hidden'} sm:hidden bg-white border-b border-gray-200`}>
        <div className="pt-2 pb-3 space-y-1">
          <Link to="/" className="block px-4 py-2 text-base font-medium text-gray-700 hover:text-brand-primary hover:bg-gray-50">
            Home
          </Link>
          <Link to="/restaurants" className="block px-4 py-2 text-base font-medium text-gray-700 hover:text-brand-primary hover:bg-gray-50">
            Restaurants
          </Link>
        </div>
        <div className="pt-4 pb-4 border-t border-gray-200">
          {isAuthenticated ? (
            <div className="px-4 space-y-3">
              <div>
                <div className="text-base font-medium text-gray-800">{user?.name}</div>
                <div className="text-sm font-medium text-gray-500">{user?.email}</div>
              </div>
              <div className="flex items-center gap-2">
                 <span className="bg-brand-light text-brand-primary px-2 py-0.5 rounded text-xs font-bold uppercase">{user?.role}</span>
              </div>
              <Link to="/orders" className="block w-full text-left px-4 py-2 text-base font-medium text-gray-700 hover:bg-gray-50 rounded-md">
                My Orders
              </Link>
              <button 
                onClick={handleLogout}
                className="block w-full text-left px-4 py-2 text-base font-medium text-red-600 hover:bg-red-50 rounded-md"
              >
                Logout
              </button>
            </div>
          ) : (
            <div className="px-4 space-y-2 flex flex-col">
              <Link to="/login" className="block text-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-base font-medium text-gray-700 bg-white hover:bg-gray-50">
                Login
              </Link>
              <Link to="/register" className="block text-center px-4 py-2 border border-transparent rounded-md shadow-sm text-base font-medium text-white bg-brand-primary hover:bg-brand-dark">
                Register
              </Link>
            </div>
          )}
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
