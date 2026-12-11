import './AdminPage.css'
import { lazy, Suspense, useState } from 'react'
import {
  Calendar,
  Check,
  Download,
  LayoutDashboard,
  PanelsTopLeft,
  Pencil,
  Plus,
  Receipt,
  Save,
  Search,
  ShoppingBag,
  Trash2,
  Utensils,
  X,
} from 'lucide-react'
import { deals, menuItems as defaultMenuItems } from '../../data/menu'
import { getDiscountedPrice, getProductBasePrice } from '../../utils/pricing'
import {
  loadExpenses,
  loadHomepageContent,
  loadMenuItems,
  loadOrders,
  saveExpenses,
  saveHomepageContent,
  saveMenuItems,
  saveOrders,
} from '../../utils/adminStorage'
import { downloadExpensesPdf, downloadOrdersPdf } from '../../utils/reportPdf'

const OrderChart = lazy(() => import('./OrderChart'))

const categoryLabels = {
  pizza: 'Pizza',
  burgers: 'Burgers',
  'individual-chicken': 'Individual Chicken',
  'start-me-up': 'Start Me Up',
  fries: 'Fries',
  'tea-drinks': 'Tea / Drinks',
  'chicken-kadahi': 'Chicken Kadahi',
  'pratha-roll': 'Pratha Roll',
  roti: 'Roti',
}

const productCategories = [...new Set(defaultMenuItems.map((item) => item.category))]
const pizzaSizes = ['small', 'medium', 'large', 'xl']
const expenseCategories = [
  'Ingredients',
  'Utilities',
  'Staff & Wages',
  'Rent & Maintenance',
  'Packaging & Delivery',
  'Equipment',
  'Marketing',
  'Other',
]

const formatCurrency = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`

const getLocalYmd = (date = new Date()) => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const getOrderDateYmd = (order) => {
  const date = new Date(order.createdAt)
  return Number.isNaN(date.getTime()) ? '' : getLocalYmd(date)
}

const getPresetDateRange = (preset) => {
  const now = new Date()
  const today = getLocalYmd(now)

  if (preset === 'today') {
    return { preset: 'today', from: today, to: today }
  }
  if (preset === 'week') {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    const sunday = new Date(monday)
    sunday.setDate(monday.getDate() + 6)
    return { preset: 'week', from: getLocalYmd(monday), to: getLocalYmd(sunday) }
  }
  if (preset === 'month') {
    const first = new Date(now.getFullYear(), now.getMonth(), 1)
    const last = new Date(now.getFullYear(), now.getMonth() + 1, 0)
    return { preset: 'month', from: getLocalYmd(first), to: getLocalYmd(last) }
  }
  return { preset: 'all', from: '', to: '' }
}

const matchesDateFilter = (ymd, filter) => {
  if (!filter.from && !filter.to) return true
  if (!ymd) return false
  if (filter.from && ymd < filter.from) return false
  if (filter.to && ymd > filter.to) return false
  return true
}

function DateFilterBar({ filter, onChange, idPrefix }) {
  const presets = [
    { id: 'all', label: 'All' },
    { id: 'today', label: 'Today' },
    { id: 'week', label: 'This week' },
    { id: 'month', label: 'This month' },
  ]
  const hasCustomDates = Boolean(filter.from || filter.to)

  return (
    <div className="admin-page__date-filter" role="region" aria-label="Filter by date">
      <div className="admin-page__date-presets">
        <span className="admin-page__date-filter-title">
          <Calendar size={15} />
          Filter by date
        </span>
        <div className="admin-page__preset-buttons">
          {presets.map((preset) => (
            <button
              key={preset.id}
              type="button"
              className={
                filter.preset === preset.id
                  ? 'admin-page__preset-button admin-page__preset-button--active'
                  : 'admin-page__preset-button'
              }
              onClick={() => onChange(getPresetDateRange(preset.id))}
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>

      <div className="admin-page__date-inputs">
        <label htmlFor={`${idPrefix}-date-from`}>
          <span>From</span>
          <input
            id={`${idPrefix}-date-from`}
            type="date"
            value={filter.from}
            onChange={(event) => {
              const from = event.target.value
              onChange({
                preset: !from && !filter.to ? 'all' : 'custom',
                from,
                to: filter.to,
              })
            }}
          />
        </label>
        <label htmlFor={`${idPrefix}-date-to`}>
          <span>To</span>
          <input
            id={`${idPrefix}-date-to`}
            type="date"
            value={filter.to}
            onChange={(event) => {
              const to = event.target.value
              onChange({
                preset: !filter.from && !to ? 'all' : 'custom',
                from: filter.from,
                to,
              })
            }}
          />
        </label>
        {hasCustomDates && (
          <button
            type="button"
            className="admin-page__clear-filter-button"
            onClick={() => onChange(getPresetDateRange('all'))}
          >
            Clear
          </button>
        )}
      </div>
    </div>
  )
}

function AddExpenseModal({ onClose, onCreate }) {
  const [title, setTitle] = useState('')
  const [category, setCategory] = useState(expenseCategories[0])
  const [amount, setAmount] = useState('')
  const [date, setDate] = useState(() => getLocalYmd())
  const [details, setDetails] = useState('')
  const [modalError, setModalError] = useState('')

  const handleSubmit = (event) => {
    event.preventDefault()
    const trimmedTitle = title.trim()
    const numericAmount = Number(amount)

    if (!trimmedTitle) {
      setModalError('Enter an expense title.')
      return
    }
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setModalError('Enter an amount greater than zero.')
      return
    }
    if (!date) {
      setModalError('Select a date for this expense.')
      return
    }

    const todayYmd = getLocalYmd()
    const createdAt = date === todayYmd
      ? new Date().toISOString()
      : new Date(`${date}T12:00:00`).toISOString()

    onCreate({
      title: trimmedTitle,
      category,
      amount: numericAmount,
      date,
      details: details.trim(),
      createdAt,
    })
  }

  return (
    <div className="admin-page__modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="admin-page__order-modal" role="dialog" aria-modal="true" aria-labelledby="admin-expense-title">
        <div className="admin-page__modal-heading">
          <div>
            <span className="admin-page__eyebrow">New expense</span>
            <h2 id="admin-expense-title">Add an expense</h2>
          </div>
          <button type="button" className="admin-page__modal-close" onClick={onClose} aria-label="Close expense form">
            <X size={19} />
          </button>
        </div>

        {modalError && (
          <p className="admin-page__notice admin-page__notice--error" role="status">{modalError}</p>
        )}

        <form onSubmit={handleSubmit}>
          <div className="admin-page__form-grid">
            <label className="admin-page__field admin-page__field--full">
              <span>Expense title</span>
              <input
                type="text"
                value={title}
                onChange={(event) => {
                  setTitle(event.target.value)
                  setModalError('')
                }}
                placeholder="e.g. Mozzarella cheese & flour restock"
                required
              />
            </label>

            <label className="admin-page__field">
              <span>Category</span>
              <select value={category} onChange={(event) => setCategory(event.target.value)}>
                {expenseCategories.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
            </label>

            <label className="admin-page__field">
              <span>Amount (Rs.)</span>
              <input
                type="number"
                min="1"
                step="any"
                value={amount}
                onChange={(event) => {
                  setAmount(event.target.value)
                  setModalError('')
                }}
                placeholder="0"
                required
              />
            </label>

            <label className="admin-page__field admin-page__field--full">
              <span>Date</span>
              <input
                type="date"
                value={date}
                onChange={(event) => {
                  setDate(event.target.value)
                  setModalError('')
                }}
                required
              />
            </label>

            <label className="admin-page__field admin-page__field--full">
              <span>Details</span>
              <textarea
                rows={3}
                value={details}
                onChange={(event) => setDetails(event.target.value)}
                placeholder="Supplier name, bill or invoice number, quantity, or notes..."
              />
            </label>
          </div>

          <div className="admin-page__modal-actions admin-page__modal-actions--spaced">
            <button type="button" className="admin-page__cancel-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="admin-page__save-button">
              <Plus size={17} /> Add expense
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

function CreateOrderModal({ products, onClose, onCreate }) {
  const [table, setTable] = useState('')
  const [selectedDealId, setSelectedDealId] = useState('')
  const [dealSearch, setDealSearch] = useState('')
  const [showDealSuggestions, setShowDealSuggestions] = useState(false)
  const [menuSearch, setMenuSearch] = useState('')
  const [showMenuSuggestions, setShowMenuSuggestions] = useState(false)
  const [extras, setExtras] = useState([])
  const selectedDeal = deals.find((deal) => deal.id === selectedDealId)
  const dealQuery = dealSearch.trim().toLowerCase()
  const menuQuery = menuSearch.trim().toLowerCase()
  const visibleDeals = showDealSuggestions && dealQuery
    ? deals.filter((deal) =>
        `${deal.title} ${deal.items}`.toLowerCase().includes(dealQuery),
      ).slice(0, 6)
    : []
  const visibleProducts = showMenuSuggestions && menuQuery
    ? products.filter((product) =>
        product.name.toLowerCase().includes(menuQuery),
      ).slice(0, 6)
    : []

  const addExtra = (product) => {
    const size = product.category === 'pizza' ? 'medium' : ''
    const unitPrice = getDiscountedPrice(getProductBasePrice(product, size), product.discountPercent)
    setExtras((current) => {
      const existing = current.find((item) => item.id === product.id && item.size === size)
      if (existing) {
        return current.map((item) => item === existing ? { ...item, quantity: item.quantity + 1 } : item)
      }
      return [...current, { id: product.id, name: product.name, quantity: 1, size, unitPrice }]
    })
  }

  const updateExtraQuantity = (id, size, change) => {
    setExtras((current) => current
      .map((item) => item.id === id && item.size === size
        ? { ...item, quantity: item.quantity + change }
        : item)
      .filter((item) => item.quantity > 0))
  }

  const updateExtraSize = (productId, currentSize, nextSize) => {
    const product = products.find((item) => item.id === productId)
    if (!product) return
    const unitPrice = getDiscountedPrice(getProductBasePrice(product, nextSize), product.discountPercent)
    setExtras((current) => current.map((item) =>
      item.id === productId && item.size === currentSize
        ? { ...item, size: nextSize, unitPrice }
        : item,
    ))
  }

  const total = (selectedDeal?.price || 0) + extras.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0)

  const handleSubmit = (event) => {
    event.preventDefault()
    if (!table || (!selectedDeal && extras.length === 0)) return
    onCreate({
      table: `Table ${table}`,
      deal: selectedDeal
        ? { id: selectedDeal.id, name: selectedDeal.title, price: selectedDeal.price }
        : null,
      extras,
      total,
    })
  }

  return (
    <div className="admin-page__modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose()
    }}>
      <section className="admin-page__order-modal" role="dialog" aria-modal="true" aria-labelledby="admin-order-title">
        <div className="admin-page__modal-heading">
          <div>
            <span className="admin-page__eyebrow">New table order</span>
            <h2 id="admin-order-title">Create an order</h2>
          </div>
          <button type="button" className="admin-page__modal-close" onClick={onClose} aria-label="Close order form"><X size={19} /></button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="admin-page__form-grid">
            <label className="admin-page__field admin-page__field--full">
              <span>Table number</span>
              <select value={table} onChange={(event) => setTable(event.target.value)} required>
                <option value="">Select a table</option>
                {Array.from({ length: 7 }, (_, index) => (
                  <option key={index + 1} value={index + 1}>Table {index + 1}</option>
                ))}
              </select>
            </label>

            <div className="admin-page__field admin-page__field--full">
              <label htmlFor="admin-deal-search">Choose a deal (optional)</label>
              <div className="admin-page__product-search">
                <Search size={16} />
                <input
                  id="admin-deal-search"
                  type="search"
                  value={dealSearch}
                  onFocus={() => setShowDealSuggestions(true)}
                  onChange={(event) => {
                    setDealSearch(event.target.value)
                    setSelectedDealId('')
                    setShowDealSuggestions(true)
                  }}
                  placeholder="Type a deal name"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={showDealSuggestions && Boolean(dealQuery)}
                  aria-controls="admin-deal-suggestions"
                />
              </div>
              {showDealSuggestions && Boolean(dealQuery) && (
                <div className="admin-page__deal-options" id="admin-deal-suggestions" role="listbox" aria-label="Matching deals">
                  {visibleDeals.map((deal) => (
                    <button
                      key={deal.id}
                      type="button"
                      role="option"
                      aria-selected={selectedDealId === deal.id}
                      className={selectedDealId === deal.id ? 'admin-page__deal-option admin-page__deal-option--selected' : 'admin-page__deal-option'}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        setSelectedDealId(deal.id)
                        setDealSearch(`${deal.title} — ${deal.items}`)
                        setShowDealSuggestions(false)
                      }}
                    >
                      <span><strong>{deal.title}</strong><small>{deal.items}</small></span>
                      <b>{formatCurrency(deal.price)}</b>
                    </button>
                  ))}
                  {visibleDeals.length === 0 && <p className="admin-page__empty-list">No deals match that search.</p>}
                </div>
              )}
            </div>

            <div className="admin-page__field admin-page__field--full">
              <label htmlFor="admin-menu-search">Menu</label>
              <div className="admin-page__product-search">
                <Search size={16} />
                <input
                  id="admin-menu-search"
                  type="search"
                  value={menuSearch}
                  onFocus={() => setShowMenuSuggestions(true)}
                  onChange={(event) => {
                    setMenuSearch(event.target.value)
                    setShowMenuSuggestions(true)
                  }}
                  placeholder="Type a menu item name"
                  role="combobox"
                  aria-autocomplete="list"
                  aria-expanded={showMenuSuggestions && Boolean(menuQuery)}
                  aria-controls="admin-menu-suggestions"
                />
              </div>
              {showMenuSuggestions && Boolean(menuQuery) && (
                <div className="admin-page__extra-options" id="admin-menu-suggestions" role="listbox" aria-label="Matching menu items">
                  {visibleProducts.map((product) => (
                    <button
                      key={product.id}
                      type="button"
                      role="option"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => {
                        addExtra(product)
                        setMenuSearch('')
                        setShowMenuSuggestions(false)
                      }}
                    >
                      <span>{product.name}</span>
                      <small>+{formatCurrency(getDiscountedPrice(getProductBasePrice(product, product.category === 'pizza' ? 'medium' : ''), product.discountPercent))}</small>
                    </button>
                  ))}
                  {visibleProducts.length === 0 && <p className="admin-page__empty-list">No menu items match that search.</p>}
                </div>
              )}
            </div>

            {extras.length > 0 && (
              <div className="admin-page__field admin-page__field--full">
                <span>Menu items</span>
                <div className="admin-page__selected-extras">
                  {extras.map((item) => (
                    <div className="admin-page__selected-extra" key={`${item.id}-${item.size}`}>
                      <span>
                        <strong>{item.name}</strong>
                        {item.size && (
                          <select aria-label={`${item.name} size`} value={item.size} onChange={(event) => updateExtraSize(item.id, item.size, event.target.value)}>
                            {pizzaSizes.map((size) => <option key={size} value={size}>{size.toUpperCase()}</option>)}
                          </select>
                        )}
                      </span>
                      <div className="admin-page__quantity-control">
                        <button type="button" onClick={() => updateExtraQuantity(item.id, item.size, -1)} aria-label={`Remove one ${item.name}`}>−</button>
                        <b>{item.quantity}</b>
                        <button type="button" onClick={() => updateExtraQuantity(item.id, item.size, 1)} aria-label={`Add one ${item.name}`}>+</button>
                      </div>
                      <small>{formatCurrency(item.unitPrice * item.quantity)}</small>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="admin-page__order-total">
            <span>Order total</span>
            <strong>{formatCurrency(total)}</strong>
          </div>
          <div className="admin-page__modal-actions">
            <button type="button" className="admin-page__cancel-button" onClick={onClose}>Cancel</button>
            <button type="submit" className="admin-page__save-button" disabled={!table || (!selectedDeal && extras.length === 0)}>
              <Plus size={17} /> Create order
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}

const createProductForm = (product = null) => ({
  name: product?.name || '',
  category: product?.category || 'burgers',
  description: product?.description || '',
  image: product?.image || defaultMenuItems[0]?.image || '',
  price: product?.price ?? '',
  smallPrice: product?.sizes?.small ?? '',
  mediumPrice: product?.sizes?.medium ?? '',
  largePrice: product?.sizes?.large ?? '',
  xlPrice: product?.sizes?.xl ?? '',
  discountPercent: product?.discountPercent ?? 0,
})

const createProductId = (name, products) => {
  const slug = name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
  let id = slug || 'new-product'
  let suffix = 2

  while (products.some((product) => product.id === id)) {
    id = `${slug}-${suffix}`
    suffix += 1
  }

  return id
}

function AdminPage() {
  const [products, setProducts] = useState(() => loadMenuItems())
  const [orders, setOrders] = useState(() => loadOrders())
  const [expenses, setExpenses] = useState(() => loadExpenses())
  const [content, setContent] = useState(() => loadHomepageContent())
  const [activeSection, setActiveSection] = useState('overview')
  const [isSidebarExpanded, setIsSidebarExpanded] = useState(false)
  const [isOrderModalOpen, setIsOrderModalOpen] = useState(false)
  const [isExpenseModalOpen, setIsExpenseModalOpen] = useState(false)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [chartRange, setChartRange] = useState('week')
  const [orderDateFilter, setOrderDateFilter] = useState(() => getPresetDateRange('all'))
  const [expenseDateFilter, setExpenseDateFilter] = useState(() => getPresetDateRange('all'))
  const [selectedProductId, setSelectedProductId] = useState('')
  const [productForm, setProductForm] = useState(() => createProductForm())
  const [isAddingProduct, setIsAddingProduct] = useState(false)
  const [isReadingImage, setIsReadingImage] = useState(false)
  const [productModalError, setProductModalError] = useState('')
  const [productSearch, setProductSearch] = useState('')
  const [feedback, setFeedback] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  const selectedProduct = products.find((product) => product.id === selectedProductId)
  const activeOrders = orders.filter((order) => order.status === 'active')
  const completedOrders = orders.filter((order) => order.status === 'completed')
  const totalIncome = completedOrders.reduce((sum, order) => sum + order.total, 0)
  const totalExpenses = expenses.reduce((sum, expense) => sum + expense.amount, 0)
  const netBalance = totalIncome - totalExpenses

  const filteredActiveOrders = activeOrders.filter((order) =>
    matchesDateFilter(getOrderDateYmd(order), orderDateFilter),
  )
  const filteredCompletedOrders = completedOrders.filter((order) =>
    matchesDateFilter(getOrderDateYmd(order), orderDateFilter),
  )
  const filteredOrders = [...filteredActiveOrders, ...filteredCompletedOrders].sort((first, second) =>
    String(second.createdAt).localeCompare(String(first.createdAt)),
  )
  const sortedExpenses = [...expenses].sort((first, second) => {
    const dateCompare = second.date.localeCompare(first.date)
    if (dateCompare !== 0) return dateCompare
    return second.createdAt.localeCompare(first.createdAt)
  })
  const filteredExpenses = sortedExpenses.filter((expense) =>
    matchesDateFilter(expense.date, expenseDateFilter),
  )
  const filteredExpensesTotal = filteredExpenses.reduce((sum, expense) => sum + expense.amount, 0)

  const visibleProducts = products.filter((product) =>
    product.name.toLowerCase().includes(productSearch.trim().toLowerCase()),
  )

  const handleCreateOrder = (orderDetails) => {
    const newOrder = {
      ...orderDetails,
      id: `order-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      status: 'active',
      createdAt: new Date().toISOString(),
      completedAt: null,
    }
    const nextOrders = [newOrder, ...orders]
    try {
      saveOrders(nextOrders)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not save this order. Check available storage and try again.')
        setFeedback('')
        return
      }
      throw error
    }
    setOrders(nextOrders)
    setIsOrderModalOpen(false)
    setErrorMessage('')
    setFeedback(`${newOrder.table} order created.`)
  }

  const handleCompleteOrder = (orderId) => {
    const nextOrders = orders.map((order) =>
      order.id === orderId && order.status === 'active'
        ? { ...order, status: 'completed', completedAt: new Date().toISOString() }
        : order,
    )
    try {
      saveOrders(nextOrders)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not update this order. Check available storage and try again.')
        setFeedback('')
        return
      }
      throw error
    }
    setOrders(nextOrders)
    setErrorMessage('')
    setFeedback('Order marked as complete. Its total has been added to income.')
  }

  const handleCreateExpense = (expenseDetails) => {
    const newExpense = {
      ...expenseDetails,
      id: `expense-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    }
    const nextExpenses = [newExpense, ...expenses]
    try {
      saveExpenses(nextExpenses)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not save this expense. Check available storage and try again.')
        setFeedback('')
        return
      }
      throw error
    }
    setExpenses(nextExpenses)
    setIsExpenseModalOpen(false)
    setErrorMessage('')
    setFeedback(`Expense "${newExpense.title}" recorded.`)
  }

  const handleDeleteExpense = (expense) => {
    if (!window.confirm(`Delete expense "${expense.title}" (${formatCurrency(expense.amount)})?`)) return
    const nextExpenses = expenses.filter((item) => item.id !== expense.id)
    try {
      saveExpenses(nextExpenses)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not update expenses. Check available storage and try again.')
        setFeedback('')
        return
      }
      throw error
    }
    setExpenses(nextExpenses)
    setErrorMessage('')
    setFeedback(`Expense "${expense.title}" deleted.`)
  }

  const handleDownloadExpensesPdf = () => {
    if (filteredExpenses.length === 0) {
      setErrorMessage('There are no expenses in the selected date range to export.')
      setFeedback('')
      return
    }
    downloadExpensesPdf({
      expenses: filteredExpenses,
      dateFrom: expenseDateFilter.from,
      dateTo: expenseDateFilter.to,
      totalAmount: filteredExpensesTotal,
    })
    setErrorMessage('')
    setFeedback(`Downloaded PDF report (${filteredExpenses.length} ${filteredExpenses.length === 1 ? 'expense' : 'expenses'}).`)
  }

  const handleDownloadOrdersPdf = () => {
    if (filteredOrders.length === 0) {
      setErrorMessage('There are no orders in the selected date range to export.')
      setFeedback('')
      return
    }
    downloadOrdersPdf({
      orders: filteredOrders,
      dateFrom: orderDateFilter.from,
      dateTo: orderDateFilter.to,
    })
    setErrorMessage('')
    setFeedback(`Downloaded PDF report (${filteredOrders.length} ${filteredOrders.length === 1 ? 'order' : 'orders'}).`)
  }

  const startEditingProduct = (product) => {
    setSelectedProductId(product.id)
    setProductForm(createProductForm(product))
    setIsAddingProduct(false)
    setProductModalError('')
    setIsProductModalOpen(true)
    setFeedback('')
    setErrorMessage('')
  }

  const startAddingProduct = () => {
    setSelectedProductId('')
    setProductForm(createProductForm())
    setIsAddingProduct(true)
    setProductModalError('')
    setIsProductModalOpen(true)
    setFeedback('')
    setErrorMessage('')
  }

  const closeProductModal = () => {
    if (isReadingImage) return
    setIsProductModalOpen(false)
    setProductModalError('')
  }

  const handleProductField = (event) => {
    const { name, value } = event.target
    setProductForm((current) => ({ ...current, [name]: value }))
    setProductModalError('')
  }

  const handleProductImageFile = (event) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setProductModalError('Choose an image file.')
      return
    }

    if (file.size > 1024 * 1024) {
      setProductModalError('Choose an image smaller than 1 MB.')
      return
    }

    setIsReadingImage(true)
    setProductModalError('')
    const reader = new FileReader()
    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        setProductModalError('The selected image could not be read. Try another file.')
        setIsReadingImage(false)
        return
      }

      setProductForm((current) => ({ ...current, image: reader.result }))
      setIsReadingImage(false)
    }
    reader.onerror = () => {
      setProductModalError('The selected image could not be read. Try another file.')
      setIsReadingImage(false)
    }
    reader.readAsDataURL(file)
  }

  const handleSaveProduct = (event) => {
    event.preventDefault()
    if (isReadingImage) {
      setProductModalError('Wait for the image to finish uploading before saving.')
      return
    }

    if (!isAddingProduct && !selectedProduct) {
      setProductModalError('Select a product to edit or add a new product.')
      return
    }

    const name = productForm.name.trim()
    const description = productForm.description.trim()
    const discountPercent = Number(productForm.discountPercent)

    if (!name || !description) {
      setProductModalError('Enter a product name and description.')
      return
    }

    if (!Number.isFinite(discountPercent) || discountPercent < 0 || discountPercent > 100) {
      setProductModalError('Discount must be between 0 and 100 percent.')
      return
    }

    const existingProduct = isAddingProduct ? null : selectedProduct
    const productDetails = {
      id: existingProduct?.id || createProductId(name, products),
      name,
      category: productForm.category,
      description,
      image: productForm.image.trim() || defaultMenuItems[0].image,
      popular: existingProduct?.popular || false,
      discountPercent,
    }

    let updatedProduct
    if (productForm.category === 'pizza') {
      const sizes = Object.fromEntries(
        pizzaSizes.map((size) => [size, Number(productForm[`${size}Price`])]),
      )
      if (Object.values(sizes).some((price) => !Number.isFinite(price) || price <= 0)) {
        setProductModalError('Enter a price greater than zero for every pizza size.')
        return
      }

      const defaultToppings = Object.fromEntries(pizzaSizes.map((size) => [size, 0]))
      updatedProduct = {
        ...productDetails,
        sizes,
        toppings: existingProduct?.toppings || defaultToppings,
      }
    } else {
      const price = Number(productForm.price)
      if (!Number.isFinite(price) || price <= 0) {
        setProductModalError('Enter a price greater than zero.')
        return
      }
      updatedProduct = { ...productDetails, price }
    }

    const nextProducts = isAddingProduct
      ? [...products, updatedProduct]
      : products.map((product) =>
          product.id === existingProduct.id ? updatedProduct : product,
        )

    try {
      saveMenuItems(nextProducts)
    } catch (error) {
      if (error instanceof DOMException) {
        setProductModalError('The browser could not save the menu. Check available storage and try again.')
        return
      }
      throw error
    }

    setProducts(nextProducts)
    setSelectedProductId('')
    setIsAddingProduct(false)
    setIsProductModalOpen(false)
    setProductModalError('')
    setErrorMessage('')
    setFeedback(`${updatedProduct.name} saved.`)
  }

  const handleDeleteProduct = (productToDelete) => {
    if (!productToDelete) return
    if (!window.confirm(`Delete "${productToDelete.name}" from the menu?`)) return

    const nextProducts = products.filter((product) => product.id !== productToDelete.id)
    try {
      saveMenuItems(nextProducts)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not update the menu. Check available storage and try again.')
        setFeedback('')
        return
      }
      throw error
    }

    setProducts(nextProducts)
    if (selectedProductId === productToDelete.id) {
      setSelectedProductId('')
    }
    setErrorMessage('')
    setFeedback(`${productToDelete.name} deleted.`)
  }

  const handleContentField = (event) => {
    const { name, value } = event.target
    setContent((current) => ({ ...current, [name]: value }))
    setErrorMessage('')
    setFeedback('')
  }

  const handleSaveContent = (event) => {
    event.preventDefault()
    const nextContent = {
      heroLead: content.heroLead.trim(),
      heroHighlight: content.heroHighlight.trim(),
      promoHeadline: content.promoHeadline.trim(),
    }

    if (Object.values(nextContent).some((value) => !value)) {
      setErrorMessage('Fill in each homepage text field before saving.')
      return
    }

    try {
      saveHomepageContent(nextContent)
    } catch (error) {
      if (error instanceof DOMException) {
        setErrorMessage('The browser could not save homepage content. Check available storage and try again.')
        return
      }
      throw error
    }

    setContent(nextContent)
    setErrorMessage('')
    setFeedback('Homepage content saved.')
  }

  const navigation = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, badge: activeOrders.length },
    { id: 'menu', label: 'Menu', icon: Utensils },
    { id: 'expenses', label: 'Expenses', icon: Receipt },
    { id: 'public-content', label: 'Public Content', icon: PanelsTopLeft },
  ]

  const isOrderDateFiltered = Boolean(orderDateFilter.from || orderDateFilter.to)
  const isExpenseDateFiltered = Boolean(expenseDateFilter.from || expenseDateFilter.to)

  return (      
    <div className={isSidebarExpanded ? 'admin-page__layout admin-page__layout--sidebar-expanded' : 'admin-page__layout'}>
      <aside
        className="admin-page__sidebar"
        onMouseEnter={() => setIsSidebarExpanded(true)}
        onMouseLeave={() => setIsSidebarExpanded(false)}
        onFocusCapture={() => setIsSidebarExpanded(true)}
        onBlurCapture={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) {
            setIsSidebarExpanded(false)
          }
        }}
      >
        <a className="admin-page__brand" href="/" aria-label="Food Mood admin dashboard">
          <span className="admin-page__brand-mark">FM</span>
          <span className="admin-page__brand-copy">
            Food Mood<span className="admin-page__brand-subtitle">Admin</span>
          </span>
        </a>

        <nav className="admin-page__navigation" aria-label="Admin sections">
          {navigation.map(({ id, label, icon: Icon, badge = 0 }) => {
            const accessibleLabel = badge > 0 ? `${label} (${badge} active)` : label
            return (
              <button
                key={id}
                type="button"
                className={activeSection === id ? 'admin-page__nav-button admin-page__nav-button--active' : 'admin-page__nav-button'}
                aria-label={accessibleLabel}
                title={accessibleLabel}
                onClick={() => {
                  setActiveSection(id)
                  setFeedback('')
                  setErrorMessage('')
                }}
              >
                <span className="admin-page__nav-icon">
                  <Icon size={18} />
                  {badge > 0 && !isSidebarExpanded && (
                    <span className="admin-page__nav-badge" aria-hidden="true">
                      {badge > 99 ? '99+' : badge}
                    </span>
                  )}
                </span>
                <span className="admin-page__nav-label">
                  {label}
                  {badge > 0 && <span className="admin-page__nav-pill">{badge}</span>}
                </span>
              </button>
            )
          })}
        </nav>

      </aside>

      <main className="admin-page__main">
        <header className="admin-page__topbar">
          <div>
            <span className="admin-page__eyebrow">Restaurant management</span>
            <h1>{navigation.find((item) => item.id === activeSection)?.label}</h1>
          </div>
        </header>

        {(feedback || errorMessage) && (
          <p className={errorMessage ? 'admin-page__notice admin-page__notice--error' : 'admin-page__notice'} role="status">
            {errorMessage || feedback}
          </p>
        )}

        {activeSection === 'overview' && (
          <section className="admin-page__overview">
            <div className="admin-page__welcome">
              <div className="admin-page__welcome-copy">
                <span className="admin-page__eyebrow">Welcome back</span>
                <h2>Manage your restaurant at a glance.</h2>
                <p>Track restaurant earnings, expenses, and orders in one place.</p>
              </div>
              <div className="admin-page__welcome-actions">
                <button type="button" className="admin-page__welcome-order-button" onClick={() => setIsOrderModalOpen(true)}>
                  <Plus size={18} /> Add an order
                </button>
                <button type="button" className="admin-page__welcome-expense-button" onClick={() => setIsExpenseModalOpen(true)}>
                  <Plus size={18} /> Add an expense
                </button>
              </div>
            </div>

            <div className="admin-page__stat-grid">
              <article className="admin-page__stat-card">
                <span>Total income</span>
                <strong>{formatCurrency(totalIncome)}</strong>
                <small>From completed orders</small>
              </article>
              <article className="admin-page__stat-card admin-page__stat-card--expense">
                <span>Total expenses</span>
                <strong>{formatCurrency(totalExpenses)}</strong>
                <small>
                  {expenses.length} recorded {expenses.length === 1 ? 'expense' : 'expenses'} · Net {netBalance < 0 ? '-' : ''}{formatCurrency(Math.abs(netBalance))}
                </small>
              </article>
              <article className="admin-page__stat-card">
                <span>Active orders</span>
                <strong>{activeOrders.length}</strong>
                <small>Waiting to be completed</small>
              </article>
              <article className="admin-page__stat-card">
                <span>Completed orders</span>
                <strong>{completedOrders.length}</strong>
                <small>Recorded orders</small>
              </article>
            </div>

            <Suspense fallback={<div className="admin-page__chart-loading">Preparing income &amp; expense chart...</div>}>
              <OrderChart orders={orders} expenses={expenses} range={chartRange} onRangeChange={setChartRange} />
            </Suspense>

          </section>
        )}

        {activeSection === 'orders' && (
          <section className="admin-page__orders-workspace">
            <div className="admin-page__orders-toolbar">
              <div>
                <h2>Order records</h2>
                <p>New orders stay active until they are marked complete.</p>
              </div>
              <div className="admin-page__toolbar-actions">
                <button
                  type="button"
                  className="admin-page__secondary-button"
                  onClick={handleDownloadOrdersPdf}
                  disabled={filteredOrders.length === 0}
                >
                  <Download size={17} /> Download PDF
                </button>
                <button type="button" className="admin-page__save-button" onClick={() => setIsOrderModalOpen(true)}>
                  <Plus size={17} /> Add an order
                </button>
              </div>
            </div>

            <DateFilterBar filter={orderDateFilter} onChange={setOrderDateFilter} idPrefix="orders" />

            {[
              { title: 'Active orders', items: filteredActiveOrders, active: true },
              { title: 'Completed orders', items: filteredCompletedOrders, active: false },
            ].map(({ title, items, active }) => (
              <section className="admin-page__order-group" key={title}>
                <div className="admin-page__orders-section-heading">
                  <h3>{title}</h3>
                  <span>{items.length}</span>
                </div>
                {items.length > 0 ? (
                  <div className="admin-page__order-grid">
                    {items.map((order) => (
                      <article className="admin-page__order-card" key={order.id}>
                        <div className="admin-page__order-card-heading">
                          <div>
                            <span className={active ? 'admin-page__order-status' : 'admin-page__order-status admin-page__order-status--complete'}>
                              {active ? 'In progress' : 'Complete'}
                            </span>
                            <h4>{order.table}</h4>
                          </div>
                          <strong>{formatCurrency(order.total)}</strong>
                        </div>
                        <p className="admin-page__order-deal">{order.deal?.name || 'Menu order'}</p>
                        {order.extras.length > 0 && (
                          <ul className="admin-page__order-extras">
                            {order.extras.map((item, index) => (
                              <li key={`${item.id}-${item.size || 'single'}-${index}`}>
                                {item.quantity} × {item.name}{item.size ? ` (${item.size})` : ''}
                              </li>
                            ))}
                          </ul>
                        )}
                        <small className="admin-page__order-date">
                          {active ? 'Created' : 'Completed'} {new Date(active ? order.createdAt : order.completedAt || order.createdAt).toLocaleString()}
                        </small>
                        {active && (
                          <button type="button" className="admin-page__complete-button" onClick={() => handleCompleteOrder(order.id)}>
                            <Check size={16} /> Mark as complete
                          </button>
                        )}
                      </article>
                    ))}
                  </div>
                ) : (
                  <p className="admin-page__orders-empty">
                    {isOrderDateFiltered
                      ? `No ${active ? 'active' : 'completed'} orders match the selected date filter.`
                      : `No ${active ? 'active' : 'completed'} orders yet.`}
                  </p>
                )}
              </section>
            ))}
          </section>
        )}

        {activeSection === 'expenses' && (
          <section className="admin-page__orders-workspace">
            <div className="admin-page__orders-toolbar">
              <div>
                <h2>Expense records</h2>
                <p>Record restaurant costs and export date-filtered expense reports as PDF.</p>
              </div>
              <div className="admin-page__toolbar-actions">
                <button
                  type="button"
                  className="admin-page__secondary-button"
                  onClick={handleDownloadExpensesPdf}
                  disabled={filteredExpenses.length === 0}
                >
                  <Download size={17} /> Download PDF
                </button>
                <button type="button" className="admin-page__save-button" onClick={() => setIsExpenseModalOpen(true)}>
                  <Plus size={17} /> Add an expense
                </button>
              </div>
            </div>

            <DateFilterBar filter={expenseDateFilter} onChange={setExpenseDateFilter} idPrefix="expenses" />

            <div className="admin-page__expense-summary">
              <div>
                <span>{isExpenseDateFiltered ? 'Filtered expenses' : 'All recorded expenses'}</span>
                <strong>{formatCurrency(filteredExpensesTotal)}</strong>
              </div>
              <small>
                Showing {filteredExpenses.length} {filteredExpenses.length === 1 ? 'entry' : 'entries'}
                {isExpenseDateFiltered ? ` out of ${expenses.length} total` : ''}
              </small>
            </div>

            {filteredExpenses.length > 0 ? (
              <div className="admin-page__order-grid">
                {filteredExpenses.map((expense) => (
                  <article className="admin-page__order-card admin-page__expense-card" key={expense.id}>
                    <div className="admin-page__order-card-heading">
                      <div>
                        <span className="admin-page__expense-category">{expense.category}</span>
                        <h4>{expense.title}</h4>
                      </div>
                      <strong>{formatCurrency(expense.amount)}</strong>
                    </div>
                    <p className="admin-page__expense-details">
                      {expense.details || 'No additional details provided.'}
                    </p>
                    <div className="admin-page__expense-footer">
                      <small className="admin-page__order-date">Date: {expense.date}</small>
                      <button
                        type="button"
                        className="admin-page__expense-delete"
                        onClick={() => handleDeleteExpense(expense)}
                        aria-label={`Delete expense ${expense.title}`}
                      >
                        <Trash2 size={15} /> Delete
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="admin-page__orders-empty">
                {isExpenseDateFiltered
                  ? 'No expenses match the selected date filter.'
                  : 'No expenses recorded yet. Add your first expense to track business costs.'}
              </p>
            )}
          </section>
        )}

        {activeSection === 'menu' && (
          <section className="admin-page__orders-workspace">
            <div className="admin-page__orders-toolbar">
              <div>
                <h2>Menu products</h2>
                <p>{products.length} {products.length === 1 ? 'product' : 'products'} on your menu. Changes appear on the public menu after saving.</p>
              </div>
              <button type="button" className="admin-page__save-button" onClick={startAddingProduct} disabled={isReadingImage}>
                <Plus size={17} /> Add product
              </button>
            </div>

            <label className="admin-page__product-search admin-page__menu-search-bar">
              <Search size={16} />
              <input
                type="search"
                value={productSearch}
                onChange={(event) => setProductSearch(event.target.value)}
                placeholder="Find a product by name"
              />
            </label>

            {visibleProducts.length > 0 ? (
              <div className="admin-page__menu-grid">
                {visibleProducts.map((product) => {
                  const baseSize = product.category === 'pizza' ? 'small' : ''
                  const basePrice = getProductBasePrice(product, baseSize)
                  const finalPrice = getDiscountedPrice(basePrice, product.discountPercent)
                  const hasDiscount = Number(product.discountPercent) > 0

                  return (
                    <article className="admin-page__menu-card" key={product.id}>
                      <div className="admin-page__menu-card-media">
                        <img src={product.image} alt={product.name} />
                        {hasDiscount && (
                          <span className="admin-page__menu-discount">{product.discountPercent}% OFF</span>
                        )}
                      </div>

                      <div className="admin-page__menu-card-body">
                        <div className="admin-page__menu-card-heading">
                          <div>
                            <span className="admin-page__expense-category">
                              {categoryLabels[product.category] || product.category}
                            </span>
                            <h4>{product.name}</h4>
                          </div>
                          <strong>
                            {product.category === 'pizza' ? `From ${formatCurrency(finalPrice)}` : formatCurrency(finalPrice)}
                          </strong>
                        </div>
                        <p className="admin-page__menu-card-description">{product.description}</p>
                        {product.category === 'pizza' && product.sizes && (
                          <small className="admin-page__menu-card-sizes">
                            {pizzaSizes
                              .map((size) => `${size.toUpperCase()}: ${formatCurrency(getDiscountedPrice(product.sizes[size], product.discountPercent))}`)
                              .join(' · ')}
                          </small>
                        )}
                      </div>

                      <div className="admin-page__menu-card-actions">
                        <button
                          type="button"
                          className="admin-page__menu-edit-button"
                          onClick={() => startEditingProduct(product)}
                        >
                          <Pencil size={15} /> Edit
                        </button>
                        <button
                          type="button"
                          className="admin-page__expense-delete"
                          onClick={() => handleDeleteProduct(product)}
                        >
                          <Trash2 size={15} /> Delete
                        </button>
                      </div>
                    </article>
                  )
                })}
              </div>
            ) : (
              <p className="admin-page__orders-empty">No products match that search.</p>
            )}
          </section>
        )}

        {activeSection === 'public-content' && (
          <form className="admin-page__content-panel" onSubmit={handleSaveContent}>
            <div className="admin-page__panel-heading">
              <div>
                <h2>Homepage content</h2>
                <p>These text changes will be shown on the public homepage.</p>
              </div>
            </div>

            <label className="admin-page__field">
              <span>Hero headline</span>
              <input name="heroLead" value={content.heroLead} onChange={handleContentField} required />
              <small>First part of the hero headline.</small>
            </label>
            <label className="admin-page__field">
              <span>Hero highlight</span>
              <input name="heroHighlight" value={content.heroHighlight} onChange={handleContentField} required />
              <small>Highlighted ending of the hero headline.</small>
            </label>
            <label className="admin-page__field">
              <span>Promo headline</span>
              <input name="promoHeadline" value={content.promoHeadline} onChange={handleContentField} required />
            </label>

            <div className="admin-page__content-preview">
              <span>Preview</span>
              <strong>{content.heroLead} {content.heroHighlight}</strong>
              <p>{content.promoHeadline}</p>
            </div>

            <button type="submit" className="admin-page__save-button">
              <Save size={17} />
              Save homepage content
            </button>
          </form>
        )}
      </main>
      {isOrderModalOpen && (
        <CreateOrderModal
          products={products}
          onClose={() => setIsOrderModalOpen(false)}
          onCreate={handleCreateOrder}
        />
      )}
      {isExpenseModalOpen && (
        <AddExpenseModal
          onClose={() => setIsExpenseModalOpen(false)}
          onCreate={handleCreateExpense}
        />
      )}
      {isProductModalOpen && (
        <div
          className="admin-page__modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeProductModal()
          }}
        >
          <section className="admin-page__order-modal" role="dialog" aria-modal="true" aria-labelledby="admin-product-modal-title">
            <div className="admin-page__modal-heading">
              <div>
                <span className="admin-page__eyebrow">{isAddingProduct ? 'New menu item' : 'Update menu item'}</span>
                <h2 id="admin-product-modal-title">{isAddingProduct ? 'Add a product' : 'Edit product'}</h2>
              </div>
              <button
                type="button"
                className="admin-page__modal-close"
                onClick={closeProductModal}
                aria-label="Close product form"
                disabled={isReadingImage}
              >
                <X size={19} />
              </button>
            </div>

            {productModalError && (
              <p className="admin-page__notice admin-page__notice--error" role="status">{productModalError}</p>
            )}

            <form onSubmit={handleSaveProduct}>
              <div className="admin-page__form-grid">
                <label className="admin-page__field">
                  <span>Product name</span>
                  <input name="name" value={productForm.name} onChange={handleProductField} required />
                </label>
                <label className="admin-page__field">
                  <span>Category</span>
                  <select name="category" value={productForm.category} onChange={handleProductField}>
                    {productCategories.map((category) => (
                      <option key={category} value={category}>{categoryLabels[category] || category}</option>
                    ))}
                  </select>
                </label>
                <label className="admin-page__field admin-page__field--full">
                  <span>Description</span>
                  <textarea name="description" rows={3} value={productForm.description} onChange={handleProductField} required />
                </label>
                <label className="admin-page__field admin-page__field--full">
                  <span>Image URL</span>
                  <input
                    type="text"
                    name="image"
                    value={productForm.image.startsWith('data:image/') ? '' : productForm.image}
                    onChange={handleProductField}
                    placeholder={productForm.image.startsWith('data:image/') ? 'Using uploaded image' : ''}
                  />
                  <small>Or choose an image from your device (maximum 1 MB).</small>
                  <input type="file" accept="image/*" onChange={handleProductImageFile} />
                </label>
                {productForm.category === 'pizza' ? (
                  pizzaSizes.map((size) => (
                    <label className="admin-page__field" key={size}>
                      <span>{size.toUpperCase()} price</span>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        name={`${size}Price`}
                        value={productForm[`${size}Price`]}
                        onChange={handleProductField}
                        required
                      />
                    </label>
                  ))
                ) : (
                  <label className="admin-page__field">
                    <span>Price</span>
                    <input type="number" min="1" step="1" name="price" value={productForm.price} onChange={handleProductField} required />
                  </label>
                )}
                <label className="admin-page__field">
                  <span>Discount (%)</span>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    name="discountPercent"
                    value={productForm.discountPercent}
                    onChange={handleProductField}
                  />
                </label>
              </div>

              <div className="admin-page__modal-actions admin-page__modal-actions--spaced">
                <button type="button" className="admin-page__cancel-button" onClick={closeProductModal} disabled={isReadingImage}>
                  Cancel
                </button>
                <button type="submit" className="admin-page__save-button" disabled={isReadingImage}>
                  <Save size={17} />
                  {isReadingImage ? 'Reading image...' : isAddingProduct ? 'Add product' : 'Save product'}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  )
}

export default AdminPage
