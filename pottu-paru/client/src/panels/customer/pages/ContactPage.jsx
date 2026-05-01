import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { db, storage } from '../../../firebase/config';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const ContactPage = () => {
  const location = useLocation();
  const queryParams = new URLSearchParams(location.search);
  const initialType = queryParams.get('type') || 'General Inquiry';

  const [form, setForm] = useState({ 
    name: '', 
    email: '', 
    phone: '', 
    userType: 'Customer',
    requestType: initialType, 
    subject: '',
    description: '',
    priority: 'Medium',
    screenshot: null
  });
  
  const [uploading, setUploading] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (queryParams.get('type')) {
      const type = queryParams.get('type');
      const mappedType = type === 'bug' ? 'Bug Report' : type === 'help' ? 'Technical Support' : 'General Inquiry';
      setForm(prev => ({ ...prev, requestType: mappedType }));
    }
  }, [location.search]);

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setForm(prev => ({ ...prev, screenshot: e.target.files[0] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      let screenshotUrl = '';
      if (form.screenshot) {
        const screenshotRef = ref(storage, `support_screenshots/${Date.now()}_${form.screenshot.name}`);
        const uploadTask = await uploadBytes(screenshotRef, form.screenshot);
        screenshotUrl = await getDownloadURL(uploadTask.ref);
      }

      await addDoc(collection(db, 'support_requests'), {
        fullName: form.name,
        email: form.email,
        phone: form.phone,
        userType: form.userType,
        requestType: form.requestType,
        subject: form.subject,
        description: form.description,
        priority: form.priority,
        attachmentUrl: screenshotUrl,
        status: 'Pending',
        createdAt: serverTimestamp(),
        adminNote: '',
      });

      setSent(true);
      setUploading(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (error) {
      console.error("Error submitting support request:", error);
      setUploading(false);
      alert("Submission failed. Please check your connection.");
    }
  };

  const officialContact = {
    name: 'G.V.V. SATYANRAYANA',
    title: 'APP DEVELOPER',
    gmail: 'satish.pottuparu@gmail.com',
    support: 'pottuparu.support@gmail.com',
    phone: '6303987443',
    whatsapp: '916303987443'
  };

  return (
    <div style={{ backgroundColor: '#FDF6EC', minHeight: '100vh', padding: '64px 24px' }}>
      <div style={{ maxWidth: '1000px', margin: '0 auto' }}>
        
        {/* Header */}
        <div style={{ textAlign: 'center', marginBottom: '64px' }}>
          <h1 style={{ fontSize: 'clamp(2rem, 5vw, 3rem)', fontWeight: 900, color: '#1A1208', marginBottom: '16px', letterSpacing: '-0.02em' }}>
            Official Support Center
          </h1>
          <p style={{ color: '#5C5249', fontSize: '1.1rem', maxWidth: '750px', margin: '0 auto', lineHeight: 1.6 }}>
            For support, partnerships, technical issues, business inquiries, bug reports, and platform assistance, please contact the official Pottu Paru app developer directly.
          </p>
        </div>

        {/* Central Official Contact Card */}
        <div style={{ 
          backgroundColor: '#1A1208', 
          borderRadius: '32px', 
          padding: '48px', 
          color: '#fff', 
          textAlign: 'center',
          marginBottom: '64px',
          boxShadow: '0 20px 50px rgba(26,18,8,0.2)',
          position: 'relative',
          overflow: 'hidden'
        }}>
          <div style={{ position: 'absolute', top: '-20px', right: '-20px', fontSize: '12rem', opacity: 0.03 }}>P²</div>
          
          <div style={{ fontSize: '3rem', marginBottom: '16px' }}>👑</div>
          <h2 style={{ fontSize: '1.75rem', fontWeight: 800, marginBottom: '4px' }}>Official Support & Contact</h2>
          <div style={{ fontSize: '1.1rem', fontWeight: 700, color: '#E8640C', marginBottom: '32px' }}>
            {officialContact.name} <span style={{ fontWeight: 400, color: '#9C9189', fontSize: '0.9rem' }}>({officialContact.title})</span>
          </div>

          <div style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', // Increased min-width to prevent overlap
            gap: '24px',
            marginTop: '12px'
          }}>
            {[
              { label: 'GMAIL', value: officialContact.gmail, icon: '📧', href: `mailto:${officialContact.gmail}`, color: '#E8640C' },
              { label: 'SUPPORT', value: officialContact.support, icon: '📩', href: `mailto:${officialContact.support}`, color: '#E8640C' },
              { label: 'CALL US', value: `+91 ${officialContact.phone}`, icon: '📞', href: `tel:${officialContact.phone}`, color: '#E8640C' },
              { label: 'WHATSAPP', value: 'Chat Directly', icon: '💬', href: `https://wa.me/${officialContact.whatsapp}`, color: '#25D366' }
            ].map(item => (
              <a 
                key={item.label}
                href={item.href} 
                target={item.label === 'WHATSAPP' ? '_blank' : undefined}
                rel={item.label === 'WHATSAPP' ? 'noopener noreferrer' : undefined}
                style={{ 
                  backgroundColor: 'rgba(255,255,255,0.05)', 
                  padding: '24px 20px', 
                  borderRadius: '24px', 
                  textDecoration: 'none', 
                  color: '#fff', 
                  transition: 'all 0.3s ease',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  border: '1.5px solid rgba(255,255,255,0.03)',
                  textAlign: 'center'
                }} 
                onMouseEnter={e => {
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.08)';
                  e.currentTarget.style.transform = 'translateY(-5px)';
                  e.currentTarget.style.borderColor = 'rgba(232,100,12,0.3)';
                }} 
                onMouseLeave={e => {
                  e.currentTarget.style.backgroundColor = 'rgba(255,255,255,0.05)';
                  e.currentTarget.style.transform = 'translateY(0)';
                  e.currentTarget.style.borderColor = 'rgba(255,255,255,0.03)';
                }}
              >
                <div style={{ fontSize: '2rem', marginBottom: '16px' }}>{item.icon}</div>
                <div style={{ fontSize: '0.7rem', color: '#9C9189', marginBottom: '6px', fontWeight: 800, letterSpacing: '0.05em' }}>{item.label}</div>
                <div style={{ 
                  fontSize: '0.85rem', 
                  fontWeight: 600, 
                  wordBreak: 'break-all', // CRITICAL: Prevents email overflow
                  color: item.label === 'WHATSAPP' ? '#25D366' : '#fff',
                  lineHeight: 1.4
                }}>
                  {item.value}
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* Support Request Form */}
        <div style={{ 
          backgroundColor: '#fff', 
          borderRadius: '40px', 
          padding: '48px', 
          boxShadow: '0 20px 60px rgba(26,18,8,0.06)', 
          border: '1.5px solid #EDE8E0' 
        }}>
          {sent ? (
            <div style={{ textAlign: 'center', padding: '60px 0' }}>
              <div style={{ fontSize: '5rem', marginBottom: '24px' }}>📬</div>
              <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#1A1208', marginBottom: '16px' }}>Request Received</h2>
              <p style={{ color: '#9C9189', fontSize: '1.1rem', lineHeight: 1.6, maxWidth: '500px', margin: '0 auto 32px' }}>
                Thank you, {form.name}. Your request has been logged. You will receive an update as soon as our developer reviews your case.
              </p>
              <button 
                onClick={() => setSent(false)}
                style={{ padding: '16px 40px', backgroundColor: '#E8640C', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 800, cursor: 'pointer' }}
              >
                Send Another Request
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '32px' }}>Submit a Support Request</h3>
              
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Full Name *</label>
                  <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="John Doe" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Email Address *</label>
                  <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="john@example.com" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Phone Number *</label>
                  <input required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+91 XXXXX XXXXX" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>I am a... *</label>
                  <select value={form.userType} onChange={e => setForm({...form, userType: e.target.value})} style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6', appearance: 'none' }}>
                    <option>Customer</option>
                    <option>Restaurant Owner</option>
                    <option>Delivery Agent</option>
                    <option>Career Applicant</option>
                    <option>Other</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '24px', marginBottom: '24px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Request Type *</label>
                  <select value={form.requestType} onChange={e => setForm({...form, requestType: e.target.value})} style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6', appearance: 'none' }}>
                    <option>General Inquiry</option>
                    <option>Technical Support</option>
                    <option>Bug Report</option>
                    <option>Refund Issue</option>
                    <option>Partnership Request</option>
                    <option>Restaurant Onboarding</option>
                    <option>Delivery Agent Issue</option>
                    <option>Payment Issue</option>
                    <option>Other</option>
                  </select>
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Priority Level</label>
                  <select value={form.priority} onChange={e => setForm({...form, priority: e.target.value})} style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6', appearance: 'none' }}>
                    <option>Low</option>
                    <option>Medium</option>
                    <option>High</option>
                    <option>Urgent</option>
                  </select>
                </div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Subject / Issue Title *</label>
                <input required value={form.subject} onChange={e => setForm({...form, subject: e.target.value})} placeholder="Brief title of your issue" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '24px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Detailed Description *</label>
                <textarea required rows={5} value={form.description} onChange={e => setForm({...form, description: e.target.value})} placeholder="Please provide all details..." style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6', resize: 'none' }} />
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginBottom: '40px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Screenshot / Proof (Optional)</label>
                <input type="file" onChange={handleFileChange} accept="image/*" style={{ padding: '12px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
              </div>

              <button 
                type="submit" 
                disabled={uploading}
                style={{ 
                  width: '100%', 
                  padding: '20px', 
                  backgroundColor: '#1A1208', 
                  color: 'white', 
                  border: 'none', 
                  borderRadius: '20px', 
                  fontWeight: 800, 
                  fontSize: '1.1rem',
                  cursor: uploading ? 'not-allowed' : 'pointer',
                  boxShadow: '0 10px 30px rgba(26,18,8,0.1)'
                }}
              >
                {uploading ? 'Uploading Request...' : 'Submit Official Support Request'}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};

export default ContactPage;
