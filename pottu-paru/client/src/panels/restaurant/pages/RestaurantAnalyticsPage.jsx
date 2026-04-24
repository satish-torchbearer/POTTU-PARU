import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import RevenueChart from '../../../components/restaurant/RevenueChart';
import OrdersChart from '../../../components/restaurant/OrdersChart';
import TopItemsChart from '../../../components/restaurant/TopItemsChart';
import PeakHoursChart from '../../../components/restaurant/PeakHoursChart';

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'quarter', label: 'Last 3 Months' },
];

const RestaurantAnalyticsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('week');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  const fetchAnalytics = async () => {
    setLoading(true);
    try {
      let startDate = new Date();
      let endDate = new Date();
      endDate.setHours(23, 59, 59, 999);

      if (range === 'custom' && customStart && customEnd) {
        startDate = new Date(customStart);
        endDate = new Date(customEnd);
      } else {
        startDate.setHours(0, 0, 0, 0);
        if (range === 'week') startDate.setDate(startDate.getDate() - 7);
        if (range === 'month') startDate.setMonth(startDate.getMonth() - 1);
        if (range === 'quarter') startDate.setMonth(startDate.getMonth() - 3);
      }

      const query = `startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`;
      const res = await api.get(`/restaurant/analytics?${query}`);
      if (res.data.success) {
        setData(res.data.data);
      }
    } catch (error) {
      console.error('Failed to load analytics', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (range !== 'custom' || (customStart && customEnd)) {
      fetchAnalytics();
    }
  }, [range, customStart, customEnd]);

  const handleDownloadCSV = () => {
    let startDate = new Date();
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);
    startDate.setHours(0, 0, 0, 0);
    if (range === 'custom') {
      startDate = new Date(customStart);
      endDate = new Date(customEnd);
    } else {
      if (range === 'week') startDate.setDate(startDate.getDate() - 7);
      if (range === 'month') startDate.setMonth(startDate.getMonth() - 1);
      if (range === 'quarter') startDate.setMonth(startDate.getMonth() - 3);
    }

    const query = `startDate=${startDate.toISOString()}&endDate=${endDate.toISOString()}`;
    const url = `${process.env.REACT_APP_API_URL || 'http://localhost:5000'}/api/restaurant/analytics/export?${query}`;
    
    // Create an invisible iframe or link to trigger download (since we pass JWT via cookies)
    window.open(url, '_blank');
  };

  if (!data && loading) return <div className="p-8 text-center text-gray-500">Loading Analytics...</div>;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 pb-24">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4 border-b border-gray-200 pb-6">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-[#E8640C]">📈</span> Revenue Analytics
          </h1>
          <p className="text-gray-600">Track your performance and export data for accounting.</p>
        </div>
        
        <button 
          onClick={handleDownloadCSV}
          className="bg-green-600 text-white px-5 py-2.5 rounded-xl font-bold hover:bg-green-700 transition-colors shadow-sm flex items-center gap-2"
        >
          <span>📥</span> Download CSV
        </button>
      </div>

      {/* Date Range Selector */}
      <div className="flex flex-wrap items-center gap-3 mb-8 bg-white p-2 rounded-xl shadow-sm border border-gray-100 inline-flex">
        {DATE_RANGES.map(r => (
          <button
            key={r.id}
            onClick={() => setRange(r.id)}
            className={`px-4 py-2 rounded-lg text-sm font-bold transition-colors ${range === r.id ? 'bg-[#1A1208] text-white' : 'text-gray-600 hover:bg-gray-100'}`}
          >
            {r.label}
          </button>
        ))}
        
        <div className="flex items-center gap-2 pl-2 border-l border-gray-200 ml-2">
          <input 
            type="date" 
            value={customStart}
            onChange={(e) => { setCustomStart(e.target.value); setRange('custom'); }}
            className="text-sm border border-gray-300 rounded px-2 py-1.5"
          />
          <span className="text-gray-400">to</span>
          <input 
            type="date" 
            value={customEnd}
            onChange={(e) => { setCustomEnd(e.target.value); setRange('custom'); }}
            className="text-sm border border-gray-300 rounded px-2 py-1.5"
          />
        </div>
      </div>

      {/* Summary Cards */}
      {data && (
        <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Total Revenue</div>
            <div className="text-2xl font-extrabold text-[#E8640C]">₹{data.summary.totalRevenue.toLocaleString()}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Total Orders</div>
            <div className="text-2xl font-extrabold text-[#1A1208]">{data.summary.totalOrders}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Avg Order Value</div>
            <div className="text-2xl font-extrabold text-[#1A1208]">₹{data.summary.averageOrderValue}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Commission Paid</div>
            <div className="text-2xl font-extrabold text-red-500">₹{data.summary.commissionPaid.toLocaleString()}</div>
          </div>
          <div className="bg-green-50 p-5 rounded-2xl shadow-sm border border-green-200">
            <div className="text-[10px] font-bold text-green-800 uppercase tracking-widest mb-1">Net Earnings</div>
            <div className="text-2xl font-extrabold text-green-700">₹{data.summary.netEarnings.toLocaleString()}</div>
          </div>
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-gray-100">
            <div className="text-[10px] font-bold text-gray-500 uppercase tracking-widest mb-1">Coins Redeemed</div>
            <div className="text-2xl font-extrabold text-yellow-500 flex items-center gap-1"><span>🪙</span> {data.summary.totalLoyaltyCoinsRedeemed}</div>
          </div>
        </div>
      )}

      {/* Charts Grid */}
      {data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="col-span-1 lg:col-span-2">
            <RevenueChart data={data.charts.revenueChart} />
          </div>
          <div>
            <TopItemsChart data={data.charts.itemsChart} />
          </div>
          <div>
            <PeakHoursChart data={data.charts.peakHoursChart} />
          </div>
          <div className="lg:col-span-2">
            <OrdersChart data={data.charts.statusChart} />
          </div>
        </div>
      )}

    </div>
  );
};

export default RestaurantAnalyticsPage;
