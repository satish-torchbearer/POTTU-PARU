import React from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const COLORS = {
  pending: '#EF4444', // red
  confirmed: '#3B82F6', // blue
  preparing: '#EAB308', // yellow
  ready: '#F97316', // orange
  'picked-up': '#A855F7', // purple
  delivered: '#22C55E', // green
  cancelled: '#9CA3AF' // gray
};

const OrdersChart = ({ data }) => {
  // Filter out zero values
  const activeData = (data || []).filter(item => item.value > 0);

  return (
    <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 h-full">
      <h3 className="text-lg font-bold text-gray-900 mb-6">Orders by Status</h3>
      <div className="h-[300px] w-full">
        {activeData.length > 0 ? (
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={activeData}
                cx="50%"
                cy="50%"
                innerRadius={60}
                outerRadius={100}
                paddingAngle={2}
                dataKey="value"
                nameKey="name"
              >
                {activeData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[entry.name] || '#CBD5E1'} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                formatter={(value, name) => [value, name.charAt(0).toUpperCase() + name.slice(1)]}
              />
              <Legend wrapperStyle={{fontSize: '12px', fontWeight: 'bold', paddingTop: '20px'}} />
            </PieChart>
          </ResponsiveContainer>
        ) : (
          <div className="h-full flex items-center justify-center text-gray-400 font-medium text-sm">No order data available</div>
        )}
      </div>
    </div>
  );
};

export default OrdersChart;
