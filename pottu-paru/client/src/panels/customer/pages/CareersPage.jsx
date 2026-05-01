import React, { useState, useEffect } from 'react';
import { db, storage } from '../../../firebase/config';
import { 
  collection, 
  getDocs, 
  addDoc,
  query, 
  where, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';

const CareersPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedJob, setSelectedJob] = useState(null);
  const [isApplying, setIsApplying] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Form State
  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    experience: '',
    linkedin: '',
    coverLetter: '',
    expectedSalary: '',
    joiningDate: '',
    resume: null
  });

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const q = query(
        collection(db, 'careers_jobs'), 
        where('status', '==', 'Open'),
        orderBy('createdAt', 'desc')
      );
      const querySnapshot = await getDocs(q);
      const jobsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobs(jobsList);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      setLoading(false);
    }
  };

  const handleApply = (job) => {
    setSelectedJob(job);
    setIsApplying(true);
    setSubmitted(false);
  };

  const handleFileChange = (e) => {
    if (e.target.files[0]) {
      setForm(prev => ({ ...prev, resume: e.target.files[0] }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setUploading(true);

    try {
      let resumeUrl = '';
      if (form.resume) {
        const resumeRef = ref(storage, `resumes/${Date.now()}_${form.resume.name}`);
        const uploadTask = await uploadBytes(resumeRef, form.resume);
        resumeUrl = await getDownloadURL(uploadTask.ref);
      }

      await addDoc(collection(db, 'job_applications'), {
        jobId: selectedJob.id,
        jobTitle: selectedJob.title,
        name: form.name,
        email: form.email,
        phone: form.phone,
        experience: form.experience,
        linkedin: form.linkedin,
        coverLetter: form.coverLetter,
        expectedSalary: form.expectedSalary,
        joiningDate: form.joiningDate,
        resumeUrl,
        status: 'Pending',
        submittedAt: new Date().toISOString()
      });

      setSubmitted(true);
      setUploading(false);
      setTimeout(() => {
        setIsApplying(false);
        setForm({
          name: '', email: '', phone: '', experience: '',
          linkedin: '', coverLetter: '', expectedSalary: '',
          joiningDate: '', resume: null
        });
      }, 3000);
    } catch (error) {
      console.error("Error submitting application:", error);
      setUploading(false);
      alert("Something went wrong. Please try again.");
    }
  };

  return (
    <div style={{ backgroundColor: '#FDF6EC', minHeight: '100vh' }}>
      {/* Hero Section */}
      <section style={{ backgroundColor: '#1A1208', color: '#fff', padding: '100px 24px', textAlign: 'center' }}>
        <div style={{ maxWidth: '800px', margin: '0 auto' }}>
          <h1 style={{ fontSize: 'clamp(2.5rem, 6vw, 4rem)', fontWeight: 900, marginBottom: '24px' }}>
            We Don't Just Deliver Food.<br />
            <span style={{ color: '#E8640C' }}>We Create Opportunities.</span>
          </h1>
          <p style={{ fontSize: '1.25rem', color: '#9C9189', lineHeight: 1.6 }}>
            Join the mission to build India's most transparent food technology platform.
          </p>
        </div>
      </section>

      <div style={{ maxWidth: '1000px', margin: '64px auto', padding: '0 24px' }}>
        <h2 style={{ fontSize: '2rem', fontWeight: 800, color: '#1A1208', marginBottom: '32px' }}>Open Positions</h2>

        {loading ? (
          <div style={{ textAlign: 'center', padding: '100px' }}>Searching for opportunities...</div>
        ) : (
          <div style={{ display: 'grid', gap: '20px' }}>
            {jobs.map(job => (
              <div key={job.id} style={{ 
                backgroundColor: 'white', padding: '32px', borderRadius: '24px', 
                border: '1.5px solid #EDE8E0', boxShadow: '0 10px 30px rgba(26,18,8,0.03)',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '24px'
              }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                    <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#1A1208' }}>{job.title}</h3>
                    {job.priority !== 'New' && (
                      <span style={{ 
                        padding: '4px 10px', borderRadius: '6px', fontSize: '0.65rem', fontWeight: 800,
                        backgroundColor: job.priority === 'Urgent' ? '#FEE2E2' : '#FFFBEB',
                        color: job.priority === 'Urgent' ? '#991B1B' : '#92400E',
                        textTransform: 'uppercase'
                      }}>
                        {job.priority}
                      </span>
                    )}
                  </div>
                  <div style={{ display: 'flex', gap: '20px', color: '#9C9189', fontSize: '0.9rem', flexWrap: 'wrap' }}>
                    <span>📂 {job.department}</span>
                    <span>📍 {job.location}</span>
                    <span>💼 {job.employmentType}</span>
                    <span>⏱️ {job.workType}</span>
                  </div>
                </div>
                <button 
                  onClick={() => handleApply(job)}
                  style={{ 
                    padding: '14px 32px', backgroundColor: '#1A1208', color: 'white', 
                    borderRadius: '12px', fontWeight: 800, border: 'none', cursor: 'pointer',
                    transition: 'transform 0.2s'
                  }}
                  onMouseEnter={e => e.currentTarget.style.transform = 'scale(1.05)'}
                  onMouseLeave={e => e.currentTarget.style.transform = 'scale(1)'}
                >
                  Apply Now
                </button>
              </div>
            ))}

            {jobs.length === 0 && (
              <div style={{ textAlign: 'center', padding: '80px', backgroundColor: '#fff', borderRadius: '32px', border: '1.5px solid #EDE8E0' }}>
                <div style={{ fontSize: '4rem', marginBottom: '24px' }}>🌱</div>
                <h3 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '12px' }}>New Roles Sprouting Soon</h3>
                <p style={{ color: '#9C9189', maxWidth: '400px', margin: '0 auto' }}>
                  We're currently scaling our operations. Follow us or check back next week for fresh opportunities!
                </p>
              </div>
            )}
          </div>
        )}

        {/* Campaign Banner */}
        <div style={{ 
          marginTop: '80px', padding: '60px', backgroundColor: '#1A1208', borderRadius: '40px', 
          color: '#fff', textAlign: 'center', position: 'relative', overflow: 'hidden' 
        }}>
          <div style={{ position: 'absolute', top: '-40px', right: '-40px', fontSize: '15rem', opacity: 0.05 }}>P²</div>
          <h2 style={{ fontSize: '2.5rem', fontWeight: 900, marginBottom: '16px' }}>Creating Jobs. Creating Future.</h2>
          <p style={{ fontSize: '1.1rem', color: '#9C9189', maxWidth: '600px', margin: '0 auto', lineHeight: 1.6 }}>
            On May 1st (Labour Day), we're launching our largest hiring drive. Be part of the team that values ethics as much as efficiency.
          </p>
        </div>
      </div>

      {/* Application Modal */}
      {isApplying && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(26,18,8,0.7)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 1000, padding: '20px', backdropFilter: 'blur(8px)'
        }}>
          <div style={{ 
            backgroundColor: 'white', borderRadius: '32px', width: '100%', maxWidth: '700px', 
            maxHeight: '90vh', overflowY: 'auto', padding: '48px', position: 'relative'
          }}>
            <button onClick={() => setIsApplying(false)} style={{ position: 'absolute', top: '32px', right: '32px', background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
            
            {submitted ? (
              <div style={{ textAlign: 'center', padding: '40px 0' }}>
                <div style={{ fontSize: '5rem', marginBottom: '24px' }}>🚀</div>
                <h2 style={{ fontSize: '2rem', fontWeight: 900, color: '#1A1208', marginBottom: '16px' }}>Application Sent!</h2>
                <p style={{ color: '#9C9189', fontSize: '1.1rem', lineHeight: 1.6 }}>
                  Thank you for applying to be a {selectedJob.title}. Our hiring team will review your profile and get back to you soon.
                </p>
              </div>
            ) : (
              <>
                <div style={{ marginBottom: '40px' }}>
                  <h2 style={{ fontSize: '1.75rem', fontWeight: 900, color: '#1A1208', marginBottom: '8px' }}>Apply for {selectedJob.title}</h2>
                  <p style={{ color: '#9C9189' }}>{selectedJob.department} • {selectedJob.location}</p>
                </div>

                <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '24px' }}>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Full Name *</label>
                    <input required value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="John Doe" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Email Address *</label>
                    <input required type="email" value={form.email} onChange={e => setForm({...form, email: e.target.value})} placeholder="john@example.com" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Phone Number *</label>
                    <input required value={form.phone} onChange={e => setForm({...form, phone: e.target.value})} placeholder="+91 XXXXX XXXXX" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }} />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Experience *</label>
                    <input required value={form.experience} onChange={e => setForm({...form, experience: e.target.value})} placeholder="e.g. 5 Years" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }} />
                  </div>

                  <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Resume Upload (PDF) *</label>
                    <input required type="file" accept=".pdf" onChange={handleFileChange} style={{ padding: '12px', borderRadius: '14px', border: '1.5px solid #EDE8E0', backgroundColor: '#F9F8F6' }} />
                  </div>

                  <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>LinkedIn Profile URL</label>
                    <input value={form.linkedin} onChange={e => setForm({...form, linkedin: e.target.value})} placeholder="https://linkedin.com/in/username" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0' }} />
                  </div>

                  <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                    <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Cover Letter / Statement of Interest</label>
                    <textarea rows={4} value={form.coverLetter} onChange={e => setForm({...form, coverLetter: e.target.value})} placeholder="Why do you want to join Pottu Paru?" style={{ padding: '16px', borderRadius: '14px', border: '1.5px solid #EDE8E0', resize: 'none' }} />
                  </div>

                  <div style={{ gridColumn: 'span 2', marginTop: '16px' }}>
                    <button 
                      type="submit" 
                      disabled={uploading}
                      style={{ 
                        width: '100%', padding: '20px', backgroundColor: '#1A1208', color: 'white', 
                        border: 'none', borderRadius: '16px', fontWeight: 800, fontSize: '1rem', 
                        cursor: uploading ? 'not-allowed' : 'pointer', opacity: uploading ? 0.7 : 1
                      }}
                    >
                      {uploading ? 'Submitting Application...' : 'Submit Application'}
                    </button>
                  </div>
                </form>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default CareersPage;
