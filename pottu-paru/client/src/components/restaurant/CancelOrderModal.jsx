import React, { useState } from 'react';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd';

const INITIAL_REASONS = [
  { id: 'item-out', content: 'Item Out of Stock' },
  { id: 'kitchen-delay', content: 'Kitchen Delay' },
  { id: 'rest-closed', content: 'Restaurant Closed' },
  { id: 'chef-unavail', content: 'Chef Unavailable' },
  { id: 'heavy-load', content: 'Heavy Order Load' },
  { id: 'partner-unavail', content: 'Delivery Partner Unavailable' },
  { id: 'tech-issue', content: 'Technical Issue' },
  { id: 'payment-fail', content: 'Payment Verification Failed' },
  { id: 'other', content: 'Other' },
];

const CancelOrderModal = ({ isOpen, onClose, onConfirm, orderId }) => {
  const [reasons, setReasons] = useState(INITIAL_REASONS);
  const [customReason, setCustomReason] = useState('');

  if (!isOpen) return null;

  const onDragEnd = (result) => {
    if (!result.destination) return;
    const items = Array.from(reasons);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);
    setReasons(items);
  };

  const handleConfirm = () => {
    const topReason = reasons[0];
    let finalReason = topReason.content;
    
    if (topReason.id === 'other') {
      if (!customReason.trim()) {
        alert("Please enter a custom reason.");
        return;
      }
      finalReason = customReason.trim();
    }
    
    onConfirm(orderId, finalReason);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0, left: 0, right: 0, bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.6)',
      backdropFilter: 'blur(4px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 9999,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: '#FFFFFF',
        borderRadius: '24px',
        width: '100%',
        maxWidth: '500px',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        boxShadow: '0 25px 50px -12px rgba(0,0,0,0.25)',
        overflow: 'hidden'
      }}>
        
        {/* Header */}
        <div style={{
          padding: '24px 24px 16px',
          borderBottom: '1px solid #F3F4F6',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          backgroundColor: '#FEF2F2'
        }}>
          <div>
            <h2 style={{ fontSize: '1.25rem', fontWeight: 800, color: '#991B1B', margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ fontSize: '1.5rem' }}>⚠️</span> Cancel Order
            </h2>
            <p style={{ margin: '4px 0 0', fontSize: '0.8rem', color: '#B91C1C', fontWeight: 500 }}>
              Order #{orderId.substring(orderId.length - 6).toUpperCase()}
            </p>
          </div>
          <button 
            onClick={onClose}
            style={{
              background: 'none', border: 'none', fontSize: '1.5rem', color: '#991B1B', cursor: 'pointer', padding: '4px'
            }}
          >
            ×
          </button>
        </div>

        {/* Body */}
        <div style={{ padding: '24px', overflowY: 'auto', flex: 1, backgroundColor: '#FAFAF9' }}>
          <p style={{ fontSize: '0.875rem', color: '#4B5563', marginBottom: '16px', fontWeight: 600 }}>
            Drag your primary reason to the <strong style={{ color: '#E8640C' }}>TOP (Priority #1)</strong>
          </p>

          <DragDropContext onDragEnd={onDragEnd}>
            <Droppable droppableId="reasons-list">
              {(provided) => (
                <div 
                  {...provided.droppableProps} 
                  ref={provided.innerRef}
                  style={{
                    backgroundColor: '#FFFFFF',
                    borderRadius: '12px',
                    border: '1px solid #E5E7EB',
                    padding: '8px'
                  }}
                >
                  {reasons.map((reason, index) => (
                    <Draggable key={reason.id} draggableId={reason.id} index={index}>
                      {(provided, snapshot) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          style={{
                            userSelect: 'none',
                            padding: '12px 16px',
                            margin: '0 0 8px 0',
                            backgroundColor: snapshot.isDragging ? '#FFF7ED' : index === 0 ? '#FEF2F2' : '#F9FAFB',
                            border: `1px solid ${snapshot.isDragging ? '#FDBA74' : index === 0 ? '#FCA5A5' : '#E5E7EB'}`,
                            borderRadius: '8px',
                            color: index === 0 ? '#991B1B' : '#374151',
                            fontWeight: index === 0 ? 700 : 500,
                            fontSize: '0.875rem',
                            display: 'flex',
                            alignItems: 'center',
                            gap: '12px',
                            boxShadow: snapshot.isDragging ? '0 10px 15px -3px rgba(0,0,0,0.1)' : 'none',
                            ...provided.draggableProps.style,
                          }}
                        >
                          <span style={{ color: index === 0 ? '#EF4444' : '#9CA3AF' }}>☰</span>
                          {index === 0 && <span style={{ 
                            backgroundColor: '#EF4444', color: 'white', fontSize: '0.6rem', padding: '2px 6px', borderRadius: '4px', textTransform: 'uppercase', letterSpacing: '0.05em' 
                          }}>#1 Priority</span>}
                          {reason.content}
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          {reasons[0].id === 'other' && (
            <div style={{ marginTop: '20px', animation: 'fadeIn 0.3s ease' }}>
              <label style={{ display: 'block', fontSize: '0.8rem', fontWeight: 700, color: '#374151', marginBottom: '8px' }}>
                Please specify your reason:
              </label>
              <textarea
                value={customReason}
                onChange={(e) => setCustomReason(e.target.value)}
                placeholder="Enter custom cancellation reason..."
                style={{
                  width: '100%',
                  minHeight: '80px',
                  padding: '12px',
                  borderRadius: '12px',
                  border: '2px solid #E5E7EB',
                  fontSize: '0.875rem',
                  fontFamily: 'inherit',
                  resize: 'vertical',
                  boxSizing: 'border-box',
                  outline: 'none'
                }}
                onFocus={(e) => e.target.style.borderColor = '#EF4444'}
                onBlur={(e) => e.target.style.borderColor = '#E5E7EB'}
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div style={{
          padding: '20px 24px',
          borderTop: '1px solid #F3F4F6',
          display: 'flex',
          gap: '12px',
          backgroundColor: '#FFFFFF'
        }}>
          <button 
            onClick={onClose}
            style={{
              flex: 1,
              padding: '14px',
              backgroundColor: '#F3F4F6',
              color: '#4B5563',
              border: 'none',
              borderRadius: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontFamily: 'inherit'
            }}
          >
            Keep Order
          </button>
          <button 
            onClick={handleConfirm}
            style={{
              flex: 1,
              padding: '14px',
              backgroundColor: '#DC2626',
              color: '#FFFFFF',
              border: 'none',
              borderRadius: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              transition: 'all 0.2s',
              fontFamily: 'inherit',
              boxShadow: '0 4px 12px rgba(220,38,38,0.2)'
            }}
          >
            Confirm Cancel
          </button>
        </div>
      </div>
    </div>
  );
};

export default CancelOrderModal;
