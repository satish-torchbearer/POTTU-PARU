import React, { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { askAI, resetChat } from '../../services/aiService';

const AIAssistant = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [inputValue, setInputValue] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [showWelcome, setShowWelcome] = useState(false);
  const [currentGreeting, setCurrentGreeting] = useState('');
  const [suggestions, setSuggestions] = useState([]);
  const navigate = useNavigate();
  const chatEndRef = useRef(null);

  const defaultGreetings = [
    "Welcome to Pottu Paru! 🌟 I'm your AI concierge — ask me anything!",
    "Hello! I can help with food, orders, general questions, and more. What's on your mind?",
    "Hi there! Need food suggestions, order help, or have a question? I'm here! 🍔",
  ];

  const suggestionActions = {
    'View Restaurants': '/restaurants',
    'Explore Restaurants': '/restaurants',
    'Today\'s Offers': '/restaurants?sort=offers',
    'Check Offers': '/restaurants?sort=offers',
    'My Orders': '/orders',
    'Track Order': '/orders',
    'Contact Support': '/contact',
    'Call Us': 'tel:6303987443',
    'WhatsApp': 'https://wa.me/916303987443',
    'View Refund Policy': '/legal/refund',
    'Search Menu': '/restaurants',
    'About Pottu Paru': '/about',
    'Become Partner': '/login/restaurant',
  };

  useEffect(() => {
    const greetingShown = sessionStorage.getItem('ai_greeting_shown');
    if (!greetingShown) {
      const timer = setTimeout(() => {
        const greeting = defaultGreetings[Math.floor(Math.random() * defaultGreetings.length)];
        setShowWelcome(true);
        setMessages([{ role: 'assistant', text: greeting, timestamp: new Date() }]);
        setSuggestions(["Explore Restaurants", "Today's Offers", "My Orders"]);
        let i = 0;
        const interval = setInterval(() => {
          if (i <= greeting.length) { setCurrentGreeting(greeting.slice(0, i)); i++; }
          else { clearInterval(interval); setTimeout(() => setShowWelcome(false), 4000); }
        }, 35);
        sessionStorage.setItem('ai_greeting_shown', 'true');
        return () => clearInterval(interval);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, []);

  useEffect(() => { chatEndRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, isTyping]);

  const handleSend = async (e) => {
    e?.preventDefault();
    if (!inputValue.trim()) return;
    const userText = inputValue.trim();
    const userMsg = { role: 'user', text: userText, timestamp: new Date() };
    const updatedMessages = [...messages, userMsg];
    setMessages(updatedMessages);
    setInputValue('');
    setIsTyping(true);
    setShowWelcome(false);
    setSuggestions([]);

    try {
      const aiResult = await askAI(userText);
      setMessages(prev => [...prev, {
        role: 'assistant',
        text: aiResult.reply,
        timestamp: new Date(),
        intent: aiResult.intent
      }]);
      setSuggestions(aiResult.suggestions || []);
    } catch (err) {
      console.error('AI error:', err);
      setMessages(prev => [...prev, {
        role: 'assistant', timestamp: new Date(), intent: 'general',
        text: "I'm here to help! Try asking about food, restaurants, or your orders. 🍽️",
      }]);
      setSuggestions(["Explore Restaurants", "My Orders", "Contact Support"]);
    }
    setIsTyping(false);
  };

  const handleSuggestionClick = (label) => {
    const path = suggestionActions[label];
    if (path) {
      if (path.startsWith('http') || path.startsWith('tel:')) { window.open(path, '_blank'); }
      else { navigate(path); setIsOpen(false); }
    } else {
      setInputValue(label);
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth < 640;
  const isCheckoutPage = typeof window !== 'undefined' && window.location.pathname.includes('/checkout');
  const isGroupOrderPage = typeof window !== 'undefined' && window.location.pathname.includes('/group-order');
  const shouldMoveLeft = isCheckoutPage || isGroupOrderPage;

  return (
    <div style={{ 
      position: 'fixed', 
      bottom: isMobile ? '12px' : '30px', 
      right: shouldMoveLeft ? 'auto' : (isMobile ? '10px' : '30px'),
      left: shouldMoveLeft ? (isMobile ? '10px' : '30px') : 'auto',
      zIndex: 100000 
    }}>
      {/* Floating Icon */}
      <div onClick={() => { setIsOpen(!isOpen); setShowWelcome(false); }}
        style={{
          width: isMobile ? '40px' : '72px', height: isMobile ? '40px' : '72px',
          backgroundColor: '#1A1208', borderRadius: isMobile ? '14px' : '24px',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer', boxShadow: isMobile ? '0 4px 16px rgba(232,100,12,0.3)' : '0 8px 24px rgba(232,100,12,0.35)',
          border: isMobile ? '1.5px solid #E8640C' : '2px solid #E8640C', position: 'relative',
          transition: 'all 0.4s cubic-bezier(0.175,0.885,0.32,1.275)',
          transform: isOpen ? 'scale(0.9) rotate(5deg)' : 'scale(1)',
          backgroundImage: 'url("/ai-assistant-icon.png")', backgroundSize: 'cover', backgroundPosition: 'center',
          animation: isMobile ? 'none' : 'floatOrb 3s ease-in-out infinite',
        }}
        onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.1)'}
        onMouseLeave={e => e.currentTarget.style.transform = isOpen ? 'scale(0.9) rotate(5deg)' : 'scale(1)'}
      >
        {!isOpen && <div style={{ position:'absolute',width:'100%',height:'100%',borderRadius: isMobile ? '14px' : '24px',border: isMobile ? '1.5px solid #E8640C' : '2px solid #E8640C',animation:'pulseOrb 2s linear infinite',opacity:0.6 }}/>}
      </div>

      {/* Welcome Bubble */}
      {showWelcome && !isOpen && (
        <div style={{
          position:'fixed', bottom: isMobile?'60px':'130px', right: isMobile?'10px':'30px',
          backgroundColor:'#1A1208', padding: isMobile?'8px 12px':'14px 20px', borderRadius: isMobile?'12px 12px 4px 12px':'16px 16px 4px 16px',
          boxShadow: isMobile?'0 4px 16px rgba(232,100,12,0.2)':'0 10px 30px rgba(232,100,12,0.3)', width: isMobile?'170px':'280px',
          border: isMobile?'1px solid rgba(232,100,12,0.5)':'1.5px solid #E8640C', animation:'slideInUp 0.5s ease-out', cursor:'pointer', zIndex:9999
        }} onClick={() => { setIsOpen(true); setShowWelcome(false); }}>
          <div style={{display:'flex',gap:'6px',marginBottom:'4px'}}>
            <span style={{fontSize: isMobile?'0.5rem':'0.6rem',fontWeight:700,color:'#E8640C',textTransform:'uppercase',letterSpacing:'0.05em'}}>AI Concierge</span>
            <span style={{fontSize: isMobile?'0.45rem':'0.5rem',color:'#059669',fontWeight:600}}>● NVIDIA</span>
          </div>
          <div style={{fontSize: isMobile?'0.72rem':'0.85rem',color:'rgba(255,255,255,0.9)',lineHeight:1.4,fontWeight: isMobile?400:500}}>
            {currentGreeting}
            <span style={{ display: currentGreeting.length < (messages[0]?.text?.length||0)?'inline-block':'none', width:'2px',height:'12px',backgroundColor:'#E8640C',marginLeft:'2px',animation:'blink 0.8s infinite' }}/>
          </div>
          <button onClick={e=>{e.stopPropagation();setShowWelcome(false);}} style={{position:'absolute',top:'-8px',left:'-8px',width:'18px',height:'18px',borderRadius:'50%',backgroundColor:'#2D1E0B',color:'#9C9189',border:'1px solid rgba(232,100,12,0.5)',cursor:'pointer',display:'flex',alignItems:'center',justifyContent:'center',fontSize:'8px',lineHeight:1,padding:0,minHeight:'18px'}}>✕</button>
        </div>
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div style={{
          position:'fixed', bottom: isMobile?'76px':'110px', right: isMobile?'8px':'30px',
          width: isMobile?'calc(100vw - 16px)':'400px', height: isMobile?'60vh':'540px', maxHeight: isMobile?'65vh':'75vh',
          backgroundColor:'#1A1208', borderRadius: isMobile?'20px':'28px',
          boxShadow:'0 20px 60px rgba(0,0,0,0.5)', border:'1px solid rgba(232,100,12,0.3)',
          overflow:'hidden', display:'flex', flexDirection:'column',
          animation:'panelPopUp 0.3s cubic-bezier(0.175,0.885,0.32,1.275)', transformOrigin:'bottom right', zIndex:9999
        }}>
          {/* Header */}
          <div style={{padding:'16px 20px',background:'linear-gradient(135deg,#2D1E0B,#1A1208)',borderBottom:'1px solid rgba(255,255,255,0.05)',display:'flex',justifyContent:'space-between',alignItems:'center'}}>
            <div style={{display:'flex',alignItems:'center',gap:'12px'}}>
              <div style={{width:'36px',height:'36px',borderRadius:'10px',border:'1.5px solid #E8640C',display:'flex',alignItems:'center',justifyContent:'center',backgroundColor:'#1A1208'}}>
                <span style={{fontSize:'1.2rem'}}>🛎️</span>
              </div>
              <div>
                <div style={{color:'#fff',fontWeight:800,fontSize:'0.95rem'}}>Pottu Paru AI</div>
                <div style={{color:'#059669',fontSize:'0.6rem',fontWeight:700,display:'flex',alignItems:'center',gap:'4px'}}>
                  <span style={{width:'6px',height:'6px',borderRadius:'50%',backgroundColor:'#059669',display:'inline-block'}}/>
                  NVIDIA Powered • Online
                </div>
              </div>
            </div>
            <button onClick={()=>setIsOpen(false)} style={{background:'none',border:'none',color:'#9C9189',cursor:'pointer',fontSize:'1rem'}}>✕</button>
          </div>

          {/* Chat Messages */}
          <div style={{flex:1,padding:'16px',overflowY:'auto',display:'flex',flexDirection:'column',gap:'12px',backgroundColor:'rgba(0,0,0,0.1)'}}>
            {messages.map((msg,idx) => (
              <div key={idx} style={{alignSelf:msg.role==='user'?'flex-end':'flex-start',maxWidth:'85%'}}>
                <div style={{
                  padding:'10px 14px',
                  borderRadius: msg.role==='user'?'16px 16px 4px 16px':'16px 16px 16px 4px',
                  backgroundColor: msg.role==='user'?'#E8640C':'rgba(255,255,255,0.05)',
                  color:'#fff', fontSize:'0.85rem', lineHeight:1.5,
                  boxShadow:'0 4px 12px rgba(0,0,0,0.1)',
                  border: msg.role==='user'?'none':'1px solid rgba(255,255,255,0.03)',
                  whiteSpace:'pre-wrap',
                }}>
                  {msg.text}
                </div>
                <div style={{fontSize:'0.55rem',color:'#5C5249',marginTop:'4px',textAlign:msg.role==='user'?'right':'left',display:'flex',alignItems:'center',gap:'6px',justifyContent:msg.role==='user'?'flex-end':'flex-start'}}>
                  {msg.role==='assistant' && msg.intent && <span style={{color:'#E8640C',fontWeight:700,textTransform:'uppercase',letterSpacing:'0.03em'}}>{msg.intent.replace('_',' ')}</span>}
                  {msg.timestamp?.toLocaleTimeString?.([], {hour:'2-digit',minute:'2-digit'})}
                </div>
              </div>
            ))}

            {/* Typing Indicator */}
            {isTyping && (
              <div style={{alignSelf:'flex-start',backgroundColor:'rgba(255,255,255,0.05)',padding:'12px 18px',borderRadius:'16px 16px 16px 4px',border:'1px solid rgba(255,255,255,0.03)',display:'flex',alignItems:'center',gap:'8px'}}>
                <span style={{color:'#E8640C',fontSize:'0.75rem',fontWeight:600}}>Pottu Paru AI is thinking</span>
                <span className="ai-dots" style={{display:'flex',gap:'3px'}}>
                  <span style={{width:'6px',height:'6px',borderRadius:'50%',backgroundColor:'#E8640C',animation:'dotBounce 1.4s infinite ease-in-out',animationDelay:'0s'}}/>
                  <span style={{width:'6px',height:'6px',borderRadius:'50%',backgroundColor:'#E8640C',animation:'dotBounce 1.4s infinite ease-in-out',animationDelay:'0.2s'}}/>
                  <span style={{width:'6px',height:'6px',borderRadius:'50%',backgroundColor:'#E8640C',animation:'dotBounce 1.4s infinite ease-in-out',animationDelay:'0.4s'}}/>
                </span>
              </div>
            )}
            <div ref={chatEndRef}/>
          </div>

          {/* Contextual Suggestions */}
          {suggestions.length > 0 && !isTyping && (
            <div style={{padding:'8px 16px',backgroundColor:'rgba(0,0,0,0.2)',borderTop:'1px solid rgba(255,255,255,0.05)'}}>
              <div style={{fontSize:'0.6rem',color:'#9C9189',fontWeight:700,marginBottom:'6px',textTransform:'uppercase',letterSpacing:'0.05em'}}>Suggested Actions</div>
              <div style={{display:'flex',gap:'8px',overflowX:'auto',paddingBottom:'4px',scrollbarWidth:'none'}}>
                {suggestions.map(s => (
                  <button key={s} onClick={()=>handleSuggestionClick(s)} style={{
                    padding:'6px 14px', backgroundColor:'rgba(255,255,255,0.03)',
                    border:'1px solid rgba(255,255,255,0.1)', borderRadius:'10px',
                    color:'#fff', fontSize:'0.72rem', fontWeight:700,
                    cursor:'pointer', whiteSpace:'nowrap', transition:'all 0.2s', fontFamily:'inherit',
                  }}
                  onMouseEnter={e=>e.currentTarget.style.borderColor='#E8640C'}
                  onMouseLeave={e=>e.currentTarget.style.borderColor='rgba(255,255,255,0.1)'}
                  >→ {s}</button>
                ))}
              </div>
            </div>
          )}

          {/* Input */}
          <div style={{padding:'16px 20px 24px',backgroundColor:'#1A1208'}}>
            <form onSubmit={handleSend} style={{display:'flex',gap:'8px',position:'relative'}}>
              <input type="text" value={inputValue} onChange={e=>setInputValue(e.target.value)}
                placeholder="Ask anything — food, general knowledge, support..."
                disabled={isTyping}
                style={{
                  flex:1, padding:'12px 45px 12px 16px', borderRadius:'16px',
                  backgroundColor:'rgba(255,255,255,0.05)', border:'1.5px solid rgba(255,255,255,0.1)',
                  color:'#fff', fontSize:'0.85rem', outline:'none', transition:'all 0.2s', fontFamily:'inherit',
                  opacity: isTyping ? 0.5 : 1,
                }}
                onFocus={e=>e.target.style.borderColor='#E8640C'}
                onBlur={e=>e.target.style.borderColor='rgba(255,255,255,0.1)'}
              />
              <button type="submit" disabled={isTyping || !inputValue.trim()} style={{
                position:'absolute', right:'6px', top:'6px', width:'32px', height:'32px',
                borderRadius:'10px', backgroundColor: isTyping?'#555':'#E8640C', color:'white',
                border:'none', cursor: isTyping?'not-allowed':'pointer',
                display:'flex', alignItems:'center', justifyContent:'center', fontSize:'1rem',
              }}>🏹</button>
            </form>
            <div style={{display:'flex',justifyContent:'center',gap:'20px',marginTop:'16px',opacity:0.6}}>
              <a href="tel:6303987443" style={{textDecoration:'none',color:'#fff',fontSize:'1rem'}}>📞</a>
              <a href="https://wa.me/916303987443" style={{textDecoration:'none',color:'#fff',fontSize:'1rem'}}>💬</a>
              <a href="mailto:support@pottuparu.com" style={{textDecoration:'none',color:'#fff',fontSize:'1rem'}}>📧</a>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes floatOrb { 0%,100%{transform:translateY(0)} 50%{transform:translateY(-10px)} }
        @keyframes pulseOrb { 0%{transform:scale(1);opacity:0.6} 100%{transform:scale(1.4);opacity:0} }
        @keyframes slideInUp { from{transform:translateY(30px);opacity:0} to{transform:translateY(0);opacity:1} }
        @keyframes panelPopUp { from{transform:scale(0.9) translateY(40px);opacity:0} to{transform:scale(1) translateY(0);opacity:1} }
        @keyframes blink { 0%,100%{opacity:1} 50%{opacity:0} }
        @keyframes dotBounce {
          0%,80%,100%{transform:scale(0.6);opacity:0.4}
          40%{transform:scale(1);opacity:1}
        }
      `}</style>
    </div>
  );
};

export default AIAssistant;
