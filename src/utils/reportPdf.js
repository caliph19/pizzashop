const PAGE_WIDTH = 595.28
const PAGE_HEIGHT = 841.89
const MARGIN_X = 42
const TOP_Y = 795
const BOTTOM_Y = 52
const CONTENT_WIDTH = PAGE_WIDTH - MARGIN_X * 2

const formatCurrency = (amount) => `Rs. ${Number(amount || 0).toLocaleString()}`

function toPdfAscii(value) {
  return String(value ?? '')
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/\u00D7/g, 'x')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

function escapePdfString(text) {
  return toPdfAscii(text)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)')
}

function wrapText(text, maxChars) {
  const cleaned = toPdfAscii(text)
  if (!cleaned) return ['-']

  const words = cleaned.split(' ')
  const lines = []
  let current = ''

  for (const word of words) {
    if (word.length > maxChars) {
      if (current) {
        lines.push(current)
        current = ''
      }
      for (let index = 0; index < word.length; index += maxChars) {
        lines.push(word.slice(index, index + maxChars))
      }
      continue
    }

    const candidate = current ? `${current} ${word}` : word
    if (candidate.length <= maxChars) {
      current = candidate
    } else {
      lines.push(current)
      current = word
    }
  }

  if (current) lines.push(current)
  return lines.length > 0 ? lines : ['-']
}

function drawText(commands, { text, x, y, size = 10, bold = false, color = '0.12 0.11 0.11' }) {
  const font = bold ? 'F2' : 'F1'
  commands.push(`BT /${font} ${size} Tf ${color} rg 1 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)} Tm (${escapePdfString(text)}) Tj ET`)
}

function drawRect(commands, { x, y, width, height, fillColor, strokeColor }) {
  if (fillColor) {
    commands.push(`${fillColor} rg ${x.toFixed(2)} ${y.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re f`)
  }
  if (strokeColor) {
    commands.push(`${strokeColor} RG 0.6 w ${x.toFixed(2)} ${y.toFixed(2)} ${width.toFixed(2)} ${height.toFixed(2)} re S`)
  }
}

function drawLine(commands, { x1, y1, x2, y2, color = '0.84 0.82 0.80', width = 0.6 }) {
  commands.push(`${color} RG ${width} w ${x1.toFixed(2)} ${y1.toFixed(2)} m ${x2.toFixed(2)} ${y2.toFixed(2)} l S`)
}

function buildPdfBytes(pageStreams) {
  const encoder = new TextEncoder()
  const objects = []

  const pageCount = pageStreams.length
  const firstPageId = 5
  const pageKids = Array.from({ length: pageCount }, (_, index) => `${firstPageId + index * 2} 0 R`).join(' ')

  objects.push('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n')
  objects.push(`2 0 obj\n<< /Type /Pages /Kids [${pageKids}] /Count ${pageCount} >>\nendobj\n`)
  objects.push('3 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>\nendobj\n')
  objects.push('4 0 obj\n<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>\nendobj\n')

  pageStreams.forEach((streamContent, index) => {
    const pageObjId = firstPageId + index * 2
    const contentObjId = pageObjId + 1
    const streamBytes = encoder.encode(streamContent)

    objects.push(
      `${pageObjId} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PAGE_WIDTH.toFixed(2)} ${PAGE_HEIGHT.toFixed(2)}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contentObjId} 0 R >>\nendobj\n`,
    )
    objects.push(
      `${contentObjId} 0 obj\n<< /Length ${streamBytes.length} >>\nstream\n${streamContent}\nendstream\nendobj\n`,
    )
  })

  const chunks = []
  const header = '%PDF-1.4\n%\xE2\xE3\xCF\xD3\n'
  chunks.push(encoder.encode(header))
  let offset = chunks[0].length
  const offsets = [0]

  for (const obj of objects) {
    offsets.push(offset)
    const bytes = encoder.encode(obj)
    chunks.push(bytes)
    offset += bytes.length
  }

  const xrefOffset = offset
  let xref = `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`
  for (let index = 1; index < offsets.length; index += 1) {
    xref += `${String(offsets[index]).padStart(10, '0')} 00000 n \n`
  }

  const trailer = `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`
  chunks.push(encoder.encode(xref + trailer))

  const totalLength = chunks.reduce((sum, chunk) => sum + chunk.length, 0)
  const output = new Uint8Array(totalLength)
  let position = 0
  for (const chunk of chunks) {
    output.set(chunk, position)
    position += chunk.length
  }
  return output
}

function formatPeriodLabel(dateFrom, dateTo) {
  if (dateFrom && dateTo) {
    return dateFrom === dateTo ? `Date: ${dateFrom}` : `Period: ${dateFrom} to ${dateTo}`
  }
  if (dateFrom) return `From: ${dateFrom}`
  if (dateTo) return `Up to: ${dateTo}`
  return 'Period: All dates'
}

function triggerPdfDownload(pageStreams, filename) {
  const pdfBytes = buildPdfBytes(pageStreams)
  const blob = new Blob([pdfBytes], { type: 'application/pdf' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function downloadTableReportPdf({
  title,
  dateFrom,
  dateTo,
  summaryLeft,
  summaryRight,
  columns,
  rows,
  emptyMessage,
  footerLabel,
  footerValue,
  filenamePrefix,
}) {
  const pages = []
  let commands = []
  let y = TOP_Y

  const drawTableHeader = (currentY) => {
    drawRect(commands, {
      x: MARGIN_X,
      y: currentY - 18,
      width: CONTENT_WIDTH,
      height: 22,
      fillColor: '0.16 0.14 0.13',
    })
    columns.forEach((column) => {
      const headerX = column.align === 'right' ? column.x - 42 : column.x
      drawText(commands, {
        text: column.header,
        x: headerX,
        y: currentY - 11,
        size: 8.5,
        bold: true,
        color: '0.97 0.96 0.95',
      })
    })
    return currentY - 26
  }

  const startFirstPage = () => {
    commands = []
    drawText(commands, {
      text: title,
      x: MARGIN_X,
      y: TOP_Y,
      size: 16,
      bold: true,
      color: '0.85 0.24 0.23',
    })
    drawText(commands, {
      text: formatPeriodLabel(dateFrom, dateTo),
      x: MARGIN_X,
      y: TOP_Y - 18,
      size: 9.5,
      color: '0.32 0.30 0.29',
    })
    drawText(commands, {
      text: `Generated: ${new Date().toLocaleString()}`,
      x: MARGIN_X + 275,
      y: TOP_Y - 18,
      size: 9.5,
      color: '0.32 0.30 0.29',
    })

    drawRect(commands, {
      x: MARGIN_X,
      y: TOP_Y - 58,
      width: CONTENT_WIDTH,
      height: 30,
      fillColor: '0.96 0.95 0.94',
      strokeColor: '0.86 0.84 0.82',
    })
    drawText(commands, {
      text: summaryLeft,
      x: MARGIN_X + 12,
      y: TOP_Y - 46,
      size: 10,
      bold: true,
    })
    drawText(commands, {
      text: summaryRight,
      x: MARGIN_X + 275,
      y: TOP_Y - 46,
      size: 10,
      bold: true,
      color: '0.85 0.24 0.23',
    })

    y = drawTableHeader(TOP_Y - 76)
  }

  const startNextPage = () => {
    pages.push(commands.join('\n'))
    commands = []
    drawText(commands, {
      text: `${title} (${formatPeriodLabel(dateFrom, dateTo)})`,
      x: MARGIN_X,
      y: TOP_Y,
      size: 10.5,
      bold: true,
      color: '0.35 0.33 0.32',
    })
    y = drawTableHeader(TOP_Y - 18)
  }

  startFirstPage()

  if (rows.length === 0) {
    drawText(commands, {
      text: emptyMessage,
      x: MARGIN_X + 8,
      y: y - 10,
      size: 10,
      color: '0.4 0.38 0.37',
    })
    y -= 28
  } else {
    rows.forEach((row, index) => {
      const wrappedCells = columns.map((column) =>
        wrapText(row[column.key], column.maxChars),
      )
      const lineCount = Math.max(...wrappedCells.map((lines) => lines.length), 1)
      const rowHeight = lineCount * 12 + 12

      if (y - rowHeight < BOTTOM_Y + 34) {
        startNextPage()
      }

      if (index % 2 === 1) {
        drawRect(commands, {
          x: MARGIN_X,
          y: y - rowHeight + 6,
          width: CONTENT_WIDTH,
          height: rowHeight,
          fillColor: '0.98 0.97 0.97',
        })
      }

      const textStartY = y - 6
      columns.forEach((column, colIndex) => {
        const lines = wrappedCells[colIndex]
        if (column.align === 'right') {
          const text = lines[0]
          const x = Math.max(column.minX ?? column.x - 90, column.x - text.length * 4.9)
          drawText(commands, {
            text,
            x,
            y: textStartY,
            size: column.size ?? 8.8,
            bold: Boolean(column.bold),
            color: column.color || '0.12 0.11 0.11',
          })
          return
        }

        lines.forEach((line, lineIndex) => {
          drawText(commands, {
            text: line,
            x: column.x,
            y: textStartY - lineIndex * 12,
            size: column.size ?? 8.8,
            bold: column.boldFirstLine ? lineIndex === 0 : Boolean(column.bold),
            color: column.color || '0.12 0.11 0.11',
          })
        })
      })

      y -= rowHeight
      drawLine(commands, { x1: MARGIN_X, y1: y + 6, x2: MARGIN_X + CONTENT_WIDTH, y2: y + 6 })
    })
  }

  if (y - 34 < BOTTOM_Y) {
    startNextPage()
  }

  drawRect(commands, {
    x: MARGIN_X,
    y: y - 24,
    width: CONTENT_WIDTH,
    height: 24,
    fillColor: '0.95 0.93 0.92',
    strokeColor: '0.84 0.82 0.80',
  })
  drawText(commands, { text: footerLabel, x: MARGIN_X + 8, y: y - 15, size: 9.5, bold: true })
  const rightColumn = columns[columns.length - 1]
  drawText(commands, {
    text: footerValue,
    x: Math.max(rightColumn.minX ?? rightColumn.x - 95, rightColumn.x - footerValue.length * 5.2),
    y: y - 15,
    size: 9.5,
    bold: true,
    color: '0.85 0.24 0.23',
  })

  pages.push(commands.join('\n'))

  const numberedPages = pages.map((pageStream, pageIndex) => {
    const footerCommands = []
    drawText(footerCommands, {
      text: `Page ${pageIndex + 1} of ${pages.length}`,
      x: PAGE_WIDTH - MARGIN_X - 58,
      y: 26,
      size: 8.5,
      color: '0.45 0.43 0.42',
    })
    return `${pageStream}\n${footerCommands.join('\n')}`
  })

  const suffix = dateFrom || dateTo ? `${dateFrom || 'start'}-to-${dateTo || 'end'}` : new Date().toISOString().slice(0, 10)
  triggerPdfDownload(numberedPages, `${filenamePrefix}-${suffix}.pdf`)
}

export function downloadExpensesPdf({ expenses, dateFrom = '', dateTo = '', totalAmount = 0 }) {
  downloadTableReportPdf({
    title: 'FOOD MOOD - EXPENSE REPORT',
    dateFrom,
    dateTo,
    summaryLeft: `Total records: ${expenses.length}`,
    summaryRight: `Total expenses: ${formatCurrency(totalAmount)}`,
    columns: [
      { key: 'date', header: 'Date', x: MARGIN_X + 8, maxChars: 12 },
      { key: 'title', header: 'Expense', x: MARGIN_X + 78, maxChars: 21, boldFirstLine: true },
      { key: 'category', header: 'Category', x: MARGIN_X + 198, maxChars: 15, size: 8.5, color: '0.32 0.30 0.29' },
      { key: 'details', header: 'Details', x: MARGIN_X + 286, maxChars: 27, size: 8.5, color: '0.28 0.26 0.25' },
      { key: 'amount', header: 'Amount', x: MARGIN_X + CONTENT_WIDTH - 8, minX: MARGIN_X + 430, maxChars: 16, align: 'right', bold: true },
    ],
    rows: expenses.map((expense) => ({
      date: expense.date || '-',
      title: expense.title,
      category: expense.category,
      details: expense.details || '-',
      amount: formatCurrency(expense.amount),
    })),
    emptyMessage: 'No expense records found for the selected date filter.',
    footerLabel: 'TOTAL EXPENSES',
    footerValue: formatCurrency(totalAmount),
    filenamePrefix: 'food-mood-expenses',
  })
}

export function downloadOrdersPdf({ orders, dateFrom = '', dateTo = '' }) {
  const activeCount = orders.filter((order) => order.status === 'active').length
  const completedOrders = orders.filter((order) => order.status === 'completed')
  const completedTotal = completedOrders.reduce((sum, order) => sum + Number(order.total || 0), 0)
  const totalValue = orders.reduce((sum, order) => sum + Number(order.total || 0), 0)

  const formatOrderItems = (order) => {
    const parts = []
    if (order.deal?.name) parts.push(order.deal.name)
    if (Array.isArray(order.extras) && order.extras.length > 0) {
      parts.push(
        order.extras
          .map((item) => `${item.quantity} x ${item.name}${item.size ? ` (${item.size})` : ''}`)
          .join(', '),
      )
    }
    return parts.join(' + ') || 'Menu order'
  }

  downloadTableReportPdf({
    title: 'FOOD MOOD - ORDER REPORT',
    dateFrom,
    dateTo,
    summaryLeft: `Orders: ${orders.length} (${activeCount} active, ${completedOrders.length} complete)`,
    summaryRight: `Completed income: ${formatCurrency(completedTotal)}`,
    columns: [
      { key: 'dateTime', header: 'Date & Time', x: MARGIN_X + 8, maxChars: 16, size: 8.4 },
      { key: 'table', header: 'Table', x: MARGIN_X + 98, maxChars: 10, boldFirstLine: true },
      { key: 'status', header: 'Status', x: MARGIN_X + 156, maxChars: 12, size: 8.4, color: '0.32 0.30 0.29' },
      { key: 'items', header: 'Order Items', x: MARGIN_X + 224, maxChars: 39, size: 8.4, color: '0.24 0.22 0.21' },
      { key: 'total', header: 'Total', x: MARGIN_X + CONTENT_WIDTH - 8, minX: MARGIN_X + 430, maxChars: 16, align: 'right', bold: true },
    ],
    rows: orders.map((order) => {
      const timestamp = new Date(order.createdAt)
      const dateTime = Number.isNaN(timestamp.getTime())
        ? '-'
        : `${timestamp.toLocaleDateString()} ${timestamp.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`
      return {
        dateTime,
        table: order.table,
        status: order.status === 'completed' ? 'Complete' : 'In progress',
        items: formatOrderItems(order),
        total: formatCurrency(order.total),
      }
    }),
    emptyMessage: 'No order records found for the selected date filter.',
    footerLabel: `TOTAL (${orders.length} ${orders.length === 1 ? 'ORDER' : 'ORDERS'})`,
    footerValue: formatCurrency(totalValue),
    filenamePrefix: 'food-mood-orders',
  })
}
