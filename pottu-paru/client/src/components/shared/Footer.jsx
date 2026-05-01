import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer style={{ 
      backgroundColor: '#1A1208', 
      color: '#fff', 
      padding: '80px 24px 40px',
      borderTop: '1px solid rgba(232,100,12,0.1)'
    }}>
      <div style={{ maxWidth: 1200, margin: '0 auto' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', 
          gap: 48, 
          marginBottom: 64 
        }}>
          {/* Brand Column */}
          <div>
            <Link to="/" style={{ display: 'inline-flex', alignItems: 'center', gap: 12, textDecoration: 'none', marginBottom: 24 }}>
              <img 
                src="/official-logo.png" 
                alt="Pottu Paru" 
                width={48}
                height={48}
                style={{ height: '48px', width: '48px', objectFit: 'contain' }}
                onError={(e) => { e.target.style.display = 'none'; }}
              />
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                <span style={{ fontWeight: 800, color: '#fff', fontSize: '1.25rem', lineHeight: 1 }}>Pottu Paru</span>
                <span style={{ fontWeight: 600, color: '#E8640C', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginTop: '4px' }}>Direct Ordering Platform</span>
              </div>
            </Link>
            <p style={{ color: '#9C9189', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '24px' }}>
              Pottu Paru is a direct bridge between customers and restaurants. 
              Smart food ordering, fair pricing, and direct connections. 
              Built by local problem solvers.
            </p>
            <div style={{ fontSize: '0.85rem', color: '#E8640C', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span>⭐</span> Trusted by Restaurants Across Pondicherry & Tamil Nadu
            </div>
          </div>
          
          {/* Company Column */}
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 24, color: '#E8640C' }}>Company</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Link to="/about" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none', transition: 'color 0.2s' }} onMouseEnter={e => e.target.style.color = '#fff'} onMouseLeave={e => e.target.style.color = '#9C9189'}>About Us</Link>
              <Link to="/contact" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }} onMouseEnter={e => e.target.style.color = '#fff'} onMouseLeave={e => e.target.style.color = '#9C9189'}>Contact Us</Link>
              <Link to="/careers" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }} onMouseEnter={e => e.target.style.color = '#fff'} onMouseLeave={e => e.target.style.color = '#9C9189'}>Careers</Link>
              <Link to="/contact?type=bug" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }} onMouseEnter={e => e.target.style.color = '#fff'} onMouseLeave={e => e.target.style.color = '#9C9189'}>Bug Report</Link>
              <Link to="/contact?type=help" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }} onMouseEnter={e => e.target.style.color = '#fff'} onMouseLeave={e => e.target.style.color = '#9C9189'}>Help Center</Link>
            </div>
          </div>
          
          {/* Partners Column */}
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 24, color: '#E8640C' }}>Partners</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Link to="/register?role=restaurant" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>For Restaurants</Link>
              <Link to="/register?role=agent" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>For Delivery Agents</Link>
              <Link to="/register?role=agent" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Become Delivery Partner</Link>
              <Link to="/contact?type=partner" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Partner Support</Link>
            </div>
          </div>

          {/* Legal Column */}
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 24, color: '#E8640C' }}>Legal</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <Link to="/legal/privacy" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Privacy Policy</Link>
              <Link to="/legal/terms" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Terms of Service</Link>
              <Link to="/legal/refund" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Refund Policy</Link>
              <Link to="/legal/cancellation" style={{ color: '#9C9189', fontSize: '0.9rem', textDecoration: 'none' }}>Cancellation Policy</Link>
            </div>
          </div>

          {/* Contact Support Column */}
          <div>
            <h4 style={{ fontWeight: 700, fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em', marginBottom: 24, color: '#E8640C' }}>Support</h4>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <a href="tel:+916303987443" style={{ color: '#fff', fontSize: '0.9rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📞</span> Call Us
              </a>
              <a href="mailto:satish.pottuparu@gmail.com" style={{ color: '#fff', fontSize: '0.9rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span>📧</span> Official Support
              </a>
              <a href="https://wa.me/916303987443" target="_blank" rel="noopener noreferrer" style={{ color: '#25D366', fontSize: '0.9rem', textDecoration: 'none', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                <span>💬</span> WhatsApp Support
              </a>
            </div>
          </div>
        </div>
        
        {/* Bottom Bar */}
        <div style={{ 
          borderTop: '1px solid rgba(255,255,255,0.05)', 
          paddingTop: 32, 
          display: 'flex', 
          flexWrap: 'wrap', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          fontSize: '0.8rem', 
          color: '#6B7280', 
          gap: 16 
        }}>
          <div>
            &copy; {new Date().getFullYear()} Pottu Paru. All rights reserved. 
            <span style={{ marginLeft: '12px', color: '#374151' }}>Made with ❤️ in India</span>
          </div>
          <div style={{ display: 'flex', gap: 24 }}>
            <span style={{ cursor: 'pointer' }}>Facebook</span>
            <span style={{ cursor: 'pointer' }}>Instagram</span>
            <span style={{ cursor: 'pointer' }}>Twitter</span>
            <span style={{ cursor: 'pointer' }}>LinkedIn</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
