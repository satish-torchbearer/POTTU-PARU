import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { 
  collection, 
  getDocs, 
  updateDoc, 
  doc, 
  query, 
  orderBy 
} from 'firebase/firestore';

const AdminApplicationsPage = () => {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedApp, setSelectedApp] = useState(null);

  useEffect(() => {
    fetchApplications();
  }, []);

  const fetchApplications = async () => {
    try {
      const q = query(collection(db, 'job_applications'), orderBy('submittedAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const appsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setApplications(appsList);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching applications:", error);
      setLoading(false);
    }
  };

  const updateStatus = async (appId, newStatus) => {
    try {
      await updateDoc(doc(db, 'job_applications', appId), {
        status: newStatus,
        reviewedAt: new Date().toISOString()
      });
      fetchApplications();
      if (selectedApp?.id === appId) {
        setSelectedApp(prev => ({ ...prev, status: newStatus }));
      }
    } catch (error) {
      console.error("Error updating status:", error);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'Shortlisted': return { bg: '#DCFCE7', text: '#166534' };
      case 'Rejected': return { bg: '#FEE2E2', text: '#991B1B' };
      case 'Pending': return { bg: '#FEF3C7', text: '#92400E' };
      default: return { bg: '#F3F4F6', text: '#4B5563' };
    }
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ marginBottom: '32px' }}>
        <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>Job Applications</h1>
        <p style={{ color: '#9C9189', fontSize: '0.9rem' }}>Review and manage candidates applying to Pottu Paru</p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: applications.length > 0 ? '1fr 400px' : '1fr', gap: '24px' }}>
        {/* List */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          {loading ? (
            <div style={{ textAlign: 'center', padding: '50px' }}>Loading applications...</div>
          ) : applications.map(app => (
            <div 
              key={app.id} 
              onClick={() => setSelectedApp(app)}
              style={{ 
                backgroundColor: 'white', padding: '20px', borderRadius: '16px', 
                border: selectedApp?.id === app.id ? '2px solid #E8640C' : '1.5px solid #EDE8E0', 
                cursor: 'pointer', transition: 'all 0.2s',
                display: 'flex', justifyContent: 'space-between', alignItems: 'center'
              }}
            >
              <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                <div style={{ 
                  width: '48px', height: '48px', borderRadius: '12px', 
                  backgroundColor: '#F9F8F6', display: 'flex', alignItems: 'center', 
                  justifyContent: 'center', fontSize: '1.2rem' 
                }}>
                  👤
                </div>
                <div>
                  <h4 style={{ fontWeight: 700, color: '#1A1208' }}>{app.name}</h4>
                  <div style={{ fontSize: '0.8rem', color: '#9C9189' }}>
                    Applied for: <span style={{ fontWeight: 600, color: '#E8640C' }}>{app.jobTitle}</span>
                  </div>
                </div>
              </div>
              <div style={{ textAlign: 'right' }}>
                <div style={{ 
                  padding: '4px 10px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700,
                  backgroundColor: getStatusColor(app.status || 'Pending').bg,
                  color: getStatusColor(app.status || 'Pending').text,
                  marginBottom: '6px', display: 'inline-block'
                }}>
                  {app.status || 'Pending'}
                </div>
                <div style={{ fontSize: '0.75rem', color: '#9C9189' }}>
                  {new Date(app.submittedAt).toLocaleDateString()}
                </div>
              </div>
            </div>
          ))}
          {!loading && applications.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px', backgroundColor: '#F9F8F6', borderRadius: '24px', border: '2px dashed #EDE8E0' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📝</div>
              <h3 style={{ color: '#1A1208', marginBottom: '8px' }}>No Applications Yet</h3>
              <p style={{ color: '#9C9189' }}>Applications will appear here once candidates apply.</p>
            </div>
          )}
        </div>

        {/* Details Sidebar */}
        {selectedApp && (
          <div style={{ 
            backgroundColor: 'white', borderRadius: '24px', border: '1.5px solid #EDE8E0', 
            padding: '32px', height: 'fit-content', position: 'sticky', top: '24px' 
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '24px' }}>Candidate Details</h3>
            
            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              <div>
                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Contact Information</label>
                <div style={{ marginTop: '8px' }}>
                  <div style={{ fontSize: '0.95rem', fontWeight: 600 }}>{selectedApp.name}</div>
                  <div style={{ fontSize: '0.9rem', color: '#5C5249' }}>📧 {selectedApp.email}</div>
                  <div style={{ fontSize: '0.9rem', color: '#5C5249' }}>📞 {selectedApp.phone}</div>
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Experience & Salary</label>
                <div style={{ marginTop: '8px', fontSize: '0.9rem', color: '#5C5249' }}>
                  💼 {selectedApp.experience} experience<br />
                  💰 Expected: {selectedApp.expectedSalary}<br />
                  🚀 Joining: {selectedApp.joiningDate}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Links</label>
                <div style={{ marginTop: '8px', display: 'flex', gap: '12px' }}>
                  {selectedApp.resumeUrl && (
                    <a href={selectedApp.resumeUrl} target="_blank" rel="noopener noreferrer" style={{ color: '#E8640C', fontWeight: 700, textDecoration: 'none' }}>📄 View Resume</a>
                  )}
                  {selectedApp.linkedin && (
                    <a href={selectedApp.linkedin} target="_blank" rel="noopener noreferrer" style={{ color: '#0A66C2', fontWeight: 700, textDecoration: 'none' }}>🔗 LinkedIn</a>
                  )}
                </div>
              </div>

              <div>
                <label style={{ fontSize: '0.7rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Cover Letter</label>
                <p style={{ marginTop: '8px', fontSize: '0.9rem', color: '#5C5249', lineHeight: 1.6, backgroundColor: '#F9F8F6', padding: '16px', borderRadius: '12px' }}>
                  {selectedApp.coverLetter || "No cover letter provided."}
                </p>
              </div>

              <div style={{ borderTop: '1px solid #EDE8E0', paddingTop: '24px', display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <button 
                  onClick={() => updateStatus(selectedApp.id, 'Shortlisted')}
                  style={{ padding: '12px', borderRadius: '12px', backgroundColor: '#166534', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                >
                  Shortlist
                </button>
                <button 
                  onClick={() => updateStatus(selectedApp.id, 'Rejected')}
                  style={{ padding: '12px', borderRadius: '12px', backgroundColor: '#991B1B', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
                >
                  Reject
                </button>
              </div>
              <button 
                onClick={() => window.open(`mailto:${selectedApp.email}?subject=Regarding your application for ${selectedApp.jobTitle}`)}
                style={{ width: '100%', padding: '12px', borderRadius: '12px', backgroundColor: '#1A1208', color: 'white', border: 'none', fontWeight: 700, cursor: 'pointer' }}
              >
                Contact Candidate
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default AdminApplicationsPage;
