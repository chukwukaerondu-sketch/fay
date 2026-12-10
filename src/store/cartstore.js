import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const getVariantKey = (item) =>
  String(item.variantId || item.selectedSize || 'default')

const isSameCartItem = (item, productId, variantId) =>
  String(item.id) === String(productId) &&
  getVariantKey(item) === String(variantId || 'default')

const useCartStore = create(
  persist(
    (set, get) => ({
      items: [],

      // Add product to cart
      addToCart: (product, quantity = 1) => {
        const variantId =
          product.variantId || product.selectedSize || 'default'

        const existingItem = get().items.find((item) =>
          isSameCartItem(item, product.id, variantId)
        )

        if (existingItem) {
          set({
            items: get().items.map((item) =>
              isSameCartItem(item, product.id, variantId)
                ? { ...item, quantity: item.quantity + quantity }
                : item
            ),
          })
        } else {
          set({
            items: [
              ...get().items,
              {
                ...product,
                variantId,
                quantity,
              },
            ],
          })
        }
      },

      // Remove a specific product variant
      removeFromCart: (productId, variantId = 'default') => {
        set({
          items: get().items.filter(
            (item) => !isSameCartItem(item, productId, variantId)
          ),
        })
      },

      // Update quantity of a specific variant
      updateQuantity: (productId, quantity, variantId = 'default') => {
        if (quantity <= 0) {
          get().removeFromCart(productId, variantId)
          return
        }

        set({
          items: get().items.map((item) =>
            isSameCartItem(item, productId, variantId)
              ? { ...item, quantity }
              : item
          ),
        })
      },

      // Increase quantity
      increaseQuantity: (productId, variantId = 'default') => {
        const item = get().items.find((item) =>
          isSameCartItem(item, productId, variantId)
        )

        if (item) {
          get().updateQuantity(
            productId,
            item.quantity + 1,
            variantId
          )
        }
      },

      // Decrease quantity
      decreaseQuantity: (productId, variantId = 'default') => {
        const item = get().items.find((item) =>
          isSameCartItem(item, productId, variantId)
        )

        if (item && item.quantity > 1) {
          get().updateQuantity(
            productId,
            item.quantity - 1,
            variantId
          )
        }
      },

      // Clear entire cart
      clearCart: () => set({ items: [] }),

      // Total number of units
      getCartCount: () =>
        get().items.reduce(
          (total, item) => total + item.quantity,
          0
        ),

      // Cart subtotal
      getCartTotal: () =>
        get().items.reduce(
          (total, item) => total + item.price * item.quantity,
          0
        ),
    }),
    {
      name: 'fays-parfique-cart',
      partialize: (state) => ({
        items: state.items,
      }),
    }
  )
)

export default useCartStore
