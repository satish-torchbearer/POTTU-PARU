import React, { useEffect, useState } from 'react';

const PrepTimer = ({ startTime, estimatedPrepTimeMinutes = 20 }) => {
  const [timeLeft, setTimeLeft] = useState('');
  const [isWarning, setIsWarning] = useState(false);

  useEffect(() => {
    const calculateTime = () => {
      const now = new Date();
      const start = new Date(startTime);
      const targetTime = new Date(start.getTime() + estimatedPrepTimeMinutes * 60000);
      
      const diffMs = targetTime - now;
      
      if (diffMs <= 0) {
        setTimeLeft('00:00 (Overdue)');
        setIsWarning(true);
        return;
      }

      const diffMins = Math.floor(diffMs / 60000);
      const diffSecs = Math.floor((diffMs % 60000) / 1000);
      
      setTimeLeft(`${diffMins.toString().padStart(2, '0')}:${diffSecs.toString().padStart(2, '0')}`);
      setIsWarning(diffMins < 5);
    };

    calculateTime();
    const interval = setInterval(calculateTime, 1000);
    return () => clearInterval(interval);
  }, [startTime, estimatedPrepTimeMinutes]);

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-lg font-bold font-mono text-sm border ${isWarning ? 'bg-red-50 text-red-700 border-red-200 animate-pulse' : 'bg-gray-50 text-gray-700 border-gray-200'}`}>
      <span>⏳</span> {timeLeft}
    </div>
  );
};

export default PrepTimer;
