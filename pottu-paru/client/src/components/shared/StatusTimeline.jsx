import React from 'react';

const STAGES = [
  { id: 'confirmed', label: 'Confirmed' },
  { id: 'preparing', label: 'Preparing' },
  { id: 'ready', label: 'Ready' },
  { id: 'picked-up', label: 'On the Way' },
  { id: 'delivered', label: 'Delivered' }
];

const StatusTimeline = ({ currentStatus }) => {
  // Determine index of current status
  const currentIndex = STAGES.findIndex(s => s.id === currentStatus);
  const activeIndex = currentIndex >= 0 ? currentIndex : 0; // fallback to 0 if pending

  return (
    <div className="w-full py-6">
      <div className="relative flex justify-between items-center w-full">
        {/* Background Line */}
        <div className="absolute top-1/2 left-0 w-full h-1 bg-gray-200 -translate-y-1/2 z-0"></div>
        
        {/* Active Line */}
        <div 
          className="absolute top-1/2 left-0 h-1 bg-brand-primary -translate-y-1/2 z-0 transition-all duration-500 ease-in-out"
          style={{ width: `${(activeIndex / (STAGES.length - 1)) * 100}%` }}
        ></div>

        {/* Dots */}
        {STAGES.map((stage, index) => {
          const isCompleted = index < activeIndex;
          const isActive = index === activeIndex;
          
          return (
            <div key={stage.id} className="relative z-10 flex flex-col items-center">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold transition-colors duration-300 ${
                isCompleted ? 'bg-brand-primary text-white' : 
                isActive ? 'bg-brand-primary text-white ring-4 ring-brand-light' : 
                'bg-white border-2 border-gray-300 text-gray-400'
              }`}>
                {isCompleted ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M5 13l4 4L19 7"/></svg>
                ) : (
                  index + 1
                )}
              </div>
              <span className={`absolute top-10 text-xs font-medium whitespace-nowrap ${
                isActive ? 'text-brand-primary font-bold' : 'text-gray-500'
              }`}>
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
