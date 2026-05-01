import React, { useState, useEffect, useCallback, useRef } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import { auth, db } from '../../../firebase/config';
import { collection, query, where, getDocs, addDoc, updateDoc, deleteDoc, doc, setDoc, serverTimestamp, writeBatch } from 'firebase/firestore';
import MenuItemCard from '../../../components/restaurant/MenuItemCard';
import MenuItemModal from '../../../components/restaurant/MenuItemModal';
import { useToast } from '../../../components/shared/Toast';

const RestaurantMenuPage = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  const [restaurantId, setRestaurantId] = useState(null);
  const [restaurantName, setRestaurantName] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  // Category management
  const [showCatDeleteModal, setShowCatDeleteModal] = useState(false);
  const [showCatRenameModal, setShowCatRenameModal] = useState(false);
  const [catToDelete, setCatToDelete] = useState('');
  const [catToRename, setCatToRename] = useState('');
  const [renameCatValue, setRenameCatValue] = useState('');
  const [moveToCat, setMoveToCat] = useState('');
  const [catContextMenu, setCatContextMenu] = useState(null); // { cat, x, y }
  const fileInputRef = useRef(null);
  const toast = useToast();

  // Step 1: Find the restaurant for this owner
  const findRestaurant = useCallback(async () => {
    const uid = auth.currentUser?.uid;
    if (!uid) return null;

    const q = query(collection(db, 'restaurants'), where('ownerId', '==', uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const resData = snap.docs[0].data();
      setRestaurantId(snap.docs[0].id);
      setRestaurantName(resData.restaurantName || resData.name || 'Restaurant');
      return snap.docs[0].id;
    }
    return null;
  }, []);

  const fetchMenu = useCallback(async (resId) => {
    const id = resId || restaurantId;
    if (!id) return;

    try {
      const q = query(collection(db, 'restaurants', id, 'menuItems'));
      const snap = await getDocs(q);

      const allItems = snap.docs.map(d => ({ _id: d.id, id: d.id, ...d.data() }));
      setItems(allItems);

      const uniqueCategories = [...new Set(allItems.map(item => item.itemCategory || item.category).filter(Boolean))];
      setCategories(uniqueCategories);
      if (uniqueCategories.length > 0 && (!activeCategory || !uniqueCategories.includes(activeCategory))) {
        setActiveCategory(uniqueCategories[0]);
      }
    } catch (error) {
      console.error('Failed to load menu', error);
      toast.error('Failed to load menu items');
    } finally {
      setLoading(false);
    }
  }, [restaurantId, activeCategory]); // Removed 'toast' to prevent loops

  useEffect(() => {
    const init = async () => {
      const resId = await findRestaurant();
      if (resId) {
        await fetchMenu(resId);
      } else {
        setLoading(false);
        toast.error('No restaurant found. Please set up your restaurant first.');
      }
    };
    init();
  }, []);

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const itemsArray = Array.from(categories);
    const [reorderedItem] = itemsArray.splice(result.source.index, 1);
    itemsArray.splice(result.destination.index, 0, reorderedItem);
    setCategories(itemsArray);
  };

  // ═══ CATEGORY CREATION ═══
  const handleCreateCategory = () => {
    const name = newCategoryName.trim();
    if (!name) return;
    if (categories.includes(name)) {
      toast.error('Category already exists');
      return;
    }
    setCategories(prev => [...prev, name]);
    setActiveCategory(name);
    setNewCategoryName('');
    setShowCategoryModal(false);
    toast.success(`Category "${name}" created!`);
  };

  // ═══ CATEGORY RENAME ═══
  const handleRenameCategory = async () => {
    const newName = renameCatValue.trim();
    if (!newName || newName === catToRename) { setShowCatRenameModal(false); return; }
    if (categories.includes(newName)) { toast.error('Category name already exists'); return; }
    if (!restaurantId) return;
    try {
      const catItems = items.filter(i => i.itemCategory === catToRename);
      for (const item of catItems) {
        const itemId = item._id || item.id;
        await updateDoc(doc(db, 'restaurants', restaurantId, 'menuItems', itemId), { itemCategory: newName });
        try { await updateDoc(doc(db, 'menuItems', itemId), { category: newName }); } catch (e) { /* ok */ }
      }
      setCategories(prev => prev.map(c => c === catToRename ? newName : c));
      if (activeCategory === catToRename) setActiveCategory(newName);
      setShowCatRenameModal(false);
      toast.success(`Category renamed to "${newName}"`);
      fetchMenu(restaurantId);
    } catch (err) {
      toast.error('Failed to rename category');
    }
  };

  // ═══ CATEGORY DELETE ═══
  const handleDeleteCategory = async (action) => {
    if (!restaurantId || !catToDelete) return;
    const catItems = items.filter(i => i.itemCategory === catToDelete);
    try {
      if (action === 'delete-all') {
        for (const item of catItems) {
          const itemId = item._id || item.id;
          await deleteDoc(doc(db, 'restaurants', restaurantId, 'menuItems', itemId));
          try { await deleteDoc(doc(db, 'menuItems', itemId)); } catch (e) { /* ok */ }
        }
        toast.success(`Deleted ${catItems.length} items and category "${catToDelete}"`);
      } else if (action === 'move' && moveToCat) {
        for (const item of catItems) {
          const itemId = item._id || item.id;
          await updateDoc(doc(db, 'restaurants', restaurantId, 'menuItems', itemId), { itemCategory: moveToCat });
          try { await updateDoc(doc(db, 'menuItems', itemId), { category: moveToCat }); } catch (e) { /* ok */ }
        }
        toast.success(`Moved ${catItems.length} items to "${moveToCat}"`);
      }
      setCategories(prev => prev.filter(c => c !== catToDelete));
      if (activeCategory === catToDelete) setActiveCategory(categories.find(c => c !== catToDelete) || '');
      setShowCatDeleteModal(false);
      setCatToDelete('');
      setMoveToCat('');
      fetchMenu(restaurantId);
    } catch (err) {
      toast.error('Failed to delete category');
    }
  };

  const openCatContextMenu = (e, cat) => {
    e.preventDefault();
    e.stopPropagation();
    setCatContextMenu({ cat, x: e.clientX, y: e.clientY });
  };

  const closeCatContextMenu = () => setCatContextMenu(null);

  const handleBatchUploadClick = () => {
    if (fileInputRef.current) {
      fileInputRef.current.click();
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (!file.name.endsWith('.csv')) {
      toast.error('Please upload a valid CSV file');
      return;
    }

    const reader = new FileReader();
    reader.onload = async (event) => {
      const csvData = event.target.result;
      await processCsvData(csvData);
    };
    reader.readAsText(file);
    // Reset file input so same file can be uploaded again if needed
    e.target.value = '';
  };

  const processCsvData = async (csvData) => {
    if (!restaurantId) return;

    const lines = csvData.trim().split('\n');
    if (lines.length < 2) {
      toast.error('CSV file is empty or invalid');
      return;
    }

    try {
      setLoading(true);
      const batch = writeBatch(db);
      let created = 0;
      let updated = 0;
      
      // ═══ PROPER CSV PARSING: handles commas inside quotes ═══
      const parseCsvLine = (text) => {
        const re = /,(?=(?:(?:[^"]*"){2})*[^"]*$)/;
        return text.split(re).map(p => p.replace(/(^"|"$)/g, '').trim());
      };

      const headers = parseCsvLine(lines[0]).map(h => h.toLowerCase());
      
      const getCol = (row, ...possibleNames) => {
        for (const name of possibleNames) {
          const idx = headers.indexOf(name.toLowerCase());
          if (idx !== -1 && row[idx] !== undefined) return row[idx].trim();
        }
        return '';
      };

      const q = query(collection(db, 'restaurants', restaurantId, 'menuItems'));
      const snap = await getDocs(q);
      const existingItemsMap = {};
      snap.docs.forEach(d => {
        const data = d.data();
        const name = (data.itemName || data.name || '').toLowerCase();
        if (name) existingItemsMap[name] = d.id;
      });
      
      for (let i = 1; i < lines.length; i++) {
        if (!lines[i].trim()) continue;
        const parts = parseCsvLine(lines[i]);

        const foodName = getCol(parts, 'food name', 'name', 'item name', 'itemname');
        if (!foodName) continue;

        const price = Number(getCol(parts, 'price', 'mrp')) || 0;
        const offerPrice = Number(getCol(parts, 'offer price', 'offerprice', 'discount price', 'discountprice')) || 0;
        const category = getCol(parts, 'category', 'cat') || 'Uncategorized';
        
        // Block invalid numeric categories
        if (!isNaN(Number(category)) && category !== '') {
          console.warn(`Skipping row ${i}: numeric category "${category}" for "${foodName}"`);
          continue;
        }

        const dietType = getCol(parts, 'diet type', 'diettype', 'diet', 'type') || 'Veg';
        const spiceLevel = getCol(parts, 'spice level', 'spicelevel', 'spice') || 'None';
        const description = getCol(parts, 'description', 'desc');
        
        const searchTagsStr = getCol(parts, 'search tags', 'searchtags', 'tags');
        const searchTags = searchTagsStr ? searchTagsStr.split(',').map(t => t.trim()).filter(Boolean) : [];
        
        const dietaryTagsStr = getCol(parts, 'dietary tags', 'dietarytags');
        const dietaryTags = dietaryTagsStr ? dietaryTagsStr.split(',').map(t => t.trim()).filter(Boolean) : [dietType];

        const prepTime = Number(getCol(parts, 'prep (mins)', 'prep time', 'preptime')) || 0;
        const serves = getCol(parts, 'serves', 'serving', 'serving size', 'servingsize');
        const calories = Number(getCol(parts, 'calories', 'cal')) || 0;
        const availableTime = getCol(parts, 'available time', 'availabletime', 'available after time', 'availableaftertime');
        const carbonEstimate = Number(getCol(parts, 'carbon (g co2)', 'carbon', 'carbonestimate')) || 0;
        
        const isAvailable = getCol(parts, 'available', 'availability').toLowerCase() !== 'no';
        let availabilityStatus = getCol(parts, 'availability status', 'availabilitystatus') || (isAvailable ? 'Available' : 'Currently Unavailable');
        // Normalize: 'Active' → 'Available' for consistency across cart/checkout validation
        if (availabilityStatus.toLowerCase() === 'active') availabilityStatus = 'Available';
        
        const isSignatureDish = getCol(parts, 'signature', 'signature dish', 'signaturedish').toLowerCase() === 'yes';
        const isBestSeller = getCol(parts, 'best seller', 'bestseller').toLowerCase() === 'yes';
        const isRecommended = getCol(parts, 'recommended', 'recommend').toLowerCase() === 'yes';
        const isTodaySpecial = getCol(parts, 'today special', 'todayspecial').toLowerCase() === 'yes';
        const isStudentPick = getCol(parts, 'student pick', 'studentpick', 'student favorite', 'studentfavorite').toLowerCase() === 'yes';
        
        const customPromoTag = getCol(parts, 'custom promo tag', 'custompromotag', 'special tag', 'specialtag');
        const urgencyMessage = getCol(parts, 'urgency message', 'urgencymessage');
        const specialInstructions = getCol(parts, 'special instructions', 'specialinstructions');

        const existingDocId = existingItemsMap[foodName.toLowerCase()];

        const itemData = {
          name: foodName,
          itemName: foodName,
          price: price,
          itemPrice: price,
          offerPrice: offerPrice,
          category: category,
          itemCategory: category,
          dietType: dietType,
          spiceLevel: spiceLevel,
          description: description || '',
          itemDescription: description || '',
          searchTags: searchTags,
          dietaryTags: dietaryTags,
          prepTime: prepTime,
          servingSize: serves || '',
          calories: calories,
          availableAfterTime: availableTime || '',
          carbonEstimate: carbonEstimate,
          isAvailable: isAvailable,
          availabilityStatus: availabilityStatus,
          isSignatureDish: isSignatureDish,
          isBestSeller: isBestSeller,
          isRecommended: isRecommended,
          isTodaySpecial: isTodaySpecial,
          isStudentFavorite: isStudentPick,
          specialTag: customPromoTag || '',
          urgencyMessage: urgencyMessage || '',
          specialInstructions: specialInstructions || ''
        };

        if (existingDocId) {
          // ═══ UPDATE existing item (preserve createdAt, docId, and existing images if any) ═══
          itemData.updatedAt = serverTimestamp();
          
          const existingRef = doc(db, 'restaurants', restaurantId, 'menuItems', existingDocId);
          batch.update(existingRef, itemData);

          const globalRef = doc(db, 'menuItems', existingDocId);
          batch.set(globalRef, itemData, { merge: true });

          updated++;
        } else {
          // ═══ CREATE new item ═══
          itemData.createdAt = serverTimestamp();
          itemData.image = '';
          itemData.itemImage = '';
          itemData.restaurantId = restaurantId;
          itemData.restaurantName = restaurantName;

          const itemRef = doc(collection(db, 'restaurants', restaurantId, 'menuItems'));
          batch.set(itemRef, itemData);

          const globalRef = doc(db, 'menuItems', itemRef.id);
          batch.set(globalRef, itemData, { merge: true });

          created++;
        }
      }
      
      const total = created + updated;
      if (total > 0) {
        await batch.commit();
        const msg = [];
        if (created > 0) msg.push(`${created} new items added`);
        if (updated > 0) msg.push(`${updated} existing items updated`);
        toast.success(`✅ ${msg.join(', ')}!`);
        await fetchMenu(restaurantId);
      } else {
        toast.success('No items found in CSV.');
        setLoading(false);
      }
    } catch (error) {
      console.error("Batch upload failed", error);
      toast.error('Batch upload failed: ' + error.message);
      setLoading(false);
    }
  };

  const openModal = (item = null) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingItem(null);
    setIsModalOpen(false);
  };

  // Step 2: Save menu item to Firestore subcollection + global menuItems
  const handleSave = async (formData) => {
    if (!restaurantId) {
      toast.error('No restaurant found. Please set up your restaurant first.');
      return;
    }

    try {
      const itemData = {
        // Unified field mapping: Save BOTH formats for maximum compatibility
        name: formData.name || formData.itemName,
        itemName: formData.name || formData.itemName,
        
        price: Number(formData.price || formData.itemPrice) || 0,
        itemPrice: Number(formData.price || formData.itemPrice) || 0,
        
        category: formData.category || formData.itemCategory || 'Uncategorized',
        itemCategory: formData.category || formData.itemCategory || 'Uncategorized',
        
        description: formData.description || formData.itemDescription || '',
        itemDescription: formData.description || formData.itemDescription || '',
        
        image: formData.image || formData.itemImage || '',
        itemImage: formData.image || formData.itemImage || '',
        
        dietaryTags: formData.dietaryTags || [],
        searchTags: formData.searchTags || [],
        carbonEstimate: Number(formData.carbonEstimate || formData.carbon) || 0,
        isAvailable: formData.isAvailable !== false,
        availabilityStatus: formData.availabilityStatus || 'Available',
        availableAfterTime: formData.availableAfterTime || '',
        isSignatureDish: formData.isSignatureDish || false,
        isBestSeller: formData.isBestSeller || false,
        isRecommended: formData.isRecommended || false,
        isTodaySpecial: formData.isTodaySpecial || false,
        isStudentFavorite: formData.isStudentFavorite || false,
        specialTag: formData.specialTag || '',
        isTrending: formData.isTrending || false,
        urgencyMessage: formData.urgencyMessage || '',
        offerPrice: Number(formData.offerPrice || formData.discountPrice) || 0,
        dietType: formData.dietType || 'Veg',
        spiceLevel: formData.spiceLevel || 'None',
        prepTime: Number(formData.prepTime) || 0,
        calories: Number(formData.calories) || 0,
        servingSize: formData.servingSize || '',
        timeSlot: formData.timeSlot || 'All Day',
        specialInstructions: formData.specialInstructions || '',
        restaurantId: restaurantId,
      };

      let itemDocId;

      if (editingItem) {
        itemDocId = editingItem._id || editingItem.id;
        const itemRef = doc(db, 'restaurants', restaurantId, 'menuItems', itemDocId);
        await updateDoc(itemRef, itemData);
        toast.success('Item updated successfully!');
      } else {
        itemData.createdAt = serverTimestamp();
        const docRef = await addDoc(collection(db, 'restaurants', restaurantId, 'menuItems'), itemData);
        itemDocId = docRef.id;
        toast.success('Item added successfully!');
      }

      // Sync to global menuItems collection for homepage food discovery
      try {
        const globalData = {
          name: itemData.itemName,
          price: itemData.itemPrice, // Original price
          offerPrice: itemData.offerPrice || 0, // Discounted price
          category: itemData.itemCategory,
          description: itemData.itemDescription,
          image: itemData.itemImage,
          dietaryTags: itemData.dietaryTags,
          searchTags: itemData.searchTags,
          isAvailable: itemData.isAvailable,
          availabilityStatus: itemData.availabilityStatus,
          availableAfterTime: itemData.availableAfterTime,
          isBestSeller: itemData.isBestSeller,
          isRecommended: itemData.isRecommended,
          isTodaySpecial: itemData.isTodaySpecial,
          isSignatureDish: itemData.isSignatureDish,
          isStudentFavorite: itemData.isStudentFavorite || false,
          specialTag: itemData.specialTag || '',
          isTrending: itemData.isTrending || false,
          urgencyMessage: itemData.urgencyMessage || '',
          dietType: itemData.dietType,
          spiceLevel: itemData.spiceLevel,
          prepTime: itemData.prepTime,
          calories: itemData.calories || 0,
          servingSize: itemData.servingSize || '',
          restaurantId: restaurantId,
          restaurantName: restaurantName,
          updatedAt: serverTimestamp(),
        };
        if (!editingItem) globalData.createdAt = serverTimestamp();

        await setDoc(doc(db, 'menuItems', itemDocId), globalData, { merge: true });
      } catch (syncErr) {
        console.warn('Global menuItems sync failed:', syncErr);
      }

      closeModal();
      fetchMenu(restaurantId);
    } catch (error) {
      console.error('Failed to save item:', error);
      toast.error('Failed to save item. Please try again.');
    }
  };

  const handleDelete = async (id) => {
    if (!restaurantId) return;
    if (!window.confirm('Are you sure you want to delete this item?')) return;

    try {
      await deleteDoc(doc(db, 'restaurants', restaurantId, 'menuItems', id));
      // Also delete from global collection
      try { await deleteDoc(doc(db, 'menuItems', id)); } catch (e) { /* ok */ }
      toast.success('Item deleted');
      fetchMenu(restaurantId);
    } catch (error) {
      toast.error('Failed to delete item');
    }
  };

  const handleToggle = async (id) => {
    if (!restaurantId) return;

    try {
      const item = items.find(i => (i._id || i.id) === id);
      if (item) {
        const itemRef = doc(db, 'restaurants', restaurantId, 'menuItems', id);
        const newAvailable = !item.isAvailable;
        const newStatus = newAvailable ? 'Available' : 'Out of Stock';
        
        await updateDoc(itemRef, { 
          isAvailable: newAvailable,
          availabilityStatus: newStatus
        });
        // Sync global
        try { 
          await updateDoc(doc(db, 'menuItems', id), { 
            isAvailable: newAvailable,
            availabilityStatus: newStatus
          }); 
        } catch (e) { /* ok */ }
        
        toast.success(newAvailable ? 'Item marked available' : 'Item marked unavailable');
        fetchMenu(restaurantId);
      }
    } catch (error) {
      toast.error('Failed to toggle availability');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading menu...</div>;

  const currentItems = items.filter(i => (i.itemCategory || i.category) === activeCategory);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 'calc(100vh - 64px)', overflow: 'hidden' }}>
      <div style={{ display: 'flex', flex: 1, overflow: 'hidden', flexDirection: 'column' }}>

        {/* ═══ Left Panel: Categories ═══ */}
        <div className="rp-menu-categories-panel" style={{ backgroundColor: '#FFFFFF', borderBottom: '1px solid #E5E7EB', display: 'flex', flexDirection: 'column', flexShrink: 0 }}>
          <div style={{ padding: '24px', borderBottom: '1px solid #F3F4F6', display: 'flex', justifyContent: 'space-between', alignItems: 'center', backgroundColor: '#F9FAFB' }}>
            <h2 style={{ margin: 0, fontWeight: 800, color: '#111827', fontSize: '1.25rem' }}>Categories</h2>
            <button
              onClick={() => setShowCategoryModal(true)}
              title="Add New Category"
              style={{
                width: '36px', height: '36px', borderRadius: '10px', border: '2px solid #E8640C',
                backgroundColor: '#FFF0E6', color: '#E8640C', fontWeight: 800, fontSize: '1.3rem',
                cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center',
                lineHeight: 1, transition: 'all 0.2s',
              }}
              onMouseEnter={(e) => { e.currentTarget.style.backgroundColor = '#E8640C'; e.currentTarget.style.color = 'white'; }}
              onMouseLeave={(e) => { e.currentTarget.style.backgroundColor = '#FFF0E6'; e.currentTarget.style.color = '#E8640C'; }}
            >+</button>
          </div>

          <div style={{ flex: 1, overflowY: 'auto', padding: '16px' }}>
            {categories.length === 0 ? (
              <div style={{ textAlign: 'center', padding: '32px 16px', color: '#9CA3AF' }}>
                <div style={{ fontSize: '2rem', marginBottom: '8px' }}>📁</div>
                <p style={{ fontSize: '0.85rem', fontWeight: 600, marginBottom: '12px' }}>No categories yet</p>
                <button onClick={() => setShowCategoryModal(true)} style={{
                  padding: '8px 16px', backgroundColor: '#E8640C', color: 'white', border: 'none',
                  borderRadius: '8px', fontWeight: 700, fontSize: '0.8rem', cursor: 'pointer', fontFamily: 'inherit',
                }}>+ Create Category</button>
              </div>
            ) : (
              <DragDropContext onDragEnd={handleDragEnd}>
                <Droppable droppableId="categories">
                  {(provided) => (
                    <ul {...provided.droppableProps} ref={provided.innerRef} style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
                      {categories.map((cat, index) => {
                        const count = items.filter(i => i.itemCategory === cat).length;
                        return (
                          <Draggable key={cat} draggableId={cat} index={index}>
                            {(provided, snapshot) => (
                              <li
                                ref={provided.innerRef}
                                {...provided.draggableProps}
                                {...provided.dragHandleProps}
                                onClick={() => setActiveCategory(cat)}
                                style={{
                                  padding: '12px 16px', borderRadius: '10px', fontSize: '0.875rem',
                                  fontWeight: 700, cursor: 'pointer', display: 'flex',
                                  alignItems: 'center', justifyContent: 'space-between', gap: '8px',
                                  transition: 'all 0.2s',
                                  backgroundColor: activeCategory === cat ? '#FFF7ED' : 'transparent',
                                  color: activeCategory === cat ? '#EA580C' : '#4B5563',
                                  border: activeCategory === cat ? '1px solid #E8640C30' : '1px solid transparent',
                                  boxShadow: snapshot.isDragging ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none',
                                  ...provided.draggableProps.style
                                }}
                              >
                                <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flex: 1, minWidth: 0 }}>
                                  <span style={{ color: '#D1D5DB', fontSize: '0.7rem' }}>⋮⋮</span>
                                  <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{cat}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'center', gap: '4px', flexShrink: 0 }}>
                                  <span style={{
                                    fontSize: '0.65rem', fontWeight: 700, padding: '2px 6px',
                                    borderRadius: '6px', backgroundColor: activeCategory === cat ? '#E8640C' : '#F0EDE8',
                                    color: activeCategory === cat ? 'white' : '#9C9189',
                                  }}>{count}</span>
                                  <button
                                    onClick={(e) => openCatContextMenu(e, cat)}
                                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', color: '#9CA3AF', padding: '2px', lineHeight: 1 }}
                                    title="Category options"
                                  >⋯</button>
                                </div>
                              </li>
                            )}
                          </Draggable>
                        );
                      })}
                      {provided.placeholder}
                    </ul>
                  )}
                </Droppable>
              </DragDropContext>
            )}
          </div>
        </div>

        {/* ═══ Right Panel: Items Grid ═══ */}
        <div style={{ flex: 1, backgroundColor: '#F9FAFB', overflowY: 'auto', padding: 'clamp(16px, 3vw, 32px) clamp(12px, 3vw, 24px)', display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '28px', flexWrap: 'wrap', gap: '16px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '1.5rem', fontWeight: 800, color: '#111827' }}>
                {activeCategory || 'Select a Category'}
              </h2>
              {activeCategory && (
                <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#9CA3AF' }}>
                  {currentItems.length} item{currentItems.length !== 1 ? 's' : ''} in this category
                </p>
              )}
            </div>
            <div style={{ display: 'flex', gap: '12px' }}>
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                accept=".csv"
                style={{ display: 'none' }}
              />
              <button
                onClick={handleBatchUploadClick}
                style={{
                  backgroundColor: '#10B981', color: '#FFFFFF', padding: '12px 24px',
                  borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem',
                }}
              >
                📥 Batch Upload CSV
              </button>
              <button
                onClick={() => openModal()}
                style={{
                  backgroundColor: '#111827', color: '#FFFFFF', padding: '12px 24px',
                  borderRadius: '10px', fontWeight: 700, border: 'none', cursor: 'pointer',
                  boxShadow: '0 4px 6px -1px rgba(0,0,0,0.1)', fontFamily: 'inherit',
                  display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.875rem',
                }}
              >
                + Add Item
              </button>
            </div>
          </div>

          {currentItems.length === 0 ? (
            <div style={{ textAlign: 'center', padding: '64px', color: '#6B7280', backgroundColor: '#FFFFFF', borderRadius: '16px', border: '1px solid #E5E7EB' }}>
              <div style={{ fontSize: '3rem', marginBottom: '16px' }}>🍽️</div>
              <div style={{ fontSize: '1.125rem', fontWeight: 800, color: '#111827', marginBottom: '8px' }}>No items found</div>
              <p style={{ margin: 0 }}>{categories.length === 0 ? 'Create a category first, then add items!' : 'No items in this category. Click "+ Add Item" to get started!'}</p>
            </div>
          ) : (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 300px), 1fr))', gap: '16px' }}>
              {currentItems.map(item => (
                <MenuItemCard
                  key={item._id || item.id}
                  item={item}
                  onEdit={() => openModal(item)}
                  onDelete={() => handleDelete(item._id || item.id)}
                  onToggle={() => handleToggle(item._id || item.id)}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* ═══ MENU ITEM MODAL ═══ */}
      {isModalOpen && (
        <MenuItemModal
          item={editingItem}
          categories={categories}
          onClose={closeModal}
          onSave={handleSave}
        />
      )}

      {/* ═══ CATEGORY CONTEXT MENU ═══ */}
      {catContextMenu && (
        <>
          <div onClick={closeCatContextMenu} style={{ position: 'fixed', inset: 0, zIndex: 49 }} />
          <div style={{ position: 'fixed', left: catContextMenu.x, top: catContextMenu.y, zIndex: 50, backgroundColor: 'white', borderRadius: '10px', boxShadow: '0 10px 30px rgba(0,0,0,0.15)', border: '1px solid #E5E7EB', minWidth: '160px', overflow: 'hidden' }}>
            <button onClick={() => { setCatToRename(catContextMenu.cat); setRenameCatValue(catContextMenu.cat); setShowCatRenameModal(true); closeCatContextMenu(); }} style={{ display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#374151', fontFamily: 'inherit' }} onMouseEnter={e => e.target.style.backgroundColor='#F9FAFB'} onMouseLeave={e => e.target.style.backgroundColor='transparent'}>✏️ Rename Category</button>
            <button onClick={() => { setCatToDelete(catContextMenu.cat); const otherCats = categories.filter(c => c !== catContextMenu.cat); setMoveToCat(otherCats[0] || ''); setShowCatDeleteModal(true); closeCatContextMenu(); }} style={{ display: 'block', width: '100%', padding: '10px 16px', border: 'none', background: 'none', textAlign: 'left', cursor: 'pointer', fontSize: '0.85rem', fontWeight: 600, color: '#DC2626', fontFamily: 'inherit' }} onMouseEnter={e => e.target.style.backgroundColor='#FEF2F2'} onMouseLeave={e => e.target.style.backgroundColor='transparent'}>🗑️ Delete Category</button>
          </div>
        </>
      )}

      {/* ═══ CATEGORY CREATION MODAL ═══ */}
      {showCategoryModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '420px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '6px' }}>Create Category</h3>
            <p style={{ fontSize: '0.8rem', color: '#9CA3AF', marginBottom: '20px' }}>Examples: Biryani, Pizza, Dosa, Meals, Chinese, Desserts</p>
            <input autoFocus value={newCategoryName} onChange={e => setNewCategoryName(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleCreateCategory(); }} placeholder="Category Name" style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '2px solid #E8640C', fontSize: '1rem', fontFamily: 'inherit', marginBottom: '20px', boxSizing: 'border-box', outline: 'none' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => { setShowCategoryModal(false); setNewCategoryName(''); }} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #D1D5DB', backgroundColor: 'white', color: '#4B5563', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button onClick={handleCreateCategory} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', backgroundColor: '#E8640C', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', boxShadow: '0 4px 12px rgba(232,100,12,0.2)' }}>Create</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CATEGORY RENAME MODAL ═══ */}
      {showCatRenameModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '420px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#111827', marginBottom: '6px' }}>Rename Category</h3>
            <p style={{ fontSize: '0.8rem', color: '#9CA3AF', marginBottom: '20px' }}>All items in "{catToRename}" will be updated.</p>
            <input autoFocus value={renameCatValue} onChange={e => setRenameCatValue(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') handleRenameCategory(); }} placeholder="New Category Name" style={{ width: '100%', padding: '12px 16px', borderRadius: '10px', border: '2px solid #3B82F6', fontSize: '1rem', fontFamily: 'inherit', marginBottom: '20px', boxSizing: 'border-box', outline: 'none' }} />
            <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
              <button onClick={() => setShowCatRenameModal(false)} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #D1D5DB', backgroundColor: 'white', color: '#4B5563', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
              <button onClick={handleRenameCategory} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', backgroundColor: '#3B82F6', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Rename</button>
            </div>
          </div>
        </div>
      )}

      {/* ═══ CATEGORY DELETE MODAL ═══ */}
      {showCatDeleteModal && (
        <div style={{ position: 'fixed', inset: 0, zIndex: 50, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '16px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '32px', width: '100%', maxWidth: '480px', boxShadow: '0 20px 60px rgba(0,0,0,0.2)' }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#DC2626', marginBottom: '6px' }}>🗑️ Delete Category</h3>
            {items.filter(i => i.itemCategory === catToDelete).length > 0 ? (
              <>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '20px', lineHeight: 1.6 }}>
                  <strong>"{catToDelete}"</strong> contains <strong>{items.filter(i => i.itemCategory === catToDelete).length} items</strong>. What would you like to do?
                </p>
                {categories.filter(c => c !== catToDelete).length > 0 && (
                  <div style={{ marginBottom: '20px', padding: '14px', backgroundColor: '#F9FAFB', borderRadius: '10px', border: '1px solid #E5E7EB' }}>
                    <label style={{ display: 'block', fontSize: '0.75rem', fontWeight: 700, color: '#374151', marginBottom: '8px', textTransform: 'uppercase' }}>Move items to:</label>
                    <select value={moveToCat} onChange={e => setMoveToCat(e.target.value)} style={{ width: '100%', padding: '10px 14px', borderRadius: '8px', border: '1px solid #D1D5DB', fontSize: '0.875rem', fontFamily: 'inherit' }}>
                      {categories.filter(c => c !== catToDelete).map(c => <option key={c} value={c}>{c}</option>)}
                    </select>
                  </div>
                )}
                <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
                  <button onClick={() => setShowCatDeleteModal(false)} style={{ flex: 1, padding: '10px', borderRadius: '10px', border: '1px solid #D1D5DB', backgroundColor: 'white', color: '#4B5563', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                  {moveToCat && <button onClick={() => handleDeleteCategory('move')} style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', backgroundColor: '#3B82F6', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Move & Delete</button>}
                  <button onClick={() => handleDeleteCategory('delete-all')} style={{ flex: 1, padding: '10px', borderRadius: '10px', border: 'none', backgroundColor: '#DC2626', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Delete All Items</button>
                </div>
              </>
            ) : (
              <>
                <p style={{ fontSize: '0.85rem', color: '#4B5563', marginBottom: '20px' }}>Category "{catToDelete}" is empty. Delete it?</p>
                <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end' }}>
                  <button onClick={() => setShowCatDeleteModal(false)} style={{ padding: '10px 20px', borderRadius: '10px', border: '1px solid #D1D5DB', backgroundColor: 'white', color: '#4B5563', fontWeight: 600, cursor: 'pointer', fontFamily: 'inherit' }}>Cancel</button>
                  <button onClick={() => handleDeleteCategory('delete-all')} style={{ padding: '10px 24px', borderRadius: '10px', border: 'none', backgroundColor: '#DC2626', color: 'white', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit' }}>Delete</button>
                </div>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default RestaurantMenuPage;
