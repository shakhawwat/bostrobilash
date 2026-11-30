import React, { createContext, useContext, useState, useEffect } from 'react';
import { trackAddToWishlist } from '../services/trackingService';

const CART_KEY = 'bb_cart_v1';
const WISHLIST_KEY = 'bb_wishlist_v1';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cartItems, setCartItems] = useState(() => {
    try {
      const stored = localStorage.getItem(CART_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  const [wishlistItems, setWishlistItems] = useState(() => {
    try {
      const stored = localStorage.getItem(WISHLIST_KEY);
      return stored ? JSON.parse(stored) : [];
    } catch {
      return [];
    }
  });

  // Sync state across tabs and local events
  useEffect(() => {
    const handleStorageChange = (e) => {
      if (e.key === CART_KEY) {
        try {
          setCartItems(e.newValue ? JSON.parse(e.newValue) : []);
        } catch {}
      } else if (e.key === WISHLIST_KEY) {
        try {
          setWishlistItems(e.newValue ? JSON.parse(e.newValue) : []);
        } catch {}
      }
    };

    const handleCustomCartUpdate = () => {
      try {
        const stored = localStorage.getItem(CART_KEY);
        setCartItems(stored ? JSON.parse(stored) : []);
      } catch {}
    };

    const handleCustomWishlistUpdate = () => {
      try {
        const stored = localStorage.getItem(WISHLIST_KEY);
        setWishlistItems(stored ? JSON.parse(stored) : []);
      } catch {}
    };

    window.addEventListener('storage', handleStorageChange);
    window.addEventListener('bb_cart_updated', handleCustomCartUpdate);
    window.addEventListener('bb_wishlist_updated', handleCustomWishlistUpdate);

    return () => {
      window.removeEventListener('storage', handleStorageChange);
      window.removeEventListener('bb_cart_updated', handleCustomCartUpdate);
      window.removeEventListener('bb_wishlist_updated', handleCustomWishlistUpdate);
    };
  }, []);

  const saveCart = (items) => {
    setCartItems(items);
    localStorage.setItem(CART_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('bb_cart_updated'));
  };

  const saveWishlist = (items) => {
    setWishlistItems(items);
    localStorage.setItem(WISHLIST_KEY, JSON.stringify(items));
    window.dispatchEvent(new Event('bb_wishlist_updated'));
  };

  const addToCart = (product, variant, quantity = 1) => {
    const productId = product?._id || product?.id;
    const variantId = variant?._id || variant?.id || productId;
    const qty = Math.max(1, parseInt(quantity, 10) || 1);

    const existingIndex = cartItems.findIndex(
      (item) => item.productId === productId && item.variantId === variantId
    );

    let updated;
    if (existingIndex > -1) {
      updated = [...cartItems];
      const maxStock = variant?.stock || 999;
      updated[existingIndex].quantity = Math.min(
        updated[existingIndex].quantity + qty,
        maxStock
      );
    } else {
      const unitPrice = variant?.priceOverride || product?.salePrice || product?.regularPrice;
      const imageUrl = (product?.images && product?.images[0]?.url) || (product?.images && product?.images[0]) || product?.image || '';
      updated = [
        ...cartItems,
        {
          productId,
          variantId,
          title: product?.name || product?.title,
          slug: product?.slug,
          sku: variant?.sku || product?.sku,
          size: variant?.size || '',
          color: variant?.color || '',
          unitPrice,
          quantity: qty,
          image: imageUrl,
          availableStock: variant?.stock || 10
        }
      ];
    }

    saveCart(updated);
    return true;
  };

  const updateCartQuantity = (productId, variantId, newQty) => {
    const qty = parseInt(newQty, 10);
    if (qty <= 0) {
      removeFromCart(productId, variantId);
      return;
    }

    const updated = cartItems.map((item) => {
      if (item.productId === productId && item.variantId === variantId) {
        return { ...item, quantity: Math.min(qty, item.availableStock || 999) };
      }
      return item;
    });

    saveCart(updated);
  };

  const removeFromCart = (productId, variantId) => {
    const updated = cartItems.filter(
      (item) => !(item.productId === productId && item.variantId === variantId)
    );
    saveCart(updated);
  };

  const clearCart = () => {
    saveCart([]);
  };

  const toggleWishlist = (product) => {
    const productId = product?._id || product?.id;
    const exists = wishlistItems.some((item) => (item._id || item.id) === productId);

    let updated;
    if (exists) {
      updated = wishlistItems.filter((item) => (item._id || item.id) !== productId);
    } else {
      trackAddToWishlist(product);
      updated = [
        ...wishlistItems,
        {
          _id: productId,
          name: product?.name || product?.title,
          slug: product?.slug,
          regularPrice: product?.regularPrice,
          salePrice: product?.salePrice,
          images: product?.images,
          image: product?.image,
          categoryName: product?.categoryName || product?.categoryId?.name
        }
      ];
    }
    saveWishlist(updated);
    return !exists;
  };

  const isInWishlist = (productId) => {
    return wishlistItems.some((item) => (item._id || item.id) === productId);
  };

  const cartCount = cartItems.reduce((acc, item) => acc + (item.quantity || 1), 0);
  const wishlistCount = wishlistItems.length;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        cartCount,
        wishlistItems,
        wishlistCount,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        toggleWishlist,
        isInWishlist,
        saveCart
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
