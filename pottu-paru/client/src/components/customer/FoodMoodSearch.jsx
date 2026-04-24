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
    <div className="bg-gradient-to-br from-indigo-900 to-purple-900 rounded-3xl p-6 sm:p-8 md:p-10 text-white shadow-2xl relative overflow-hidden">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 -mt-20 -mr-20 w-64 h-64 bg-white/10 rounded-full blur-3xl"></div>
      <div className="absolute bottom-0 left-0 -mb-20 -ml-20 w-64 h-64 bg-pink-500/20 rounded-full blur-3xl"></div>
      
      <div className="relative z-10">
        <h2 className="text-3xl sm:text-4xl font-extrabold mb-4 flex items-center gap-3">
          <span>✨</span> Food Mood Engine
        </h2>
        <p className="text-indigo-100 text-lg mb-8 max-w-2xl">
          Don't know what to eat? Just tell us what you're craving, how you're feeling, or what your budget is. Our AI will find the perfect dish for you.
        </p>

        <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-8">
          <div className="flex-1 relative">
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., I'm feeling sick, need something warm and comforting..."
              className="w-full bg-white/10 border border-white/20 text-white placeholder-indigo-200/70 rounded-xl px-5 py-4 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:bg-white/20 transition-all text-lg"
              required
            />
          </div>
          <div className="w-full md:w-48 relative">
             <span className="absolute left-4 top-4 text-indigo-200">₹</span>
             <input
              type="number"
              value={budget}
              onChange={(e) => setBudget(e.target.value)}
              placeholder="Max Budget"
              className="w-full bg-white/10 border border-white/20 text-white placeholder-indigo-200/70 rounded-xl pl-8 pr-4 py-4 focus:outline-none focus:ring-2 focus:ring-pink-400 focus:bg-white/20 transition-all text-lg"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="bg-pink-500 hover:bg-pink-400 text-white font-bold py-4 px-8 rounded-xl transition-colors disabled:opacity-70 whitespace-nowrap text-lg shadow-lg flex justify-center items-center"
          >
            {loading ? (
              <div className="w-6 h-6 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            ) : 'Find Food'}
          </button>
        </form>

        {hasSearched && !loading && results.length === 0 && (
          <div className="text-center p-8 bg-white/5 rounded-2xl border border-white/10">
            <p className="text-xl">Hmm, we couldn't find a perfect match for that mood right now.</p>
            <p className="text-indigo-200 mt-2">Try adjusting your query or budget!</p>
          </div>
        )}

        {results.length > 0 && (
          <div className="mt-10">
            <h3 className="text-xl font-bold mb-6 text-pink-200">Top AI Matches For You:</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {results.map((item, idx) => (
                <div key={item._id || idx} className="bg-white/10 backdrop-blur-md rounded-2xl border border-white/20 p-5 hover:bg-white/15 transition-all">
                  <div className="flex gap-4">
                    <img 
                      src={item.image || 'https://via.placeholder.com/100?text=No+Image'} 
                      alt={item.name} 
                      className="w-24 h-24 rounded-xl object-cover shadow-md shrink-0" 
                    />
                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-xl leading-tight">{item.name}</h4>
                          <span className="font-bold text-pink-300">₹{item.price}</span>
                        </div>
                        <p className="text-sm text-indigo-100 mb-2">From {item.restaurantName}</p>
                        
                        <div className="bg-indigo-900/50 p-2 rounded-lg border border-indigo-500/30 mb-3">
                          <p className="text-xs text-pink-200 font-bold mb-1">✨ AI Says:</p>
                          <p className="text-sm text-indigo-50 leading-snug">{item.highlight || item.matchReason}</p>
                        </div>
                      </div>
                      
                      <div className="flex justify-between items-center mt-2">
                        <button
                          onClick={() => navigate(`/restaurant/${item.restaurantId._id || item.restaurantId}`)}
                          className="text-xs text-indigo-200 hover:text-white underline decoration-indigo-400 underline-offset-2"
                        >
                          View Restaurant
                        </button>
                        <button
                          onClick={() => addItem(item, item.restaurantId._id || item.restaurantId, item.restaurantName)}
                          className="bg-white text-indigo-900 font-bold px-4 py-2 rounded-lg text-sm hover:bg-indigo-50 transition-colors shadow-sm"
                        >
                          Add to Cart
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default FoodMoodSearch;
