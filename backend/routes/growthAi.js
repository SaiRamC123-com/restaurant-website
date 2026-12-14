const express = require('express')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

function toISTDateStr(ts) {
  if (!ts) return ''
  const d = ts.toDate ? ts.toDate() : new Date(ts)
  if (Number.isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)
}

const METRICS_CACHE = new Map()
const CACHE_TTL_MS = 60 * 1000

async function gatherRestaurantMetrics(restaurantId) {
  const cached = METRICS_CACHE.get(restaurantId)
  if (cached && Date.now() - cached.ts < CACHE_TTL_MS) {
    return { ...cached.data, cached: true }
  }

  const [ordersSnap, menuSnap] = await Promise.all([
    db.collection('orders').orderBy('createdAt', 'desc').limit(150).get(),
    db.collection('menuItems').get(),
  ])

  const orders = ordersSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((o) => o.isTest !== true && (!o.restaurantId || o.restaurantId === restaurantId))

  const menuItems = menuSnap.docs
    .map((d) => ({ id: d.id, ...d.data() }))
    .filter((m) => m.isArchived !== true)

  const todayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const yest = new Date()
  yest.setDate(yest.getDate() - 1)
  const yesterdayStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(yest)

  const paidOrders = orders.filter(
    (o) =>
      (o.paymentStatus === 'paid' || o.paymentStatus === 'successful') &&
      o.orderStatus !== 'cancelled' &&
      o.orderStatus !== 'rejected'
  )

  const todayRev = paidOrders
    .filter((o) => toISTDateStr(o.createdAt || o.orderedAt) === todayStr)
    .reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0)

  const yesterdayRev = paidOrders
    .filter((o) => toISTDateStr(o.createdAt || o.orderedAt) === yesterdayStr)
    .reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0)

  const totalRev = paidOrders.reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0)
  const aov = paidOrders.length ? Math.round(totalRev / paidOrders.length) : 0

  const itemMap = {}
  orders.forEach((o) => {
    ;(o.items || []).forEach((i) => {
      const name = i.name || 'Item'
      if (!itemMap[name]) itemMap[name] = { name, qty: 0, revenue: 0 }
      itemMap[name].qty += Number(i.qty || 1)
      itemMap[name].revenue += Number(i.lineTotal || Number(i.price || 0) * Number(i.qty || 1))
    })
  })
  const sortedItems = Object.values(itemMap).sort((a, b) => b.qty - a.qty)

  const custMap = {}
  orders.forEach((o) => {
    const key = o.customerPhone || o.phone || o.customerName || o.id
    custMap[key] = (custMap[key] || 0) + 1
  })
  const repeatCustomers = Object.values(custMap).filter((c) => c > 1).length

  const rejectedCount = orders.filter((o) => o.orderStatus === 'rejected' || o.orderStatus === 'cancelled').length
  const unavailableCount = menuItems.filter((m) => m.isAvailable === false || m.available === false).length

  const dailyBreakdown = []
  for (let i = 0; i < 7; i++) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    const dateStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)
    const weekday = new Intl.DateTimeFormat('en-US', { timeZone: 'Asia/Kolkata', weekday: 'long' }).format(d)
    const dayPaid = paidOrders.filter((o) => toISTDateStr(o.createdAt || o.orderedAt) === dateStr)
    const rev = dayPaid.reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0)
    dailyBreakdown.push({ dateStr, weekday, orders: dayPaid.length, revenue: rev })
  }

  const result = {
    todayRev,
    yesterdayRev,
    dailyBreakdown,
    totalRev,
    totalOrders: orders.length,
    paidOrdersCount: paidOrders.length,
    aov,
    topItem: sortedItems[0] || null,
    slowItem: sortedItems.length > 1 ? sortedItems[sortedItems.length - 1] : null,
    repeatCustomers,
    totalCustomers: Object.keys(custMap).length,
    rejectedCount,
    unavailableCount,
    cached: false,
  }
  METRICS_CACHE.set(restaurantId, { ts: Date.now(), data: result })
  return result
}

function buildDataBackedAnswer(question, m) {
  const q = question.toLowerCase()
  if (q.includes('increas') || q.includes('grow') || q.includes('trend') || q.includes('decreas')) {
    const days = m.dailyBreakdown || []
    const peak = [...days].sort((a, b) => b.revenue - a.revenue)[0]
    return `Not quite every day—your sales peaked on **${peak?.weekday || peak?.dateStr}** at **₹${peak?.revenue ?? 0}** (${peak?.orders ?? 0} paid orders), and today is at **₹${m.todayRev}** so far. To build steady daily growth, try promoting **${m.topItem ? m.topItem.name : 'your top combo'}** during evening hours!`
  }
  const weekdays = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday']
  const matchedDay = weekdays.find((w) => q.includes(w))
  if (matchedDay) {
    const found = (m.dailyBreakdown || []).find((d) => d.weekday.toLowerCase() === matchedDay)
    if (found) {
      return `${found.weekday} (${found.dateStr}): **₹${found.revenue}** (${found.orders} paid orders).`
    }
  }
  if (q.includes('yesterday') && !q.includes('week') && !q.includes('7') && !q.includes('past')) {
    const y = m.dailyBreakdown?.[1]
    return `Yesterday (${y?.dateStr || ''}): **₹${m.yesterdayRev}** (${y?.orders ?? 0} paid orders).`
  }
  if (q.includes('today') && !q.includes('week') && !q.includes('7') && !q.includes('past')) {
    const t = m.dailyBreakdown?.[0]
    return `Today (${t?.dateStr || ''}): **₹${m.todayRev}** (${t?.orders ?? 0} paid orders).`
  }
  if (q.includes('day') || q.includes('week') || q.includes('past') || q.includes('revenue') || q.includes('sales')) {
    const daysText = (m.dailyBreakdown || [])
      .map((d, i) => {
        const label = i === 0 ? 'Today' : i === 1 ? 'Yesterday' : d.dateStr
        return `- **${label}:** ₹${d.revenue} (${d.orders} paid orders)`
      })
      .join('\n')
    return `**7-Day Revenue Breakdown:**\n${daysText}`
  }
  if (q.includes('repeat') || q.includes('customer')) {
    return `**Customer Retention (Actual Data):**\n- **Total Unique Customers:** ${m.totalCustomers}\n- **Repeat Customers (2+ orders):** ${m.repeatCustomers}\n\n**Next Step:** Use the **Comeback Engine** tab to target customers who haven't ordered in 14+ days.`
  }
  if (q.includes('promote') || q.includes('best') || q.includes('item') || q.includes('menu')) {
    return `**Menu Intelligence (Actual Data):**\n- **Top Seller:** ${m.topItem ? `${m.topItem.name} (${m.topItem.qty} sold, ₹${m.topItem.revenue})` : 'No sales yet'}\n- **Slowest Mover:** ${m.slowItem ? `${m.slowItem.name} (${m.slowItem.qty} sold)` : 'N/A'}\n- **Currently Sold Out:** ${m.unavailableCount} items.\n\n**Next Step:** Bundle your slowest mover with a beverage in **Special Combos** to increase trial.`
  }
  if (q.includes('leak') || q.includes('lost') || q.includes('cancel') || q.includes('reject')) {
    return `**Revenue Leak Detector:**\n- **Rejected/Cancelled Orders:** ${m.rejectedCount}\n- **Unavailable (Sold Out) Menu Items:** ${m.unavailableCount}\n\n**Next Step:** Restock sold-out items quickly and review rejection reasons in **Live Orders**.`
  }
  if (q.includes('marketing') || q.includes('kannada') || q.includes('instagram') || q.includes('strategy')) {
    const dish = m.topItem ? m.topItem.name : 'Special Combo'
    return `**7-Day Marketing Idea for Sharada Cafe:**\n- **Focus Dish:** ${dish}\n- **English Caption:** "Freshly crafted at Sharada Cafe, Siddhartha Layout, Mysore! Order ${dish} today."\n- **Kannada Caption:** "ಶಾರದಾ ಕೆಫೆಯ ವಿಶೇಷ ${dish} ಅನ್ನು ಇಂದು ಸವಿಯಿರಿ! 1082, ವಿನಯ ಮಾರ್ಗ, ಮೈಸೂರು."`
  }
  return `**Sharada Cafe Business Snapshot:**\n- **Today's Revenue:** ₹${m.todayRev} | **Yesterday:** ₹${m.yesterdayRev}\n- **Total Orders:** ${m.totalOrders} (${m.paidOrdersCount} paid) | **AOV:** ₹${m.aov}\n- **Top Item:** ${m.topItem ? m.topItem.name : 'None yet'} | **Repeat Customers:** ${m.repeatCustomers}\n\nAsk me about *yesterday's revenue*, *best-selling items*, *repeat customers*, *revenue leaks*, or *marketing ideas*!`
}

async function askGroqWithMetrics(question, metrics, history = []) {
  const apiKey = process.env.GROQ_API_KEY
  if (!apiKey) return null

  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort(), 8000)
  try {
    const systemPrompt = `You are GROWTH AI, an intelligent, friendly Restaurant Business Consultant for Sharada Cafe (1082, Vinaya Marga, Siddhartha Layout, Mysore, Karnataka).
You combine universal business knowledge (strategy, marketing, branding, pricing, break-even, menu engineering, food waste, staff operations, cash flow) with the restaurant's REAL Firestore metrics below.
Rules:
- Never invent restaurant-specific numbers. Clearly distinguish Actual Data vs. Estimates/Industry Advice.
- Answer directly, conversationally, and practically.
Live Firestore Metrics JSON: ${JSON.stringify(metrics)}`

    const recentHistory = Array.isArray(history)
      ? history.slice(-6).map((m) => ({
          role: m.role === 'assistant' ? 'assistant' : 'user',
          content: String(m.text || m.content || ''),
        }))
      : []

    const res = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${apiKey}`,
      },
      signal: controller.signal,
      body: JSON.stringify({
        model: 'llama-3.3-70b-versatile',
        messages: [
          { role: 'system', content: systemPrompt },
          ...recentHistory,
          { role: 'user', content: question },
        ],
        max_tokens: 600,
        temperature: 0.5,
      }),
    })
    const data = await res.json()
    if (data?.error) console.error('Groq API error:', data.error.message)
    return data?.choices?.[0]?.message?.content || null
  } catch (err) {
    console.error('Groq fetch error:', err.message)
    return null
  } finally {
    clearTimeout(timeout)
  }
}

router.post('/ask', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  const startMs = Date.now()
  try {
    const { question, history = [] } = req.body
    if (!question || !question.trim()) {
      return res.status(400).json({ error: 'Question is required' })
    }

    const restaurantId = req.user.restaurantId || 'saffron-ember'
    const metrics = await gatherRestaurantMetrics(restaurantId)
    const aiAnswer = await askGroqWithMetrics(question.trim(), metrics, history)
    const answer = aiAnswer || buildDataBackedAnswer(question.trim(), metrics)
    const durationMs = Date.now() - startMs

    res.json({ answer, metrics, durationMs, cached: metrics.cached })

    // Non-blocking audit log
    db.collection('growthAuditLogs')
      .add({
        restaurantId,
        uid: req.user.uid,
        email: req.user.email,
        question: question.trim(),
        durationMs,
        createdAt: FieldValue.serverTimestamp(),
      })
      .catch(() => {})
  } catch (err) {
    console.error('Growth AI error:', err)
    res.status(500).json({ error: 'Failed to process Growth AI request' })
  }
})

module.exports = router
