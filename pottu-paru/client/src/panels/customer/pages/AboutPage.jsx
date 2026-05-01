import React from 'react';

const AboutPage = () => {
  return (
    <div style={{ backgroundColor: 'var(--bg-primary, #FDF6EC)', minHeight: '100vh' }}>
      {/* Hero Section */}
      <section style={{ backgroundColor: '#1A1208', color: '#fff', padding: '100px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, marginBottom: '24px', lineHeight: 1.1 }}>
            Built for Real Food <br />
            <span style={{ color: '#E8640C' }}>Ordering Problems.</span>
          </h1>
          <p style={{ fontSize: '1.25rem', color: '#9C9189', lineHeight: 1.6 }}>
            Connecting Customers and Restaurants Without Extra Cost.
          </p>
        </div>
      </section>

      {/* The Story */}
      <section style={{ padding: '80px 24px', maxWidth: '900px', margin: '0 auto' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '48px' }}>
          <div>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '24px' }}>Why We Started Pottu Paru</h2>
            <div style={{ fontSize: '1.1rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.8, display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <p>
                In Pondicherry, Madagadipet, and nearby college areas, we observed a common problem.
              </p>
              <p>
                Thousands of students and working professionals were ordering food directly through WhatsApp messages and phone calls because they wanted simple ordering, direct communication, and fair pricing.
              </p>
              <p>
                Restaurants were also struggling to manage repeated calls, missed orders, confusion in addresses, and delayed confirmations. There was no proper system connecting customers and restaurants smoothly.
              </p>
              <p style={{ fontWeight: 700, color: 'var(--text-primary, #1A1208)', fontSize: '1.25rem', borderLeft: '4px solid #E8640C', paddingLeft: '20px' }}>
                That is where Pottu Paru was born.
              </p>
              <p>
                We created Pottu Paru as a direct bridge — a smart ordering platform that removes confusion, saves time, and creates trust. We are not a traditional delivery company; we are building the ordering interface that simplifies business for everyone.
              </p>
            </div>
          </div>

          {/* Core Promise */}
          <div style={{ backgroundColor: 'var(--bg-card, #fff)', padding: '48px', borderRadius: '32px', border: '1.5px solid var(--border-color, #EDE8E0)', boxShadow: '0 10px 30px rgba(26,18,8,0.03)' }}>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '20px' }}>Zero Extra Cost for Customers</h2>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.7, marginBottom: '24px' }}>
              Customers should never pay unnecessary hidden charges. If a food item costs ₹150 in the restaurant, the customer should pay ₹150 — not ₹180, not ₹220.
            </p>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '16px' }}>
              {['No Inflated Pricing', 'No Hidden Fees', 'No Forced Commissions', 'Pure Fair Pricing'].map(p => (
                <div key={p} style={{ display: 'flex', alignItems: 'center', gap: '10px', fontWeight: 700, color: '#E8640C' }}>
                  <span>✅</span> {p}
                </div>
              ))}
            </div>
          </div>

          {/* Restaurant Model */}
          <div>
            <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '24px' }}>Affordable Subscription for Restaurants</h2>
            <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.7, marginBottom: '32px' }}>
              Instead of charging heavy commissions on every order, Pottu Paru works on a simple subscription-based model. This helps small restaurants grow without financial pressure.
            </p>
            <div style={{ textAlign: 'center', padding: '40px', backgroundColor: '#1A1208', borderRadius: '24px', color: '#fff' }}>
              <div style={{ fontSize: '0.9rem', color: '#9C9189', textTransform: 'uppercase', fontWeight: 700, marginBottom: '8px' }}>Plans Starting From</div>
              <div style={{ fontSize: '3rem', fontWeight: 900, color: '#E8640C' }}>₹10 <span style={{ fontSize: '1rem', color: '#fff', fontWeight: 400 }}>/ day</span></div>
              <p style={{ marginTop: '16px', fontSize: '0.9rem', opacity: 0.8 }}>No massive commission cuts. Only affordable digital growth.</p>
            </div>
          </div>

          {/* Founder Section */}
          <div style={{ display: 'flex', gap: '40px', alignItems: 'center', flexWrap: 'wrap', padding: '48px', backgroundColor: '#FFF5EE', borderRadius: '32px', border: '1px solid #E8640C20' }}>
            <div style={{ flex: 1, minWidth: '300px' }}>
              <h2 style={{ fontSize: '1.75rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '16px' }}>Built by Local Problem Solvers</h2>
              <p style={{ fontSize: '1.1rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.7 }}>
                Pottu Paru is being built with real ground-level understanding of how local restaurants and customers interact daily. We are solving practical problems — not building just another food app.
              </p>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontSize: '0.8rem', fontWeight: 800, color: '#E8640C', textTransform: 'uppercase', marginBottom: '12px' }}>Platform Status</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700 }}>🚀 Launching from Pondicherry</div>
              <div style={{ fontSize: '1.1rem', fontWeight: 700, marginTop: '8px' }}>🏢 Built for Local Businesses</div>
            </div>
          </div>

          {/* Mission */}
          <div style={{ textAlign: 'center', padding: '60px 0' }}>
            <h2 style={{ fontSize: '2rem', fontWeight: 800, color: 'var(--text-primary, #1A1208)', marginBottom: '16px' }}>Our Mission</h2>
            <p style={{ fontSize: '1.25rem', color: 'var(--text-secondary, #5C5249)', lineHeight: 1.6, maxWidth: '700px', margin: '0 auto' }}>
              To build India’s most trusted direct food ordering ecosystem where customers pay fair prices and restaurants grow without losing profits to high commissions.
            </p>
            <div style={{ marginTop: '32px', fontWeight: 700, color: 'var(--text-primary, #1A1208)' }}>
              Technology should simplify business — not exploit it.
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default AboutPage;
