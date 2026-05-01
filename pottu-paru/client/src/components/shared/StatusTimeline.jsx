import React from 'react';

const STAGES = [
  { id: 'confirmed', label: 'Confirmed', icon: '✓' },
  { id: 'preparing', label: 'Preparing', icon: '👨‍🍳' },
  { id: 'ready', label: 'Ready', icon: '📦' },
  { id: 'picked-up', label: 'On the Way', icon: '🚴' },
  { id: 'delivered', label: 'Delivered', icon: '🎉' },
];

const StatusTimeline = ({ currentStatus }) => {
  const normalizedStatus = currentStatus === 'pending-restaurant-decision' ? 'picked-up' : currentStatus;
  const currentIndex = STAGES.findIndex(s => s.id === normalizedStatus);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0;

  return (
    <div style={{ width: '100%', padding: '24px 0 32px' }}>
      <div style={{
        position: 'relative',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        width: '100%',
      }}>
        {/* Background line */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          width: '100%',
          height: '3px',
          backgroundColor: '#EDE8E0',
          transform: 'translateY(-50%)',
          zIndex: 0,
          borderRadius: '2px',
        }} />

        {/* Active progress line */}
        <div style={{
          position: 'absolute',
          top: '50%',
          left: 0,
          height: '3px',
          backgroundColor: '#E8640C',
          transform: 'translateY(-50%)',
          zIndex: 0,
          borderRadius: '2px',
          width: `${(activeIndex / (STAGES.length - 1)) * 100}%`,
          transition: 'width 0.5s ease-in-out',
        }} />

        {/* Stage dots */}
        {STAGES.map((stage, index) => {
          const isCompleted = index < activeIndex;
          const isActive = index === activeIndex;

          return (
            <div key={stage.id} style={{
              position: 'relative',
              zIndex: 10,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
            }}>
              <div style={{
                width: '32px',
                height: '32px',
                borderRadius: '50%',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: isCompleted ? '0.85rem' : '0.8rem',
                fontWeight: 700,
                transition: 'all 0.3s ease',
                ...(isCompleted ? {
                  backgroundColor: '#E8640C',
                  color: 'white',
                } : isActive ? {
                  backgroundColor: '#E8640C',
                  color: 'white',
                  boxShadow: '0 0 0 4px #FFF0E6',
                } : {
                  backgroundColor: 'white',
                  color: '#9C9189',
                  border: '2px solid #EDE8E0',
                }),
              }}>
                {isCompleted ? (
                  <svg style={{ width: '16px', height: '16px' }} fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7" />
                  </svg>
                ) : (
                  index + 1
                )}
              </div>

              <span style={{
                position: 'absolute',
                top: '40px',
                fontSize: '0.7rem',
                fontWeight: isActive ? 700 : 500,
                whiteSpace: 'nowrap',
                color: isActive ? '#E8640C' : isCompleted ? '#1A1208' : '#9C9189',
                transition: 'color 0.3s ease',
              }}>
                {stage.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export default StatusTimeline;
