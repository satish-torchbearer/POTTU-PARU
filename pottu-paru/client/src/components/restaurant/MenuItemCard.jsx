import React from 'react';

const MenuItemCard = ({ item, onEdit, onDelete, onToggle }) => {
  return (
    <div className={`bg-white rounded-2xl border ${item.isAvailable ? 'border-gray-200 shadow-sm' : 'border-gray-200 opacity-60'} overflow-hidden transition-all flex flex-col`}>
      <div className="h-40 w-full bg-gray-100 relative">
        {item.image ? (
          <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-4xl">🍽️</div>
        )}
        {!item.isAvailable && (
          <div className="absolute inset-0 bg-white/60 flex items-center justify-center">
            <span className="bg-red-100 text-red-800 px-3 py-1 rounded-full text-xs font-bold uppercase border border-red-200 shadow-sm">Unavailable</span>
          </div>
        )}
        {item.isSignatureDish && (
          <div className="absolute top-2 right-2 bg-yellow-400 text-yellow-900 px-2 py-1 rounded text-xs font-bold shadow-md">
            ⭐ Signature
          </div>
        )}
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <div className="flex justify-between items-start mb-2">
          <h3 className="font-extrabold text-lg text-gray-900 line-clamp-1">{item.name}</h3>
          <div className="font-extrabold text-[#E8640C]">₹{item.price}</div>
        </div>
        
        <p className="text-sm text-gray-500 line-clamp-2 mb-3 flex-1">{item.description}</p>
        
        <div className="flex flex-wrap gap-1 mb-4">
          {item.dietaryTags?.slice(0,3).map(tag => (
            <span key={tag} className="bg-gray-100 text-gray-600 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">
              {tag.replace('-', ' ')}
            </span>
          ))}
          {item.carbonEstimate > 0 && (
            <span className="bg-green-50 text-green-700 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded flex items-center gap-1 border border-green-100">
              🌱 {item.carbonEstimate}g CO₂
            </span>
          )}
        </div>

        <div className="flex gap-2 pt-3 border-t border-gray-100 mt-auto">
          <button 
            onClick={onToggle}
            className={`flex-1 text-xs font-bold py-2 rounded-lg border ${item.isAvailable ? 'bg-white text-gray-700 hover:bg-gray-50' : 'bg-[#E8640C] text-white hover:bg-orange-600 border-transparent'}`}
          >
            {item.isAvailable ? 'Mark Unavailable' : 'Make Available'}
          </button>
          <button onClick={onEdit} className="px-3 py-2 bg-gray-100 text-gray-700 rounded-lg text-xs font-bold hover:bg-gray-200">✎</button>
          <button onClick={onDelete} className="px-3 py-2 bg-red-50 text-red-600 rounded-lg text-xs font-bold hover:bg-red-100">🗑</button>
        </div>
      </div>
    </div>
  );
};

export default MenuItemCard;
