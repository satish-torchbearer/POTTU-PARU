import React from 'react';

const LegalLayout = ({ title, lastUpdated, children }) => {
  return (
    <div style={{ backgroundColor: '#FDF6EC', minHeight: '100vh', padding: '80px 24px' }}>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ marginBottom: '48px', borderBottom: '2px solid #EDE8E0', paddingBottom: '32px' }}>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, color: '#1A1208', marginBottom: '16px' }}>
            {title}
          </h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <span style={{ 
              backgroundColor: '#E8640C15', 
              color: '#E8640C', 
              padding: '6px 12px', 
              borderRadius: '8px', 
              fontSize: '0.75rem', 
              fontWeight: 800,
              textTransform: 'uppercase'
            }}>
              Official Document
            </span>
            <span style={{ color: '#9C9189', fontSize: '0.875rem', fontWeight: 600 }}>
              Last Updated: {lastUpdated}
            </span>
          </div>
        </div>

        <div className="legal-content" style={{ 
          color: '#5C5249', 
          lineHeight: 1.8, 
          fontSize: '1.05rem',
          backgroundColor: '#fff',
          padding: '48px',
          borderRadius: '32px',
          boxShadow: '0 10px 40px rgba(26,18,8,0.03)',
          border: '1px solid #EDE8E0'
        }}>
          {children}
        </div>

        <div style={{ marginTop: '48px', textAlign: 'center', padding: '32px', backgroundColor: '#1A1208', borderRadius: '24px', color: '#fff' }}>
          <h4 style={{ fontWeight: 700, marginBottom: '8px' }}>Have questions about our terms?</h4>
          <p style={{ color: '#9C9189', fontSize: '0.9rem', marginBottom: '20px' }}>Our support team is available to clarify any legal or operational queries.</p>
          <a href="/contact" style={{ color: '#E8640C', fontWeight: 800, textDecoration: 'none', border: '1.5px solid #E8640C', padding: '10px 24px', borderRadius: '12px', display: 'inline-block' }}>Contact Support Center</a>
        </div>
      </div>
    </div>
  );
};

export default LegalLayout;
