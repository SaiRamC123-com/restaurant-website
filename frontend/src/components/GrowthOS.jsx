import { useEffect, useMemo, useState } from 'react'
import { collection, addDoc, onSnapshot, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { useAuth } from '../context/AuthContext'
import {
  TrendingUp,
  Megaphone,
  MessageSquareHeart,
  UserCheck,
  IndianRupee,
  Globe,
  Sparkles,
  Check,
  Bot,
  Send,
  Trash2,
} from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

const SUB_TABS = [
  { id: 'ai', label: 'Growth AI', icon: Bot },
  { id: 'intelligence', label: 'Growth Intelligence', icon: TrendingUp },
  { id: 'marketing', label: 'AI Marketing Studio', icon: Megaphone },
  { id: 'reputation', label: 'Reputation Recovery', icon: MessageSquareHeart },
  { id: 'comeback', label: 'Comeback Engine', icon: UserCheck },
  { id: 'profit', label: 'Profit Intelligence', icon: IndianRupee },
  { id: 'presence', label: 'Digital Presence', icon: Globe },
]

const SUGGESTED_QUESTIONS = [
  'What was my revenue yesterday?',
  'Which items should I promote?',
  'How many repeat customers do I have?',
  'Create a 7-day marketing strategy in English & Kannada.',
  'Where are my revenue leaks?',
]

export default function GrowthOS({ orders = [], menuItems = [] }) {
  const { getToken } = useAuth()
  const [subTab, setSubTab] = useState('ai')
  const [campaigns, setCampaigns] = useState([])
  const [campaignDish, setCampaignDish] = useState('')
  const [campaignLang, setCampaignLang] = useState('en')
  const [costInputs, setCostInputs] = useState({})
  const [chatInput, setChatInput] = useState('')
  const [chatLoading, setChatLoading] = useState(false)
  const [messages, setMessages] = useState([
    {
      role: 'assistant',
      text: 'Hello! I am **GROWTH AI**, your Intelligent Restaurant Business Manager for Sharada Cafe. Ask me about yesterday’s revenue, best-selling dishes, repeat customers, or marketing ideas.',
    },
  ])

  useEffect(() => {
    const unsub = onSnapshot(collection(db, 'growthCampaigns'), (snap) => {
      setCampaigns(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return () => unsub()
  }, [])

  const paidOrders = useMemo(
    () =>
      orders.filter(
        (o) =>
          (o.paymentStatus === 'paid' || o.paymentStatus === 'successful') &&
          o.orderStatus !== 'cancelled' &&
          o.orderStatus !== 'rejected'
      ),
    [orders]
  )

  const itemStats = useMemo(() => {
    const map = {}
    orders.forEach((o) => {
      ;(o.items || []).forEach((i) => {
        const key = i.name || 'Item'
        if (!map[key]) map[key] = { name: key, qty: 0, revenue: 0 }
        map[key].qty += Number(i.qty || 1)
        map[key].revenue += Number(i.lineTotal || Number(i.price || 0) * Number(i.qty || 1))
      })
    })
    return Object.values(map).sort((a, b) => b.qty - a.qty)
  }, [orders])

  const peakHour = useMemo(() => {
    const hours = {}
    orders.forEach((o) => {
      const ts = o.createdAt || o.orderedAt
      if (!ts) return
      const d = ts.toDate ? ts.toDate() : new Date(ts)
      if (Number.isNaN(d.getTime())) return
      const h = new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        hour: '2-digit',
        hour12: true,
      }).format(d)
      hours[h] = (hours[h] || 0) + 1
    })
    const top = Object.entries(hours).sort((a, b) => b[1] - a[1])[0]
    return top ? `${top[0]} (${top[1]} orders)` : 'Insufficient data'
  }, [orders])

  const aov = paidOrders.length
    ? Math.round(
        paidOrders.reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0) /
          paidOrders.length
      )
    : 0

  const customerFrequency = useMemo(() => {
    const map = {}
    const now = Date.now()
    orders.forEach((o) => {
      const key = o.customerPhone || o.phone || o.customerName || o.id
      const ts = o.createdAt || o.orderedAt
      const ms = ts?.toDate ? ts.toDate().getTime() : ts ? new Date(ts).getTime() : now
      if (!map[key]) {
        map[key] = {
          name: o.customerName || 'Guest',
          phone: o.customerPhone || o.phone || '—',
          count: 0,
          lastMs: ms,
        }
      }
      map[key].count += 1
      if (ms > map[key].lastMs) map[key].lastMs = ms
    })
    return Object.values(map).map((c) => ({
      ...c,
      daysSince: Math.floor((now - c.lastMs) / (1000 * 60 * 60 * 24)),
    }))
  }, [orders])

  const lapsedCustomers = customerFrequency.filter((c) => c.daysSince >= 14)

  const handleSaveCampaign = async (e) => {
    e.preventDefault()
    const dish = campaignDish || itemStats[0]?.name || 'Special Combo'
    const caption =
      campaignLang === 'kn'
        ? `ಶಾರದಾ ಕೆಫೆಯ ವಿಶೇಷ ${dish} ಅನ್ನು ಇಂದು ಸವಿಯಿರಿ! 1082, ವಿನಯ ಮಾರ್ಗ, ಮೈಸೂರು.`
        : `Craving something unforgettable? Try ${dish} at Sharada Cafe, Siddhartha Layout, Mysore!`
    await addDoc(collection(db, 'growthCampaigns'), {
      restaurantId: 'saffron-ember',
      dish,
      language: campaignLang,
      caption,
      status: 'approved',
      createdAt: serverTimestamp(),
    })
    setCampaignDish('')
  }

  const askGrowthAI = async (questionText) => {
    const q = (questionText || chatInput).trim()
    if (!q || chatLoading) return
    setMessages((prev) => [...prev, { role: 'user', text: q }])
    if (!questionText) setChatInput('')
    setChatLoading(true)
    try {
      const token = await getToken()
      const res = await fetch(`${API_BASE}/api/growth-ai/ask`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ question: q, history: messages.slice(-6) }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Failed to get response')
      setMessages((prev) => [...prev, { role: 'assistant', text: data.answer }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', text: `Unable to reach Growth AI: ${err.message}` },
      ])
    } finally {
      setChatLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-purple-700 flex items-center gap-1.5">
          <Sparkles className="w-3.5 h-3.5" /> Restaurant Growth OS
        </p>
        <h1 className="font-display text-3xl mt-1">Growth &amp; Intelligence Suite</h1>
      </div>

      {/* Daily Growth Briefing */}
      <div className="bg-gradient-to-r from-purple-50 via-white to-cream/50 border border-purple-200 rounded-2xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-wider text-purple-800">
            Daily Growth Briefing
          </p>
          <p className="text-sm text-ink mt-1">
            <strong>Top Dish:</strong> {itemStats[0] ? `${itemStats[0].name} (${itemStats[0].qty} sold)` : 'No orders yet'} •{' '}
            <strong>AOV:</strong> ₹{aov} •{' '}
            <strong>Lapsed (14d+):</strong> {lapsedCustomers.length} customers
          </p>
        </div>
        <span className="font-mono text-[11px] text-muted">Live Firestore Data</span>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-2">
        {SUB_TABS.map((t) => {
          const Icon = t.icon
          const active = subTab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setSubTab(t.id)}
              className={`flex items-center gap-2 px-4 py-2 rounded-full text-xs font-mono uppercase border transition-colors ${
                active ? 'bg-ink text-cream border-ink' : 'bg-white border-ink/15 hover:bg-cream'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          )
        })}
      </div>

      {subTab === 'ai' && (
        <div className="bg-white border border-purple-200 rounded-3xl overflow-hidden flex flex-col h-[540px]">
          <div className="bg-purple-950 text-white px-6 py-4 flex items-center justify-between">
            <div>
              <h2 className="font-display text-xl flex items-center gap-2">
                <Bot className="w-5 h-5 text-purple-300" /> GROWTH AI
              </h2>
              <p className="text-xs text-purple-200">Your Intelligent Restaurant Business Manager</p>
            </div>
            <button
              onClick={() =>
                setMessages([
                  {
                    role: 'assistant',
                    text: 'New conversation started. Ask me anything about Sharada Cafe!',
                  },
                ])
              }
              className="flex items-center gap-1 text-xs font-mono uppercase px-3 py-1.5 rounded-full border border-purple-400/40 hover:bg-purple-900"
            >
              <Trash2 className="w-3.5 h-3.5" /> Clear
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-5 space-y-4 bg-surface">
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm whitespace-pre-line ${
                    m.role === 'user'
                      ? 'bg-purple-900 text-white'
                      : 'bg-purple-50 border border-purple-100 text-ink'
                  }`}
                >
                  {m.text}
                </div>
              </div>
            ))}
            {chatLoading && (
              <p className="text-xs font-mono text-purple-700">Analyzing live restaurant data...</p>
            )}
          </div>

          <div className="px-4 py-2 border-t border-ink/10 flex gap-2 overflow-x-auto scrollbar-none bg-white">
            {SUGGESTED_QUESTIONS.map((q) => (
              <button
                key={q}
                onClick={() => askGrowthAI(q)}
                className="shrink-0 text-[11px] px-3 py-1.5 rounded-full bg-purple-50 text-purple-900 border border-purple-200 hover:bg-purple-100"
              >
                {q}
              </button>
            ))}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault()
              askGrowthAI()
            }}
            className="p-4 border-t border-ink/10 flex gap-2 bg-white"
          >
            <input
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="Ask Growth AI about sales, menu, customers, or marketing..."
              className="flex-1 px-4 py-2.5 rounded-full border border-ink/15 text-sm focus:outline-none focus:border-purple-700"
            />
            <button
              type="submit"
              disabled={chatLoading}
              className="px-5 py-2.5 rounded-full bg-purple-900 text-white text-xs font-mono uppercase flex items-center gap-1.5 hover:bg-purple-800 disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" /> Send
            </button>
          </form>
        </div>
      )}

      {subTab === 'intelligence' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <p className="font-mono text-xs uppercase text-muted">Peak Business Hour</p>
              <p className="font-body font-semibold text-xl mt-1">{peakHour}</p>
            </div>
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <p className="font-mono text-xs uppercase text-muted">Average Order Value</p>
              <p className="font-body font-semibold text-xl mt-1">₹{aov}</p>
            </div>
            <div className="bg-white border border-ink/10 rounded-2xl p-5">
              <p className="font-mono text-xs uppercase text-muted">Top Performing Dish</p>
              <p className="font-body font-semibold text-xl mt-1">
                {itemStats[0] ? `${itemStats[0].name} (${itemStats[0].qty})` : 'No orders yet'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-3">
            <h2 className="font-display text-xl">Actionable Recommendations (Data-Backed)</h2>
            {itemStats.length === 0 ? (
              <p className="text-sm text-muted">Place genuine orders to unlock real-time recommendations.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                <li className="p-3 rounded-xl bg-cream/50 border border-ink/5">
                  <strong>Promote Top Seller:</strong> {itemStats[0].name} leads with {itemStats[0].qty} orders (₹{itemStats[0].revenue}). Feature it in combos to lift AOV above ₹{aov}.
                </li>
                {itemStats.length > 2 && (
                  <li className="p-3 rounded-xl bg-cream/50 border border-ink/5">
                    <strong>Boost Slow Mover:</strong> {itemStats[itemStats.length - 1].name} has only {itemStats[itemStats.length - 1].qty} orders. Consider pairing it with a beverage or running a limited offer.
                  </li>
                )}
              </ul>
            )}
          </div>
        </div>
      )}

      {subTab === 'marketing' && (
        <div className="space-y-6">
          <form onSubmit={handleSaveCampaign} className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
            <h2 className="font-display text-xl">AI Marketing Studio (English &amp; Kannada)</h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <input
                placeholder={`Dish to promote (default: ${itemStats[0]?.name || 'Special Combo'})`}
                value={campaignDish}
                onChange={(e) => setCampaignDish(e.target.value)}
                className="px-4 py-2 rounded-xl border border-ink/15 text-sm"
              />
              <select
                value={campaignLang}
                onChange={(e) => setCampaignLang(e.target.value)}
                className="px-4 py-2 rounded-xl border border-ink/15 text-sm bg-white"
              >
                <option value="en">English Caption</option>
                <option value="kn">Kannada Caption (ಕನ್ನಡ)</option>
              </select>
              <button
                type="submit"
                className="bg-ink text-cream rounded-xl py-2 text-xs font-mono uppercase hover:bg-gold hover:text-ink"
              >
                Generate &amp; Approve
              </button>
            </div>
          </form>

          <div className="space-y-3">
            {campaigns.map((c) => (
              <div key={c.id} className="bg-white border border-ink/10 rounded-2xl p-5 flex justify-between items-start gap-4">
                <div>
                  <p className="font-mono text-xs uppercase text-gold-dark">{c.dish} • {c.language?.toUpperCase()}</p>
                  <p className="text-sm mt-1">{c.caption}</p>
                </div>
                <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-mono uppercase">
                  <Check className="w-3 h-3" /> {c.status}
                </span>
              </div>
            ))}
            {campaigns.length === 0 && <p className="text-sm text-muted">No approved campaigns yet.</p>}
          </div>
        </div>
      )}

      {subTab === 'reputation' && (
        <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-2">
          <h2 className="font-display text-xl">Reputation Recovery</h2>
          <p className="text-sm text-muted">
            Connect your Google Business Profile API credentials in backend environment variables to sync live customer reviews and generate personalized responses.
          </p>
        </div>
      )}

      {subTab === 'comeback' && (
        <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl">Customer Comeback Engine</h2>
          <p className="text-xs text-muted">
            Customers who haven&apos;t ordered in 14+ days: <strong>{lapsedCustomers.length}</strong>
          </p>
          <div className="space-y-2 text-sm">
            {lapsedCustomers.slice(0, 10).map((c, idx) => (
              <div key={idx} className="flex justify-between border-b border-ink/5 pb-2">
                <span>{c.name} ({c.phone})</span>
                <span className="font-mono text-xs text-muted">{c.daysSince} days ago • {c.count} orders</span>
              </div>
            ))}
            {lapsedCustomers.length === 0 && (
              <p className="text-sm text-muted">All active customers have ordered within the last 14 days.</p>
            )}
          </div>
        </div>
      )}

      {subTab === 'profit' && (
        <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl">Profit Intelligence</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-ink/10 font-mono text-xs uppercase text-muted">
                <tr>
                  <th className="p-3">Dish</th>
                  <th className="p-3">Selling Price</th>
                  <th className="p-3">Ingredient Cost (₹)</th>
                  <th className="p-3">Gross Margin</th>
                </tr>
              </thead>
              <tbody>
                {menuItems.slice(0, 15).map((m) => {
                  const cost = Number(costInputs[m.id] ?? m.ingredientCost ?? 0)
                  const price = Number(m.price || 0)
                  const margin = price > 0 && cost > 0 ? Math.round(((price - cost) / price) * 100) : null
                  return (
                    <tr key={m.id} className="border-b border-ink/5">
                      <td className="p-3 font-medium">{m.name}</td>
                      <td className="p-3 font-mono">₹{price}</td>
                      <td className="p-3">
                        <input
                          type="number"
                          min="0"
                          placeholder="0"
                          value={costInputs[m.id] ?? ''}
                          onChange={(e) => setCostInputs({ ...costInputs, [m.id]: e.target.value })}
                          className="w-24 px-2 py-1 rounded-lg border border-ink/15 text-xs"
                        />
                      </td>
                      <td className="p-3 font-mono text-xs">
                        {margin !== null ? `${margin}% (₹${price - cost})` : 'Enter cost'}
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {subTab === 'presence' && (
        <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-xl">Digital Presence Analytics</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-xl bg-surface border border-ink/10">
              <p className="font-mono text-xs uppercase text-muted">Direct Orders</p>
              <p className="font-body font-semibold text-2xl mt-1">{orders.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-surface border border-ink/10">
              <p className="font-mono text-xs uppercase text-muted">Verified Paid Orders</p>
              <p className="font-body font-semibold text-2xl mt-1">{paidOrders.length}</p>
            </div>
            <div className="p-4 rounded-xl bg-surface border border-ink/10">
              <p className="font-mono text-xs uppercase text-muted">Active Menu Items</p>
              <p className="font-body font-semibold text-2xl mt-1">{menuItems.filter((i) => !i.isArchived).length}</p>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
