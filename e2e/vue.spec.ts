import { test, expect } from '@playwright/test'

test('opens the storefront home page', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('link', { name: /Ir al inicio de/ })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Carrito', exact: true }).first()).toBeVisible()
})
