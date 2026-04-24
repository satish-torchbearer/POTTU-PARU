import React from 'react';
import { useNavigate, useParams } from 'react-router-dom';

const RestaurantDetailPlaceholder = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center max-w-md bg-white p-8 rounded-xl shadow-sm border border-gray-100">
        <div className="text-5xl mb-6">🚧</div>
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Coming in Task 03</h1>
        <p className="text-gray-500 mb-6">
          The detailed view for restaurant ID <code className="bg-gray-100 px-1 py-0.5 rounded text-sm text-brand-primary">{id}</code> is currently under construction. Check back soon!
        </p>
        <button 
          onClick={() => navigate(-1)}
          className="px-6 py-2 bg-brand-primary text-white rounded-lg font-medium hover:bg-brand-dark transition-colors"
        >
          Go Back
        </button>
      </div>
    </div>
  );
};

export default RestaurantDetailPlaceholder;
