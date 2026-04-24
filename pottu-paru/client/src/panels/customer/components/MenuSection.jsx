import React, { useState } from 'react';
import { useCart } from '../../../context/CartContext';

const DIETARY_FILTERS = ['All', 'Veg', 'Non-Veg', 'Jain', 'Vegan'];

const MenuSection = ({ menuByCategory, restaurantId, restaurantName, activeDietary, onDietaryChange }) => {
  const { addItem, updateQuantity, getItemQuantity } = useCart();
  const [activeTab, setActiveTab] = useState(menuByCategory[0]?.category || '');
  const [showSafeOnly, setShowSafeOnly] = useState(false);

  const scrollToCategory = (category) => {
    setActiveTab(category);
    const element = document.getElementById(`category-${category}`);
    if (element) {
      // Offset for sticky headers
      const yOffset = -140; 
      const y = element.getBoundingClientRect().top + window.pageYOffset + yOffset;
      window.scrollTo({ top: y, behavior: 'smooth' });
    }
  };

  const getDietaryIcon = (tags = []) => {
    if (tags.includes('veg') || tags.includes('jain') || tags.includes('vegan')) {
      return <div className="w-3 h-3 rounded-full border border-green-600 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-green-600 rounded-full"></div></div>;
    }
    if (tags.includes('non-veg')) {
      return <div className="w-3 h-3 rounded-full border border-red-600 flex items-center justify-center"><div className="w-1.5 h-1.5 bg-red-600 rounded-full"></div></div>;
    }
    return null;
  };

  if (!menuByCategory || menuByCategory.length === 0) {
    return (
      <div className="py-12 text-center text-gray-500">
        No menu items found for this filter.
      </div>
    );
  }

  return (
    <div className="mt-8">
      {/* PART 1: Dietary Filter Bar */}
      <div className="flex gap-3 overflow-x-auto pb-4 scrollbar-hide mb-2">
        {DIETARY_FILTERS.map(filter => (
          <button
            key={filter}
            onClick={() => onDietaryChange(filter)}
            className={`whitespace-nowrap px-4 py-1.5 rounded-full text-sm font-medium border transition-colors ${
              activeDietary === filter 
                ? 'bg-brand-primary border-brand-primary text-white shadow-sm' 
                : 'bg-white border-gray-200 text-gray-700 hover:border-brand-primary hover:text-brand-primary'
            }`}
          >
            {filter}
          </button>
        ))}
      </div>
      
      <div className="flex items-center gap-2 mb-4">
        <label className="flex items-center gap-2 text-sm font-bold text-gray-700 cursor-pointer">
          <input 
            type="checkbox" 
            checked={showSafeOnly}
            onChange={(e) => setShowSafeOnly(e.target.checked)}
            className="w-4 h-4 text-brand-primary border-gray-300 rounded focus:ring-brand-primary"
          />
          🛡️ Show safe items only
        </label>
      </div>

      {/* PART 2: Sticky Category Tabs */}
      <div className="sticky top-16 z-30 bg-[#FAFAF8] py-4 border-b border-gray-200 mb-6">
        <div className="flex gap-6 overflow-x-auto scrollbar-hide">
          {menuByCategory.map(({ category }) => (
            <button
              key={category}
              onClick={() => scrollToCategory(category)}
              className={`whitespace-nowrap pb-2 font-medium text-lg transition-colors border-b-2 ${
                activeTab === category 
                  ? 'border-brand-primary text-brand-primary' 
                  : 'border-transparent text-gray-500 hover:text-gray-900'
              }`}
            >
              {category}
            </button>
          ))}
        </div>
      </div>

      {/* PART 3: Category Sections */}
      <div className="space-y-12 pb-24">
        {menuByCategory.map(({ category, items }) => (
          <div key={category} id={`category-${category}`} className="scroll-mt-40">
            <h3 className="text-2xl font-bold text-gray-900 mb-6">{category}</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {items.filter(item => !showSafeOnly || item.isSafeForCustomer !== false).map(item => {
                const qty = getItemQuantity(item._id);
                const isUnsafe = item.isSafeForCustomer === false;
                return (
                  <div key={item._id} className={`bg-white rounded-xl shadow-sm border p-4 flex gap-4 transition-all ${isUnsafe ? 'border-red-200 opacity-70 grayscale-[50%]' : 'border-gray-100 hover:shadow-md'}`}>
                    
                    {/* Details */}
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-start justify-between mb-1">
                          <div className="flex items-center gap-2">
                            {getDietaryIcon(item.dietaryTags)}
                            {item.isSignatureDish && (
                              <span className="bg-yellow-100 text-yellow-800 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded">Chef's Special</span>
                            )}
                            {isUnsafe && (
                              <span className="bg-red-100 text-red-800 text-[10px] uppercase font-bold px-1.5 py-0.5 rounded flex items-center gap-1" title={`Conflicts: ${item.conflictingRestrictions?.join(', ')}`}>
                                ⚠️ May not suit your diet
                              </span>
                            )}
                          </div>
                        </div>
                        <h4 className="font-bold text-gray-900 text-lg leading-tight mb-1">{item.name}</h4>
                        <p className="text-sm text-gray-500 line-clamp-2 mb-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>
                      
                      <div className="flex items-center gap-3">
                        <span className="font-bold text-brand-primary">₹{item.price}</span>
                        {item.carbonEstimate && (
                          <span className="text-xs text-green-700 bg-green-50 px-1.5 py-0.5 rounded flex items-center gap-1">
                            🌿 {item.carbonEstimate}g CO₂
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Image & Controls */}
                    <div className="flex flex-col items-center gap-3">
                      <div className="w-24 h-24 rounded-xl overflow-hidden shrink-0 shadow-sm border border-gray-100 relative">
                        <img 
                          src={item.image} 
                          alt={item.name} 
                          className="w-full h-full object-cover"
                          onError={(e) => { e.target.src = 'https://via.placeholder.com/150?text=No+Image' }}
                        />
                      </div>
                      
                      <div className="w-24 relative h-8">
                        {qty > 0 ? (
                          <div className="absolute inset-0 bg-white border border-brand-primary rounded-lg flex items-center justify-between overflow-hidden shadow-sm animate-fade-in">
                            <button 
                              onClick={() => updateQuantity(item._id, qty - 1)}
                              className="w-8 h-full flex items-center justify-center text-brand-primary hover:bg-brand-light transition-colors font-bold text-lg"
                            >-</button>
                            <span className="font-bold text-brand-primary text-sm">{qty}</span>
                            <button 
                              onClick={() => updateQuantity(item._id, qty + 1)}
                              className="w-8 h-full flex items-center justify-center text-brand-primary hover:bg-brand-light transition-colors font-bold text-lg"
                            >+</button>
                          </div>
                        ) : (
                          <button 
                            onClick={() => addItem(item, restaurantId, restaurantName)}
                            className="absolute inset-0 w-full h-full bg-brand-light text-brand-primary font-bold rounded-lg border border-brand-light hover:bg-brand-primary hover:text-white transition-colors uppercase tracking-wider text-sm shadow-sm"
                          >
                            Add
                          </button>
                        )}
                      </div>
                    </div>
                    
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default MenuSection;
