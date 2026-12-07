import { useEffect, useState } from 'react'
import { useParams, Link } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { CheckCircle2, Clock, ChefHat, Utensils, Printer, Download } from 'lucide-react'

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
      <div className="max-w-2xl mx-auto space-y-6">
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
                Saffron & Ember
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
