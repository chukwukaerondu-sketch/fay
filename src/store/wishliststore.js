
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

const useWishlistStore = create(
  persist(
    (set, get) => ({
      items: [],

      // Add a product to wishlist
      addToWishlist: (product) => {
        const items = get().items

        const exists = items.some(
          (item) => item.id === product.id
        )

        if (!exists) {
          set({
            items: [...items, product],
          })
        }
      },

      // Remove a product from wishlist
      removeFromWishlist: (productId) => {
        set({
          items: get().items.filter(
            (item) => item.id !== productId
          ),
        })
      },

      // Toggle wishlist status
      toggleWishlist: (product) => {
        const exists = get().items.some(
          (item) => item.id === product.id
        )

        if (exists) {
          get().removeFromWishlist(product.id)
        } else {
          get().addToWishlist(product)
        }
      },

      // Check if product is wishlisted
      isWishlisted: (productId) => {
        return get().items.some(
          (item) => item.id === productId
        )
      },

      // Get wishlist count
      getWishlistCount: () => get().items.length,

      // Clear wishlist
      clearWishlist: () => set({ items: [] }),
    }),

    {
      name: 'fays-parfique-wishlist',
      partialize: (state) => ({
        items: state.items,
      }),
    }
  )
)

export default useWishlistStore
