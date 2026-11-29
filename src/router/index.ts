import { previewRoutes } from './previewRoutes'
import {
  createRouter,
  createWebHistory,
  type RouteLocationNormalizedLoaded,
  type RouteRecordRaw,
} from 'vue-router'

import siteConfig from '@/config'
import CatalogView from '@/features/catalog/pages/CatalogView.vue'
import ContactView from '@/features/content/pages/ContactView.vue'
import LegalDocumentView from '@/features/content/pages/LegalDocumentView.vue'
import ProductView from '@/features/catalog/pages/ProductView.vue'
import SelectionView from '@/features/cart/pages/CartView.vue'
import { getEnabledLegalDocumentRoutes } from '@/router/legalRoutes'

const getQueryValues = (value: RouteLocationNormalizedLoaded['query'][string]) => {
  if (Array.isArray(value)) {
    return value.filter((entry): entry is string => typeof entry === 'string' && entry.length > 0)
  }

  return typeof value === 'string' && value.length > 0 ? [value] : []
}

const getFilterProps = (route: RouteLocationNormalizedLoaded) => ({
  category:
    typeof route.params.category === 'string'
      ? [route.params.category]
      : getQueryValues(route.query.category),
  sale: route.path === '/sale' || route.query.sale === '1',
  size: getQueryValues(route.query.size),
  color: getQueryValues(route.query.color),
})

const catalogRoutes: RouteRecordRaw[] = [
  { path: '/', name: 'Home' },
  { path: '/sale', name: 'Sale' },
  { path: '/categoria/:category', alias: '/category/:category', name: 'Category' },
].map((route) => ({
  ...route,
  component: CatalogView,
  props: getFilterProps,
  meta: { isCatalog: true },
}))

const productRoutes: RouteRecordRaw[] = [
  { path: '/producto/:id(.*)', alias: '/product/:id(.*)', name: 'Product' },
  { path: '/sale/producto/:id(.*)', alias: '/sale/product/:id(.*)', name: 'SaleProduct' },
  {
    path: '/categoria/:category/producto/:id(.*)',
    alias: '/category/:category/product/:id(.*)',
    name: 'CategoryProduct',
  },
].map((route) => ({
  ...route,
  component: ProductView,
  meta: { productDetail: true },
}))

const bundleRoutes: RouteRecordRaw[] = [
  {
    path: '/combos',
    name: 'Bundles',
    component: CatalogView,
    props: { bundles: true },
  },
  {
    path: '/combos/:itemCode',
    name: 'BundleDetail',
    component: () => import('@/features/catalog/pages/BundleDetailView.vue'),
    props: true,
  },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior(_to, _from, savedPosition) {
    return savedPosition || { top: 0 }
  },
  routes: [
    ...catalogRoutes,
    ...(siteConfig.catalog.bundlesEnabled ? bundleRoutes : []),
    { path: '/contact', alias: '/contacto', name: 'Contact', component: ContactView },
    ...getEnabledLegalDocumentRoutes().map((documentRoute) => ({
      path: documentRoute.path,
      name: documentRoute.path,
      component: LegalDocumentView,
      props: { docKey: documentRoute.key },
      meta: { legalDocument: true },
    })),
    ...productRoutes,
    {
      path: '/cart',
      alias: '/selection',
      name: 'Selection',
      component: SelectionView,
    },
    ...previewRoutes,
    {
      path: '/:pathMatch(.*)*',
      name: 'NotFound',
      component: () => import('@/shared/pages/NotFoundView.vue'),
    },
  ],
})

export default router
