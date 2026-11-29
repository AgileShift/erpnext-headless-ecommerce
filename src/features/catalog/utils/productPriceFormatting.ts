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
export const formatCatalogAmounts = (rate: number) => {
  const localAmount = rate * siteConfig.catalog.exchangeRate
  return { localAmount, local: nio.format(localAmount), usd: usd.format(rate) }
}

export const formatCatalogPrice = (rate?: number) => {
  if (typeof rate !== 'number') return null
  const { local, usd } = formatCatalogAmounts(rate)
  return `${local} | ${usd}`
}
