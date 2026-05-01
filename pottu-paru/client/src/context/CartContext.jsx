import React, { createContext, useContext, useState, useEffect, useCallback, useRef } from 'react';
import { auth, db } from '../firebase/config';
import { 
  doc, setDoc, onSnapshot 
} from 'firebase/firestore';

const CartContext = createContext();

export const useCart = () => {
  return useContext(CartContext);
};

export const CartProvider = ({ children }) => {
  const [cartState, setCartState] = useState({
    restaurantId: null,
    restaurantName: '',
    items: [],
  });
  const [loading, setLoading] = useState(true);
  
  const stateRef = useRef(cartState);
  useEffect(() => {
    stateRef.current = cartState;
  }, [cartState]);

  const [conflictDialog, setConflictDialog] = useState({
    isOpen: false,
    pendingItem: null,
    pendingRestaurantId: null,
    pendingRestaurantName: '',
  });

  // SINGLE STABLE LISTENER
  useEffect(() => {
    let unsubscribe = () => {};
    
    const authUnsubscribe = auth.onAuthStateChanged((user) => {
      unsubscribe();

      if (!user) {
        console.log("FIRESTORE: No user, loading local cart");
        const savedCart = localStorage.getItem('pottu_paru_cart');
        if (savedCart) {
          try {
            setCartState(JSON.parse(savedCart));
          } catch (e) {
            console.error("Failed to parse local cart", e);
          }
        }
        setLoading(false);
        return;
      }

      console.log("FIRESTORE: subscribe once for", user.uid);
      const cartRef = doc(db, 'users', user.uid, 'cart', 'active');
      
      unsubscribe = onSnapshot(cartRef, (docSnap) => {
        const data = docSnap.exists() 
          ? docSnap.data() 
          : { restaurantId: null, restaurantName: '', items: [] };

        const nextJson = JSON.stringify(data);
        const prevJson = JSON.stringify(stateRef.current);

        if (nextJson !== prevJson) {
          console.log("FIRESTORE: real cart update only");
          setCartState(data);
        }
        setLoading(false);
      });
    });

    return () => {
      unsubscribe();
      authUnsubscribe();
    };
  }, []); 

  // Save to local storage ONLY if not logged in
  useEffect(() => {
    if (!auth.currentUser) {
      localStorage.setItem('pottu_paru_cart', JSON.stringify(cartState));
    }
  }, [cartState]);

  const writeTimeoutRef = useRef(null);

  const updateFirestoreCart = useCallback(async (newState) => {
    // Update local state instantly for UI responsiveness
    setCartState(newState);

    const user = auth.currentUser;
    if (user) {
      // Clear any pending write
      if (writeTimeoutRef.current) {
        clearTimeout(writeTimeoutRef.current);
      }
      
      // Debounce Firestore write by 1 second
      writeTimeoutRef.current = setTimeout(async () => {
        const nextJson = JSON.stringify(newState);
        const prevJson = JSON.stringify(stateRef.current);
        if (nextJson === prevJson) return; // double check before actual write
        
        console.log("FIRESTORE: Debounced write to cart");
        const cartRef = doc(db, 'users', user.uid, 'cart', 'active');
        await setDoc(cartRef, newState).catch(err => console.error("Cart sync failed:", err));
      }, 1000);
    }
  }, []);

  const _performAddItem = useCallback(async (item, restId, restName) => {
    const itemId = item.id || item._id;
    const existingItemIndex = cartState.items.findIndex(i => i.menuItemId === itemId);
    let newItems = [...cartState.items];

    if (existingItemIndex >= 0) {
      newItems[existingItemIndex] = {
        ...newItems[existingItemIndex],
        quantity: newItems[existingItemIndex].quantity + 1
      };
    } else {
      // Determine selling price (offerPrice if exists and lower than original price)
      const originalPrice = item.price || item.itemPrice;
      const offerPrice = item.offerPrice;
      const sellingPrice = (offerPrice && offerPrice < originalPrice) ? offerPrice : originalPrice;

      newItems.push({
        menuItemId: itemId,
        name: item.itemName || item.name,
        price: sellingPrice,
        originalPrice: originalPrice,
        offerPrice: offerPrice || null,
        quantity: 1,
        image: item.itemImage || item.image || '',
        category: item.itemCategory || item.category || ''
      });
    }

    const newState = {
      restaurantId: restId || '',
      restaurantName: restName || 'Restaurant',
      items: newItems,
      updatedAt: new Date().toISOString()
    };
    
    await updateFirestoreCart(newState);
  }, [cartState.items, updateFirestoreCart]);

  const addItem = useCallback((item, restId, restName) => {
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
  }, [cartState.restaurantId, cartState.items.length, _performAddItem]);

  const removeItem = useCallback(async (menuItemId) => {
    const newItems = cartState.items.filter(i => i.menuItemId !== menuItemId);
    const newState = {
      ...cartState,
      restaurantId: newItems.length === 0 ? null : cartState.restaurantId,
      restaurantName: newItems.length === 0 ? '' : cartState.restaurantName,
      items: newItems,
      updatedAt: new Date().toISOString()
    };
    await updateFirestoreCart(newState);
  }, [cartState, updateFirestoreCart]);

  const updateQuantity = useCallback(async (menuItemId, newQty) => {
    if (newQty <= 0) {
      await removeItem(menuItemId);
      return;
    }

    const newItems = cartState.items.map(i => 
      i.menuItemId === menuItemId ? { ...i, quantity: newQty } : i
    );
    const newState = { ...cartState, items: newItems, updatedAt: new Date().toISOString() };
    await updateFirestoreCart(newState);
  }, [cartState, removeItem, updateFirestoreCart]);

  const clearCart = useCallback(async () => {
    const newState = {
      restaurantId: null,
      restaurantName: '',
      items: [],
      updatedAt: new Date().toISOString()
    };
    await updateFirestoreCart(newState);
  }, [updateFirestoreCart]);

  const resolveConflict = async (clearAndAdd) => {
    if (clearAndAdd && conflictDialog.pendingItem) {
      // CRITICAL FIX: Build the new cart state atomically in one operation
      // Do NOT call clearCart() then _performAddItem() — that causes a race condition
      // because _performAddItem reads stale cartState.items from the closure
      const item = conflictDialog.pendingItem;
      const itemId = item.id || item._id;
      const originalPrice = item.price || item.itemPrice;
      const offerPrice = item.offerPrice;
      const sellingPrice = (offerPrice && offerPrice < originalPrice) ? offerPrice : originalPrice;

      const newState = {
        restaurantId: conflictDialog.pendingRestaurantId || '',
        restaurantName: conflictDialog.pendingRestaurantName || 'Restaurant',
        items: [{
          menuItemId: itemId,
          name: item.itemName || item.name,
          price: sellingPrice,
          originalPrice: originalPrice,
          offerPrice: offerPrice || null,
          quantity: 1,
          image: item.itemImage || item.image || '',
          category: item.itemCategory || item.category || ''
        }],
        updatedAt: new Date().toISOString()
      };
      await updateFirestoreCart(newState);
    }
    setConflictDialog({
      isOpen: false,
      pendingItem: null,
      pendingRestaurantId: null,
      pendingRestaurantName: '',
    });
  };

  const getItemCount = () => cartState.items.reduce((total, item) => total + item.quantity, 0);
  const getSubtotal = () => cartState.items.reduce((total, item) => total + (item.price * item.quantity), 0);
  const isItemInCart = (menuItemId) => cartState.items.some(i => i.menuItemId === menuItemId);
  const getItemQuantity = (menuItemId) => {
    const item = cartState.items.find(i => i.menuItemId === menuItemId);
    return item ? item.quantity : 0;
  };

  return (
    <CartContext.Provider value={{
      cart: cartState,
      loading,
      addItem,
      removeItem,
      updateQuantity,
      clearCart,
      getItemCount,
      getSubtotal,
      isItemInCart,
      getItemQuantity,
      setCartState,
      setFullCart: updateFirestoreCart,
    }}>
      {children}
      
      {/* Conflict Dialog */}
      {conflictDialog.isOpen && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          zIndex: 10000,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: 'rgba(0, 0, 0, 0.6)',
          padding: '16px',
        }}>
          <div style={{
            backgroundColor: '#FFFFFF',
            borderRadius: '16px',
            boxShadow: '0 24px 80px rgba(0,0,0,0.35)',
            maxWidth: '400px',
            width: '100%',
            padding: '24px',
            animation: 'fadeIn 0.3s ease',
          }}>
            <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: '#111827', marginBottom: '8px', marginTop: 0 }}>Start new cart?</h3>
            <p style={{ color: '#6B7280', marginBottom: '24px', fontSize: '0.95rem', lineHeight: 1.5 }}>
              Your cart already contains items from <span style={{ fontWeight: 700 }}>{cartState.restaurantName}</span>. 
              Would you like to clear the cart and add this item from <span style={{ fontWeight: 700 }}>{conflictDialog.pendingRestaurantName}</span>?
            </p>
            <div style={{ display: 'flex', gap: '12px' }}>
              <button 
                onClick={() => resolveConflict(false)}
                style={{
                  flex: 1, padding: '12px', borderRadius: '10px',
                  border: '1.5px solid #D1D5DB', backgroundColor: '#FFFFFF',
                  color: '#374151', fontWeight: 600, fontSize: '0.9rem',
                  cursor: 'pointer', fontFamily: 'inherit',
                  transition: 'all 0.2s ease',
                }}
              >
                Cancel
              </button>
              <button 
                onClick={() => resolveConflict(true)}
                style={{
                  flex: 1, padding: '12px', borderRadius: '10px',
                  border: 'none', backgroundColor: '#E8640C',
                  color: '#FFFFFF', fontWeight: 700, fontSize: '0.9rem',
                  cursor: 'pointer', fontFamily: 'inherit',
                  boxShadow: '0 4px 12px rgba(232, 100, 12, 0.3)',
                  transition: 'all 0.2s ease',
                }}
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
