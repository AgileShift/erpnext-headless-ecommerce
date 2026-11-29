import siteConfig from '@/config'

const usd = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 2,
  minimumFractionDigits: 0,
})

const nio = new Intl.NumberFormat('es-NI', {
  style: 'currency',
  currency: 'NIO',
  maximumFractionDigits: 0,
})

export const formatUsd = (amount: number) => usd.format(amount)
export const formatNio = (amount: number) => nio.format(amount)

export const formatCatalogPrice = (rate?: number) =>
  typeof rate === 'number'
    ? `${formatNio(rate * siteConfig.catalog.exchangeRate)} | ${formatUsd(rate)}`
    : null
