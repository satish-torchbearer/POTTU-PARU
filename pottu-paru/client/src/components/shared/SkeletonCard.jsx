import React from 'react';

const SkeletonCard = () => {
  return (
    <div className="bg-white rounded-xl shadow-sm overflow-hidden animate-pulse">
      {/* Image skeleton */}
      <div className="w-full aspect-video bg-gray-200"></div>
      
      {/* Content skeleton */}
      <div className="p-4 space-y-3">
        {/* Title and rating */}
        <div className="flex justify-between items-start">
          <div className="h-5 bg-gray-200 rounded w-2/3"></div>
          <div className="h-5 bg-gray-200 rounded w-12"></div>
        </div>
        
        {/* Cuisine pills */}
        <div className="flex gap-2">
          <div className="h-4 bg-gray-200 rounded-full w-16"></div>
          <div className="h-4 bg-gray-200 rounded-full w-20"></div>
        </div>
        
        <div className="pt-2 flex gap-2">
           <div className="h-5 bg-gray-200 rounded-full w-24"></div>
           <div className="h-5 bg-gray-200 rounded-full w-16"></div>
        </div>
      </div>
    </div>
  );
};

export default SkeletonCard;
