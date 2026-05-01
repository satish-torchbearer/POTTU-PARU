import React from 'react';
import LegalLayout from './LegalLayout';

const CancellationPage = () => {
  return (
    <LegalLayout title="Cancellation Policy" lastUpdated="28 April 2026">
      <p style={{ marginBottom: '24px' }}>To maintain fairness for our Restaurant Partners and Delivery Fleet, we follow a tiered cancellation policy.</p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>1. Customer Cancellations</h3>
          <p><strong>Immediate Cancellation:</strong> Within 60 seconds of placing the order, you can cancel for a full refund.</p>
          <p><strong>Post-Preparation:</strong> Once the restaurant accepts the order and begins preparation, cancellation is not allowed, or may attract a 100% cancellation fee.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>2. Scheduled Delivery Cancellations</h3>
          <p>Scheduled orders can be cancelled up to 2 hours before the delivery slot for a full refund. Cancellations within 2 hours are treated as standard orders.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>3. Platform Cancellations</h3>
          <p>In rare cases where we or the restaurant must cancel (e.g., item out of stock), a full refund will be issued immediately to your original payment method.</p>
        </section>

        <section>
          <h3 style={{ fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>4. Dining Reservation Cancellations</h3>
          <p>Table bookings can be cancelled at any time before the reservation. However, repeated late cancellations or no-shows may lead to a temporary booking block on your account.</p>
        </section>
      </div>
    </LegalLayout>
  );
};

export default CancellationPage;
