import React from 'react';

const ChefProfilePreview = ({ chefProfile }) => {
  return (
    <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-gray-100 max-w-sm mx-auto">
      <div className="h-24 bg-[#E8640C] relative">
        <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 w-24 h-24 rounded-full border-4 border-white overflow-hidden bg-gray-100 shadow-sm flex items-center justify-center">
          {chefProfile.photo ? (
            <img src={chefProfile.photo} alt={chefProfile.name} className="w-full h-full object-cover" />
          ) : (
            <span className="text-4xl">👨‍🍳</span>
          )}
        </div>
      </div>
      
      <div className="pt-16 pb-6 px-6 text-center">
        <h3 className="font-extrabold text-xl text-gray-900 mb-1">{chefProfile.name || 'Chef Name'}</h3>
        <p className="text-sm font-bold text-[#E8640C] uppercase tracking-wider mb-4">Head Chef</p>
        
        {chefProfile.bio && (
          <p className="text-sm text-gray-600 italic mb-6">"{chefProfile.bio}"</p>
        )}

        <div className="grid grid-cols-2 gap-2 text-left mb-6">
          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
            <div className="text-[10px] text-gray-500 font-bold uppercase mb-1">Experience</div>
            <div className="font-bold text-gray-900 text-sm">{chefProfile.experience || 0} Years</div>
          </div>
          <div className="bg-gray-50 p-3 rounded-xl border border-gray-100">
            <div className="text-[10px] text-gray-500 font-bold uppercase mb-1">Hometown</div>
            <div className="font-bold text-gray-900 text-sm">{chefProfile.hometown || 'Unknown'}</div>
          </div>
        </div>
        
        {chefProfile.signatureDish && (
          <div className="bg-yellow-50 p-4 rounded-xl border border-yellow-200 text-left">
            <div className="text-[10px] text-yellow-800 font-bold uppercase mb-1 flex items-center gap-1">
              <span>⭐</span> Signature Dish
            </div>
            <div className="font-bold text-gray-900 text-sm">{chefProfile.signatureDish}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChefProfilePreview;
