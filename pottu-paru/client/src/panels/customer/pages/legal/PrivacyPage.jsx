import React from 'react';
import LegalLayout from './LegalLayout';

const PrivacyPage = () => {
  return (
    <LegalLayout title="Privacy Policy" lastUpdated="28 April 2026">
      <p style={{ marginBottom: '24px' }}>At Pottu Paru, we value your privacy and are committed to protecting your personal data. This policy explains how we collect, use, and safeguard your information.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>1. Data Collection</h3>
          <p>We collect information you provide directly to us, such as when you create an account, place an order, or contact support. This includes your name, email, phone number, and delivery address.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>2. Use of Information</h3>
          <p>Your data is used to process orders, personalize your experience, provide customer support, and send important service updates. We do not sell your personal data to third parties.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>3. Real-Time Kitchen Visibility</h3>
          <p>When you use our 'Live Kitchen Cam' feature, please note that we do not record or store any personal video data of customers. The stream is one-way from the restaurant kitchen to your device for transparency purposes only.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>4. Security</h3>
          <p>We implement industry-standard security measures to protect your data. However, no method of transmission over the internet is 100% secure.</p>
        </section>
      </div>
    </LegalLayout>
  );
};

export default PrivacyPage;
