import React from 'react';

const ChefProfilePreview = ({ chefProfile, profile }) => {
  const data = chefProfile || profile || {};
  
  return (
    <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', overflow: 'hidden', border: '1px solid #E5E7EB', maxWidth: '350px', margin: '0 auto', boxShadow: '0 10px 15px -3px rgba(0,0,0,0.1)' }}>
      <div style={{ height: '96px', backgroundColor: '#111827' }}></div>
      
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '0 24px 24px', marginTop: '-40px' }}>
        <div style={{ width: '80px', height: '80px', borderRadius: '50%', border: '4px solid #FFFFFF', overflow: 'hidden', backgroundColor: '#F3F4F6', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '16px', flexShrink: 0, boxShadow: '0 1px 3px rgba(0,0,0,0.1)' }}>
          {data.photo ? (
            <img src={data.photo} alt={data.name || 'Chef'} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <span style={{ fontSize: '2.25rem' }}>👨‍🍳</span>
          )}
        </div>
        
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', marginBottom: '24px' }}>
          <h3 style={{ fontWeight: 800, fontSize: '1rem', color: '#111827', textAlign: 'center', margin: 0 }}>{data.name || 'Chef Name'}</h3>
          <p style={{ fontSize: '0.75rem', fontWeight: 800, color: '#6B7280', textTransform: 'uppercase', letterSpacing: '0.05em', textAlign: 'center', margin: 0 }}>HEAD CHEF</p>
        </div>
        
        {data.bio && (
          <p style={{ fontSize: '0.875rem', color: '#4B5563', fontStyle: 'italic', marginBottom: '24px', textAlign: 'center', margin: '0 0 24px 0', lineHeight: 1.5 }}>"{data.bio}"</p>
        )}

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', textAlign: 'left', marginBottom: '24px', width: '100%' }}>
          <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px', border: '1px solid #F3F4F6' }}>
            <div style={{ fontSize: '0.625rem', color: '#6B7280', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px' }}>Experience</div>
            <div style={{ fontWeight: 800, color: '#111827', fontSize: '0.875rem' }}>{data.experience || 0} Years</div>
          </div>
          <div style={{ backgroundColor: '#F9FAFB', padding: '12px', borderRadius: '12px', border: '1px solid #F3F4F6' }}>
            <div style={{ fontSize: '0.625rem', color: '#6B7280', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px' }}>Hometown</div>
            <div style={{ fontWeight: 800, color: '#111827', fontSize: '0.875rem' }}>{data.hometown || 'Unknown'}</div>
          </div>
        </div>
        
        {data.signatureDish && (
          <div style={{ backgroundColor: '#FFF7ED', padding: '16px', borderRadius: '12px', border: '1px solid #FFEDD5', textAlign: 'left', width: '100%', boxSizing: 'border-box' }}>
            <div style={{ fontSize: '0.625rem', color: '#9A3412', fontWeight: 800, textTransform: 'uppercase', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>⭐</span> Signature Dish
            </div>
            <div style={{ fontWeight: 800, color: '#111827', fontSize: '0.875rem' }}>{data.signatureDish}</div>
          </div>
        )}
      </div>
    </div>
  );
};

export default ChefProfilePreview;
