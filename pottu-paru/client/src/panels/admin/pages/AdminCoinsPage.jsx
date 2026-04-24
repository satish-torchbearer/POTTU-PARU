import React, { useState, useEffect } from 'react';
import api from '../../../utils/api';
import CoinsCampaignModal from '../../../components/admin/CoinsCampaignModal';

const AdminCoinsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  
  const [configForm, setConfigForm] = useState({
    earnRate: 0.1,
    burnRate: 0.5,
    maxRedemptionCap: 20
  });

  const [transactions, setTransactions] = useState([]);
  const [isCampaignModalOpen, setCampaignModalOpen] = useState(false);

  const fetchEconomy = async () => {
    setLoading(true);
    try {
      const [configRes, txRes] = await Promise.all([
        api.get('/admin/coins/config'),
        api.get('/admin/coins/transactions?limit=20')
      ]);

      if (configRes.data.success) {
        setData(configRes.data.data);
        setConfigForm(configRes.data.data.config);
      }
      if (txRes.data.success) {
        setTransactions(txRes.data.data);
      }
    } catch (error) {
      console.error('Failed to fetch coins economy', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchEconomy();
  }, []);

  const handleConfigChange = (e) => {
    setConfigForm({ ...configForm, [e.target.name]: Number(e.target.value) });
  };

  const handleSaveConfig = async (e) => {
    e.preventDefault();
    if (!window.confirm('Update Economy Rates? This will affect all new orders immediately.')) return;
    try {
      await api.patch('/admin/coins/config', configForm);
      alert('Economy configuration updated successfully.');
      fetchEconomy();
    } catch (error) {
      alert('Failed to update config');
    }
  };

  const handleLaunchCampaign = async (campaignData) => {
    try {
      await api.post('/admin/coins/campaign', campaignData);
      setCampaignModalOpen(false);
      fetchEconomy();
      alert('Campaign launched successfully! Coins have been awarded.');
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to launch campaign');
    }
  };

  if (loading || !data) return <div className="p-8 text-center">Loading Economy Data...</div>;

  const estimatedLiability = data.totalCirculation * data.config.burnRate;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-[1600px] mx-auto">
      <div className="mb-8 border-b border-gray-200 pb-6 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold text-[#1A1208] mb-2 flex items-center gap-3">
            <span className="text-yellow-500">🪙</span> Coins Economy
          </h1>
          <p className="text-gray-600">Manage the core loyalty currency, liabilities, and campaigns.</p>
        </div>
        <button 
          onClick={() => setCampaignModalOpen(true)}
          className="bg-yellow-400 text-yellow-950 px-6 py-3 rounded-xl font-bold hover:bg-yellow-500 transition-colors shadow-sm flex items-center gap-2"
        >
          <span>🚀</span> Launch Campaign
        </button>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <div className="bg-yellow-50 p-6 rounded-2xl shadow-sm border border-yellow-200">
          <div className="text-xs font-bold text-yellow-800 uppercase tracking-widest mb-2">Coins in Circulation</div>
          <div className="text-3xl font-extrabold text-yellow-600">{data.totalCirculation.toLocaleString()} 🪙</div>
        </div>
        <div className="bg-red-50 p-6 rounded-2xl shadow-sm border border-red-200">
          <div className="text-xs font-bold text-red-800 uppercase tracking-widest mb-2">Estimated Liability</div>
          <div className="text-3xl font-extrabold text-red-600">₹{estimatedLiability.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Earn Rate</div>
          <div className="text-3xl font-extrabold text-[#1A1208]">{data.config.earnRate}</div>
          <div className="text-[10px] text-gray-500 mt-1 font-bold">Coins per ₹1 spent</div>
        </div>
        <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
          <div className="text-xs font-bold text-gray-500 uppercase tracking-widest mb-2">Burn Rate</div>
          <div className="text-3xl font-extrabold text-[#1A1208]">₹{data.config.burnRate}</div>
          <div className="text-[10px] text-gray-500 mt-1 font-bold">Value of 1 coin</div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        
        {/* Config Form */}
        <div className="xl:col-span-1">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-200">
            <h3 className="font-extrabold text-gray-900 mb-6 flex items-center gap-2">
              <span>⚙️</span> Economy Configuration
            </h3>
            <form onSubmit={handleSaveConfig} className="space-y-5">
              
              <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
                <label className="block text-sm font-bold text-gray-700 mb-1">Earn Rate (Coins / ₹1)</label>
                <input 
                  type="number" step="0.01" name="earnRate" value={configForm.earnRate} onChange={handleConfigChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-yellow-500"
                />
                <p className="text-xs text-gray-500 mt-2">Example: 0.1 means 1 coin per ₹10 spent.</p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
                <label className="block text-sm font-bold text-gray-700 mb-1">Burn Rate (₹ / 1 Coin)</label>
                <input 
                  type="number" step="0.01" name="burnRate" value={configForm.burnRate} onChange={handleConfigChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-yellow-500"
                />
                <p className="text-xs text-gray-500 mt-2">Example: 0.50 means 1 coin covers ₹0.50 of the bill.</p>
              </div>

              <div className="p-4 bg-gray-50 border border-gray-100 rounded-xl">
                <label className="block text-sm font-bold text-gray-700 mb-1">Max Redemption Cap (%)</label>
                <input 
                  type="number" step="1" name="maxRedemptionCap" value={configForm.maxRedemptionCap} onChange={handleConfigChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded focus:ring-yellow-500"
                />
                <p className="text-xs text-gray-500 mt-2">Max % of cart total that can be paid with coins.</p>
              </div>

              <button type="submit" className="w-full bg-[#1A1208] text-white py-3 rounded-xl font-bold shadow-md hover:bg-black transition-colors">
                Save Configuration
              </button>
            </form>
          </div>
        </div>

        {/* Transaction Log */}
        <div className="xl:col-span-2">
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden h-full flex flex-col">
            <div className="p-5 border-b border-gray-100 bg-gray-50">
              <h3 className="font-extrabold text-gray-900 flex items-center gap-2">
                <span>📜</span> Recent Transactions Ledger
              </h3>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-white text-gray-400 text-[10px] uppercase tracking-widest font-bold border-b border-gray-100">
                    <th className="px-5 py-3">Date</th>
                    <th className="px-5 py-3">Customer</th>
                    <th className="px-5 py-3">Type</th>
                    <th className="px-5 py-3">Amount</th>
                    <th className="px-5 py-3">Description</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm">
                  {transactions.length === 0 ? (
                    <tr><td colSpan="5" className="px-6 py-8 text-center text-gray-500">No transactions recorded yet.</td></tr>
                  ) : (
                    transactions.map(tx => (
                      <tr key={tx._id} className="hover:bg-gray-50">
                        <td className="px-5 py-3 text-xs text-gray-500 whitespace-nowrap">{new Date(tx.timestamp).toLocaleString()}</td>
                        <td className="px-5 py-3 font-bold text-gray-700">{tx.userId?.name || 'Unknown'}</td>
                        <td className="px-5 py-3">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase ${
                            tx.type === 'earned' ? 'bg-green-100 text-green-700' :
                            tx.type === 'bonus' ? 'bg-yellow-100 text-yellow-700' :
                            tx.type === 'redeemed' ? 'bg-blue-100 text-blue-700' : 'bg-red-100 text-red-700'
                          }`}>
                            {tx.type}
                          </span>
                        </td>
                        <td className={`px-5 py-3 font-extrabold ${['earned', 'bonus'].includes(tx.type) ? 'text-green-600' : 'text-red-500'}`}>
                          {['earned', 'bonus'].includes(tx.type) ? '+' : '-'}{tx.amount}
                        </td>
                        <td className="px-5 py-3 text-gray-600 text-xs">{tx.description}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

      </div>

      <CoinsCampaignModal 
        isOpen={isCampaignModalOpen}
        onClose={() => setCampaignModalOpen(false)}
        onSave={handleLaunchCampaign}
      />
    </div>
  );
};

export default AdminCoinsPage;
