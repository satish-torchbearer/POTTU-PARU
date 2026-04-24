import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

const FloatingCartBar = () => {
  const { getItemCount, getSubtotal, cart } = useCart();
  const navigate = useNavigate();

  const count = getItemCount();
  
  if (count === 0) return null;

  return (
    <div className="fixed bottom-0 left-0 right-0 z-50 p-4 transform transition-transform duration-300 translate-y-0 sm:bottom-4 sm:left-auto sm:right-4 sm:w-96">
      <div className="bg-brand-primary text-white rounded-xl shadow-2xl p-4 flex items-center justify-between">
        <div className="flex flex-col">
          <span className="text-sm font-medium opacity-90">{count} item{count > 1 ? 's' : ''}</span>
          <span className="text-sm opacity-90 truncate max-w-[150px]">From {cart.restaurantName}</span>
        </div>
        
        <button 
          onClick={() => navigate('/cart')}
          className="flex items-center gap-2 bg-white text-brand-primary px-4 py-2 rounded-lg font-bold hover:bg-brand-light transition-colors"
        >
          <span>View Cart</span>
          <span className="text-sm">→</span>
          <span className="ml-1">₹{getSubtotal()}</span>
        </button>
      </div>
    </div>
  );
};

export default FloatingCartBar;
