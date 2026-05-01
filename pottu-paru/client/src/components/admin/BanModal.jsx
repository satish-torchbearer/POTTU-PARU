import React, { useState, useEffect } from 'react';
import { X, AlertTriangle, ShieldCheck } from 'lucide-react';

const BanModal = ({ isOpen, onClose, onConfirm, actionType, restaurantName }) => {
  const [reason, setReason] = useState('');

  useEffect(() => {
    if (isOpen) {
      setReason('');
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const isSuspend = actionType === 'suspend_restaurant';

  const handleSubmit = (e) => {
    e.preventDefault();
    onConfirm(reason);
  };

  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '16px'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '16px',
        width: '100%',
        maxWidth: '480px',
        padding: '28px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.2)',
        boxSizing: 'border-box',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'space-between',
          marginBottom: '16px'
        }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px'
          }}>
            <span style={{ fontSize: '1.5rem' }}>{isSuspend ? '⚠️' : '✅'}</span>
            <div>
              <h3 style={{
                margin: 0,
                fontSize: '1.1rem',
                fontWeight: 700,
                color: '#1A1208'
              }}>{isSuspend ? 'Suspend Restaurant' : 'Reactivate Restaurant'}</h3>
              <p style={{
                margin: '2px 0 0',
                fontSize: '0.8rem',
                color: '#9C9189'
              }}>{restaurantName}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              cursor: 'pointer',
              fontSize: '1.2rem',
              color: '#9C9189',
              padding: '4px',
              flexShrink: 0
            }}>✕</button>
        </div>

        {/* Description */}
        <p style={{
          fontSize: '0.875rem',
          color: '#5C5249',
          lineHeight: 1.6,
          marginBottom: '20px'
        }}>
          {isSuspend 
            ? 'Suspending this restaurant will immediately hide their profile from the public app and stop all active order flows.'
            : 'Are you sure you want to reactivate this restaurant? This will restore their public listing and re-enable merchant dashboard access.'}
        </p>

        {isSuspend ? (
          <div style={{ marginBottom: '20px' }}>
            <label style={{
              display: 'block',
              fontSize: '0.8rem',
              fontWeight: 600,
              color: '#5C5249',
              marginBottom: '8px',
              textTransform: 'uppercase',
              letterSpacing: '0.05em'
            }}>
              Reason for Suspension *
            </label>
            <textarea
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Provide a detailed reason..."
              rows={4}
              style={{
                width: '100%',
                padding: '12px',
                border: '1.5px solid #EDE8E0',
                borderRadius: '10px',
                fontSize: '0.875rem',
                color: '#1A1208',
                resize: 'vertical',
                outline: 'none',
                fontFamily: 'inherit',
                boxSizing: 'border-box'
              }}
            />
          </div>
        ) : null}

        {/* Notice */}
        <div style={{
          backgroundColor: isSuspend ? '#FEF3DC' : '#E8F5EE',
          border: `1px solid ${isSuspend ? '#F5A623' : '#2D6A4F'}`,
          borderRadius: '8px',
          padding: '10px 14px',
          marginBottom: '24px',
          display: 'flex',
          gap: '8px',
          alignItems: 'flex-start'
        }}>
          <span style={{ fontSize: '0.9rem', flexShrink: 0 }}>{isSuspend ? '⚠️' : '✅'}</span>
          <p style={{
            margin: 0,
            fontSize: '0.8rem',
            color: isSuspend ? '#B45309' : '#2D6A4F',
            lineHeight: 1.5
          }}>
            {isSuspend 
              ? 'The restaurant owner will be notified. Their merchant panel access will be restricted.'
              : 'The restaurant status will be updated to "Active" across the platform instantly.'}
          </p>
        </div>

        {/* Action buttons */}
        <div style={{
          display: 'flex',
          gap: '12px',
          justifyContent: 'flex-end'
        }}>
          <button
            onClick={onClose}
            style={{
              padding: '10px 20px',
              backgroundColor: 'white',
              color: '#5C5249',
              border: '1.5px solid #EDE8E0',
              borderRadius: '10px',
              cursor: 'pointer',
              fontSize: '0.875rem',
              fontWeight: 600
            }}>Cancel</button>
          <button
            onClick={() => onConfirm(reason)}
            disabled={isSuspend && !reason.trim()}
            style={{
              padding: '10px 20px',
              backgroundColor: (!isSuspend || reason.trim())
                ? (isSuspend ? '#D62828' : '#2D6A4F') : '#EDE8E0',
              color: (!isSuspend || reason.trim())
                ? 'white' : '#9C9189',
              border: 'none',
              borderRadius: '10px',
              cursor: (!isSuspend || reason.trim())
                ? 'pointer' : 'not-allowed',
              fontSize: '0.875rem',
              fontWeight: 600,
              whiteSpace: 'nowrap'
            }}>
            {isSuspend ? 'Confirm Suspension' : 'Confirm Reactivation'}
          </button>
        </div>
      </div>
    </div>
  );
};

export default BanModal;
