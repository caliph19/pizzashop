export function getProductBasePrice(product, size = 'medium') {
  return product.category === 'pizza'
    ? Number(product.sizes?.[size] || 0)
    : Number(product.price || 0)
}

export function getLowestProductBasePrice(product) {
  return product.category === 'pizza'
    ? Math.min(...Object.values(product.sizes || {}).map(Number))
    : Number(product.price || 0)
}

export function getDiscountedPrice(price, discountPercent = 0) {
  const discount = Math.min(100, Math.max(0, Number(discountPercent) || 0))
  return Math.round(Number(price || 0) * (1 - discount / 100))
}
