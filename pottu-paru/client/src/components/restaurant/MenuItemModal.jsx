import React, { useState, useEffect } from 'react';

const DIETARY_TAGS = ['diabetic-safe', 'keto', 'jain', 'gluten-free', 'vegan', 'low-sodium', 'contains-nuts', 'dairy-free', 'spicy'];

const MenuItemModal = ({ item, categories, onClose, onSave }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    category: '',
    image: '',
    dietaryTags: [],
    carbonEstimate: 0,
    isAvailable: true,
    isSignatureDish: false,
    newCategory: ''
  });

  useEffect(() => {
    if (item) {
      setFormData({
        name: item.name,
        description: item.description || '',
        price: item.price,
        category: item.category,
        image: item.image || '',
        dietaryTags: item.dietaryTags || [],
        carbonEstimate: item.carbonEstimate || 0,
        isAvailable: item.isAvailable,
        isSignatureDish: item.isSignatureDish || false,
        newCategory: ''
      });
    } else if (categories.length > 0) {
      setFormData(prev => ({ ...prev, category: categories[0] }));
    }
  }, [item, categories]);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: type === 'checkbox' ? checked : value
    }));
  };

  const handleTagToggle = (tag) => {
    setFormData(prev => ({
      ...prev,
      dietaryTags: prev.dietaryTags.includes(tag) 
        ? prev.dietaryTags.filter(t => t !== tag)
        : [...prev.dietaryTags, tag]
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const finalData = { ...formData };
    if (finalData.newCategory) {
      finalData.category = finalData.newCategory;
    }
    onSave(finalData);
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl overflow-hidden my-8">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="text-xl font-extrabold text-[#1A1208]">
            {item ? 'Edit Menu Item' : 'Add New Item'}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 text-2xl font-bold leading-none">&times;</button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            
            {/* Left Col */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Item Name *</label>
                <input required type="text" name="name" value={formData.name} onChange={handleChange} className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Price (₹) *</label>
                <input required type="number" name="price" value={formData.price} onChange={handleChange} min="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Category *</label>
                <select 
                  name="category" 
                  value={formData.category} 
                  onChange={handleChange} 
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C] mb-2"
                >
                  {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                  <option value="">-- Add New Category --</option>
                </select>
                {formData.category === '' && (
                  <input required type="text" name="newCategory" value={formData.newCategory} onChange={handleChange} placeholder="New Category Name" className="w-full px-4 py-2 border border-orange-300 rounded-lg bg-orange-50 focus:ring-[#E8640C] focus:border-[#E8640C]" />
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Description</label>
                <textarea name="description" value={formData.description} onChange={handleChange} maxLength="200" rows="3" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]"></textarea>
              </div>
            </div>

            {/* Right Col */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Photo URL (Cloudinary)</label>
                <input type="url" name="image" value={formData.image} onChange={handleChange} placeholder="https://..." className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
                {formData.image && (
                  <div className="mt-2 h-24 w-24 rounded-lg overflow-hidden border border-gray-200">
                    <img src={formData.image} alt="Preview" className="w-full h-full object-cover" />
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-2 uppercase tracking-wider">Dietary Tags</label>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_TAGS.map(tag => (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => handleTagToggle(tag)}
                      className={`px-2 py-1 rounded text-xs font-bold transition-colors border ${
                        formData.dietaryTags.includes(tag) ? 'bg-[#E8640C] text-white border-[#E8640C]' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'
                      }`}
                    >
                      {tag.replace('-', ' ')}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-xs font-bold text-gray-700 mb-1 uppercase tracking-wider">Carbon Estimate (g CO₂)</label>
                  <input type="number" name="carbonEstimate" value={formData.carbonEstimate} onChange={handleChange} min="0" className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-[#E8640C] focus:border-[#E8640C]" />
                </div>
              </div>

              <div className="pt-2 space-y-3">
                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" name="isAvailable" checked={formData.isAvailable} onChange={handleChange} className="w-5 h-5 text-[#E8640C] rounded focus:ring-[#E8640C]" />
                  <span className="font-bold text-gray-900">Is Available Currently</span>
                </label>

                <label className="flex items-center gap-3 cursor-pointer">
                  <input type="checkbox" name="isSignatureDish" checked={formData.isSignatureDish} onChange={handleChange} className="w-5 h-5 text-yellow-500 rounded focus:ring-yellow-500" />
                  <span className="font-bold text-gray-900 flex items-center gap-1">⭐ Set as Signature Dish</span>
                </label>
              </div>

            </div>
          </div>

          <div className="border-t border-gray-100 pt-6 flex justify-end gap-3">
            <button type="button" onClick={onClose} className="px-6 py-2.5 rounded-lg font-bold text-gray-700 bg-gray-100 hover:bg-gray-200 transition-colors">Cancel</button>
            <button type="submit" className="px-6 py-2.5 rounded-lg font-bold text-white bg-[#1A1208] hover:bg-black transition-colors">Save Item</button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default MenuItemModal;
