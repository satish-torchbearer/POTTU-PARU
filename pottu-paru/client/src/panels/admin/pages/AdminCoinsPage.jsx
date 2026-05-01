import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, getDocs, doc, getDoc, updateDoc, setDoc, query, orderBy, limit, addDoc, serverTimestamp } from 'firebase/firestore';
import CoinsCampaignModal from '../../../components/admin/CoinsCampaignModal';
import { useToast } from '../../../components/shared/Toast';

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
  const toast = useToast();

  const fetchEconomy = async () => {
    setLoading(true);
    try {
      const statsRef = doc(db, 'platformStats', 'counters');
      const statsDoc = await getDoc(statsRef);
      
      let config = { earnRate: 0.1, burnRate: 0.5, maxRedemptionCap: 20 };
      let totalCirculation = 0; // Starts strictly at zero

      if (statsDoc.exists()) {
        const d = statsDoc.data();
        if (d.coinConfig) config = d.coinConfig;
        if (d.totalCoins) totalCirculation = d.totalCoins;
      }

      setData({ config, totalCirculation });
      setConfigForm(config);

      let txList = [];
      try {
        const q = query(collection(db, 'coinTransactions'), orderBy('timestamp', 'desc'), limit(20));
        const txSnap = await getDocs(q);
        txList = txSnap.docs.map(d => ({ _id: d.id, ...d.data() }));
      } catch (e) {
        const q = query(collection(db, 'coinTransactions'), limit(20));
        const txSnap = await getDocs(q);
        txList = txSnap.docs.map(d => ({ _id: d.id, ...d.data() }));
        txList.sort((a,b) => (b.timestamp?.seconds || 0) - (a.timestamp?.seconds || 0));
      }
      setTransactions(txList);
    } catch (error) {
      console.error('Failed to fetch coins economy', error);
      toast.error('Failed to load economy data');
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
      const statsRef = doc(db, 'platformStats', 'counters');
      const statsDoc = await getDoc(statsRef);
      if (!statsDoc.exists()) {
        await setDoc(statsRef, { coinConfig: configForm }, { merge: true });
      } else {
        await updateDoc(statsRef, { coinConfig: configForm });
      }
      toast.success('Economy configuration updated successfully.');
      fetchEconomy();
    } catch (error) {
      toast.error('Failed to update config');
    }
  };

  const handleLaunchCampaign = async (campaignData) => {
    try {
      await addDoc(collection(db, 'coinTransactions'), {
        type: 'bonus',
        amount: campaignData.amount,
        description: campaignData.name || 'Promotional Campaign',
        userId: { name: campaignData.audience || 'All Users' },
        timestamp: serverTimestamp()
      });
      
      const statsRef = doc(db, 'platformStats', 'counters');
      const statsDoc = await getDoc(statsRef);
      const currentCoins = statsDoc.exists() ? (statsDoc.data().totalCoins || 0) : 0;
      
      if (!statsDoc.exists()) {
        await setDoc(statsRef, { totalCoins: currentCoins + campaignData.amount }, { merge: true });
      } else {
        await updateDoc(statsRef, { totalCoins: currentCoins + campaignData.amount });
      }

      setCampaignModalOpen(false);
      toast.success('Campaign launched successfully! Coins awarded.');
      fetchEconomy();
    } catch (error) {
      toast.error('Failed to launch campaign');
    }
  };

  if (loading || !data) return (
    <div style={{ padding: '64px 24px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
      Loading Economy Data...
    </div>
  );

  const estimatedLiability = data.totalCirculation * data.config.burnRate;

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 0 32px 0' }}>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginBottom: 32 }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 16 }}>
          <div>
            <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: '1.5rem', color: '#F59E0B' }}>🪙</span> Coins Economy
            </h1>
            <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9375rem' }}>Manage the core loyalty currency, liabilities, and campaigns.</p>
          </div>
          <button 
            onClick={() => setCampaignModalOpen(true)}
            style={{ padding: '12px 24px', backgroundColor: '#FBBF24', color: '#78350F', fontWeight: 700, borderRadius: '8px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8, boxShadow: '0 1px 2px rgba(0,0,0,0.05)' }}
          >
            <span>🚀</span> Launch Campaign
          </button>
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <div style={{ backgroundColor: '#FEF3C7', padding: '24px', borderRadius: '16px', border: '1px solid #FDE68A' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#92400E', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Coins in Circulation</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#D97706' }}>{data.totalCirculation.toLocaleString()} 🪙</div>
        </div>
        <div style={{ backgroundColor: '#FEF2F2', padding: '24px', borderRadius: '16px', border: '1px solid #FECACA' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#991B1B', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Estimated Liability</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#DC2626' }}>₹{estimatedLiability.toLocaleString(undefined, {minimumFractionDigits: 2, maximumFractionDigits: 2})}</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Earn Rate</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#111827' }}>{data.config.earnRate}</div>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', marginTop: '4px' }}>Coins per ₹1 spent</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Burn Rate</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#111827' }}>₹{data.config.burnRate}</div>
          <div style={{ fontSize: '0.6875rem', fontWeight: 600, color: '#9CA3AF', marginTop: '4px' }}>Value of 1 coin</div>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '32px' }}>
        
        {/* Config Form */}
        <div style={{ flex: '1 1 300px' }}>
          <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: '0 0 24px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
              <span>⚙️</span> Economy Configuration
            </h3>
            <form onSubmit={handleSaveConfig} style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              <div style={{ padding: '16px', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6', borderRadius: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>Earn Rate (Coins / ₹1)</label>
                <input 
                  type="number" step="0.01" name="earnRate" value={configForm.earnRate} onChange={handleConfigChange}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
                <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', color: '#6B7280' }}>Example: 0.1 means 1 coin per ₹10 spent.</p>
              </div>

              <div style={{ padding: '16px', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6', borderRadius: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>Burn Rate (₹ / 1 Coin)</label>
                <input 
                  type="number" step="0.01" name="burnRate" value={configForm.burnRate} onChange={handleConfigChange}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
                <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', color: '#6B7280' }}>Example: 0.50 means 1 coin covers ₹0.50 of the bill.</p>
              </div>

              <div style={{ padding: '16px', backgroundColor: '#F9FAFB', border: '1px solid #F3F4F6', borderRadius: '12px' }}>
                <label style={{ display: 'block', fontSize: '0.875rem', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>Max Redemption Cap (%)</label>
                <input 
                  type="number" step="1" name="maxRedemptionCap" value={configForm.maxRedemptionCap} onChange={handleConfigChange}
                  style={{ width: '100%', padding: '10px 12px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.875rem', boxSizing: 'border-box' }}
                />
                <p style={{ margin: '8px 0 0 0', fontSize: '0.75rem', color: '#6B7280' }}>Max % of cart total that can be paid with coins.</p>
              </div>

              <button type="submit" style={{ width: '100%', padding: '12px', backgroundColor: '#111827', color: '#FFF', borderRadius: '8px', border: 'none', fontWeight: 600, fontSize: '0.9375rem', cursor: 'pointer' }}>
                Save Configuration
              </button>
            </form>
          </div>
        </div>

        {/* Transaction Log */}
        <div style={{ flex: '2 1 500px' }}>
          <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', display: 'flex', flexDirection: 'column', height: '100%' }}>
            <div style={{ padding: '20px', borderBottom: '1px solid #F3F4F6', backgroundColor: '#F9FAFB', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
              <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>
                <span>📜</span> Recent Transactions Ledger
              </h3>
            </div>
            <div style={{ overflowX: 'auto', flex: 1 }}>
              <table style={{ width: '100%', minWidth: '600px', borderCollapse: 'collapse', textAlign: 'left' }}>
                <thead>
                  <tr style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <th style={{ padding: '12px 20px', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Date</th>
                    <th style={{ padding: '12px 20px', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Customer</th>
                    <th style={{ padding: '12px 20px', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Type</th>
                    <th style={{ padding: '12px 20px', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Amount</th>
                    <th style={{ padding: '12px 20px', fontSize: '0.6875rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Description</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr><td colSpan="5" style={{ padding: '48px 24px', textAlign: 'center', color: '#9CA3AF', fontSize: '0.875rem' }}>No transactions recorded yet.</td></tr>
                  ) : (
                    transactions.map(tx => {
                      const dt = tx.timestamp?.toDate ? tx.timestamp.toDate() : new Date(tx.timestamp || Date.now());
                      
                      let badgeColor = '#F3F4F6'; let badgeText = '#4B5563';
                      if (tx.type === 'earned') { badgeColor = '#D1FAE5'; badgeText = '#065F46'; }
                      else if (tx.type === 'bonus') { badgeColor = '#FEF3C7'; badgeText = '#92400E'; }
                      else if (tx.type === 'redeemed') { badgeColor = '#DBEAFE'; badgeText = '#1E40AF'; }
                      else { badgeColor = '#FEE2E2'; badgeText = '#991B1B'; }

                      return (
                      <tr key={tx._id} style={{ borderBottom: '1px solid #F9FAFB' }}>
                        <td style={{ padding: '12px 20px', fontSize: '0.75rem', color: '#6B7280', whiteSpace: 'nowrap' }}>{dt.toLocaleString()}</td>
                        <td style={{ padding: '12px 20px', fontSize: '0.875rem', fontWeight: 600, color: '#374151' }}>{tx.userId?.name || 'Unknown'}</td>
                        <td style={{ padding: '12px 20px' }}>
                          <span style={{ backgroundColor: badgeColor, color: badgeText, padding: '2px 8px', borderRadius: '4px', fontSize: '0.6875rem', fontWeight: 700, textTransform: 'uppercase' }}>
                            {tx.type}
                          </span>
                        </td>
                        <td style={{ padding: '12px 20px', fontSize: '0.9375rem', fontWeight: 800, color: ['earned', 'bonus'].includes(tx.type) ? '#059669' : '#DC2626' }}>
                          {['earned', 'bonus'].includes(tx.type) ? '+' : '-'}{tx.amount}
                        </td>
                        <td style={{ padding: '12px 20px', fontSize: '0.75rem', color: '#4B5563' }}>{tx.description}</td>
                      </tr>
                    )})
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
