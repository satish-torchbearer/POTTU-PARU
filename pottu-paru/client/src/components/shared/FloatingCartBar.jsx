import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useCart } from '../../context/CartContext';

const FloatingCartBar = () => {
  const { getItemCount, getSubtotal, cart } = useCart();
  const navigate = useNavigate();
  const count = getItemCount();
  
  if (count === 0) return null;

  return (
    <div style={{
      position: 'fixed',
      bottom: '16px',
      left: '16px',
      right: '16px',
      zIndex: 50,
      maxWidth: '400px',
    }}>
      <div style={{
        backgroundColor: '#E8640C',
        color: '#fff',
        borderRadius: '16px',
        boxShadow: '0 8px 32px rgba(232,100,12,0.35)',
        padding: '14px 16px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: '12px',
      }}>
        <div style={{ minWidth: 0 }}>
          <span style={{
            fontSize: '0.9rem',
            fontWeight: 600,
          }}>{count} item{count > 1 ? 's' : ''}</span>
          <div style={{
            fontSize: '0.75rem',
            opacity: 0.85,
            maxWidth: '160px',
            overflow: 'hidden',
            textOverflow: 'ellipsis',
            whiteSpace: 'nowrap',
          }}>From {cart.restaurantName}</div>
        </div>
        
        <button 
          onClick={() => navigate('/cart')}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            backgroundColor: '#fff',
            color: '#E8640C',
            padding: '8px 16px',
            borderRadius: '10px',
            fontWeight: 700,
            border: 'none',
            cursor: 'pointer',
            fontFamily: 'inherit',
            fontSize: '0.875rem',
            flexShrink: 0,
            boxShadow: '0 2px 8px rgba(0,0,0,0.1)',
            transition: 'transform 0.1s',
          }}
          onMouseDown={(e) => e.currentTarget.style.transform = 'scale(0.97)'}
          onMouseUp={(e) => e.currentTarget.style.transform = 'scale(1)'}
        >
          View Cart → ₹{getSubtotal()}
        </button>
      </div>
    </div>
  );
};

export default FloatingCartBar;
