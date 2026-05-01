import React, { useState, useEffect, useRef } from 'react';
import { uploadToFirebase } from '../../utils/firebaseUpload';

const DIETARY_TAGS = ['diabetic-safe', 'keto', 'jain', 'gluten-free', 'vegan', 'low-sodium', 'contains-nuts', 'dairy-free'];
const TIME_SLOTS = ['All Day', 'Breakfast (7AM-11AM)', 'Lunch (11AM-4PM)', 'Dinner (7PM-11PM)', 'Late Night'];
const SPICE_LEVELS = ['None', 'Mild', 'Medium', 'Spicy', 'Extra Spicy'];
const DIET_TYPES = ['Veg', 'Non-Veg', 'Vegan', 'Eggitarian'];
const AVAILABILITY_STATUSES = [
  'Available',
  'Out of Stock',
  'Temporarily Unavailable',
  'Available After Time',
  'Seasonal Item',
  'Only Preorder',
  'Today Sold Out'
];

const inputStyle = {
  width: '100%', padding: '10px 14px', borderRadius: '8px',
  border: '1px solid #D1D5DB', fontSize: '0.875rem', fontFamily: 'inherit',
  boxSizing: 'border-box',
};
const labelStyle = {
  display: 'block', fontSize: '0.7rem', fontWeight: 700, color: '#4B5563',
  textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '6px',
};

const MenuItemModal = ({ item, categories, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '', description: '', price: '', offerPrice: '',
    category: '', image: '', dietaryTags: [],
    carbonEstimate: 0, calories: '', prepTime: '', servingSize: '',
    spiceLevel: 'None', dietType: 'Veg', timeSlot: 'All Day',
    specialInstructions: '', isAvailable: true, 
    availabilityStatus: 'Available', availableAfterTime: '',
    isSignatureDish: false,
    isBestSeller: false, isRecommended: false, isTodaySpecial: false,
    isStudentFavorite: false, specialTag: '',
    isTrending: false, urgencyMessage: '',
    newCategory: '', searchTags: [],
  });

  const [tagInput, setTagInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const fileInputRef = useRef(null);

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.itemName || item.name || '',
        description: item.itemDescription || item.description || '',
        price: item.itemPrice || item.price || '',
        offerPrice: item.offerPrice || item.discountPrice || '',
        category: item.itemCategory || item.category || '',
        image: item.itemImage || item.image || '',
        dietaryTags: item.dietaryTags || [],
        carbonEstimate: item.carbonEstimate || 0,
        calories: item.calories || '',
        prepTime: item.prepTime || '',
        servingSize: item.servingSize || '',
        spiceLevel: item.spiceLevel || 'None',
        dietType: item.dietType || 'Veg',
        timeSlot: item.timeSlot || 'All Day',
        specialInstructions: item.specialInstructions || '',
        isAvailable: item.isAvailable ?? true,
        availabilityStatus: item.availabilityStatus || 'Available',
        availableAfterTime: item.availableAfterTime || '',
        isSignatureDish: item.isSignatureDish || false,
        isBestSeller: item.isBestSeller || false,
        isRecommended: item.isRecommended || false,
        isTodaySpecial: item.isTodaySpecial || false,
        isStudentFavorite: item.isStudentFavorite || false,
        specialTag: item.specialTag || '',
        isTrending: item.isTrending || false,
        urgencyMessage: item.urgencyMessage || '',
        newCategory: '',
        searchTags: item.searchTags || item.tags || [],
      });
    } else if (categories.length > 0) {
      setFormData(prev => ({ ...prev, category: categories[0] }));
    }
  }, [item, categories]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({ ...prev, [name]: type === 'checkbox' ? checked : value }));
  };

  const handleTagToggle = (tag) => {
    setFormData(prev => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag)
        ? prev.dietaryTags.filter(t => t !== tag) : [...prev.dietaryTags, tag]
    }));
  };

  // Search tags
  const addSearchTag = () => {
    const tag = tagInput.trim().toLowerCase();
    if (tag && !formData.searchTags.includes(tag)) {
      setFormData(prev => ({ ...prev, searchTags: [...prev.searchTags, tag] }));
    }
    setTagInput('');
  };

  const removeSearchTag = (tag) => {
    setFormData(prev => ({ ...prev, searchTags: prev.searchTags.filter(t => t !== tag) }));
  };

  const handleTagKeyDown = (e) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addSearchTag();
    }
  };

  // Firebase Storage upload
  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    setUploadProgress(0);
    try {
      const url = await uploadToFirebase(file, 'menu-items', setUploadProgress);
      setFormData(prev => ({ ...prev, image: url }));
    } catch (err) {
      alert('Upload failed: ' + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = { ...formData };
    if (finalData.newCategory) {
      finalData.category = finalData.newCategory;
    }
    // Auto-generate search tags from name/category if empty
    if (finalData.searchTags.length === 0) {
      const autoTags = [
        ...finalData.name.toLowerCase().split(/\s+/),
        finalData.category.toLowerCase(),
        finalData.dietType.toLowerCase(),
      ].filter(Boolean);
      finalData.searchTags = [...new Set(autoTags)];
    }
    onSave(finalData);
  };

  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(0,0,0,0.6)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px', overflowY: 'auto' }}>
      <div style={{ backgroundColor: '#FFFFFF', borderRadius: '16px', boxShadow: '0 20px 25px -5px rgba(0,0,0,0.1)', width: '100%', maxWidth: '960px', display: 'flex', flexDirection: 'column', maxHeight: '90vh' }}>

        {/* Header */}
        <div style={{ padding: '20px 24px', borderBottom: '1px solid #E5E7EB', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9FAFB', borderTopLeftRadius: '16px', borderTopRightRadius: '16px' }}>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', margin: 0 }}>
            {item ? 'Edit Menu Item' : 'Add New Item'}
          </h2>
          <button onClick={onClose} style={{ background: 'none', border: 'none', fontSize: '1.5rem', color: '#9CA3AF', cursor: 'pointer' }}>&times;</button>
        </div>

        {/* Scrollable Form Body */}
        <div style={{ flex: 1, overflowY: 'auto', padding: '24px' }}>
          <form id="menu-form" onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '28px' }}>

            {/* Left Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              <div>
                <label style={labelStyle}>Food Name *</label>
                <input required type="text" name="name" value={formData.name} onChange={handleChange} style={inputStyle} placeholder="Chicken Biryani" />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Price (₹) *</label>
                  <input required type="number" name="price" value={formData.price} onChange={handleChange} min="0" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Offer Price (₹)</label>
                  <input type="number" name="offerPrice" value={formData.offerPrice} onChange={handleChange} min="0" style={inputStyle} placeholder="Optional" />
                </div>
              </div>
              {/* Auto Discount Calculator */}
              {formData.price && formData.offerPrice && Number(formData.offerPrice) > 0 && Number(formData.offerPrice) < Number(formData.price) && (
                <div style={{
                  display: 'flex', alignItems: 'center', gap: '10px', padding: '8px 12px',
                  backgroundColor: '#ECFDF5', borderRadius: '8px', border: '1px solid #D1FAE5',
                  marginTop: '-2px',
                }}>
                  <span style={{ fontSize: '0.75rem', fontWeight: 800, color: '#059669' }}>
                    {Math.round(((Number(formData.price) - Number(formData.offerPrice)) / Number(formData.price)) * 100)}% OFF
                  </span>
                  <span style={{ fontSize: '0.7rem', color: '#065F46' }}>
                    Customer saves ₹{Number(formData.price) - Number(formData.offerPrice)}
                  </span>
                </div>
              )}
              {formData.price && formData.offerPrice && Number(formData.offerPrice) >= Number(formData.price) && Number(formData.offerPrice) > 0 && (
                <div style={{ padding: '6px 12px', backgroundColor: '#FEF2F2', borderRadius: '8px', border: '1px solid #FEE2E2', marginTop: '-2px' }}>
                  <span style={{ fontSize: '0.7rem', fontWeight: 700, color: '#DC2626' }}>⚠️ Offer price must be less than original price</span>
                </div>
              )}

              <div>
                <label style={labelStyle}>Category *</label>
                <select name="category" value={formData.category} onChange={handleChange} style={{ ...inputStyle, marginBottom: '8px' }}>
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  <option value="">-- Add New Category --</option>
                </select>
                {formData.category === '' && (
                  <input required type="text" name="newCategory" value={formData.newCategory} onChange={handleChange} placeholder="New Category Name" style={{ ...inputStyle, borderColor: '#FDBA74', backgroundColor: '#FFF7ED' }} />
                )}
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Diet Type</label>
                  <select name="dietType" value={formData.dietType} onChange={handleChange} style={inputStyle}>
                    {DIET_TYPES.map(d => <option key={d} value={d}>{d}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Spice Level</label>
                  <select name="spiceLevel" value={formData.spiceLevel} onChange={handleChange} style={inputStyle}>
                    {SPICE_LEVELS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} maxLength="300" rows="3" style={{ ...inputStyle, resize: 'vertical' }} />
              </div>

              {/* SEARCH TAGS - Critical for discovery */}
              <div>
                <label style={labelStyle}>🔍 Search Tags (Critical for Food Discovery)</label>
                <p style={{ fontSize: '0.7rem', color: '#9C9189', margin: '0 0 8px' }}>
                  Add tags like: biryani, chicken, spicy, hyderabadi, dinner, meals
                </p>
                <div style={{ display: 'flex', gap: '6px' }}>
                  <input
                    value={tagInput}
                    onChange={e => setTagInput(e.target.value)}
                    onKeyDown={handleTagKeyDown}
                    placeholder="Type tag & press Enter"
                    style={{ ...inputStyle, flex: 1 }}
                  />
                  <button type="button" onClick={addSearchTag} style={{
                    padding: '10px 16px', borderRadius: '8px', border: 'none',
                    backgroundColor: '#E8640C', color: 'white', fontWeight: 700,
                    cursor: 'pointer', fontFamily: 'inherit', flexShrink: 0,
                  }}>+ Add</button>
                </div>
                {formData.searchTags.length > 0 && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px', marginTop: '8px' }}>
                    {formData.searchTags.map(tag => (
                      <span key={tag} style={{
                        display: 'inline-flex', alignItems: 'center', gap: '4px',
                        padding: '4px 10px', borderRadius: '9999px', fontSize: '0.75rem',
                        fontWeight: 600, backgroundColor: '#FFF0E6', color: '#E8640C',
                        border: '1px solid #E8640C30',
                      }}>
                        {tag}
                        <button type="button" onClick={() => removeSearchTag(tag)} style={{
                          background: 'none', border: 'none', color: '#E8640C',
                          cursor: 'pointer', fontSize: '0.85rem', padding: 0, lineHeight: 1,
                        }}>&times;</button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Right Column */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>

              {/* Image Upload - Firebase Storage */}
              <div>
                <label style={labelStyle}>Food Image (Firebase Storage)</label>
                <div
                  style={{
                    border: '2px dashed #D1D5DB', borderRadius: '12px', padding: '16px',
                    textAlign: 'center', backgroundColor: '#FAFAF8', cursor: 'pointer', position: 'relative',
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {formData.image ? (
                    <img src={formData.image} alt="Preview" style={{ maxHeight: '120px', borderRadius: '8px', margin: '0 auto', display: 'block' }} />
                  ) : (
                    <div>
                      <div style={{ fontSize: '2rem', marginBottom: '6px' }}>📸</div>
                      <p style={{ fontSize: '0.8rem', color: '#9C9189', margin: 0 }}>Click to upload food photo</p>
                    </div>
                  )}
                  {uploading && (
                    <div style={{ marginTop: '8px' }}>
                      <div style={{ height: '4px', backgroundColor: '#EDE8E0', borderRadius: '2px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', width: `${uploadProgress}%`, backgroundColor: '#E8640C', transition: 'width 0.3s' }} />
                      </div>
                      <p style={{ fontSize: '0.7rem', color: '#E8640C', marginTop: '4px' }}>Uploading... {uploadProgress}%</p>
                    </div>
                  )}
                  <input ref={fileInputRef} type="file" accept="image/*" onChange={handleImageUpload} style={{ display: 'none' }} />
                </div>
                {/* Manual URL fallback */}
                <input type="url" name="image" value={formData.image} onChange={handleChange} placeholder="Or paste image URL" style={{ ...inputStyle, marginTop: '8px', fontSize: '0.8rem' }} />
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 100px), 1fr))', gap: '8px' }}>
                <div>
                  <label style={labelStyle}>Prep (mins)</label>
                  <input type="number" name="prepTime" value={formData.prepTime} onChange={handleChange} min="0" placeholder="15" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Serves</label>
                  <input type="text" name="servingSize" value={formData.servingSize} onChange={handleChange} placeholder="1-2" style={inputStyle} />
                </div>
                <div>
                  <label style={labelStyle}>Calories</label>
                  <input type="number" name="calories" value={formData.calories} onChange={handleChange} min="0" placeholder="kcal" style={inputStyle} />
                </div>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                <div>
                  <label style={labelStyle}>Available Time</label>
                  <select name="timeSlot" value={formData.timeSlot} onChange={handleChange} style={inputStyle}>
                    {TIME_SLOTS.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label style={labelStyle}>Carbon (g CO₂)</label>
                  <input type="number" name="carbonEstimate" value={formData.carbonEstimate} onChange={handleChange} min="0" style={inputStyle} />
                </div>
              </div>

              <div>
                <label style={labelStyle}>Dietary Tags</label>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                  {DIETARY_TAGS.map(tag => (
                    <button key={tag} type="button" onClick={() => handleTagToggle(tag)} style={{
                      padding: '4px 8px', borderRadius: '4px', fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                      border: '1px solid', fontFamily: 'inherit',
                      backgroundColor: formData.dietaryTags.includes(tag) ? '#EA580C' : '#F9FAFB',
                      color: formData.dietaryTags.includes(tag) ? '#FFFFFF' : '#4B5563',
                      borderColor: formData.dietaryTags.includes(tag) ? '#EA580C' : '#E5E7EB',
                    }}>{tag.replace(/-/g, ' ')}</button>
                  ))}
                </div>
              </div>

              {/* Toggles & Availability Status */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '14px', padding: '16px', backgroundColor: '#F9FAFB', borderRadius: '12px', border: '1px solid #E5E7EB' }}>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '10px' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                    <input type="checkbox" name="isAvailable" checked={formData.isAvailable} onChange={handleChange} style={{ width: '20px', height: '20px', accentColor: '#E8640C' }} />
                    <span style={{ fontSize: '0.9rem', fontWeight: 800, color: '#111827' }}>✅ Item Available</span>
                  </label>
                  <div>
                    <label style={labelStyle}>Availability Status</label>
                    <select name="availabilityStatus" value={formData.availabilityStatus} onChange={handleChange} style={{ ...inputStyle, padding: '6px 10px' }}>
                      {AVAILABILITY_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {formData.availabilityStatus === 'Available After Time' && (
                  <div>
                    <label style={labelStyle}>Available Again At</label>
                    <input type="datetime-local" name="availableAfterTime" value={formData.availableAfterTime} onChange={handleChange} style={inputStyle} />
                  </div>
                )}

                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(130px, 1fr))', gap: '10px', borderTop: '1px solid #EDE8E0', paddingTop: '12px', marginTop: '4px' }}>
                  {[
                    { name: 'isSignatureDish', label: '⭐ Signature', color: '#EAB308' },
                    { name: 'isBestSeller', label: '🔥 Best Seller', color: '#DC2626' },
                    { name: 'isRecommended', label: '👍 Recommended', color: '#16A34A' },
                    { name: 'isTodaySpecial', label: '🍳 Today Special', color: '#7C3AED' },
                    { name: 'isStudentFavorite', label: '🎓 Student Pick', color: '#3730A3' },
                  ].map(toggle => (
                    <label key={toggle.name} style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer' }}>
                      <input type="checkbox" name={toggle.name} checked={formData[toggle.name]} onChange={handleChange} style={{ width: '16px', height: '16px', accentColor: toggle.color }} />
                      <span style={{ fontSize: '0.8rem', fontWeight: 700, color: '#374151' }}>{toggle.label}</span>
                    </label>
                  ))}
                </div>

                {/* Custom Promotional Tag */}
                <div style={{ borderTop: '1px solid #EDE8E0', paddingTop: '12px', marginTop: '4px' }}>
                  <label style={labelStyle}>🏷️ Custom Promo Tag (Optional)</label>
                  <input
                    type="text"
                    name="specialTag"
                    value={formData.specialTag}
                    onChange={handleChange}
                    placeholder="e.g. ⚡ Fast Selling, 🎯 Budget Friendly, 🌙 Late Night Deal"
                    style={inputStyle}
                  />
                  <p style={{ fontSize: '0.65rem', color: '#9C9189', marginTop: '4px' }}>
                    This label appears on the customer's food card as a premium badge.
                  </p>
                </div>

                {/* Urgency Message */}
                <div style={{ borderTop: '1px solid #EDE8E0', paddingTop: '12px', marginTop: '4px' }}>
                  <label style={labelStyle}>⏰ Urgency Message (Optional)</label>
                  <input
                    type="text"
                    name="urgencyMessage"
                    value={formData.urgencyMessage}
                    onChange={handleChange}
                    placeholder="e.g. Only 10 plates today, Limited Offer, Ends at 3 PM"
                    style={inputStyle}
                  />
                  <p style={{ fontSize: '0.65rem', color: '#9C9189', marginTop: '4px' }}>
                    Creates FOMO. Shown below price on customer cards.
                  </p>
                </div>
              </div>

              <div>
                <label style={labelStyle}>Special Instructions</label>
                <input type="text" name="specialInstructions" value={formData.specialInstructions} onChange={handleChange} placeholder="e.g. Can be made without onions" style={inputStyle} />
              </div>
            </div>
          </form>
        </div>

        {/* Footer */}
        <div style={{ padding: '16px 24px', borderTop: '1px solid #E5E7EB', display: 'flex', justifyContent: 'flex-end', gap: '10px', backgroundColor: '#F9FAFB', borderBottomLeftRadius: '16px', borderBottomRightRadius: '16px', flexWrap: 'wrap' }}>
          <button type="button" onClick={onClose} style={{
            padding: '10px 20px', borderRadius: '8px', fontWeight: 700, color: '#4B5563',
            backgroundColor: '#FFFFFF', border: '1px solid #D1D5DB', cursor: 'pointer', fontFamily: 'inherit',
          }}>Cancel</button>
          <button type="submit" form="menu-form" style={{
            padding: '10px 24px', borderRadius: '8px', fontWeight: 700, color: '#FFFFFF',
            backgroundColor: '#111827', border: 'none', cursor: 'pointer', fontFamily: 'inherit',
            boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)',
          }}>Save Item</button>
        </div>
      </div>
    </div>
  );
};

export default MenuItemModal;
