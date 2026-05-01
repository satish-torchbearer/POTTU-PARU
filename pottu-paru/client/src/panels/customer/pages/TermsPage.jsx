import React from 'react';

const sectionStyle = { marginBottom: '32px' };
const h2Style = {
  fontSize: '1.125rem', fontWeight: 700, color: 'var(--text-primary, #1A1208)',
  marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '10px',
};
const pStyle = { fontSize: '0.95rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.8 };

const TermsPage = () => (
  <div style={{ maxWidth: '800px', margin: '0 auto', padding: '48px 24px 80px' }}>
    <div style={{ marginBottom: '36px' }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '12px' }}>
        <span style={{ fontSize: '2rem' }}>📜</span>
        <h1 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)' }}>Terms of Service</h1>
      </div>
      <p style={{ color: 'var(--text-muted, #9C9189)', fontSize: '0.875rem' }}>Last updated: April 2026 · Effective immediately</p>
      <div style={{
        marginTop: '16px', padding: '14px 18px', borderRadius: '12px',
        backgroundColor: 'rgba(232,100,12,0.06)', border: '1px solid rgba(232,100,12,0.15)',
        fontSize: '0.85rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.6,
      }}>
        By accessing and using Pottu Paru, you agree to be bound by these Terms of Service.
        These terms govern your use of our food ordering platform, including ordering, payments, and delivery services.
      </div>
    </div>

    <div style={{ display: 'flex', flexDirection: 'column', gap: '28px' }}>
      <section style={sectionStyle}>
        <h2 style={h2Style}><span>✅</span> 1. Acceptance of Terms</h2>
        <p style={pStyle}>
          By creating an account, placing orders, or using any Pottu Paru services, you acknowledge that you have read,
          understood, and agree to these Terms. These terms apply to all users including customers, restaurant partners,
          and delivery agents. If you do not agree, please discontinue use immediately.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🍽️</span> 2. Platform Services</h2>
        <p style={pStyle}>
          Pottu Paru is a technology platform connecting customers with restaurant partners for food ordering and delivery.
          We operate on a <strong>zero-commission model for customers</strong> — you pay the actual restaurant menu price.
          Restaurants pay a monthly subscription fee to be listed on our platform. We are not a food manufacturer or
          delivery company; we facilitate connections between parties.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>👤</span> 3. User Accounts</h2>
        <p style={pStyle}>You agree to:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>Provide accurate, current, and complete information during registration</li>
          <li>Maintain the security of your account credentials</li>
          <li>Accept responsibility for all activity under your account</li>
          <li>Notify us immediately of any unauthorized access</li>
          <li>Not create multiple accounts or share account access</li>
        </ul>
        <p style={{ ...pStyle, marginTop: '8px' }}>
          We reserve the right to suspend or terminate accounts that violate these terms or engage in fraudulent activity.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>💳</span> 4. Orders & Payments</h2>
        <p style={pStyle}>Key payment terms:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>All prices displayed include applicable taxes unless otherwise stated</li>
          <li>Payment must be completed via supported methods: <strong>UPI</strong> or <strong>Cash on Delivery (COD)</strong></li>
          <li>UPI payments require transaction verification by the restaurant before order preparation begins</li>
          <li>COD availability is determined by individual restaurant settings</li>
          <li>Orders are subject to restaurant availability and operational hours</li>
          <li>We reserve the right to cancel orders due to pricing errors or fraud detection</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🏪</span> 5. Restaurant Partners</h2>
        <p style={pStyle}>Restaurant partners listed on Pottu Paru are independent businesses responsible for:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>Maintaining FSSAI food safety standards and proper licensing</li>
          <li>Accurate menu listings, pricing, and availability</li>
          <li>Timely order preparation and quality assurance</li>
          <li>Payment verification for UPI transactions</li>
        </ul>
        <p style={{ ...pStyle, marginTop: '8px' }}>
          Pottu Paru is not responsible for food quality, preparation, or hygiene, which remains
          the sole responsibility of the restaurant partner.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🚴</span> 6. Delivery</h2>
        <p style={pStyle}>
          Delivery times are estimates and may vary based on order volume, traffic, weather, and distance.
          Pottu Paru uses OTP-based delivery verification to ensure secure handoff. Customers must:
        </p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>Provide accurate and reachable delivery addresses</li>
          <li>Be available to receive the order at the specified address</li>
          <li>Share the delivery OTP only with the assigned delivery agent</li>
          <li>Report any delivery issues within 24 hours of order completion</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🚫</span> 7. Prohibited Activities</h2>
        <p style={pStyle}>Users must not:</p>
        <ul style={{ ...pStyle, paddingLeft: '24px', marginTop: '8px' }}>
          <li>Submit fraudulent payment claims or fake transaction IDs</li>
          <li>Abuse the delivery OTP system or harass delivery agents</li>
          <li>Place orders with intent to cancel or commit payment fraud</li>
          <li>Attempt to manipulate reviews, ratings, or promotional systems</li>
          <li>Use the platform for any illegal or unauthorized purpose</li>
        </ul>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>⚖️</span> 8. Limitation of Liability</h2>
        <p style={pStyle}>
          Pottu Paru's total liability is limited to the amount paid for the specific order in question.
          We are not liable for indirect, incidental, special, or consequential damages including lost profits,
          data loss, or business interruption arising from platform use.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>🔄</span> 9. Changes to Terms</h2>
        <p style={pStyle}>
          We may update these Terms periodically. Continued use of Pottu Paru after changes constitutes
          acceptance. Material changes will be communicated via email or in-app notification.
        </p>
      </section>

      <section style={sectionStyle}>
        <h2 style={h2Style}><span>📞</span> 10. Contact</h2>
        <div style={{
          marginTop: '12px', padding: '16px 20px', borderRadius: '12px',
          backgroundColor: 'var(--bg-secondary, #FAFAF8)', border: '1px solid var(--border-color, #EDE8E0)',
          fontSize: '0.9rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.8,
        }}>
          📧 Email: <a href="mailto:legal@pottuparu.com" style={{ color: '#E8640C', fontWeight: 600 }}>legal@pottuparu.com</a><br />
          📞 Phone: <a href="tel:6303987443" style={{ color: '#E8640C', fontWeight: 600 }}>+91 63039 87443</a><br />
          🏢 Jurisdiction: Puducherry, India
        </div>
      </section>
    </div>
  </div>
);

export default TermsPage;
