import React from 'react';

const DietaryWarningModal = ({ flaggedItems, onProceed, onCancel }) => {
  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl w-full max-w-md shadow-xl overflow-hidden animate-fade-in-up">
        <div className="p-6">
          <div className="flex items-center justify-center w-16 h-16 bg-red-100 text-red-600 rounded-full mx-auto mb-4 text-3xl">
            ⚠️
          </div>
          <h2 className="text-2xl font-extrabold text-center text-gray-900 mb-2">Dietary Warning</h2>
          <p className="text-center text-gray-600 mb-6 text-sm">
            Based on your AI Dietary Profile, the following items in your cart may not be suitable for you:
          </p>
          
          <div className="space-y-3 mb-8 max-h-48 overflow-y-auto pr-2 scrollbar-hide">
            {flaggedItems.map((item, idx) => (
              <div key={idx} className="bg-red-50 p-3 rounded-lg border border-red-100">
                <div className="font-bold text-gray-900 mb-1">{item.name}</div>
                <div className="text-xs text-red-700">{item.reason}</div>
              </div>
            ))}
          </div>

          <div className="flex gap-3">
            <button 
              onClick={onCancel}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors"
            >
              Cancel Order
            </button>
            <button 
              onClick={onProceed}
              className="flex-1 py-3 px-4 rounded-xl font-bold text-white bg-red-600 hover:bg-red-700 transition-colors"
            >
              Proceed Anyway
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default DietaryWarningModal;
