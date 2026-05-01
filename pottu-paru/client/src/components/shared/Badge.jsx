import React from 'react';

const Badge = ({ label, variant = 'gray' }) => {
  const styles = {
    brand:   { background: '#FFF0E6', color: '#E8640C' },
    success: { background: '#E8F5EE', color: '#2D6A4F' },
    warning: { background: '#FEF3DC', color: '#B45309' },
    gray:    { background: '#F0EDE8', color: '#5C5249' },
    error:   { background: '#FDEAEA', color: '#D62828' },
  };

  const s = styles[variant] || styles.gray;

  return (
    <span
      className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
      style={s}
    >
      {label}
    </span>
  );
};

export default Badge;
