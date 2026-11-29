import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { createMemoryHistory, createRouter } from 'vue-router'
import CatalogDetail from '../components/detail/CatalogDetail.vue'

vi.hoisted(() => {
  Object.defineProperty(window, 'matchMedia', {
    value: () => ({ matches: false, addEventListener() {}, removeEventListener() {} }),
  })
})

afterEach(() => {
  vi.unstubAllGlobals()
})

const mountDetail = async (path: string, itemCode: string) => {
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/producto/:id', name: 'Product', component: page },
      { path: '/sale/producto/:id', name: 'SaleProduct', component: page },
      { path: '/combos/:itemCode', name: 'BundleDetail', component: page },
    ],
  })
  await router.push(path)
  return mount(CatalogDetail, {
    props: { title: 'Vestido', itemCode, images: [], onSale: false },
    global: {
      plugins: [router],
      stubs: { CatalogGallery: true, ProductBreadcrumb: true, ContactButton: true },
    },
  })
}

it('shares the direct product link through the native share menu', async () => {
  const share = vi.fn().mockResolvedValue(undefined)
  const writeText = vi.fn()
  vi.stubGlobal('navigator', { share, canShare: () => true, clipboard: { writeText } })
  const wrapper = await mountDetail('/sale/producto/VESTIDO?Color=Rojo', 'VESTIDO-M')

  await wrapper.get('button[aria-label="Compartir"]').trigger('click')
  expect(share).toHaveBeenCalledWith({
    title: 'Vestido',
    url: new URL('/producto/VESTIDO', window.location.origin).href,
  })
  expect(writeText).not.toHaveBeenCalled()
  wrapper.unmount()
})

it('copies the exact combo link when native sharing is unavailable', async () => {
  const writeText = vi.fn().mockResolvedValue(undefined)
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const wrapper = await mountDetail('/combos/SET-M', 'SET-M')

  await wrapper.get('button[aria-label="Copiar enlace"]').trigger('click')
  await flushPromises()
  expect(writeText).toHaveBeenCalledWith(new URL('/combos/SET-M', window.location.origin).href)
  expect(wrapper.get('[role="status"]').text()).toBe('Enlace copiado.')
  wrapper.unmount()
})

it('shows the link for manual copying when clipboard access fails', async () => {
  const writeText = vi.fn().mockRejectedValue(new DOMException('Denied', 'NotAllowedError'))
  vi.stubGlobal('navigator', { clipboard: { writeText } })
  const wrapper = await mountDetail('/producto/VESTIDO', 'VESTIDO')

  await wrapper.get('button[aria-label="Copiar enlace"]').trigger('click')
  await flushPromises()
  expect(wrapper.get('input[readonly]').element).toHaveProperty(
    'value',
    new URL('/producto/VESTIDO', window.location.origin).href,
  )
  wrapper.unmount()
})
