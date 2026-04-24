import React from 'react';

const StatCard = ({ title, value, icon, colorClass }) => {
  return (
    <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center text-2xl ${colorClass}`}>
        {icon}
      </div>
      <div>
        <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">{title}</div>
        <div className="text-2xl font-extrabold text-[#1A1208]">{value}</div>
      </div>
    </div>
  );
};

export default StatCard;
