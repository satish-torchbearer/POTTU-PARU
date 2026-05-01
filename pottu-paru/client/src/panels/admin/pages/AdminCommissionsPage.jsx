import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { collection, getDocs, doc, getDoc, updateDoc, setDoc } from 'firebase/firestore';
import { useToast } from '../../../components/shared/Toast';

const AdminCommissionsPage = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [defaultRateInput, setDefaultRateInput] = useState('');
  const [editRates, setEditRates] = useState({});
  const [settleAmount, setSettleAmount] = useState({});
  const toast = useToast();

  const fetchCommissions = async () => {
    setLoading(true);
    try {
      const statsRef = doc(db, 'platformStats', 'counters');
      const statsDoc = await getDoc(statsRef);
      
      let defaultRate = 10;
      if (statsDoc.exists() && statsDoc.data().defaultCommissionRate !== undefined) {
        defaultRate = statsDoc.data().defaultCommissionRate;
      }

      const resSnap = await getDocs(collection(db, 'restaurants'));
      const restaurants = resSnap.docs.map(d => ({ _id: d.id, ...d.data() }));

      setData({
        defaultRate,
        summary: { 
          platformRevenue: 0, // Real business requirement: Start from zero
          monthRevenue: 0,    // Real business requirement: Start from zero
          avgRate: defaultRate 
        },
        restaurants
      });
      setDefaultRateInput(defaultRate);
    } catch (error) {
      console.error('Failed to load commissions', error);
      toast.error('Failed to load commissions');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCommissions();
  }, []);

  const handleUpdateDefault = async () => {
    if (!window.confirm(`Update default rate to ${defaultRateInput}%?`)) return;
    try {
      const statsRef = doc(db, 'platformStats', 'counters');
      const statsDoc = await getDoc(statsRef);
      if (!statsDoc.exists()) {
        await setDoc(statsRef, { defaultCommissionRate: Number(defaultRateInput) }, { merge: true });
      } else {
        await updateDoc(statsRef, { defaultCommissionRate: Number(defaultRateInput) });
      }
      fetchCommissions();
      toast.success('Default commission rate updated');
    } catch (error) {
      console.error(error);
      toast.error('Failed to update rate');
    }
  };

  const handleUpdateOverride = async (id, rate) => {
    try {
      await updateDoc(doc(db, 'restaurants', id), { commissionRate: rate });
      setEditRates(prev => { const n = {...prev}; delete n[id]; return n; });
      fetchCommissions();
      toast.success('Restaurant commission rate updated');
    } catch (error) {
      toast.error('Failed to update rate');
    }
  };

  const handleSettlePayment = async (id, amountStr) => {
    const amount = Number(amountStr);
    if (!amount || amount <= 0) {
      toast.error('Enter a valid amount to settle');
      return;
    }
    try {
      const restDoc = data.restaurants.find(r => r._id === id);
      const currentOwed = restDoc.commissionOwed || 0;
      let newOwed = currentOwed - amount;
      if (newOwed < 0) newOwed = 0;
      
      await updateDoc(doc(db, 'restaurants', id), { commissionOwed: newOwed });
      setSettleAmount(prev => { const n = {...prev}; delete n[id]; return n; });
      fetchCommissions();
      toast.success(`Successfully recorded payment of ₹${amount}`);
    } catch (error) {
      toast.error('Failed to settle payment');
    }
  };

  if (loading || !data) return (
    <div style={{ padding: '64px 24px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem', fontWeight: 500 }}>
      Loading Business Data...
    </div>
  );

  return (
    <div style={{ maxWidth: 1200, margin: '0 auto', padding: '0 0 32px 0' }}>
      
      {/* Header section */}
      <div style={{ marginBottom: 32 }}>
        <h1 style={{ fontSize: '1.875rem', fontWeight: 800, color: '#111827', margin: '0 0 8px 0', display: 'flex', alignItems: 'center', gap: 12 }}>
          <span style={{ fontSize: '1.5rem' }}>💰</span> Commission Manager
        </h1>
        <p style={{ margin: 0, color: '#6B7280', fontSize: '0.9375rem' }}>
          Track platform revenue, adjust take rates, and collect owed commissions.
        </p>
      </div>

      {/* Summary Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '24px', marginBottom: '32px' }}>
        <div style={{ backgroundColor: '#F0FDF4', padding: '24px', borderRadius: '16px', border: '1px solid #DCFCE7' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#166534', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Platform Revenue (All Time)</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#15803D' }}>₹{data.summary.platformRevenue.toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Revenue (This Month)</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#111827' }}>₹{data.summary.monthRevenue.toLocaleString()}</div>
        </div>
        <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)' }}>
          <div style={{ fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '8px' }}>Avg Take Rate</div>
          <div style={{ fontSize: '2.25rem', fontWeight: 800, color: '#E8640C' }}>{data.summary.avgRate}%</div>
        </div>
      </div>

      {/* Default Rate Config */}
      <div style={{ backgroundColor: '#FFFFFF', padding: '24px', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', marginBottom: '32px', maxWidth: '600px' }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700, color: '#111827', margin: '0 0 8px 0' }}>Default Commission Rate</h3>
        <p style={{ fontSize: '0.875rem', color: '#6B7280', margin: '0 0 20px 0' }}>This rate automatically applies to any newly approved restaurants unless overridden.</p>
        
        <div style={{ display: 'flex', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{ position: 'relative', flex: '1 1 200px' }}>
            <input 
              type="number" 
              value={defaultRateInput} 
              onChange={e => setDefaultRateInput(e.target.value)} 
              style={{ width: '100%', padding: '12px 40px 12px 16px', border: '1px solid #D1D5DB', borderRadius: '8px', fontSize: '1rem', outline: 'none', boxSizing: 'border-box' }}
            />
            <span style={{ position: 'absolute', right: '16px', top: '13px', fontWeight: 700, color: '#9CA3AF' }}>%</span>
          </div>
          <button 
            onClick={handleUpdateDefault} 
            style={{ padding: '0 24px', height: '46px', backgroundColor: '#111827', color: '#FFF', fontWeight: 600, border: 'none', borderRadius: '8px', cursor: 'pointer', flexShrink: 0 }}
          >
            Save Default
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 24 }}>
        <h3 style={{ fontSize: '1.125rem', fontWeight: 700, color: '#111827', margin: 0 }}>Per-Restaurant Overrides & Collections</h3>
      </div>

      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB', boxShadow: '0 1px 2px rgba(0,0,0,0.02)', overflow: 'hidden' }}>
        <div style={{ overflowX: 'auto' }}>
          <table style={{ width: '100%', minWidth: '800px', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ backgroundColor: '#F9FAFB', borderBottom: '1px solid #E5E7EB' }}>
                <th style={{ padding: '16px 24px', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Restaurant</th>
                <th style={{ padding: '16px 24px', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Rate</th>
                <th style={{ padding: '16px 24px', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Edit Override</th>
                <th style={{ padding: '16px 24px', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Owed Amount</th>
                <th style={{ padding: '16px 24px', fontSize: '0.75rem', fontWeight: 700, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'right' }}>Settle Payment</th>
              </tr>
            </thead>
            <tbody>
              {data.restaurants.map(rest => {
                const isOverridden = rest.commissionRate !== undefined && rest.commissionRate !== null;
                const activeRate = isOverridden ? rest.commissionRate : data.defaultRate;
                const isEditingRate = editRates[rest._id] !== undefined;
                const owedAmount = rest.commissionOwed || 0;

                return (
                  <tr key={rest._id} style={{ borderBottom: '1px solid #F3F4F6' }}>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ fontWeight: 600, color: '#111827', fontSize: '0.875rem', marginBottom: '4px' }}>{rest.name}</div>
                      {rest.isApproved 
                        ? <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#059669', backgroundColor: '#D1FAE5', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>Approved</span> 
                        : <span style={{ fontSize: '0.6875rem', fontWeight: 700, color: '#D97706', backgroundColor: '#FEF3C7', padding: '2px 8px', borderRadius: '4px', textTransform: 'uppercase' }}>Pending</span>
                      }
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                        <span style={{ fontWeight: 800, fontSize: '1.125rem', color: '#111827' }}>{activeRate}%</span>
                        {isOverridden ? 
                          <span style={{ fontSize: '0.625rem', fontWeight: 700, color: '#C2410C', backgroundColor: '#FFEDD5', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>Custom</span> : 
                          <span style={{ fontSize: '0.625rem', fontWeight: 700, color: '#6B7280', backgroundColor: '#F3F4F6', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase' }}>Default</span>
                        }
                      </div>
                    </td>
                    <td style={{ padding: '16px 24px' }}>
                      {isEditingRate ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                          <input 
                            type="number" 
                            value={editRates[rest._id]} 
                            onChange={e => setEditRates({...editRates, [rest._id]: e.target.value})}
                            style={{ width: '60px', padding: '6px 8px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.875rem', outline: 'none' }}
                          />
                          <button onClick={() => handleUpdateOverride(rest._id, Number(editRates[rest._id]))} style={{ padding: '6px 12px', backgroundColor: '#F0FDF4', color: '#166534', border: '1px solid #BBF7D0', borderRadius: '6px', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>Save</button>
                          <button onClick={() => setEditRates(prev => { const n = {...prev}; delete n[rest._id]; return n; })} style={{ background: 'none', border: 'none', color: '#6B7280', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}>Cancel</button>
                        </div>
                      ) : (
                        <button 
                          onClick={() => setEditRates({...editRates, [rest._id]: activeRate})}
                          style={{ padding: '6px 16px', backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', borderRadius: '6px', color: '#374151', fontSize: '0.75rem', fontWeight: 600, cursor: 'pointer' }}
                        >
                          Override
                        </button>
                      )}
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      <span style={{ fontWeight: 800, fontSize: '1rem', color: owedAmount > 0 ? '#DC2626' : '#166534' }}>
                        ₹{owedAmount.toLocaleString()}
                      </span>
                    </td>
                    <td style={{ padding: '16px 24px', textAlign: 'right' }}>
                      {owedAmount > 0 ? (
                        <div style={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '8px' }}>
                          <input 
                            type="number" 
                            placeholder="Amt"
                            value={settleAmount[rest._id] || ''} 
                            onChange={e => setSettleAmount({...settleAmount, [rest._id]: e.target.value})}
                            style={{ width: '80px', padding: '8px', border: '1px solid #D1D5DB', borderRadius: '6px', fontSize: '0.875rem', outline: 'none' }}
                          />
                          <button onClick={() => handleSettlePayment(rest._id, settleAmount[rest._id])} style={{ padding: '8px 16px', backgroundColor: '#059669', color: '#FFF', border: 'none', borderRadius: '6px', fontSize: '0.875rem', fontWeight: 600, cursor: 'pointer' }}>
                            Settle
                          </button>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9CA3AF', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Settled</span>
                      )}
                    </td>
                  </tr>
                );
              })}
              {data.restaurants.length === 0 && (
                <tr>
                  <td colSpan="5" style={{ padding: '32px', textAlign: 'center', color: '#6B7280', fontSize: '0.875rem' }}>
                    No restaurants found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default AdminCommissionsPage;
