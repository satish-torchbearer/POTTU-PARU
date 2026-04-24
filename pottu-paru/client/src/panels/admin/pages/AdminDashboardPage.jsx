import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import StatCard from '../../../components/admin/StatCard';
import ActivityFeed from '../../../components/admin/ActivityFeed';
import AlertsPanel from '../../../components/admin/AlertsPanel';
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell, Legend, BarChart, Bar } from 'recharts';

const AdminDashboardPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDashboard = async () => {
      try {
        const res = await api.get('/admin/dashboard');
        if (res.data.success) {
          setData(res.data.data);
        }
      } catch (error) {
        console.error('Dashboard load failed', error);
      } finally {
        setLoading(false);
      }
    };
    fetchDashboard();
  }, []);

  if (loading || !data) return <div className="p-8 text-center">Loading Dashboard...</div>;

  const { stats, charts } = data;

  const PIE_COLORS = {
    pending: '#EF4444', confirmed: '#3B82F6', preparing: '#EAB308', 
    'picked-up': '#A855F7', delivered: '#22C55E', cancelled: '#9CA3AF'
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2">Platform Overview</h1>
        <p className="text-gray-600">Real-time metrics and platform health.</p>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-6 mb-8">
        {/* Main Stats Area - takes 3 columns */}
        <div className="xl:col-span-3 space-y-6">
          
          {/* Row 1 - Today */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Today's Orders" value={stats.todaysOrders} icon="🛍️" colorClass="bg-blue-100 text-blue-600" />
            <StatCard title="Today's GMV" value={`₹${stats.todaysGmv.toLocaleString()}`} icon="📈" colorClass="bg-green-100 text-green-600" />
            <StatCard title="Live Orders" value={stats.todaysOrders} icon="🔥" colorClass="bg-orange-100 text-orange-600" />
            <StatCard title="Active Users" value="Live" icon="🟢" colorClass="bg-gray-100 text-gray-600" />
          </div>

          {/* Row 2 - Totals */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard title="Customers" value={stats.totalCustomers} icon="👤" colorClass="bg-purple-100 text-purple-600" />
            <StatCard title="Restaurants" value={stats.totalRestaurants} icon="🏪" colorClass="bg-[#1A1208] text-white" />
            <StatCard title="Delivery Agents" value={stats.totalAgents} icon="🛵" colorClass="bg-yellow-100 text-yellow-600" />
            <StatCard title="Coins Circulating" value={stats.totalCoins} icon="🪙" colorClass="bg-yellow-50 text-yellow-500 border border-yellow-200" />
          </div>

          {/* Charts Row */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            <div className="lg:col-span-2 bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4">GMV Last 30 Days</h3>
              <div className="h-[250px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={charts.gmvData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                    <defs>
                      <linearGradient id="colorGmv" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="5%" stopColor="#E8640C" stopOpacity={0.8}/>
                        <stop offset="95%" stopColor="#E8640C" stopOpacity={0}/>
                      </linearGradient>
                    </defs>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                    <XAxis dataKey="date" axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} minTickGap={30} />
                    <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fill: '#9ca3af'}} tickFormatter={v => `₹${v}`} />
                    <Tooltip contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}} />
                    <Area type="monotone" dataKey="gmv" stroke="#E8640C" strokeWidth={3} fillOpacity={1} fill="url(#colorGmv)" />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
              <h3 className="font-bold text-gray-900 mb-4">Orders by Status</h3>
              <div className="h-[200px] w-full">
                {charts.ordersByStatus.length > 0 ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie data={charts.ordersByStatus} cx="50%" cy="50%" innerRadius={40} outerRadius={70} paddingAngle={2} dataKey="value" nameKey="name">
                        {charts.ordersByStatus.map((entry, index) => <Cell key={`cell-${index}`} fill={PIE_COLORS[entry.name] || '#cbd5e1'} />)}
                      </Pie>
                      <Tooltip />
                    </PieChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-400 text-sm">No data</div>
                )}
              </div>
              <div className="flex flex-wrap gap-2 justify-center mt-2">
                {charts.ordersByStatus.map(s => (
                  <div key={s.name} className="flex items-center gap-1 text-[10px] font-bold text-gray-600 uppercase">
                    <span className="w-2 h-2 rounded-full" style={{backgroundColor: PIE_COLORS[s.name]}}></span>
                    {s.name} ({s.value})
                  </div>
                ))}
              </div>
            </div>

          </div>

          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <h3 className="font-bold text-gray-900 mb-4">New Registrations (Weekly)</h3>
            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={charts.registrations} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f3f4f6" />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                  <YAxis axisLine={false} tickLine={false} tick={{fontSize: 12, fill: '#6b7280'}} />
                  <Tooltip contentStyle={{borderRadius: '8px', border: 'none'}} />
                  <Legend />
                  <Bar dataKey="customers" stackId="a" fill="#A855F7" />
                  <Bar dataKey="restaurants" stackId="a" fill="#1A1208" />
                  <Bar dataKey="agents" stackId="a" fill="#EAB308" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

        </div>

        {/* Right Column - takes 1 column */}
        <div className="xl:col-span-1 space-y-6">
          <AlertsPanel alerts={{ pendingApprovals: stats.pendingApprovals, openDisputes: stats.openDisputes }} />
          <div className="h-[500px]">
            <ActivityFeed />
          </div>
        </div>

      </div>
    </div>
  );
};

export default AdminDashboardPage;
