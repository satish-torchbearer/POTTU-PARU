import React from 'react';

const MenuItemCard = ({ item, onEdit, onDelete, onToggle }) => {
  // Mapping logic to handle both old and new schema fields correctly
  const name = item.itemName || item.name || 'Unnamed Item';
  const price = Number(item.itemPrice || item.price || 0);
  const offerPrice = Number(item.offerPrice || item.discountPrice || 0);
  const originalPrice = (offerPrice > 0 && offerPrice < price) ? price : null;
  const sellingPrice = (offerPrice > 0 && offerPrice < price) ? offerPrice : price;
  
  const discountPercent = originalPrice && offerPrice 
    ? Math.round(((originalPrice - offerPrice) / originalPrice) * 100) 
    : 0;

  const description = item.itemDescription || item.description || '';
  const image = item.itemImage || item.image || item.photoUrl || null;
  
  const isAvailable = item.isAvailable ?? true;
  const isVeg = (item.dietType || '').toLowerCase() === 'veg' || (item.dietType || '').toLowerCase() === 'vegan';
  const prepTime = item.prepTime || 0;
  const tags = [...(item.dietaryTags || []), ...(item.searchTags || [])].slice(0, 3); // Max 3 tags preview

  return (
    <div style={{
      backgroundColor: '#FFFFFF',
      borderRadius: '16px',
      border: '1px solid #E5E7EB',
      padding: '20px',
      position: 'relative',
      transition: 'all 0.2s ease',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
      boxShadow: '0 4px 6px -1px rgba(0,0,0,0.05)',
      opacity: isAvailable ? 1 : 0.8,
      filter: !isAvailable ? 'grayscale(0.4)' : 'none',
    }}>
      
      {!isAvailable && (
        <div style={{
          position: 'absolute', top: '12px', right: '60px', zIndex: 10,
          backgroundColor: '#1A1208', color: '#FFF', padding: '4px 10px',
          borderRadius: '6px', fontSize: '0.65rem', fontWeight: 800,
          textTransform: 'uppercase'
        }}>
          {item.availabilityStatus || 'Unavailable'}
        </div>
      )}
      
      {/* ═══ Header: Badges ═══ */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '8px' }}>
        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
          {/* Veg/Non-Veg Icon */}
          <div style={{ 
            width: '16px', height: '16px', border: `2px solid ${isVeg ? '#16A34A' : '#DC2626'}`, 
            borderRadius: '4px', display: 'flex', alignItems: 'center', justifyContent: 'center' 
          }}>
            <div style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: isVeg ? '#16A34A' : '#DC2626' }} />
          </div>
          
          {item.isBestSeller && (
            <span style={{ backgroundColor: '#FEF3C7', color: '#92400E', fontSize: '0.65rem', padding: '2px 8px', borderRadius: '12px', fontWeight: 800, textTransform: 'uppercase' }}>⭐ Bestseller</span>
          )}
          {item.isRecommended && (
            <span style={{ backgroundColor: '#DBEAFE', color: '#1E40AF', fontSize: '0.65rem', padding: '2px 8px', borderRadius: '12px', fontWeight: 800, textTransform: 'uppercase' }}>👍 Recommended</span>
          )}
        </div>
        
        {/* Availability Toggle */}
        <div 
          onClick={onToggle}
          title={isAvailable ? 'Mark as Out of Stock' : 'Mark as Available'}
          style={{ 
            width: '40px', height: '22px', borderRadius: '12px', 
            backgroundColor: isAvailable ? '#10B981' : '#D1D5DB', 
            cursor: 'pointer', position: 'relative', transition: 'background 0.2s ease',
            flexShrink: 0
          }}>
          <div style={{ 
            position: 'absolute', top: '2px', left: isAvailable ? '20px' : '2px', 
            width: '18px', height: '18px', borderRadius: '50%', backgroundColor: 'white', 
            transition: 'left 0.2s ease', boxShadow: '0 1px 3px rgba(0,0,0,0.15)'
          }}/>
        </div>
      </div>

      {/* ═══ Main Content: Image + Details ═══ */}
      <div style={{ display: 'flex', gap: '16px' }}>
        {/* Fixed size image floating left */}
        <div style={{ width: '100px', height: '100px', borderRadius: '12px', overflow: 'hidden', flexShrink: 0, backgroundColor: '#F3F4F6', position: 'relative' }}>
          {image ? (
            <img src={image} alt={name} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
          ) : (
            <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '2rem' }}>🍲</div>
          )}
          {/* Discount Overlay */}
          {discountPercent > 0 && (
            <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(220,38,38,0.9)', color: 'white', fontSize: '0.65rem', fontWeight: 800, textAlign: 'center', padding: '4px 0' }}>
              {discountPercent}% OFF
            </div>
          )}
        </div>

        {/* Text Details */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <div style={{ fontWeight: 800, fontSize: '1.1rem', color: '#111827', overflow: 'hidden', textOverflow: 'ellipsis', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', lineHeight: 1.2 }}>
            {name}
          </div>
          
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontWeight: 800, color: '#111827', fontSize: '1.1rem' }}>
              ₹{sellingPrice}
            </span>
            {originalPrice && (
              <span style={{ fontSize: '0.85rem', color: '#9CA3AF', textDecoration: 'line-through', fontWeight: 600 }}>
                ₹{originalPrice}
              </span>
            )}
          </div>

          {prepTime > 0 && (
            <div style={{ fontSize: '0.75rem', color: '#6B7280', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '4px' }}>
              <span>⏱️</span> {prepTime} mins prep time
            </div>
          )}
        </div>
      </div>

      {/* Description */}
      {description && (
        <p style={{ margin: 0, fontSize: '0.85rem', color: '#4B5563', lineHeight: 1.5, display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
          {description}
        </p>
      )}

      {/* Tags Preview */}
      {tags.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {tags.map(tag => (
            <span key={tag} style={{ backgroundColor: '#F3F4F6', color: '#374151', fontSize: '0.7rem', padding: '4px 10px', borderRadius: '6px', fontWeight: 600, textTransform: 'capitalize' }}>
              {tag.replace(/-/g, ' ')}
            </span>
          ))}
          {(item.dietaryTags?.length + item.searchTags?.length) > 3 && (
            <span style={{ color: '#9CA3AF', fontSize: '0.7rem', fontWeight: 600, padding: '4px 0' }}>
              +{(item.dietaryTags?.length + item.searchTags?.length) - 3} more
            </span>
          )}
        </div>
      )}

      {/* ═══ Footer: Actions ═══ */}
      <div style={{ display: 'flex', gap: '12px', marginTop: 'auto', paddingTop: '8px', borderTop: '1px solid #F3F4F6' }}>
        <button 
          onClick={onEdit} 
          style={{ flex: 1, padding: '10px', backgroundColor: '#F9FAFB', border: '1px solid #E5E7EB', borderRadius: '8px', color: '#374151', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }}
          onMouseEnter={e => e.target.style.backgroundColor = '#F3F4F6'}
          onMouseLeave={e => e.target.style.backgroundColor = '#F9FAFB'}
        >
          ✏️ Edit
        </button>
        <button 
          onClick={onDelete} 
          style={{ flex: 1, padding: '10px', backgroundColor: '#FEF2F2', border: '1px solid #FEE2E2', borderRadius: '8px', color: '#DC2626', fontSize: '0.85rem', fontWeight: 700, cursor: 'pointer', fontFamily: 'inherit', transition: 'background 0.2s' }}
          onMouseEnter={e => e.target.style.backgroundColor = '#FEE2E2'}
          onMouseLeave={e => e.target.style.backgroundColor = '#FEF2F2'}
        >
          🗑️ Delete
        </button>
      </div>
    </div>
  );
};

export default MenuItemCard;
