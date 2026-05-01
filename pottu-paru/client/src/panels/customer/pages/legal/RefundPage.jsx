import React from 'react';
import LegalLayout from './LegalLayout';

const RefundPage = () => {
  return (
    <LegalLayout title="Refund Policy" lastUpdated="28 April 2026">
      <p style={{ marginBottom: '24px' }}>Pottu Paru strives for excellence, but we understand things don't always go as planned. This policy outlines our commitment to fair refunds.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>1. Eligibility for Refunds</h3>
          <p>Refunds are typically granted in cases of:
            <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
              <li>Order not delivered due to platform or partner error.</li>
              <li>Missing items from your order (partial refund).</li>
              <li>Significantly incorrect food quality or wrong item delivered.</li>
              <li>Duplicate payments due to technical glitches.</li>
            </ul>
          </p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>2. Non-Refundable Scenarios</h3>
          <p>Refunds are not granted if:
            <ul style={{ paddingLeft: '20px', marginTop: '8px' }}>
              <li>Customer provides wrong address or is unavailable during delivery.</li>
              <li>Order is cancelled after the restaurant has started preparation.</li>
              <li>Personal taste preferences for correctly prepared food.</li>
            </ul>
          </p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>3. Processing Time</h3>
          <p>Once approved, refunds are processed within 5-7 business days to your original payment method. For UPI/Wallet payments, the reflection may be faster.</p>
        </section>
      </div>
    </LegalLayout>
  );
};

export default RefundPage;
