import { defineStore } from 'pinia'
import type { ProductPrice, ProductVariantAttributes } from '@/features/catalog/types/Product'
import type { ProductBundle } from '@/features/catalog/types/ProductBundle'

const STORAGE_KEY = 'local-selection'

export interface SelectionItem {
  product_code: string
  product_template_code?: string
  product_name?: string
  item_name: string
  image: string
  attributes: ProductVariantAttributes
  bundleComponents?: Pick<ProductBundle['components'][number], 'item_code' | 'item_name' | 'qty'>[]
  attributeAbbreviations?: ProductVariantAttributes
  price: ProductPrice
  qty: number
  maxQty?: number
}

const loadItems = (): SelectionItem[] => {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]')
  } catch {
    return []
  }
}

export const useSelectionStore = defineStore('selection', {
  state: () => ({
    items: loadItems(),
  }),

  getters: {
    count: (state) => state.items.reduce((total, item) => total + item.qty, 0),
    total: (state) =>
      state.items.reduce((total, item) => total + item.price.price_list_rate * item.qty, 0),
  },

  actions: {
    reloadFromStorage() {
      this.items = loadItems()
    },

    persist() {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.items))
    },

    addItem(item: Omit<SelectionItem, 'qty'>, maxQty = Infinity) {
      if (maxQty < 1) {
        return
      }

      const availableQty = Number.isFinite(maxQty) ? Math.floor(maxQty) : undefined
      const existingItem = this.items.find(
        (selectionItem) => selectionItem.product_code === item.product_code,
      )

      if (existingItem) {
        existingItem.maxQty = availableQty
        if (item.attributeAbbreviations) {
          existingItem.attributeAbbreviations = item.attributeAbbreviations
        }
        if (existingItem.qty + 1 > maxQty) {
          this.persist()
          return
        }

        existingItem.qty += 1
      } else {
        this.items.push({ ...item, qty: 1, maxQty: availableQty })
      }

      this.persist()
    },

    setQuantity(productCode: string, qty: number) {
      const item = this.items.find((entry) => entry.product_code === productCode)
      if (!item || !Number.isSafeInteger(qty) || qty < 0) return
      if (qty === 0) {
        this.removeItem(productCode)
        return
      }
      if (qty > item.qty && (item.maxQty === undefined || qty > item.maxQty)) return

      item.qty = qty
      this.persist()
    },

    removeItem(productCode: string) {
      this.items = this.items.filter((item) => item.product_code !== productCode)
      this.persist()
    },

    clear() {
      this.items = []
      this.persist()
    },
  },
})
