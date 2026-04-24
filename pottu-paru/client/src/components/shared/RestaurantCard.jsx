import React from 'react';
import { Link } from 'react-router-dom';
import Badge from './Badge';

const RestaurantCard = ({ restaurant }) => {
  return (
    <Link 
      to={`/restaurants/${restaurant._id}`}
      className="bg-white rounded-xl shadow-sm hover:shadow-md hover:scale-[1.01] transition-all duration-200 overflow-hidden flex flex-col h-full border border-gray-100"
    >
      <div className="relative">
        <img 
          src={restaurant.coverImage || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=600&h=400&fit=crop'} 
          alt={restaurant.name}
          className="w-full aspect-video object-cover"
        />
        {/* Always shown offline prices badge */}
        <div className="absolute top-3 left-3">
          <span className="bg-brand-primary text-white text-xs font-bold px-2 py-1 rounded-md shadow-sm">
            Offline Prices
          </span>
        </div>
      </div>
      
      <div className="p-4 flex flex-col flex-grow">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-bold text-lg text-gray-900 leading-tight line-clamp-1">{restaurant.name}</h3>
          <div className="flex items-center bg-green-100 px-1.5 py-0.5 rounded text-green-800 text-sm font-semibold ml-2 shrink-0">
            <span className="mr-1">★</span> {restaurant.rating.toFixed(1)}
          </div>
        </div>
        
        <div className="flex flex-wrap gap-1.5 mb-3">
          {restaurant.cuisineTypes.map((cuisine, index) => (
            <span key={index} className="text-xs text-gray-500 bg-gray-50 px-2 py-0.5 rounded-full border border-gray-200">
              {cuisine}
            </span>
          ))}
        </div>
        
        <div className="mt-auto pt-3 border-t border-gray-100 flex items-center justify-between">
          <div className="flex gap-2">
             <Badge 
               label={restaurant.isOpen ? 'Open' : 'Closed'} 
               variant={restaurant.isOpen ? 'success' : 'error'} 
             />
             <Badge 
               label={`${restaurant.estimatedDeliveryTime || 30} min`} 
               variant="gray" 
             />
          </div>
          {/* Distance Mock */}
          <span className="text-xs text-gray-500 font-medium">1.2 km</span>
        </div>
      </div>
    </Link>
  );
};

export default RestaurantCard;
