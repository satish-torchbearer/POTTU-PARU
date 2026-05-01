import React from 'react';

const sectionStyle = {
  marginBottom: '32px',
};

const h2Style = {
  fontSize: '1.125rem',
  fontWeight: 700,
  color: 'var(--text-primary, #1A1208)',
  marginBottom: '12px',
  display: 'flex',
  alignItems: 'center',
  gap: '10px',
};

const pStyle = {
  fontSize: '0.95rem',
  color: 'var(--text-secondary, #5C5249)',
  lineHeight: 1.8,
};

const PrivacyPage = () => (
  <div style={{ maxWidth: '800px', margin: '0 auto', padding: '48px 24px 80px' }}>
    <div style={{ marginBottom: '36px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <span style={{ fontSize: '2rem' }}>🔒</span>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>Privacy Policy</h1>
      </div>
      <p style={{ color: 'var(--text-muted, #9C9189)', fontSize: '0.875rem' }}>Last updated: April 2026 · Effective immediately</p>
      <div style={{
        marginTop: '16px', padding: '14px 18px', borderRadius: '12px',
        backgroundColor: 'rgba(232,100,12,0.06)', border: '1px solid rgba(232,100,12,0.15)',
        fontSize: '0.85rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.6,
      }}>
        <strong style={{ color: '#E8640C' }}>Your privacy matters.</strong> Pottu Paru is committed to protecting your personal data.
        This policy explains what we collect, how we use it, and your rights as a user of our platform.
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <section style={sectionStyle}>
        <h2 style={h2Style}><span>📋</span> 1. Information We Collect</h2>
        <p style={pStyle}>We collect information you provide directly when using Pottu Paru:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li><strong>Account Data:</strong> Name, email, phone number, profile photo</li>
          <li><strong>Delivery Data:</strong> Saved addresses, location coordinates (with consent), delivery notes</li>
          <li><strong>Order Data:</strong> Order history, food preferences, payment method selections</li>
          <li><strong>Payment Data:</strong> UPI transaction IDs (we never store full UPI credentials or bank details)</li>
          <li><strong>Device Data:</strong> Browser type, IP address, device info for security and analytics</li>
          <li><strong>Communication Data:</strong> Support tickets, feedback, and chat messages</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🎯</span> 2. How We Use Your Information</h2>
        <p style={pStyle}>Your data is used exclusively to:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>Process and deliver your food orders</li>
          <li>Communicate order status updates and delivery notifications</li>
          <li>Personalize recommendations and AI-powered food suggestions</li>
          <li>Prevent fraud and ensure platform security</li>
          <li>Improve our services through anonymized analytics</li>
          <li>Send promotional offers (only with your consent)</li>
        </ul>
        <p style={{ ...pStyle, marginTop: '12px', fontWeight: 600 }}>
          ❌ We <strong>never</strong> sell, rent, or trade your personal data to third parties.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🛡️</span> 3. Data Security</h2>
        <p style={pStyle}>
          We employ industry-standard security measures including Firebase Authentication with encrypted tokens,
          Firestore security rules with role-based access control, HTTPS encryption for all data in transit,
          and server-side input validation. Payment information is processed through secure UPI channels
          and we never store complete payment credentials on our servers.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🍪</span> 4. Cookies & Local Storage</h2>
        <p style={pStyle}>
          We use essential cookies and localStorage to maintain your login session, theme preferences,
          and cart state. Optional analytics cookies help us understand platform usage patterns.
          You can control cookie preferences through your browser settings, though disabling essential
          cookies may affect platform functionality.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🤝</span> 5. Data Sharing</h2>
        <p style={pStyle}>We share limited data with:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li><strong>Restaurant Partners:</strong> Your name, delivery address, and order details (for order fulfillment)</li>
          <li><strong>Delivery Agents:</strong> Your delivery address, phone, and order details (for delivery)</li>
          <li><strong>Firebase (Google):</strong> Authentication and database hosting</li>
        </ul>
        <p style={{ ...pStyle, marginTop: '8px' }}>
          All partners are bound by data protection agreements.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>⚖️</span> 6. Your Rights</h2>
        <p style={pStyle}>You have the right to:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li><strong>Access:</strong> View all personal data we hold about you</li>
          <li><strong>Correct:</strong> Update inaccurate or incomplete information</li>
          <li><strong>Delete:</strong> Request permanent deletion of your account and data</li>
          <li><strong>Export:</strong> Receive a copy of your data in a portable format</li>
          <li><strong>Withdraw Consent:</strong> Opt out of marketing communications at any time</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>👶</span> 7. Children's Privacy</h2>
        <p style={pStyle}>
          Pottu Paru is not intended for users under 13 years of age. We do not knowingly collect
          personal information from children. If we discover we have collected data from a child under 13,
          we will delete it promptly.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>📞</span> 8. Contact Us</h2>
        <p style={pStyle}>
          For privacy inquiries, data requests, or concerns, contact our Data Protection Officer:
        </p>
        <div style={{
          marginTop: '12px', padding: '16px 20px', borderRadius: '12px',
          backgroundColor: 'var(--bg-secondary, #FAFAF8)', border: '1px solid var(--border-color, #EDE8E0)',
          fontSize: '0.9rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.8,
        }}>
          📧 Email: <a href="mailto:privacy@pottuparu.com" style={{ color: '#E8640C', fontWeight: 600 }}>privacy@pottuparu.com</a><br />
          📞 Phone: <a href="tel:6303987443" style={{ color: '#E8640C', fontWeight: 600 }}>+91 63039 87443</a><br />
          💬 WhatsApp: <a href="https://wa.me/916303987443" style={{ color: '#E8640C', fontWeight: 600 }}>Chat with us</a>
        </div>
      </section>
    </div>
  </div>
);

export default PrivacyPage;
