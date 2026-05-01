import React from 'react';

const SkeletonCard = () => (
  <div style={{
    backgroundColor: 'white',
    borderRadius: '16px',
    overflow: 'hidden',
    border: '1px solid #F0EDE8',
  }}>
    <div className="animate-shimmer" style={{ height: '180px', width: '100%' }} />
    <div style={{ padding: '14px 16px' }}>
      <div className="animate-shimmer" style={{ height: '20px', width: '70%', marginBottom: '8px', borderRadius: '8px' }} />
      <div className="animate-shimmer" style={{ height: '14px', width: '50%', marginBottom: '10px', borderRadius: '6px' }} />
      <div className="animate-shimmer" style={{ height: '14px', width: '40%', borderRadius: '6px' }} />
    </div>
  </div>
);

export default SkeletonCard;
