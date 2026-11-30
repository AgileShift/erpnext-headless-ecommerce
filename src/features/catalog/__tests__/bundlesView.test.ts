import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, expect, it, vi } from 'vitest'
import { createPinia } from 'pinia'
import { createMemoryHistory, createRouter } from 'vue-router'
import BundleDetailView from '@/features/catalog/pages/BundleDetailView.vue'
import CatalogView from '@/features/catalog/pages/CatalogView.vue'
import { nextTick } from 'vue'
import { useBundleStore } from '@/features/catalog/stores/bundleStore'
import CartView from '@/features/cart/pages/CartView.vue'
import { useSelectionStore } from '@/features/cart/stores/selectionStore'

vi.hoisted(() => {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    value: () => ({
      matches: false,
      addEventListener() {},
      removeEventListener() {},
      addListener() {},
      removeListener() {},
    }),
  })
})

afterEach(() => {
  localStorage.removeItem('local-selection')
  vi.restoreAllMocks()
})

it('retries the bundle listing and requires every included category without another request', async () => {
  const dress = {
    item_code: 'DRESS-S',
    item_name: 'Vestido talla S',
    item_group: 'Vestidos',
    qty: 1,
  }
  const shoes = { item_code: 'SHOES', item_name: 'Zapatos', item_group: 'Zapatos', qty: 1 }
  const bundle = {
    item_code: 'COMBO',
    item_name: 'Combo navideño',
    image: '/files/combo.jpg',
    actual_qty: 2,
    price: { price_list_rate: 26.6, formatted_mrp: '$53.20', formatted_discount_percent: '50%' },
    components: [dress, shoes],
  }
  const fetch = vi
    .spyOn(globalThis, 'fetch')
    .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
    .mockResolvedValueOnce({
      ok: true,
      json: async () => ({
        data: [
          bundle,
          { ...bundle, item_code: 'COMBO-2', item_name: 'Solo vestidos', components: [dress] },
          {
            ...bundle,
            item_code: 'SET-S',
            variant_of: 'SET',
            template_item_name: 'Set playero',
            components: [shoes],
          },
          {
            ...bundle,
            item_code: 'SET-M',
            variant_of: 'SET',
            template_item_name: 'Set playero',
            components: [shoes],
          },
        ],
      }),
    } as Response)

  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/combos', component: CatalogView },
      { path: '/combos/:itemCode', name: 'BundleDetail', component: { template: '<div />' } },
    ],
  })
  await router.push('/combos')
  const pinia = createPinia()
  const wrapper = mount(CatalogView, {
    props: { bundles: true },
    global: { plugins: [router, pinia] },
  })
  await flushPromises()
  expect(wrapper.get('[role="alert"]').text()).toContain('No pudimos cargar los combos')

  await wrapper.get('[role="alert"] button').trigger('click')
  await flushPromises()
  expect(fetch).toHaveBeenCalledTimes(2)
  expect(fetch).toHaveBeenLastCalledWith(
    'http://clothing.localhost:8000/api/v2/method/grupo_real_tools.ecommerce.api.product_bundle.get_product_bundles',
  )
  expect(wrapper.findAll('article')).toHaveLength(3)
  expect(
    wrapper.findAll('article').filter((entry) => entry.text().includes('Set playero')),
  ).toHaveLength(1)
  const groupedCard = wrapper
    .findAll('article')
    .find((entry) => entry.text().includes('Set playero'))!
  expect(groupedCard.get('h2 a').attributes('href')).toBe('/combos/SET-M')
  expect(groupedCard.text()).toContain('SALE')
  const sibling = useBundleStore(pinia).list!.find((bundle) => bundle.item_code === 'SET-S')!
  sibling.price = { ...sibling.price, formatted_discount_percent: null }
  await nextTick()
  expect(groupedCard.text()).not.toContain('SALE')
  expect(wrapper.get('aside summary').text()).toContain('Incluye')
  await wrapper.get('aside input[value="Vestidos"]').setValue()
  expect(wrapper.findAll('article')).toHaveLength(2)
  await wrapper.get('aside input[value="Zapatos"]').setValue()
  expect(wrapper.findAll('article')).toHaveLength(1)
  const card = wrapper.get('article')
  expect(card.get('h2').text()).toBe('Combo navideño')
  expect(card.get('s').text()).toBe('$53.20')
  expect(card.text()).toContain('50% OFF')
  expect(card.text()).toContain('SALE')
  expect(card.get('a').attributes('href')).toBe('/combos/COMBO')
  expect(card.get('img').attributes('src')).toBe('http://clothing.localhost:8000/files/combo.jpg')
  expect(card.text()).toContain('1 × Vestido talla S')
  expect(card.text()).toContain('$26.6')
  expect(card.text()).not.toContain('2 combos disponibles')
  const inquiry = new URL(card.get('a[href^="https://wa.me/"]').attributes('href')!)
  expect(inquiry.searchParams.get('text')).toContain('Incluye:\n1 × Vestido talla S\n1 × Zapatos')
  expect(fetch).toHaveBeenCalledTimes(2)
  await card.get('button').trigger('click')
  const selection = useSelectionStore(pinia)
  expect(selection.items).toHaveLength(1)
  expect(selection.items[0]).toMatchObject({ product_code: 'COMBO', qty: 1, maxQty: 2 })
  expect(selection.items[0]).not.toHaveProperty('product_template_code')
  wrapper.unmount()

  const cart = mount(CartView, { global: { plugins: [router, pinia] } })
  await cart.get('button[aria-label="Aumentar cantidad"]').trigger('click')
  expect(cart.findAll('article')).toHaveLength(1)
  expect(cart.text()).toContain('2 × Vestido talla S')
  expect(cart.text()).toContain('2 × Zapatos')
  expect(cart.get('button[aria-label="Aumentar cantidad"]').attributes('disabled')).toBeDefined()
  const href = new URL(cart.get('a[href^="https://wa.me/"]').attributes('href')!)
  const message = href.searchParams.get('text')
  expect(message).toContain(
    '• Combo navideño\nCantidad: 2\nIncluye:\n2 × Vestido talla S\n2 × Zapatos',
  )
  expect(message).toMatch(/Subtotal: .*\$53\.20$/)
  cart.unmount()
})

it('switches bundle variants and adds the selected SKU to the cart', async () => {
  const variants = [
    {
      item_code: 'SET-S',
      item_name: 'Set playero S',
      attributes: { Talla: { value: 'Small', abbr: 'S' } },
    },
    {
      item_code: 'SET-M',
      item_name: 'Set playero M',
      attributes: { Talla: { value: 'Medium', abbr: 'M' } },
    },
  ]
  const detail = (variant: (typeof variants)[number], rate: number) => ({
    ...variant,
    variant_of: 'SET',
    template_item_name: 'Set playero',
    actual_qty: 1,
    price: { price_list_rate: rate },
    image: '/files/set.jpg',
    components: [
      {
        item_code: 'TOPMM-FUCSIA-L',
        variant_of: 'TOPMM',
        has_product_page: true,
        item_name: 'Top',
        item_group: 'Tops',
        qty: 1,
        image: '/files/top.jpg',
      },
    ],
  })
  const family = [detail(variants[0]!, 20), detail(variants[1]!, 30)]
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      data: {
        variant_of: 'SET',
        template_item_name: 'Set playero',
        selected_item_code: family[0]!.item_code,
        variants: family,
      },
    }),
  } as Response)
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'Home', component: { template: '<div />' } },
      { path: '/producto/:id', name: 'Product', component: { template: '<div />' } },
      { path: '/combos', name: 'Bundles', component: { template: '<div />' } },
      { path: '/combos/:itemCode', name: 'BundleDetail', component: BundleDetailView, props: true },
    ],
  })
  await router.push('/combos/SET-S')
  const pinia = createPinia()
  const wrapper = mount({ template: '<router-view />' }, { global: { plugins: [router, pinia] } })
  await flushPromises()
  expect(wrapper.get('a[href="/producto/TOPMM?variant=TOPMM-FUCSIA-L"]').text()).toContain('Top')
  expect(wrapper.get('fieldset').text()).toContain('Talla')
  const breadcrumb = wrapper.get('nav[aria-label="Ruta de navegación"]')
  expect(breadcrumb.get('a[href="/combos"]').text()).toBe('Combos')
  expect(breadcrumb.get('[aria-current="page"]').text()).toBe('Set playero')
  await wrapper.get('button[aria-label="Ampliar imagen de Set playero"]').trigger('click')
  const dialog = wrapper.get('[role="dialog"]')
  expect(dialog.get('img').attributes('src')).toContain('/files/set.jpg')
  await dialog.trigger('keydown.right')
  expect(dialog.get('img').attributes('src')).toContain('/files/top.jpg')
  await dialog.get('button[aria-label="Cerrar imagen ampliada"]').trigger('click')
  await wrapper.get('input[value="Medium"]').setValue(true)
  await flushPromises()
  expect(router.currentRoute.value.params.itemCode).toBe('SET-M')
  expect(wrapper.text()).toContain('$30')
  expect(wrapper.text()).not.toContain('Cargando combo')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  await wrapper
    .findAll('button')
    .find((button) => button.text() === 'Agregar al carrito')!
    .trigger('click')
  expect(useSelectionStore(pinia).items[0]).toMatchObject({
    product_code: 'SET-M',
    product_template_code: 'SET',
    price: { price_list_rate: 30 },
  })
  wrapper.unmount()
})

it('clears an incompatible size when changing the color without fetching again', async () => {
  const family = [
    { item_code: 'SET-AMARILLO-M', color: 'Amarillo', size: 'M', rate: 41 },
    { item_code: 'SET-BLANCO-S', color: 'Blanco', size: 'S', rate: 40 },
    { item_code: 'SET-BLANCO-L', color: 'Blanco', size: 'L', rate: 44 },
  ].map(({ item_code, color, size, rate }) => ({
    item_code,
    item_name: `Set ${color} ${size}`,
    variant_of: 'SET',
    template_item_name: 'Set playero',
    attributes: { Talla: { value: size }, Color: { value: color } },
    actual_qty: 1,
    price: { price_list_rate: rate },
    components: [
      {
        item_code: `TOP-${color}-${size}`,
        item_name: `Top ${color} ${size}`,
        item_group: 'Tops',
        qty: 1,
      },
    ],
  }))
  const fetchMock = vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce({
    ok: true,
    json: async () => ({
      data: {
        variant_of: 'SET',
        template_item_name: 'Set playero',
        selected_item_code: family[0]!.item_code,
        variants: family,
      },
    }),
  } as Response)
  const page = { template: '<div />' }
  const router = createRouter({
    history: createMemoryHistory(),
    routes: [
      { path: '/', name: 'Home', component: page },
      { path: '/combos', name: 'Bundles', component: page },
      { path: '/combos/:itemCode', name: 'BundleDetail', component: BundleDetailView, props: true },
    ],
  })
  await router.push('/combos/SET-AMARILLO-M')
  const pinia = createPinia()
  const wrapper = mount({ template: '<router-view />' }, { global: { plugins: [router, pinia] } })
  await flushPromises()
  expect(wrapper.findAll('legend').map((legend) => legend.text())).toEqual(['Color', 'Talla'])
  expect((wrapper.get('input[value="M"]').element as HTMLInputElement).checked).toBe(true)

  await wrapper.get('input[value="Blanco"]').setValue(true)
  expect((wrapper.get('input[value="M"]').element as HTMLInputElement).checked).toBe(false)
  expect((wrapper.get('input[value="M"]').element as HTMLInputElement).disabled).toBe(true)
  expect(wrapper.text()).toContain('Seleccioná las opciones para ver el precio')
  expect(wrapper.find('a[href^="https://wa.me/"]').exists()).toBe(false)
  expect(wrapper.text()).not.toContain('Top Amarillo M')
  expect(router.currentRoute.value.params.itemCode).toBe('SET-AMARILLO-M')

  await wrapper.get('input[value="L"]').setValue(true)
  await flushPromises()
  expect(router.currentRoute.value.params.itemCode).toBe('SET-BLANCO-L')
  expect(wrapper.text()).toContain('$44')
  expect(wrapper.text()).toContain('Top Blanco L')
  expect(fetchMock).toHaveBeenCalledTimes(1)
  wrapper.unmount()
})
