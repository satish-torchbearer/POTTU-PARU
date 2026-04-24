import React, { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext();

export const useCart = () => {
  return useContext(CartContext);
};

export const CartProvider = ({ children }) => {
  // Initialize from local storage if available
  const [cartState, setCartState] = useState(() => {
    const savedCart = localStorage.getItem('pottu_paru_cart');
    if (savedCart) {
      try {
        return JSON.parse(savedCart);
      } catch (e) {
        console.error("Failed to parse cart from local storage", e);
      }
    }
    return {
      restaurantId: null,
      restaurantName: '',
      items: [],
    };
  });

  const [conflictDialog, setConflictDialog] = useState({
    isOpen: false,
    pendingItem: null,
    pendingRestaurantId: null,
    pendingRestaurantName: '',
  });

  // Save to local storage on change
  useEffect(() => {
    localStorage.setItem('pottu_paru_cart', JSON.stringify(cartState));
  }, [cartState]);

  const addItem = (item, restId, restName) => {
    // Check for conflict
    if (cartState.restaurantId && cartState.restaurantId !== restId && cartState.items.length > 0) {
      setConflictDialog({
        isOpen: true,
        pendingItem: item,
        pendingRestaurantId: restId,
        pendingRestaurantName: restName,
      });
      return;
    }

    _performAddItem(item, restId, restName);
  };

  const _performAddItem = (item, restId, restName) => {
    setCartState(prev => {
      const existingItemIndex = prev.items.findIndex(i => i.menuItemId === item.menuItemId);
      let newItems = [...prev.items];

      if (existingItemIndex >= 0) {
        newItems[existingItemIndex] = {
          ...newItems[existingItemIndex],
          quantity: newItems[existingItemIndex].quantity + 1
        };
      } else {
        newItems.push({
          menuItemId: item.menuItemId || item._id,
          name: item.name,
          price: item.price,
          quantity: 1,
          dietaryTags: item.dietaryTags,
          image: item.image
        });
      }

      return {
        restaurantId: restId,
        restaurantName: restName,
        items: newItems,
      };
    });
  };

  const resolveConflict = (clearAndAdd) => {
    if (clearAndAdd && conflictDialog.pendingItem) {
      setCartState({
        restaurantId: null,
        restaurantName: '',
        items: []
      });
      // We need to use timeout to let state flush, or just compute directly
      setTimeout(() => {
        _performAddItem(
          conflictDialog.pendingItem, 
          conflictDialog.pendingRestaurantId, 
          conflictDialog.pendingRestaurantName
        );
      }, 0);
    }
    setConflictDialog({
      isOpen: false,
      pendingItem: null,
      pendingRestaurantId: null,
      pendingRestaurantName: '',
    });
  };

  const removeItem = (menuItemId) => {
    setCartState(prev => {
      const newItems = prev.items.filter(i => i.menuItemId !== menuItemId);
      return {
        ...prev,
        restaurantId: newItems.length === 0 ? null : prev.restaurantId,
        restaurantName: newItems.length === 0 ? '' : prev.restaurantName,
        items: newItems
      };
    });
  };

  const updateQuantity = (menuItemId, newQty) => {
    if (newQty <= 0) {
      removeItem(menuItemId);
      return;
    }

    setCartState(prev => {
      const newItems = prev.items.map(i => 
        i.menuItemId === menuItemId ? { ...i, quantity: newQty } : i
      );
      return { ...prev, items: newItems };
    });
  };

  const clearCart = () => {
    setCartState({
      restaurantId: null,
      restaurantName: '',
      items: [],
    });
  };

  const getItemCount = () => {
    return cartState.items.reduce((total, item) => total + item.quantity, 0);
  };

  const getSubtotal = () => {
    return cartState.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  };

  const isItemInCart = (menuItemId) => {
    return cartState.items.some(i => i.menuItemId === menuItemId);
  };

  const getItemQuantity = (menuItemId) => {
    const item = cartState.items.find(i => i.menuItemId === menuItemId);
    return item ? item.quantity : 0;
  };

  return (
    <CartContext.Provider value={{
      cart: cartState,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getItemCount,
      getSubtotal,
      isItemInCart,
      getItemQuantity,
    }}>
      {children}
      
      {/* Conflict Dialog */}
      {conflictDialog.isOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black bg-opacity-50 p-4">
          <div className="bg-white rounded-xl shadow-xl max-w-sm w-full p-6 animate-fade-in-up">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Start new cart?</h3>
            <p className="text-gray-600 mb-6">
              Your cart already contains items from <span className="font-bold">{cartState.restaurantName}</span>. 
              Would you like to clear the cart and add this item from <span className="font-bold">{conflictDialog.pendingRestaurantName}</span>?
            </p>
            <div className="flex gap-3">
              <button 
                onClick={() => resolveConflict(false)}
                className="flex-1 py-2.5 rounded-lg border border-gray-300 text-gray-700 font-medium hover:bg-gray-50 transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={() => resolveConflict(true)}
                className="flex-1 py-2.5 rounded-lg bg-brand-primary text-white font-medium hover:bg-brand-dark transition-colors"
              >
                Clear & Add
              </button>
            </div>
          </div>
        </div>
      )}
    </CartContext.Provider>
  );
};

export default CartContext;
