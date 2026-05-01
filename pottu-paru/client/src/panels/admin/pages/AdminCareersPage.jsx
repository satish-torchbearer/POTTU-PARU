import React, { useState, useEffect } from 'react';
import { db } from '../../../firebase/config';
import { 
  collection, 
  addDoc, 
  getDocs, 
  updateDoc, 
  deleteDoc, 
  doc, 
  query, 
  orderBy,
  serverTimestamp 
} from 'firebase/firestore';

const AdminCareersPage = () => {
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingJob, setEditingJob] = useState(null);

  // Form State
  const [formData, setFormData] = useState({
    title: '',
    department: '',
    location: '',
    workType: 'Onsite',
    employmentType: 'Full-Time',
    experience: '',
    salary: '',
    openings: 1,
    description: '',
    responsibilities: '',
    requirements: '',
    deadline: '',
    status: 'Open',
    priority: 'New'
  });

  const departments = ['Engineering', 'Marketing', 'Sales', 'Operations', 'Design', 'Product', 'Customer Support', 'Finance', 'Legal'];
  const workTypes = ['Onsite', 'Remote', 'Hybrid'];
  const empTypes = ['Full-Time', 'Part-Time', 'Internship', 'Contract'];
  const statuses = ['Open', 'Paused', 'Closed'];
  const priorities = ['New', 'Featured', 'Urgent'];

  useEffect(() => {
    fetchJobs();
  }, []);

  const fetchJobs = async () => {
    try {
      const q = query(collection(db, 'careers_jobs'), orderBy('createdAt', 'desc'));
      const querySnapshot = await getDocs(q);
      const jobsList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setJobs(jobsList);
      setLoading(false);
    } catch (error) {
      console.error("Error fetching jobs:", error);
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      if (editingJob) {
        await updateDoc(doc(db, 'careers_jobs', editingJob.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'careers_jobs'), {
          ...formData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      setShowModal(false);
      setEditingJob(null);
      resetForm();
      fetchJobs();
    } catch (error) {
      console.error("Error saving job:", error);
    }
  };

  const handleEdit = (job) => {
    setEditingJob(job);
    setFormData({
      title: job.title,
      department: job.department,
      location: job.location,
      workType: job.workType,
      employmentType: job.employmentType,
      experience: job.experience,
      salary: job.salary,
      openings: job.openings,
      description: job.description,
      responsibilities: job.responsibilities,
      requirements: job.requirements,
      deadline: job.deadline,
      status: job.status,
      priority: job.priority
    });
    setShowModal(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm("Are you sure you want to delete this job opening?")) {
      try {
        await deleteDoc(doc(db, 'careers_jobs', id));
        fetchJobs();
      } catch (error) {
        console.error("Error deleting job:", error);
      }
    }
  };

  const resetForm = () => {
    setFormData({
      title: '', department: '', location: '', workType: 'Onsite',
      employmentType: 'Full-Time', experience: '', salary: '',
      openings: 1, description: '', responsibilities: '',
      requirements: '', deadline: '', status: 'Open', priority: 'New'
    });
  };

  return (
    <div style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
        <div>
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, color: '#1A1208', marginBottom: '4px' }}>Job Openings</h1>
          <p style={{ color: '#9C9189', fontSize: '0.9rem' }}>Manage career opportunities at Pottu Paru</p>
        </div>
        <button 
          onClick={() => { resetForm(); setEditingJob(null); setShowModal(true); }}
          style={{ 
            padding: '12px 24px', backgroundColor: '#E8640C', color: 'white', 
            border: 'none', borderRadius: '12px', fontWeight: 700, cursor: 'pointer' 
          }}
        >
          + Add New Job Role
        </button>
      </div>

      {loading ? (
        <div style={{ textAlign: 'center', padding: '50px' }}>Loading job openings...</div>
      ) : (
        <div style={{ display: 'grid', gap: '16px' }}>
          {jobs.map(job => (
            <div key={job.id} style={{ 
              backgroundColor: 'white', padding: '24px', borderRadius: '20px', 
              border: '1.5px solid #EDE8E0', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
            }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                  <h3 style={{ fontSize: '1.1rem', fontWeight: 800, color: '#1A1208' }}>{job.title}</h3>
                  <span style={{ 
                    padding: '4px 10px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700,
                    backgroundColor: job.priority === 'Urgent' ? '#FEE2E2' : job.priority === 'Featured' ? '#FFFBEB' : '#F3F4F6',
                    color: job.priority === 'Urgent' ? '#991B1B' : job.priority === 'Featured' ? '#92400E' : '#4B5563'
                  }}>
                    {job.priority}
                  </span>
                  <span style={{ 
                    padding: '4px 10px', borderRadius: '6px', fontSize: '0.7rem', fontWeight: 700,
                    backgroundColor: job.status === 'Open' ? '#DCFCE7' : job.status === 'Paused' ? '#FEF3C7' : '#F3F4F6',
                    color: job.status === 'Open' ? '#166534' : job.status === 'Paused' ? '#92400E' : '#4B5563'
                  }}>
                    {job.status}
                  </span>
                </div>
                <div style={{ display: 'flex', gap: '16px', color: '#9C9189', fontSize: '0.85rem' }}>
                  <span>📂 {job.department}</span>
                  <span>📍 {job.location} ({job.workType})</span>
                  <span>💼 {job.employmentType}</span>
                  <span>📅 Deadline: {job.deadline || 'No limit'}</span>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '10px' }}>
                <button 
                  onClick={() => handleEdit(job)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #EDE8E0', backgroundColor: 'transparent', cursor: 'pointer', fontWeight: 600 }}
                >
                  Edit
                </button>
                <button 
                  onClick={() => handleDelete(job.id)}
                  style={{ padding: '8px 16px', borderRadius: '8px', border: '1.5px solid #FEE2E2', backgroundColor: 'transparent', color: '#D62828', cursor: 'pointer', fontWeight: 600 }}
                >
                  Delete
                </button>
              </div>
            </div>
          ))}
          {jobs.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px', backgroundColor: '#F9F8F6', borderRadius: '24px', border: '2px dashed #EDE8E0' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>📂</div>
              <h3 style={{ color: '#1A1208', marginBottom: '8px' }}>No Job Openings</h3>
              <p style={{ color: '#9C9189' }}>Click "Add New Job Role" to start hiring.</p>
            </div>
          )}
        </div>
      )}

      {/* Modal Overlay */}
      {showModal && (
        <div style={{ 
          position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, 
          backgroundColor: 'rgba(26,18,8,0.6)', display: 'flex', alignItems: 'center', 
          justifyContent: 'center', zIndex: 1000, padding: '20px' 
        }}>
          <div style={{ 
            backgroundColor: 'white', borderRadius: '32px', width: '100%', maxWidth: '800px', 
            maxHeight: '90vh', overflowY: 'auto', padding: '40px' 
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '32px' }}>
              <h2 style={{ fontSize: '1.5rem', fontWeight: 800 }}>{editingJob ? 'Edit Job Opening' : 'Post New Job Role'}</h2>
              <button onClick={() => setShowModal(false)} style={{ background: 'none', border: 'none', fontSize: '1.5rem', cursor: 'pointer' }}>✕</button>
            </div>

            <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Job Title *</label>
                <input required name="title" value={formData.title} onChange={handleInputChange} placeholder="e.g. Senior Frontend Engineer" style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Department *</label>
                <select name="department" value={formData.department} onChange={handleInputChange} style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }}>
                  <option value="">Select Department</option>
                  {departments.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Location *</label>
                <input required name="location" value={formData.location} onChange={handleInputChange} placeholder="e.g. Chennai, Tamil Nadu" style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Work Type *</label>
                <select name="workType" value={formData.workType} onChange={handleInputChange} style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }}>
                  {workTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Employment Type *</label>
                <select name="employmentType" value={formData.employmentType} onChange={handleInputChange} style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }}>
                  {empTypes.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Hiring Status *</label>
                <select name="status" value={formData.status} onChange={handleInputChange} style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }}>
                  {statuses.map(s => <option key={s} value={s}>{s}</option>)}
                </select>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Salary Range (Optional)</label>
                <input name="salary" value={formData.salary} onChange={handleInputChange} placeholder="e.g. ₹12L - ₹18L" style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }} />
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Priority Badge</label>
                <select name="priority" value={formData.priority} onChange={handleInputChange} style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0' }}>
                  {priorities.map(p => <option key={p} value={p}>{p}</option>)}
                </select>
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Job Description *</label>
                <textarea required name="description" value={formData.description} onChange={handleInputChange} rows={4} placeholder="Describe the role..." style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0', resize: 'none' }} />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Key Responsibilities</label>
                <textarea name="responsibilities" value={formData.responsibilities} onChange={handleInputChange} rows={3} placeholder="List main tasks..." style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0', resize: 'none' }} />
              </div>

              <div style={{ gridColumn: 'span 2', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <label style={{ fontSize: '0.75rem', fontWeight: 700, color: '#9C9189', textTransform: 'uppercase' }}>Requirements & Skills</label>
                <textarea name="requirements" value={formData.requirements} onChange={handleInputChange} rows={3} placeholder="Required experience, skills..." style={{ padding: '14px', borderRadius: '12px', border: '1.5px solid #EDE8E0', resize: 'none' }} />
              </div>

              <div style={{ gridColumn: 'span 2', marginTop: '20px' }}>
                <button type="submit" style={{ width: '100%', padding: '18px', backgroundColor: '#1A1208', color: 'white', border: 'none', borderRadius: '16px', fontWeight: 800, cursor: 'pointer' }}>
                  {editingJob ? 'Update Job Role' : 'Publish Job Opening'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminCareersPage;
