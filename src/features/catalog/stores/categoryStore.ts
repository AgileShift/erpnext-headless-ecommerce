import { defineStore } from 'pinia'
import type { Category } from '@/features/catalog/types/Category'
import { callFrappeMethod } from '@/shared/api/frappe'

export const ROOT_CATEGORY_NAME = 'All Item Groups'

const createRootCategory = (children: Category[] = []): Category => ({
  name: ROOT_CATEGORY_NAME,
  parent_item_group: null,
  is_group: true,
  children,
})

const findCategoryPath = (children: Category[], name: string): string[] => {
  for (const category of children) {
    if (category.name === name) return [category.name]

    const path = findCategoryPath(category.children, name)
    if (path.length) return [category.name, ...path]
  }

  return []
}

export const useCategoryStore = defineStore('category', {
  state: () => ({
    categoryTree: createRootCategory(),
    loading: false,
    loaded: false,
    error: null as string | null,
  }),
  getters: {
    categoryPath: (state) => (name: string) => findCategoryPath(state.categoryTree.children, name),
  },
  actions: {
    async loadCategories() {
      if (this.loading || this.loaded) {
        return
      }

      this.loading = true
      this.error = null

      try {
        const categories = await callFrappeMethod<unknown>(
          'grupo_real_tools.ecommerce.api.item_group.get_item_groups',
        )

        if (!Array.isArray(categories)) {
          this.error = 'No se pudieron cargar las categorías'
          console.warn(this.error, categories)
          return
        }

        this.categoryTree = createRootCategory(categories as Category[])
        this.loaded = true
      } catch (error) {
        this.error = error instanceof Error ? error.message : 'No se pudieron cargar las categorías'
        console.error(this.error)
      } finally {
        this.loading = false
      }
    },
  },
})
