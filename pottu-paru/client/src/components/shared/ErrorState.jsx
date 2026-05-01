import React from 'react';

const ErrorState = ({ title = 'Something went wrong', message = 'Please try again later.', onRetry }) => {
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      padding: '48px 24px', textAlign: 'center', minHeight: 300,
    }}>
      <div style={{
        width: 64, height: 64, borderRadius: '50%', backgroundColor: '#FEF2F2',
        display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 20,
        fontSize: '1.75rem',
      }}>
        ⚠️
      </div>
      <h3 style={{ fontSize: '1.125rem', fontWeight: 600, color: '#1A1208', marginBottom: 8 }}>
        {title}
      </h3>
      <p style={{ fontSize: '0.875rem', color: '#5C5249', maxWidth: 360, lineHeight: 1.5 }}>
        {message}
      </p>
      {onRetry && (
        <button
          onClick={onRetry}
          style={{
            marginTop: 20, padding: '10px 28px',
            border: '2px solid #E8640C', color: '#E8640C', backgroundColor: 'transparent',
            borderRadius: 10, fontWeight: 600, fontSize: '0.875rem',
            cursor: 'pointer', fontFamily: 'inherit',
          }}
        >
          Try Again
        </button>
      )}
    </div>
  );
};

export default ErrorState;
