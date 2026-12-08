import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { CheckCircle2, Clock, ChefHat, Utensils, Printer, Download, Volume2, VolumeX, Sparkles, XCircle } from 'lucide-react'
import FlowerShower from '../components/FlowerShower'
import { speakThankYou, stopSpeaking } from '../utils/voice'

const STEPS = [
  { key: 'new', label: 'Order Placed', icon: Clock },
  { key: 'accepted', label: 'Accepted', icon: CheckCircle2 },
  { key: 'preparing', label: 'Preparing', icon: ChefHat },
  { key: 'ready', label: 'Ready', icon: Utensils },
  { key: 'served', label: 'Served / Completed', icon: CheckCircle2 },
]

export default function OrderTracking() {
  const { orderId } = useParams()
  const [order, setOrder] = useState(null)
  const [invoice, setInvoice] = useState(null)
  const [loading, setLoading] = useState(true)
  const [showShower, setShowShower] = useState(false)
  const [muted, setMuted] = useState(false)

  useEffect(() => {
    if (!orderId) return
    const unsubOrder = onSnapshot(doc(db, 'orders', orderId), (snap) => {
      if (snap.exists()) {
        setOrder({ id: snap.id, ...snap.data() })
      }
      setLoading(false)
    })
    const unsubInvoice = onSnapshot(doc(db, 'invoices', orderId), (snap) => {
      if (snap.exists()) {
        setInvoice({ id: snap.id, ...snap.data() })
      }
    })
    return () => {
      unsubOrder()
      unsubInvoice()
    }
  }, [orderId])

  useEffect(() => {
    if (!order || !orderId) return
    const isConfirmed =
      order.paymentMethod === 'cash_on_delivery' ||
      order.paymentStatus === 'paid' ||
      order.orderStatus === 'confirmed'

    const key = `celebrated_${orderId}`
    if (isConfirmed && !sessionStorage.getItem(key)) {
      sessionStorage.setItem(key, '1')
      setShowShower(true)
      if (!muted) speakThankYou()
    }
    return () => stopSpeaking()
  }, [order, orderId, muted])

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <p className="font-mono text-sm text-muted">Loading order status...</p>
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-3xl text-ink mb-2">Order Not Found</h1>
        <Link to="/" className="mt-4 text-sm text-gold underline">
          Return to Menu
        </Link>
      </div>
    )
  }

  const currentStatus = order.orderStatus || order.status || 'new'

  if (currentStatus === 'rejected') {
    return (
      <div className="min-h-screen bg-surface py-24 px-6 flex items-center justify-center">
        <div className="max-w-lg w-full bg-white border border-rose-200 rounded-3xl p-8 text-center space-y-5">
          <div className="w-14 h-14 rounded-full bg-rose-50 text-rose-700 flex items-center justify-center mx-auto">
            <XCircle className="w-8 h-8" />
          </div>
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-rose-700 mb-2">
              Order #{order.id.slice(-6).toUpperCase()} • {order.orderType === 'delivery' ? 'Home Delivery' : 'Dine-In'}
            </p>
            <h1 className="font-display text-3xl text-ink mb-2">
              We&apos;re Sorry! Your order couldn&apos;t be accepted.
            </h1>
            <p className="text-sm text-muted">
              Unfortunately, Sharada Cafe is unable to fulfill this order right now.
            </p>
          </div>

          {order.rejectionReason && (
            <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 text-sm text-rose-900">
              <p className="font-mono text-[11px] uppercase tracking-wider text-rose-700 mb-1">
                Reason from Restaurant
              </p>
              <p className="font-medium">{order.rejectionReason}</p>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            <Link
              to="/"
              className="px-6 py-2.5 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink transition-colors"
            >
              Explore Menu
            </Link>
            <Link
              to="/#reserve"
              className="px-6 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream transition-colors"
            >
              Contact Restaurant
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const activeIdx = Math.max(
    0,
    STEPS.findIndex((s) => s.key === (currentStatus === 'completed' ? 'served' : currentStatus))
  )

  const billItems = invoice?.itemsSnapshot || order.items || []
  const subtotal = invoice?.subtotal ?? order.subtotal ?? 0
  const tax = invoice?.taxBreakdown?.gstAmount ?? order.tax ?? 0
  const discount = invoice?.discount ?? order.discount ?? 0
  const totalAmount = invoice?.totalAmount ?? order.totalAmount ?? subtotal
  const payStatus = invoice?.paymentStatus || order.paymentStatus || 'pending'
  const payMethod = invoice?.paymentMethod || order.paymentMethod || 'cash_on_delivery'

  return (
    <div className="min-h-screen bg-surface py-24 px-6">
      <FlowerShower active={showShower} />
      <div className="max-w-2xl mx-auto space-y-6">
        {/* Premium Celebration Banner */}
        <div className="bg-gradient-to-br from-cream via-white to-rose-50/60 border border-gold/30 rounded-3xl p-8 text-center print:hidden">
          <div className="w-12 h-12 rounded-full bg-gold/20 text-purple-900 flex items-center justify-center mx-auto mb-4">
            <Sparkles className="w-6 h-6 text-gold-dark" />
          </div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-purple-800 mb-2">
            THANK YOU FOR ORDERING!
          </p>
          <h1 className="font-display text-3xl text-purple-950 mb-1">
            Your happiness is our recipe.
          </h1>
          <p className="text-sm text-muted mb-5">Your order has been confirmed.</p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              onClick={() => {
                setMuted(false)
                speakThankYou()
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink transition-colors"
            >
              <Volume2 className="w-4 h-4" /> Replay Voice
            </button>
            <button
              onClick={() => {
                setMuted((m) => !m)
                stopSpeaking()
              }}
              className="flex items-center gap-2 px-4 py-2 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream transition-colors"
            >
              <VolumeX className="w-4 h-4" /> {muted ? 'Muted' : 'Mute'}
            </button>
            <Link
              to="/"
              className="px-4 py-2 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream transition-colors"
            >
              Back to Menu
            </Link>
          </div>
        </div>

        {/* Live Status Card */}
        <div className="bg-white border border-ink/10 rounded-3xl p-8 print:hidden">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-2">
            Live Order Tracking
          </p>
          <h1 className="font-display text-3xl text-ink mb-1">Order #{order.id.slice(-6).toUpperCase()}</h1>
          <p className="text-sm text-muted mb-8">
            {order.orderType === 'dine_in' && order.tableNumber
              ? `Dine-In • Table ${order.tableNumber}`
              : (order.orderType || 'dine_in').toUpperCase()}
          </p>

          <div className="space-y-4">
            {STEPS.map((step, idx) => {
              const Icon = step.icon
              const done = idx <= activeIdx
              return (
                <div key={step.key} className="flex items-center gap-4">
                  <div
                    className={`w-9 h-9 rounded-full flex items-center justify-center border ${
                      done ? 'bg-gold text-ink border-gold' : 'bg-surface text-muted border-ink/15'
                    }`}
                  >
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className={`font-body text-sm ${done ? 'text-ink font-medium' : 'text-muted'}`}>
                    {step.label}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* Digital Bill / Invoice */}
        <div className="bg-white border border-ink/10 rounded-3xl p-8">
          <div className="flex flex-wrap justify-between items-start gap-4 border-b border-ink/10 pb-6 mb-6">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-1">
                Sharada Cafe
              </p>
              <p className="text-[11px] text-muted mb-2">
                1082, Vinaya Marga, Near Jain Temple, Siddhartha Layout, Mysore, Karnataka – 570011, India.
              </p>
              <h2 className="font-display text-2xl text-ink">Digital Invoice</h2>
              <p className="font-mono text-xs text-muted mt-1">
                Invoice: {invoice?.invoiceNumber || `SE-${order.id.slice(-6).toUpperCase()}`}
              </p>
              <p className="text-xs text-muted mt-0.5">
                Customer: {invoice?.customerName || order.customerName || 'Guest'}
              </p>
            </div>
            <div className="text-right">
              <span
                className={`inline-block px-3 py-1 rounded-full text-xs font-mono uppercase ${
                  payStatus === 'paid'
                    ? 'bg-emerald-100 text-emerald-800'
                    : payStatus === 'failed'
                    ? 'bg-red-100 text-red-800'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {payStatus}
              </span>
              <p className="text-xs text-muted mt-2 uppercase font-mono">{payMethod}</p>
            </div>
          </div>

          <div className="space-y-2 text-sm mb-6">
            {billItems.map((item, i) => (
              <div key={i} className="flex justify-between">
                <span>
                  {item.qty} × {item.name} <span className="text-muted">(₹{item.price})</span>
                </span>
                <span>₹{item.lineTotal || item.price * item.qty}</span>
              </div>
            ))}
          </div>

          <div className="border-t border-ink/10 pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>₹{subtotal}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>GST (5%)</span>
              <span>₹{tax}</span>
            </div>
            {discount > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount</span>
                <span>-₹{discount}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-base pt-2 border-t border-ink/10">
              <span>Total Payable</span>
              <span>₹{totalAmount}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 mt-6 print:hidden">
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink transition-colors"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-2 px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream transition-colors"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
