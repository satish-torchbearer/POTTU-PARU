import React from 'react';

const DietaryWarningModal = ({ flaggedItems, onProceed, onCancel }) => {
  return (
    <div style={{
      position: 'fixed',
      inset: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      zIndex: 50,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '16px',
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '20px',
        width: '100%',
        maxWidth: '440px',
        boxShadow: '0 20px 60px rgba(0,0,0,0.25)',
        overflow: 'hidden',
        animation: 'fadeInUp 0.3s ease forwards',
      }}>
        <div style={{ padding: '28px 24px' }}>
          {/* Warning icon */}
          <div style={{
            width: '64px',
            height: '64px',
            backgroundColor: '#FEF2F2',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 16px',
            fontSize: '1.75rem',
          }}>⚠️</div>

          <h2 style={{
            fontSize: '1.375rem',
            fontWeight: 800,
            textAlign: 'center',
            color: '#1A1208',
            marginBottom: '8px',
          }}>Dietary Warning</h2>

          <p style={{
            textAlign: 'center',
            color: '#5C5249',
            marginBottom: '24px',
            fontSize: '0.85rem',
            lineHeight: 1.5,
          }}>
            Based on your AI Dietary Profile, the following items may not be suitable:
          </p>

          {/* Flagged items */}
          <div style={{
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
            marginBottom: '28px',
            maxHeight: '200px',
            overflowY: 'auto',
            paddingRight: '4px',
          }}>
            {flaggedItems.map((item, idx) => (
              <div key={idx} style={{
                backgroundColor: '#FEF2F2',
                padding: '12px 14px',
                borderRadius: '10px',
                border: '1px solid #FECACA',
              }}>
                <div style={{
                  fontWeight: 700,
                  color: '#1A1208',
                  marginBottom: '4px',
                  fontSize: '0.9rem',
                }}>{item.name}</div>
                <div style={{
                  fontSize: '0.75rem',
                  color: '#B91C1C',
                  lineHeight: 1.4,
                }}>{item.reason}</div>
              </div>
            ))}
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={onCancel}
              style={{
                flex: 1,
                padding: '14px',
                borderRadius: '12px',
                fontWeight: 700,
                color: '#5C5249',
                backgroundColor: '#F8F5F0',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                transition: 'background 0.15s',
              }}
            >Cancel Order</button>
            <button
              onClick={onProceed}
              style={{
                flex: 1,
                padding: '14px',
                borderRadius: '12px',
                fontWeight: 700,
                color: 'white',
                backgroundColor: '#D62828',
                border: 'none',
                cursor: 'pointer',
                fontFamily: 'inherit',
                fontSize: '0.9rem',
                transition: 'background 0.15s',
              }}
            >Proceed Anyway</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DietaryWarningModal;
