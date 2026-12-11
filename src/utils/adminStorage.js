import { menuItems as defaultMenuItems } from '../data/menu'

const menuStorageKey = 'food-mood-admin-menu'
const contentStorageKey = 'food-mood-admin-content'
const ordersStorageKey = 'food-mood-admin-orders'
const expensesStorageKey = 'food-mood-admin-expenses'

export const defaultHomepageContent = {
  heroLead: 'The original taste of',
  heroHighlight: 'great pizza.',
  promoHeadline: 'Fresh pizza. Great deals. Zero compromise.',
}

export function loadMenuItems() {
  const storedMenu = localStorage.getItem(menuStorageKey)
  if (!storedMenu) return defaultMenuItems

  const parsedMenu = JSON.parse(storedMenu)
  if (
    !Array.isArray(parsedMenu) ||
    !parsedMenu.every((item) =>
      item &&
      typeof item.id === 'string' &&
      typeof item.name === 'string' &&
      typeof item.category === 'string' &&
      typeof item.description === 'string' &&
      typeof item.image === 'string',
    )
  ) {
    throw new Error('Saved menu data is invalid. Clear the saved menu and try again.')
  }

  return parsedMenu
}

export function saveMenuItems(items) {
  localStorage.setItem(menuStorageKey, JSON.stringify(items))
}

export function loadHomepageContent() {
  const storedContent = localStorage.getItem(contentStorageKey)
  if (!storedContent) return defaultHomepageContent

  const parsedContent = JSON.parse(storedContent)
  if (
    !parsedContent ||
    typeof parsedContent.heroLead !== 'string' ||
    typeof parsedContent.heroHighlight !== 'string' ||
    typeof parsedContent.promoHeadline !== 'string'
  ) {
    throw new Error('Saved homepage content is invalid. Clear the saved content and try again.')
  }

  return { ...defaultHomepageContent, ...parsedContent }
}

export function saveHomepageContent(content) {
  localStorage.setItem(contentStorageKey, JSON.stringify(content))
}

export function loadOrders() {
  const storedOrders = localStorage.getItem(ordersStorageKey)
  if (!storedOrders) return []

  const parsedOrders = JSON.parse(storedOrders)
  if (
    !Array.isArray(parsedOrders) ||
    !parsedOrders.every((order) => {
      const hasDeal = order?.deal === null ||
        order?.deal === undefined ||
        typeof order.deal.name === 'string'
      const hasItems = typeof order?.deal?.name === 'string' ||
        (Array.isArray(order?.extras) && order.extras.length > 0)

      return order &&
        typeof order.id === 'string' &&
        typeof order.table === 'string' &&
        typeof order.createdAt === 'string' &&
        (order.status === 'active' || order.status === 'completed') &&
        typeof order.total === 'number' &&
        hasDeal &&
        hasItems &&
        Array.isArray(order.extras)
    })
  ) {
    throw new Error('Saved order data is invalid. Clear the saved orders and try again.')
  }

  return parsedOrders
}

export function saveOrders(orders) {
  localStorage.setItem(ordersStorageKey, JSON.stringify(orders))
}

export function loadExpenses() {
  const storedExpenses = localStorage.getItem(expensesStorageKey)
  if (!storedExpenses) return []

  const parsedExpenses = JSON.parse(storedExpenses)
  if (
    !Array.isArray(parsedExpenses) ||
    !parsedExpenses.every((expense) =>
      expense &&
      typeof expense.id === 'string' &&
      typeof expense.title === 'string' &&
      typeof expense.category === 'string' &&
      typeof expense.details === 'string' &&
      typeof expense.date === 'string' &&
      typeof expense.createdAt === 'string' &&
      typeof expense.amount === 'number' &&
      Number.isFinite(expense.amount) &&
      expense.amount > 0,
    )
  ) {
    throw new Error('Saved expense data is invalid. Clear the saved expenses and try again.')
  }

  return parsedExpenses
}

export function saveExpenses(expenses) {
  localStorage.setItem(expensesStorageKey, JSON.stringify(expenses))
}
