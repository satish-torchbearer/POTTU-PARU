import React, { useState, useEffect } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';
import api from '../../../utils/api';
import MenuItemCard from '../../../components/restaurant/MenuItemCard';
import MenuItemModal from '../../../components/restaurant/MenuItemModal';

const RestaurantMenuPage = () => {
  const [items, setItems] = useState([]);
  const [categories, setCategories] = useState([]);
  const [activeCategory, setActiveCategory] = useState('');
  const [loading, setLoading] = useState(true);
  
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState(null);

  const fetchMenu = async () => {
    try {
      const { data } = await api.get('/restaurant/menu');
      if (data.success) {
        setItems(data.data);
        const uniqueCategories = [...new Set(data.data.map(item => item.category))];
        setCategories(uniqueCategories);
        if (uniqueCategories.length > 0 && !activeCategory) {
          setActiveCategory(uniqueCategories[0]);
        }
      }
    } catch (error) {
      console.error('Failed to load menu', error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMenu();
  }, []);

  const handleDragEnd = (result) => {
    if (!result.destination) return;
    const itemsArray = Array.from(categories);
    const [reorderedItem] = itemsArray.splice(result.source.index, 1);
    itemsArray.splice(result.destination.index, 0, reorderedItem);
    setCategories(itemsArray);
  };

  const openModal = (item = null) => {
    setEditingItem(item);
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setEditingItem(null);
    setIsModalOpen(false);
  };

  const handleSave = async (formData) => {
    try {
      if (editingItem) {
        await api.put(`/restaurant/menu/items/${editingItem._id}`, formData);
      } else {
        await api.post('/restaurant/menu/items', formData);
      }
      closeModal();
      fetchMenu();
    } catch (error) {
      alert(error.response?.data?.message || 'Failed to save item');
    }
  };

  const handleDelete = async (id) => {
    if(window.confirm('Are you sure you want to delete this item?')) {
      try {
        await api.delete(`/restaurant/menu/items/${id}`);
        fetchMenu();
      } catch (error) {
        alert('Failed to delete item');
      }
    }
  };

  const handleToggle = async (id) => {
    try {
      await api.patch(`/restaurant/menu/items/${id}/availability`);
      fetchMenu();
    } catch (error) {
      alert('Failed to toggle availability');
    }
  };

  if (loading) return <div className="p-8 text-center text-gray-500">Loading menu...</div>;

  const currentItems = items.filter(i => i.category === activeCategory);

  return (
    <div className="h-[calc(100vh-64px)] md:h-screen flex flex-col md:flex-row overflow-hidden">
      
      {/* Left Panel: Categories */}
      <div className="w-full md:w-64 bg-white border-r border-gray-200 flex flex-col shrink-0">
        <div className="p-4 border-b border-gray-100 flex justify-between items-center bg-gray-50">
          <h2 className="font-extrabold text-[#1A1208]">Categories</h2>
          <button onClick={() => openModal()} className="text-[#E8640C] font-extrabold text-xl hover:text-orange-700 transition-colors">+</button>
        </div>
        
        <div className="flex-1 overflow-y-auto p-2 custom-scrollbar">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="categories">
              {(provided) => (
                <ul {...provided.droppableProps} ref={provided.innerRef} className="space-y-1">
                  {categories.map((cat, index) => (
                    <Draggable key={cat} draggableId={cat} index={index}>
                      {(provided, snapshot) => (
                        <li
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          onClick={() => setActiveCategory(cat)}
                          className={`p-3 rounded-lg text-sm font-bold cursor-pointer transition-colors flex items-center gap-2 ${
                            activeCategory === cat ? 'bg-orange-50 text-[#E8640C]' : 'text-gray-600 hover:bg-gray-50'
                          } ${snapshot.isDragging ? 'shadow-lg bg-white ring-2 ring-[#E8640C]' : ''}`}
                        >
                          <span className="text-gray-400">⋮⋮</span> {cat}
                        </li>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </ul>
              )}
            </Droppable>
          </DragDropContext>
        </div>
      </div>

      {/* Right Panel: Items Grid */}
      <div className="flex-1 bg-gray-50 overflow-y-auto custom-scrollbar p-6">
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-2xl font-extrabold text-[#1A1208]">{activeCategory || 'Select a Category'}</h2>
          <button 
            onClick={() => openModal()}
            className="bg-[#1A1208] text-white px-4 py-2 rounded-lg font-bold text-sm hover:bg-black transition-colors"
          >
            Add Item
          </button>
        </div>

        {currentItems.length === 0 ? (
          <div className="text-center py-12 text-gray-500 bg-white rounded-2xl border border-gray-200">
            No items in this category.
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 xl:grid-cols-3 gap-4">
            {currentItems.map(item => (
              <MenuItemCard 
                key={item._id} 
                item={item} 
                onEdit={() => openModal(item)}
                onDelete={() => handleDelete(item._id)}
                onToggle={() => handleToggle(item._id)}
              />
            ))}
          </div>
        )}
      </div>

      {isModalOpen && (
        <MenuItemModal 
          item={editingItem} 
          categories={categories}
          onClose={closeModal} 
          onSave={handleSave} 
        />
      )}
    </div>
  );
};

export default RestaurantMenuPage;
