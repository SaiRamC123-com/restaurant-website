import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { useCart } from '../context/CartContext'
import { Banknote, QrCode, CreditCard, RefreshCw, CheckCircle2, Clock } from 'lucide-react'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const qrTable = searchParams.get('table') || sessionStorage.getItem('tableNumber') || ''
  const [orderType, setOrderType] = useState(qrTable ? 'dine_in' : 'delivery')
  const [tableNumber, setTableNumber] = useState(qrTable)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [address, setAddress] = useState('')
  const [paymentMethod, setPaymentMethod] = useState('cash_on_delivery')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  // Dynamic UPI QR state
  const [activeOrderId, setActiveOrderId] = useState(null)
  const [qrData, setQrData] = useState(null)
  const [paymentStatus, setPaymentStatus] = useState('pending')

  const cartItems = items || []
  const computedSubtotal =
    subtotal ?? cartItems.reduce((sum, i) => sum + Number(i.price || 0) * Number(i.qty || 1), 0)
  const tax = Math.round(computedSubtotal * 0.05 * 100) / 100
  const total = Math.round((computedSubtotal + tax) * 100) / 100

  const codLabel =
    orderType === 'dine_in'
      ? 'Pay at Restaurant'
      : orderType === 'takeaway'
      ? 'Pay at Pickup'
      : 'Cash on Delivery'

  // Listen for real-time payment confirmation on activeOrderId
  useEffect(() => {
    if (!activeOrderId) return
    const unsub = onSnapshot(doc(db, 'orders', activeOrderId), (snap) => {
      if (!snap.exists()) return
      const data = snap.data()
      setPaymentStatus(data.paymentStatus || 'pending')
      if (data.paymentStatus === 'paid') {
        if (clearCart) clearCart()
        setTimeout(() => navigate(`/track/${activeOrderId}`), 1500)
      }
    })
    return () => unsub()
  }, [activeOrderId, clearCart, navigate])

  const generateQrForOrder = async (orderId) => {
    setError('')
    const res = await fetch(`${API_BASE}/api/payments/create-qr`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId }),
    })
    const data = await res.json()
    if (!res.ok) throw new Error(data.error || 'Failed to generate UPI QR')
    setQrData(data)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (cartItems.length === 0) return
    setError('')
    setSubmitting(true)

    try {
      let orderId = activeOrderId
      if (!orderId) {
        const res = await fetch(`${API_BASE}/api/orders`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            items: cartItems,
            orderType,
            tableNumber: orderType === 'dine_in' ? Number(tableNumber) || null : null,
            tableId: orderType === 'dine_in' && tableNumber ? `table-${tableNumber}` : null,
            sessionId: sessionStorage.getItem('diningSessionId') || null,
            customerName,
            customerPhone,
            address: orderType === 'delivery' ? address : '',
            paymentMethod,
          }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Failed to place order')
        orderId = data.orderId
        if (data.sessionId) sessionStorage.setItem('diningSessionId', data.sessionId)
      }

      if (paymentMethod === 'cash_on_delivery') {
        if (clearCart) clearCart()
        navigate(`/track/${orderId}`)
        return
      }

      if (paymentMethod === 'upi_qr') {
        setActiveOrderId(orderId)
        await generateQrForOrder(orderId)
        return
      }

      if (paymentMethod === 'online') {
        setActiveOrderId(orderId)
        const res = await fetch(`${API_BASE}/api/payments/create-online`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ orderId }),
        })
        const data = await res.json()
        if (!res.ok) throw new Error(data.error || 'Failed to initiate online payment')

        if (window.Razorpay) {
          const rzp = new window.Razorpay({
            key: data.keyId,
            amount: data.amount,
            currency: data.currency,
            name: 'Saffron & Ember',
            description: `Order #${orderId.slice(-6).toUpperCase()}`,
            order_id: data.razorpayOrderId,
            prefill: { name: customerName, contact: customerPhone },
            theme: { color: '#c9a86a' },
          })
          rzp.open()
        } else {
          setError('Razorpay checkout script not loaded. Please use UPI QR or Cash on Delivery.')
        }
      }
    } catch (err) {
      setError(err.message || 'Could not place order')
    } finally {
      setSubmitting(false)
    }
  }

  if (cartItems.length === 0 && !activeOrderId) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-surface px-6 text-center">
        <h1 className="font-display text-3xl text-ink mb-3">Your cart is empty</h1>
        <Link
          to="/"
          className="bg-ink text-cream px-6 py-3 rounded-full text-sm hover:bg-gold hover:text-ink transition-colors"
        >
          Browse Menu
        </Link>
      </div>
    )
  }

  if (qrData && activeOrderId) {
    return (
      <div className="min-h-screen bg-surface py-24 px-6 flex items-center justify-center">
        <div className="max-w-md w-full bg-white border border-ink/10 rounded-3xl p-8 text-center space-y-5">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold">
            Dynamic UPI QR
          </p>
          <h1 className="font-display text-2xl text-ink">
            Order #{activeOrderId.slice(-6).toUpperCase()}
          </h1>
          <p className="font-display text-3xl text-ink">₹{qrData.amount}</p>

          {paymentStatus === 'paid' ? (
            <div className="py-8 space-y-3">
              <CheckCircle2 className="w-14 h-14 text-emerald-600 mx-auto" />
              <p className="font-medium text-emerald-700">Payment Verified! Redirecting...</p>
            </div>
          ) : (
            <>
              <div className="p-4 bg-surface rounded-2xl border border-ink/10 inline-block">
                <img src={qrData.imageUrl} alt="UPI Payment QR" className="w-52 h-52 mx-auto" />
              </div>
              <div className="flex items-center justify-center gap-2 text-xs text-muted font-mono">
                <Clock className="w-4 h-4 text-gold" />
                <span>Waiting for payment confirmation...</span>
              </div>
              <p className="text-xs text-muted">
                Expires at {new Date(qrData.expiresAt).toLocaleTimeString()}
              </p>
              <button
                type="button"
                onClick={() => generateQrForOrder(activeOrderId)}
                className="w-full flex items-center justify-center gap-2 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Generate New QR
              </button>
            </>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-surface py-24 px-6">
      <div className="max-w-2xl mx-auto bg-white border border-ink/10 rounded-3xl p-8">
        <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-2">
          Saffron & Ember
        </p>
        <h1 className="font-display text-3xl text-ink mb-6">Complete Your Order</h1>

        {error && (
          <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-sm">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <div>
            <label className="block text-xs font-mono uppercase text-muted mb-2">Order Type</label>
            <div className="grid grid-cols-3 gap-2">
              {[
                { id: 'dine_in', label: 'Dine-In' },
                { id: 'delivery', label: 'Delivery' },
                { id: 'takeaway', label: 'Takeaway' },
              ].map((t) => (
                <button
                  type="button"
                  key={t.id}
                  onClick={() => setOrderType(t.id)}
                  className={`py-2.5 rounded-xl text-sm border ${
                    orderType === t.id
                      ? 'bg-ink text-cream border-ink'
                      : 'border-ink/15 text-ink hover:bg-cream'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {orderType === 'dine_in' && (
            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">Table Number</label>
              <input
                type="number"
                min="1"
                required
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-surface text-sm"
                placeholder="e.g. 5"
              />
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">Your Name</label>
              <input
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-surface text-sm"
                placeholder="Guest Name"
              />
            </div>
            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">Mobile Number</label>
              <input
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-surface text-sm"
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          {orderType === 'delivery' && (
            <div>
              <label className="block text-xs font-mono uppercase text-muted mb-1">Delivery Address</label>
              <textarea
                required
                rows={2}
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-surface text-sm"
                placeholder="House/Flat no, Street, Landmark"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-mono uppercase text-muted mb-2">Payment Method</label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'cash_on_delivery', label: codLabel, icon: Banknote },
                { id: 'upi_qr', label: 'Dynamic UPI QR', icon: QrCode },
                { id: 'online', label: 'Pay Online', icon: CreditCard },
              ].map((p) => {
                const Icon = p.icon
                return (
                  <button
                    type="button"
                    key={p.id}
                    onClick={() => setPaymentMethod(p.id)}
                    className={`p-3 rounded-2xl text-sm border flex flex-col items-center gap-1.5 transition-colors ${
                      paymentMethod === p.id
                        ? 'bg-gold text-ink border-gold font-medium'
                        : 'border-ink/15 text-ink hover:bg-cream'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span>{p.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          <div className="border-t border-ink/10 pt-4 space-y-1 text-sm">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span>₹{computedSubtotal}</span>
            </div>
            <div className="flex justify-between text-muted">
              <span>GST (5%)</span>
              <span>₹{tax}</span>
            </div>
            <div className="flex justify-between font-medium text-base pt-2">
              <span>Total Payable</span>
              <span>₹{total}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full bg-ink text-cream py-3.5 rounded-full text-sm hover:bg-gold hover:text-ink transition-colors disabled:opacity-50"
          >
            {submitting ? 'Processing...' : `Place Order • ₹${total}`}
          </button>
        </form>
      </div>
    </div>
  )
}
