import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../../utils/api';
import { useCart } from '../../context/CartContext';

const FoodMoodSearch = () => {
  const [query, setQuery] = useState('');
  const [budget, setBudget] = useState('');
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);
  const [hasSearched, setHasSearched] = useState(false);
  const { addItem } = useCart();
  const navigate = useNavigate();

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!query) return;

    setLoading(true);
    setHasSearched(true);
    try {
      const budgetQuery = budget ? `&maxBudget=${budget}` : '';
      const { data } = await api.get(`/customer/mood-search?q=${encodeURIComponent(query)}${budgetQuery}`);
      if (data.success) {
        setResults(data.data);
      }
    } catch (error) {
      console.error('Mood search failed', error);
      setResults([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      background: 'linear-gradient(135deg, #1A1208 0%, #3D2A12 50%, #E8640C 100%)',
      borderRadius: '20px',
      padding: 'clamp(24px, 4vw, 40px)',
      color: 'white',
      boxShadow: '0 12px 40px rgba(26,18,8,0.3)',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {/* Background glow */}
      <div style={{
        position: 'absolute',
        top: '-80px',
        right: '-80px',
        width: '240px',
        height: '240px',
        background: 'rgba(232,100,12,0.15)',
        borderRadius: '50%',
        filter: 'blur(60px)',
      }} />

      <div style={{ position: 'relative', zIndex: 10 }}>
        <h2 style={{
          fontSize: 'clamp(1.5rem, 3vw, 2rem)',
          fontWeight: 800,
          marginBottom: '12px',
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
        }}>
          ✨ Food Mood Engine
        </h2>
        <p style={{
          color: 'rgba(255,255,255,0.75)',
          fontSize: '1rem',
          marginBottom: '28px',
          maxWidth: '640px',
          lineHeight: 1.6,
        }}>
          Don't know what to eat? Tell us how you're feeling or what you're craving. Our AI finds the perfect dish.
        </p>

        <form onSubmit={handleSearch} style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
        }}>
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="e.g., I'm feeling sick, need something warm..."
            required
            style={{
              flex: '1 1 300px',
              backgroundColor: 'rgba(255,255,255,0.12)',
              border: '1px solid rgba(255,255,255,0.2)',
              color: 'white',
              borderRadius: '12px',
              padding: '14px 18px',
              fontSize: '0.9375rem',
              outline: 'none',
              fontFamily: 'inherit',
              boxSizing: 'border-box',
            }}
          />
          <div style={{ position: 'relative', width: '160px' }}>
            <span style={{
              position: 'absolute',
              left: '14px',
              top: '50%',
              transform: 'translateY(-50%)',
              color: 'rgba(255,255,255,0.5)',
            }}>₹</span>
            <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Max Budget"
              style={{
                width: '100%',
                backgroundColor: 'rgba(255,255,255,0.12)',
                border: '1px solid rgba(255,255,255,0.2)',
                color: 'white',
                borderRadius: '12px',
                padding: '14px 14px 14px 30px',
                fontSize: '0.9375rem',
                outline: 'none',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            style={{
              backgroundColor: '#F5A623',
              color: '#1A1208',
              fontWeight: 700,
              padding: '14px 28px',
              borderRadius: '12px',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              opacity: loading ? 0.7 : 1,
              fontSize: '0.9375rem',
              fontFamily: 'inherit',
              whiteSpace: 'nowrap',
              boxShadow: '0 4px 12px rgba(245,166,35,0.3)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              minWidth: '120px',
            }}
          >
            {loading ? (
              <div style={{
                width: '20px',
                height: '20px',
                border: '2px solid #1A1208',
                borderTopColor: 'transparent',
                borderRadius: '50%',
                animation: 'spin 1s linear infinite',
              }} />
            ) : 'Find Food'}
          </button>
        </form>

        {hasSearched && !loading && results.length === 0 && (
          <div style={{
            textAlign: 'center',
            padding: '32px',
            backgroundColor: 'rgba(255,255,255,0.06)',
            borderRadius: '14px',
            border: '1px solid rgba(255,255,255,0.1)',
          }}>
            <p style={{ fontSize: '1rem', fontWeight: 500 }}>Hmm, we couldn't find a match for that mood.</p>
            <p style={{ color: 'rgba(255,255,255,0.6)', marginTop: '6px', fontSize: '0.875rem' }}>Try adjusting your query or budget!</p>
          </div>
        )}

        {results.length > 0 && (
          <div style={{ marginTop: '32px' }}>
            <h3 style={{ fontSize: '1.125rem', fontWeight: 700, marginBottom: '16px', color: '#F5A623' }}>
              Top AI Matches For You:
            </h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: window.innerWidth >= 768 ? '1fr 1fr' : '1fr',
              gap: '14px',
            }}>
              {results.map((item, idx) => (
                <div key={item._id || idx} style={{
                  backgroundColor: 'rgba(255,255,255,0.1)',
                  borderRadius: '14px',
                  border: '1px solid rgba(255,255,255,0.15)',
                  padding: '16px',
                  transition: 'background 0.2s',
                }}>
                  <div style={{ display: 'flex', gap: '14px' }}>
                    <img
                      src={item.image || ''}
                      alt={item.name}
                      style={{
                        width: '80px',
                        height: '80px',
                        borderRadius: '10px',
                        objectFit: 'cover',
                        flexShrink: 0,
                        backgroundColor: 'rgba(255,255,255,0.1)',
                      }}
                      onError={(e) => {
                        e.target.style.display = 'none';
                      }}
                    />
                    <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '4px' }}>
                        <h4 style={{ fontWeight: 700, fontSize: '1rem' }}>{item.name}</h4>
                        <span style={{ fontWeight: 700, color: '#F5A623', flexShrink: 0 }}>₹{item.price}</span>
                      </div>
                      <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.7)', marginBottom: '8px' }}>From {item.restaurantName}</p>
                      <div style={{
                        backgroundColor: 'rgba(0,0,0,0.2)',
                        padding: '8px 10px',
                        borderRadius: '8px',
                        marginBottom: '10px',
                      }}>
                        <p style={{ fontSize: '0.7rem', color: '#F5A623', fontWeight: 700, marginBottom: '2px' }}>✨ AI Says:</p>
                        <p style={{ fontSize: '0.8rem', color: 'rgba(255,255,255,0.85)', lineHeight: 1.4 }}>{item.highlight || item.matchReason}</p>
                      </div>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 'auto' }}>
                        <button
                          onClick={() => navigate(`/restaurant/${item.restaurantId._id || item.restaurantId}`)}
                          style={{
                            fontSize: '0.75rem',
                            color: 'rgba(255,255,255,0.7)',
                            background: 'none',
                            border: 'none',
                            cursor: 'pointer',
                            textDecoration: 'underline',
                            fontFamily: 'inherit',
                          }}
                        >View Restaurant</button>
                        <button
                          onClick={() => addItem(item, item.restaurantId._id || item.restaurantId, item.restaurantName)}
                          style={{
                            backgroundColor: 'white',
                            color: '#1A1208',
                            fontWeight: 700,
                            padding: '6px 14px',
                            borderRadius: '8px',
                            fontSize: '0.8rem',
                            border: 'none',
                            cursor: 'pointer',
                            fontFamily: 'inherit',
                          }}
                        >Add to Cart</button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );
};

export default FoodMoodSearch;
