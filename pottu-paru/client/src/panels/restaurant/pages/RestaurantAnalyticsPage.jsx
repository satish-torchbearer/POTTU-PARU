import React, { useState, useEffect, useMemo } from 'react';
import { db, auth } from '../../../firebase/config';
import { collection, query, where, getDocs, orderBy, Timestamp } from 'firebase/firestore';
import RevenueChart from '../../../components/restaurant/RevenueChart';
import OrdersChart from '../../../components/restaurant/OrdersChart';
import TopItemsChart from '../../../components/restaurant/TopItemsChart';
import PeakHoursChart from '../../../components/restaurant/PeakHoursChart';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from 'recharts';

const DATE_RANGES = [
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'This Week' },
  { id: 'month', label: 'This Month' },
  { id: 'quarter', label: 'Last 3 Months' },
  { id: 'custom', label: 'Custom' },
];

const RestaurantAnalyticsPage = () => {
  const [orders, setOrders] = useState([]);
  const [diningBookings, setDiningBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [range, setRange] = useState('week');
  const [customStart, setCustomStart] = useState('');
  const [customEnd, setCustomEnd] = useState('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      const uid = auth.currentUser?.uid;
      if (!uid) return;

      try {
        // 1. Get Restaurant ID
        const restQ = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
        const restSnap = await getDocs(restQ);
        if (restSnap.empty) {
          setLoading(false);
          return;
        }
        const rId = restSnap.docs[0].id;

        // 2. Fetch Orders
        const ordersQ = query(collection(db, 'orders'), where('restaurantId', '==', rId));
        const ordersSnap = await getDocs(ordersQ);
        const fetchedOrders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setOrders(fetchedOrders);

        // 3. Fetch Dining Bookings
        const diningQ = query(collection(db, 'diningBookings'), where('restaurantId', '==', rId));
        const diningSnap = await getDocs(diningQ);
        const fetchedDining = diningSnap.docs.map(d => ({ id: d.id, ...d.data() }));
        setDiningBookings(fetchedDining);

      } catch (err) {
        console.error('Failed to fetch analytics data', err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Filter and Process Data
  const analytics = useMemo(() => {
    if (!orders.length && !diningBookings.length) return null;

    let startDate = new Date();
    let endDate = new Date();
    endDate.setHours(23, 59, 59, 999);

    if (range === 'custom' && customStart && customEnd) {
      startDate = new Date(customStart);
      startDate.setHours(0, 0, 0, 0);
      endDate = new Date(customEnd);
      endDate.setHours(23, 59, 59, 999);
    } else {
      startDate.setHours(0, 0, 0, 0);
      if (range === 'week') startDate.setDate(startDate.getDate() - 7);
      else if (range === 'month') startDate.setMonth(startDate.getMonth() - 1);
      else if (range === 'quarter') startDate.setMonth(startDate.getMonth() - 3);
      else if (range === 'today') startDate.setHours(0, 0, 0, 0);
    }

    const filterByDate = (item) => {
      const d = item.createdAt?.toDate ? item.createdAt.toDate() : new Date(item.createdAt);
      return d >= startDate && d <= endDate;
    };

    const filteredOrders = orders.filter(filterByDate);
    const filteredDining = diningBookings.filter(filterByDate);

    // Business Logic Calculations
    const successfulOrders = filteredOrders.filter(o => ['delivered', 'completed'].includes(o.status));
    const totalRevenue = successfulOrders.reduce((sum, o) => sum + (o.restaurantSettlementAmount || o.totalAmount || 0), 0);
    const totalOrdersCount = filteredOrders.length;
    const cancelledOrdersCount = filteredOrders.filter(o => o.status === 'cancelled').length;
    const avgOrderValue = totalOrdersCount > 0 ? (totalRevenue / successfulOrders.length || 0).toFixed(2) : 0;
    const totalPromoDiscount = filteredOrders.reduce((sum, o) => sum + (o.promoDiscount || 0), 0);
    
    // Payment Methods
    const paymentMethods = {
      COD: successfulOrders.filter(o => o.paymentMethod === 'COD').reduce((sum, o) => sum + (o.restaurantSettlementAmount || o.totalAmount || 0), 0),
      UPI: successfulOrders.filter(o => o.paymentMethod === 'UPI').reduce((sum, o) => sum + (o.restaurantSettlementAmount || o.totalAmount || 0), 0),
      Online: successfulOrders.filter(o => o.paymentMethod === 'Online').reduce((sum, o) => sum + (o.restaurantSettlementAmount || o.totalAmount || 0), 0),
    };

    // Top Items
    const itemMap = {};
    successfulOrders.forEach(o => {
      (o.items || []).forEach(item => {
        itemMap[item.name] = (itemMap[item.name] || 0) + item.quantity;
      });
    });
    const topItems = Object.entries(itemMap)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 10);

    // Revenue Chart (Time Series)
    const revenueByDay = {};
    const formatKey = (date) => {
      if (range === 'today') return date.getHours() + ':00';
      return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
    };

    successfulOrders.forEach(o => {
      const d = o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      const key = formatKey(d);
      revenueByDay[key] = (revenueByDay[key] || 0) + (o.restaurantSettlementAmount || o.totalAmount || 0);
    });

    const revenueChartData = Object.entries(revenueByDay).map(([date, revenue]) => ({ date, revenue }));

    // Status Chart
    const statusCounts = {};
    filteredOrders.forEach(o => {
      statusCounts[o.status] = (statusCounts[o.status] || 0) + 1;
    });
    const statusChartData = Object.entries(statusCounts).map(([name, value]) => ({ name, value }));

    // Peak Hours
    const hourMap = {};
    filteredOrders.forEach(o => {
      const d = o.createdAt?.toDate ? o.createdAt.toDate() : new Date(o.createdAt);
      const hour = d.getHours();
      hourMap[hour] = (hourMap[hour] || 0) + 1;
    });
    const peakHoursData = Array.from({ length: 24 }, (_, i) => ({
      hour: `${i}:00`,
      orders: hourMap[i] || 0
    }));

    // Promo Impact
    const promoMap = {};
    filteredOrders.forEach(o => {
      if (o.promoCode) {
        if (!promoMap[o.promoCode]) promoMap[o.promoCode] = { count: 0, discount: 0, revenue: 0 };
        promoMap[o.promoCode].count++;
        promoMap[o.promoCode].discount += (o.promoDiscount || 0);
        promoMap[o.promoCode].revenue += (o.restaurantSettlementAmount || o.totalAmount || 0);
      }
    });

    return {
      summary: {
        totalRevenue,
        totalOrders: totalOrdersCount,
        avgOrderValue,
        cancelledOrders: cancelledOrdersCount,
        pendingPayments: filteredOrders.filter(o => o.status === 'confirmed' || o.status === 'preparing').length,
        scheduledOrders: filteredOrders.filter(o => o.deliveryType === 'schedule').length,
        diningBookings: filteredDining.length,
        totalDiscount: totalPromoDiscount,
        netEarnings: totalRevenue // Simplified for now
      },
      charts: {
        revenueChart: revenueChartData,
        statusChart: statusChartData,
        itemsChart: topItems,
        peakHoursChart: peakHoursData,
        paymentChart: Object.entries(paymentMethods).map(([name, value]) => ({ name, value }))
      },
      promoImpact: Object.entries(promoMap).map(([code, stats]) => ({ code, ...stats })),
      rawOrders: filteredOrders // For CSV export
    };
  }, [orders, diningBookings, range, customStart, customEnd]);

  const handleDownloadCSV = () => {
    if (!analytics?.rawOrders) return;
    
    const headers = ['Date', 'Order ID', 'Customer', 'Items', 'Total Amount', 'Discount', 'Final Paid', 'Payment Method', 'Status'];
    const rows = analytics.rawOrders.map(o => [
      o.createdAt?.toDate ? o.createdAt.toDate().toLocaleString() : new Date(o.createdAt).toLocaleString(),
      o.id,
      o.customerName || 'Guest',
      (o.items || []).map(i => `${i.quantity}x ${i.name}`).join('; '),
      o.originalSubtotal || o.subtotal || 0,
      o.promoDiscount || 0,
      o.restaurantSettlementAmount || o.totalAmount || 0,
      o.paymentMethod || 'COD',
      o.status
    ]);

    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `analytics_report_${range}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (loading) return <div style={{ padding: '80px', textAlign: 'center', color: '#6B7280' }}>
    <div className="animate-spin" style={{ width: '40px', height: '40px', border: '4px solid #EA580C', borderTopColor: 'transparent', borderRadius: '50%', margin: '0 auto 16px' }}></div>
    Processing business data...
  </div>;

  return (
    <div style={{ maxWidth: 1400, margin: '0 auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)' }}>
      {/* Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '32px', flexWrap: 'wrap', gap: '20px' }}>
        <div>
          <h1 style={{ fontSize: '2rem', fontWeight: 900, color: '#1A1208', marginBottom: '4px' }}>Business Insights</h1>
          <p style={{ color: '#6B7280' }}>Detailed performance metrics for your restaurant</p>
        </div>
        <button 
          onClick={handleDownloadCSV}
          style={{ backgroundColor: '#10B981', color: 'white', padding: '12px 24px', borderRadius: '12px', fontWeight: 800, border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '10px', boxShadow: '0 4px 12px rgba(16,185,129,0.2)' }}
        >
          📥 Export CSV Report
        </button>
      </div>

      {/* Filters */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '12px', marginBottom: '32px', backgroundColor: '#F3F4F6', padding: '8px', borderRadius: '16px', width: 'fit-content' }}>
        {DATE_RANGES.map(r => (
          <button
            key={r.id}
            onClick={() => setRange(r.id)}
            style={{
              padding: '10px 20px', borderRadius: '12px', fontSize: '0.875rem', fontWeight: 800, border: 'none', cursor: 'pointer',
              backgroundColor: range === r.id ? '#1A1208' : 'transparent',
              color: range === r.id ? '#FFFFFF' : '#6B7280',
              transition: 'all 0.2s'
            }}
          >
            {r.label}
          </button>
        ))}
        {range === 'custom' && (
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '0 12px', borderLeft: '1px solid #D1D5DB' }}>
            <input type="date" value={customStart} onChange={(e) => setCustomStart(e.target.value)} style={dateInputStyle} />
            <span style={{ color: '#9CA3AF' }}>→</span>
            <input type="date" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} style={dateInputStyle} />
          </div>
        )}
      </div>

      {!analytics ? (
        <div style={{ padding: '100px 20px', textAlign: 'center', backgroundColor: '#F9FAFB', borderRadius: '24px', border: '1px dashed #D1D5DB' }}>
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📊</div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#1A1208' }}>No data available for this range</h2>
          <p style={{ color: '#6B7280' }}>Try selecting a different time period.</p>
        </div>
      ) : (
        <>
          {/* Summary Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 240px), 1fr))', gap: '20px', marginBottom: '40px' }}>
            <StatCard label="Total Revenue" value={`₹${analytics.summary.totalRevenue.toLocaleString()}`} icon="💰" color="#EA580C" />
            <StatCard label="Net Earnings" value={`₹${analytics.summary.netEarnings.toLocaleString()}`} icon="📈" color="#10B981" />
            <StatCard label="Total Orders" value={analytics.summary.totalOrders} icon="📦" color="#3B82F6" />
            <StatCard label="Avg Order Value" value={`₹${analytics.summary.avgOrderValue}`} icon="🛒" color="#8B5CF6" />
            <StatCard label="Cancelled Orders" value={analytics.summary.cancelledOrders} icon="❌" color="#EF4444" />
            <StatCard label="Scheduled Orders" value={analytics.summary.scheduledOrders} icon="📅" color="#F59E0B" />
            <StatCard label="Dining Bookings" value={analytics.summary.diningBookings} icon="🪑" color="#06B6D4" />
            <StatCard label="Discount Given" value={`₹${analytics.summary.totalDiscount.toLocaleString()}`} icon="🎟️" color="#EC4899" />
          </div>

          {/* Main Charts */}
          <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '24px', marginBottom: '32px' }}>
            <div style={{ backgroundColor: 'white', borderRadius: '24px', border: '1px solid #E5E7EB', padding: '24px' }}>
              <RevenueChart data={analytics.charts.revenueChart} />
            </div>
            <div style={{ backgroundColor: 'white', borderRadius: '24px', border: '1px solid #E5E7EB', padding: '24px' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', marginBottom: '24px' }}>Payment Distribution</h3>
              <div style={{ height: '300px' }}>
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={analytics.charts.paymentChart} innerRadius={60} outerRadius={100} paddingAngle={5} dataKey="value">
                      <Cell fill="#10B981" />
                      <Cell fill="#3B82F6" />
                      <Cell fill="#F59E0B" />
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '24px', marginBottom: '32px' }}>
            <OrdersChart data={analytics.charts.statusChart} />
            <PeakHoursChart data={analytics.charts.peakHoursChart} />
          </div>

          {/* Bottom Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))', gap: '24px' }}>
            <TopItemsChart data={analytics.charts.itemsChart} />
            
            {/* Promo Impact Table */}
            <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #E5E7EB' }}>
              <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208', marginBottom: '24px' }}>Promo Impact</h3>
              {analytics.promoImpact.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '40px', color: '#9CA3AF' }}>No promo data available</div>
              ) : (
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '1px solid #F3F4F6', textAlign: 'left' }}>
                      <th style={thStyle}>Code</th>
                      <th style={thStyle}>Uses</th>
                      <th style={thStyle}>Total Discount</th>
                      <th style={thStyle}>Revenue</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analytics.promoImpact.map(promo => (
                      <tr key={promo.code} style={{ borderBottom: '1px solid #F3F4F6' }}>
                        <td style={tdStyle}><span style={{ backgroundColor: '#F3F4F6', padding: '4px 8px', borderRadius: '6px', fontWeight: 700, fontSize: '0.75rem' }}>{promo.code}</span></td>
                        <td style={tdStyle}>{promo.count}</td>
                        <td style={tdStyle}>₹{promo.discount.toLocaleString()}</td>
                        <td style={tdStyle}>₹{promo.revenue.toLocaleString()}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
};

const StatCard = ({ label, value, icon, color }) => (
  <div style={{ backgroundColor: 'white', padding: '24px', borderRadius: '24px', border: '1px solid #E5E7EB', display: 'flex', alignItems: 'center', gap: '20px', transition: 'transform 0.2s' }}>
    <div style={{ width: '56px', height: '56px', borderRadius: '16px', backgroundColor: `${color}10`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.5rem' }}>
      {icon}
    </div>
    <div>
      <div style={{ fontSize: '0.7rem', fontWeight: 800, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '4px' }}>{label}</div>
      <div style={{ fontSize: '1.5rem', fontWeight: 900, color: '#1A1208' }}>{value}</div>
    </div>
  </div>
);

const thStyle = { padding: '12px 8px', fontSize: '0.75rem', color: '#9CA3AF', textTransform: 'uppercase', fontWeight: 800 };
const tdStyle = { padding: '12px 8px', fontSize: '0.875rem', fontWeight: 600, color: '#1A1208' };
const dateInputStyle = { border: '1px solid #D1D5DB', borderRadius: '8px', padding: '6px 10px', fontSize: '0.85rem', outline: 'none' };

export default RestaurantAnalyticsPage;
