import React from 'react';
import LegalLayout from './LegalLayout';

const TermsPage = () => {
  const sections = [
    {
      id: 'definitions',
      title: '1. Definitions',
      content: (
        <>
          <p><strong>1.1 Customer:</strong> Any individual using the platform to browse restaurants, place food orders, reserve dining tables, schedule deliveries, or use other customer services.</p>
          <p><strong>1.2 Restaurant Partner:</strong> Any restaurant, food vendor, cloud kitchen, or food service provider registered on the platform for listing, order fulfillment, dining reservations, and related services.</p>
          <p><strong>1.3 Delivery Partner:</strong> Any delivery executive responsible for pickup and delivery of customer orders through the platform.</p>
          <p><strong>1.4 Universal Pool Delivery Partner:</strong> Independent delivery agents assigned by the platform across multiple restaurants.</p>
          <p><strong>1.5 Platform:</strong> Pottu Paru website, mobile application, admin systems, restaurant dashboards, and delivery partner systems.</p>
        </>
      )
    },
    {
      id: 'eligibility',
      title: '2. Eligibility',
      content: (
        <p>Users must be at least 18 years of age to create an account and use services independently. By using the platform, you confirm that all information provided is accurate, you have legal capacity to enter into binding agreements, and you will comply with applicable laws.</p>
      )
    },
    {
      id: 'account',
      title: '3. Account Registration',
      content: (
        <p>Users are responsible for maintaining confidentiality of login credentials, all activities under their account, and providing valid contact information. Pottu Paru reserves the right to suspend or terminate accounts for fraud, abuse, or policy violations.</p>
      )
    },
    {
      id: 'services',
      title: '4. Platform Services',
      content: (
        <p>Pottu Paru provides food ordering, scheduled delivery, dining reservations, group ordering, live kitchen viewing, and premium rewards. Service availability may vary by location.</p>
      )
    },
    {
      id: 'pricing',
      title: '5. Pricing Transparency Policy',
      content: (
        <p>We aim to ensure fair restaurant pricing, visible offer pricing, and honest billing without hidden inflation. Final payable amount is shown before checkout and may include item price, taxes, delivery, packaging, and service fees.</p>
      )
    },
    {
      id: 'orders',
      title: '6. Orders and Payments',
      content: (
        <p>Orders may be placed through Online Payment, COD, or Restaurant UPI. Once confirmed, cancellations may be restricted depending on preparation stage. Fraudulent payment behavior results in permanent suspension.</p>
      )
    },
    {
      id: 'promotions',
      title: '7. Promotions and Coupons',
      content: (
        <p>Promo codes are subject to validity periods, minimum order values, and usage limitations. Abuse of promotions may lead to removal of offers and account restrictions.</p>
      )
    },
    {
      id: 'dining',
      title: '8. Dining Reservations',
      content: (
        <p>Reservations are subject to restaurant approval and seating availability. Repeated no-shows may affect future booking eligibility.</p>
      )
    },
    {
      id: 'delivery-rules',
      title: '9. Delivery Partner Policies',
      content: (
        <p>Delivery partners must follow professional conduct, handle food responsibly, and avoid fraudulent completion. Misconduct may result in penalties, suspension, or legal action.</p>
      )
    },
    {
      id: 'disputes',
      title: '18. Dispute Resolution',
      content: (
        <p>We encourage ethical resolution through support first. Unresolved disputes shall be governed by the applicable laws of India, within the competent courts of India.</p>
      )
    }
  ];

  return (
    <LegalLayout title="Terms & Conditions" lastUpdated="28 April 2026">
      <div style={{ marginBottom: '40px' }}>
        <p style={{ fontSize: '1.15rem', fontWeight: 600, color: '#1A1208', marginBottom: '20px' }}>
          Welcome to Pottu Paru — See Before You Eat.
        </p>
        <p>
          By accessing or using Pottu Paru, you agree to comply with and be legally bound by these Terms and Conditions. If you do not agree, please do not use our services.
        </p>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
        {sections.map(section => (
          <section key={section.id} id={section.id}>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208', marginBottom: '16px', borderLeft: '4px solid #E8640C', paddingLeft: '16px' }}>
              {section.title}
            </h2>
            <div style={{ paddingLeft: '20px' }}>
              {section.content}
            </div>
          </section>
        ))}
      </div>

      <div style={{ marginTop: '64px', paddingTop: '32px', borderTop: '1px solid #EDE8E0', textAlign: 'center' }}>
        <p style={{ fontWeight: 800, color: '#1A1208', fontSize: '1.2rem' }}>Pottu Paru</p>
        <p style={{ color: '#E8640C', fontWeight: 700, fontSize: '0.9rem' }}>TRUST • TRANSPARENCY • INTEGRITY</p>
      </div>
    </LegalLayout>
  );
};

export default TermsPage;
