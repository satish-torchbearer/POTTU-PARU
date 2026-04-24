import React from 'react';

const Badge = ({ label, variant = 'gray' }) => {
  const variants = {
    brand: 'bg-brand-primary text-white',
    success: 'bg-green-100 text-green-800',
    warning: 'bg-yellow-100 text-yellow-800',
    gray: 'bg-gray-100 text-gray-800',
    error: 'bg-red-100 text-red-800',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
        variants[variant] || variants.gray
      }`}
    >
      {label}
    </span>
  );
};

export default Badge;
