import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const localDateKey = (date) => `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`
const formatCurrency = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`

function getOrderBucketKey(order, range) {
  const timestamp = new Date(order.completedAt || order.createdAt)
  if (Number.isNaN(timestamp.getTime())) return null

  if (range === 'today') {
    return `${localDateKey(timestamp)}-${timestamp.getHours()}`
  }
  if (range === 'year') {
    return `${timestamp.getFullYear()}-${timestamp.getMonth()}`
  }
  return localDateKey(timestamp)
}

function getExpenseBucketKey(expense, range) {
  const createdAt = new Date(expense.createdAt)
  const parts = typeof expense.date === 'string' ? expense.date.split('-').map(Number) : []
  const hasValidDate = parts.length === 3 && parts.every((part) => Number.isFinite(part))

  const year = hasValidDate ? parts[0] : createdAt.getFullYear()
  const monthIndex = hasValidDate ? parts[1] - 1 : createdAt.getMonth()
  const day = hasValidDate ? parts[2] : createdAt.getDate()

  if (!Number.isFinite(year) || !Number.isFinite(monthIndex) || !Number.isFinite(day)) {
    return null
  }

  if (range === 'today') {
    const sameDayAsCreated =
      !Number.isNaN(createdAt.getTime()) &&
      createdAt.getFullYear() === year &&
      createdAt.getMonth() === monthIndex &&
      createdAt.getDate() === day
    const hour = sameDayAsCreated ? createdAt.getHours() : 12
    return `${year}-${monthIndex}-${day}-${hour}`
  }
  if (range === 'year') {
    return `${year}-${monthIndex}`
  }
  return `${year}-${monthIndex}-${day}`
}

function getChartBuckets(orders, expenses, range) {
  const now = new Date()
  const buckets = []

  if (range === 'today') {
    for (let hour = 0; hour < 24; hour += 1) {
      buckets.push({ key: `${localDateKey(now)}-${hour}`, label: `${hour % 12 || 12}${hour < 12 ? 'a' : 'p'}` })
    }
  } else if (range === 'week') {
    const monday = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7))
    for (let day = 0; day < 7; day += 1) {
      const date = new Date(monday)
      date.setDate(monday.getDate() + day)
      buckets.push({ key: localDateKey(date), label: date.toLocaleDateString(undefined, { weekday: 'short' }) })
    }
  } else if (range === 'month') {
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
    for (let day = 1; day <= daysInMonth; day += 1) {
      const date = new Date(now.getFullYear(), now.getMonth(), day)
      buckets.push({ key: localDateKey(date), label: String(day) })
    }
  } else {
    for (let month = 0; month < 12; month += 1) {
      const date = new Date(now.getFullYear(), month, 1)
      buckets.push({
        key: `${date.getFullYear()}-${date.getMonth()}`,
        label: date.toLocaleDateString(undefined, { month: 'short' }),
      })
    }
  }

  const completedOrders = orders.filter((order) => order.status === 'completed')
  const bucketMap = new Map(
    buckets.map((bucket) => [
      bucket.key,
      { ...bucket, income: 0, expenses: 0, orderCount: 0, expenseCount: 0 },
    ]),
  )

  completedOrders.forEach((order) => {
    const key = getOrderBucketKey(order, range)
    const bucket = key ? bucketMap.get(key) : null
    if (!bucket) return
    bucket.income += Number(order.total || 0)
    bucket.orderCount += 1
  })

  expenses.forEach((expense) => {
    const key = getExpenseBucketKey(expense, range)
    const bucket = key ? bucketMap.get(key) : null
    if (!bucket) return
    bucket.expenses += Number(expense.amount || 0)
    bucket.expenseCount += 1
  })

  return Array.from(bucketMap.values())
}

function ChartTooltip({ active, payload, label }) {
  if (!active || !payload || payload.length === 0) return null
  const data = payload[0]?.payload
  if (!data) return null

  return (
    <div className="admin-page__chart-tooltip">
      <strong>{label}</strong>
      <div className="admin-page__chart-tooltip-row admin-page__chart-tooltip-row--income">
        <span>Income ({data.orderCount} {data.orderCount === 1 ? 'order' : 'orders'})</span>
        <b>{formatCurrency(data.income)}</b>
      </div>
      <div className="admin-page__chart-tooltip-row admin-page__chart-tooltip-row--expense">
        <span>Expenses ({data.expenseCount} {data.expenseCount === 1 ? 'item' : 'items'})</span>
        <b>{formatCurrency(data.expenses)}</b>
      </div>
    </div>
  )
}

export default function OrderChart({ orders, expenses = [], range, onRangeChange }) {
  const buckets = getChartBuckets(orders, expenses, range)
  const periodIncome = buckets.reduce((sum, bucket) => sum + bucket.income, 0)
  const periodExpenses = buckets.reduce((sum, bucket) => sum + bucket.expenses, 0)
  const periodOrderCount = buckets.reduce((sum, bucket) => sum + bucket.orderCount, 0)
  const periodExpenseCount = buckets.reduce((sum, bucket) => sum + bucket.expenseCount, 0)
  const periodNet = periodIncome - periodExpenses

  return (
    <section className="admin-page__chart-panel">
      <div className="admin-page__panel-heading">
        <div>
          <h2>Income &amp; expenses</h2>
          <p>Completed order earnings compared with recorded expenses</p>
        </div>
        <label className="admin-page__chart-filter">
          <span className="admin-page__sr-only">Chart period</span>
          <select value={range} onChange={(event) => onRangeChange(event.target.value)}>
            <option value="today">Today</option>
            <option value="week">This week</option>
            <option value="month">This month</option>
            <option value="year">This year</option>
          </select>
        </label>
      </div>

      <div className="admin-page__chart-summary-row">
        <div className="admin-page__chart-legend">
          <div className="admin-page__chart-metric">
            <span className="admin-page__chart-dot admin-page__chart-dot--income" aria-hidden="true" />
            <div>
              <strong>{formatCurrency(periodIncome)}</strong>
              <small>Income · {periodOrderCount} completed {periodOrderCount === 1 ? 'order' : 'orders'}</small>
            </div>
          </div>
          <div className="admin-page__chart-metric">
            <span className="admin-page__chart-dot admin-page__chart-dot--expense" aria-hidden="true" />
            <div>
              <strong>{formatCurrency(periodExpenses)}</strong>
              <small>Expenses · {periodExpenseCount} {periodExpenseCount === 1 ? 'entry' : 'entries'}</small>
            </div>
          </div>
          <div className="admin-page__chart-metric">
            <div>
              <strong className={periodNet >= 0 ? 'admin-page__chart-net--positive' : 'admin-page__chart-net--negative'}>
                {periodNet < 0 ? '-' : ''}{formatCurrency(Math.abs(periodNet))}
              </strong>
              <small>Net balance in this period</small>
            </div>
          </div>
        </div>
      </div>

      <div
        className="admin-page__chart-wrap"
        role="img"
        aria-label={`Income and expenses chart: ${formatCurrency(periodIncome)} income and ${formatCurrency(periodExpenses)} expenses`}
      >
        <ResponsiveContainer width="100%" height={280}>
          <AreaChart data={buckets} margin={{ top: 14, right: 12, left: 6, bottom: 4 }}>
            <defs>
              <linearGradient id="admin-income-chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#34d399" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#34d399" stopOpacity={0.015} />
              </linearGradient>
              <linearGradient id="admin-expense-chart-fill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#f56c60" stopOpacity={0.34} />
                <stop offset="95%" stopColor="#f56c60" stopOpacity={0.015} />
              </linearGradient>
            </defs>
            <CartesianGrid vertical={false} stroke="rgba(255,255,255,0.1)" strokeDasharray="4 7" />
            <XAxis
              dataKey="label"
              tick={{ fill: '#a9a09b', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickMargin={12}
              minTickGap={20}
            />
            <YAxis
              domain={[0, (dataMax) => Math.max(dataMax, 100)]}
              allowDecimals={false}
              width={56}
              tick={{ fill: '#a9a09b', fontSize: 11 }}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => (value >= 1000 ? `${Math.round(value / 100) / 10}k` : String(value))}
            />
            <Tooltip
              cursor={{ stroke: 'rgba(255,255,255,0.3)', strokeDasharray: '4 4' }}
              content={<ChartTooltip />}
            />
            <Area
              type="monotone"
              dataKey="income"
              name="Income"
              stroke="#34d399"
              strokeWidth={3}
              fill="url(#admin-income-chart-fill)"
              activeDot={{ r: 6, stroke: '#272220', strokeWidth: 3 }}
              dot={false}
              animationDuration={900}
            />
            <Area
              type="monotone"
              dataKey="expenses"
              name="Expenses"
              stroke="#f56c60"
              strokeWidth={3}
              fill="url(#admin-expense-chart-fill)"
              activeDot={{ r: 6, stroke: '#272220', strokeWidth: 3 }}
              dot={false}
              animationDuration={900}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </section>
  )
}
