import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams, Link } from 'react-router-dom'
import { doc, onSnapshot } from 'firebase/firestore'
import { db } from '../firebase'
import { useCart } from '../context/CartContext'
import { Banknote, QrCode, CreditCard, RefreshCw, CheckCircle2, Clock, MapPin, AlertTriangle } from 'lucide-react'
import DeliveryMap from '../components/DeliveryMap'

const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:5000'

function formatPhotonAddress(props = {}) {
  return [props.name, props.street, props.district || props.locality, props.city || props.county, props.state, props.postcode]
    .filter(Boolean)
    .join(', ')
}

function haversineKm(lat1, lon1, lat2, lon2) {
  const toRad = (v) => (v * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLon = toRad(lon2 - lon1)
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
}

export default function Checkout() {
  const { items, subtotal, clearCart } = useCart()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()

  const qrTable = searchParams.get('table') || sessionStorage.getItem('tableNumber') || ''
  const [orderType, setOrderType] = useState(qrTable ? 'dine_in' : 'delivery')
  const [tableNumber, setTableNumber] = useState(qrTable)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [address, setAddress] = useState(() => sessionStorage.getItem('deliveryAddress') || '')
  const [deliveryLat, setDeliveryLat] = useState(() => sessionStorage.getItem('deliveryLat') || '')
  const [deliveryLng, setDeliveryLng] = useState(() => sessionStorage.getItem('deliveryLng') || '')
  const [suggestions, setSuggestions] = useState([])
  const [detectingLocation, setDetectingLocation] = useState(false)
  const [zoneConfig, setZoneConfig] = useState({
    latitude: 12.2935,
    longitude: 76.68,
    deliveryRadiusKm: 4,
    extraKmRate: 10,
    deliveryEnabled: true,
  })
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

  const codLabel =
    orderType === 'dine_in'
      ? 'Pay at Restaurant'
      : orderType === 'takeaway'
      ? 'Pay at Pickup'
      : 'Cash on Delivery'

  useEffect(() => {
    const unsub = onSnapshot(doc(db, 'restaurants', 'sharada cafe'), (snap) => {
      if (snap.exists()) {
        const d = snap.data()
        setZoneConfig({
          latitude: Number(d.latitude ?? 12.2935),
          longitude: Number(d.longitude ?? 76.68),
          deliveryRadiusKm: Number(d.freeDeliveryRadiusKm ?? d.deliveryRadiusKm ?? 4),
          extraKmRate: Number(d.extraKmRate ?? 10),
          deliveryEnabled: d.deliveryEnabled !== false,
        })
      }
    })
    return () => unsub()
  }, [])

  const distanceKm = useMemo(() => {
    if (orderType !== 'delivery') return 0
    const lat = Number(deliveryLat)
    const lng = Number(deliveryLng)
    if (!deliveryLat || !deliveryLng || !Number.isFinite(lat) || !Number.isFinite(lng)) return null
    return haversineKm(zoneConfig.latitude, zoneConfig.longitude, lat, lng)
  }, [orderType, deliveryLat, deliveryLng, zoneConfig])

  const additionalDistanceKm =
    orderType === 'delivery' && distanceKm !== null
      ? Math.max(0, Math.ceil(distanceKm - zoneConfig.deliveryRadiusKm))
      : 0
  const deliveryCharge = orderType === 'delivery' ? additionalDistanceKm * zoneConfig.extraKmRate : 0
  const tax = Math.round(computedSubtotal * 0.05 * 100) / 100
  const total = Math.round((computedSubtotal + tax + deliveryCharge) * 100) / 100

  const isDeliveryEligible =
    orderType !== 'delivery' || (zoneConfig.deliveryEnabled && distanceKm !== null)

  const detectLocation = () => {
    if (!navigator.geolocation) {
      setError('Geolocation is not supported by your browser. Please enter your address and click Verify Address.')
      return
    }
    setError('')
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        setDeliveryLat(String(lat))
        setDeliveryLng(String(lng))
        sessionStorage.setItem('deliveryLat', String(lat))
        sessionStorage.setItem('deliveryLng', String(lng))
        try {
          const res = await fetch(`https://photon.komoot.io/reverse?lat=${lat}&lon=${lng}`)
          const data = await res.json()
          const feat = data?.features?.[0]
          if (feat?.properties) {
            const formatted = formatPhotonAddress(feat.properties)
            if (formatted) {
              setAddress(formatted)
              sessionStorage.setItem('deliveryAddress', formatted)
            }
          }
        } catch {
          // Keep coordinates internally even if reverse geocoding fails
        }
      },
      () => setError('Location permission denied. Please type your address and click Verify Address.')
    )
  }

  const geocodeManualAddress = async () => {
    if (!address.trim()) return
    setError('')
    try {
      const res = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(address)}`
      )
      const results = await res.json()
      if (results && results.length > 0) {
        setDeliveryLat(results[0].lat)
        setDeliveryLng(results[0].lon)
        sessionStorage.setItem('deliveryLat', results[0].lat)
        sessionStorage.setItem('deliveryLng', results[0].lon)
        sessionStorage.setItem('deliveryAddress', address)
      } else {
        setError('Could not locate that address. Please include area/city (e.g. Siddhartha Layout, Mysore).')
      }
    } catch {
      setError('Address lookup failed. Please try Use My Current Location.')
    }
  }

  useEffect(() => {
    if (orderType !== 'delivery' || address.trim().length < 3) {
      setSuggestions([])
      return
    }
    const timer = setTimeout(async () => {
      try {
        const res = await fetch(
          `https://photon.komoot.io/api/?q=${encodeURIComponent(address)}&lat=${zoneConfig.latitude}&lon=${zoneConfig.longitude}&limit=6`
        )
        const data = await res.json()
        const features = Array.isArray(data?.features) ? data.features : []
        setSuggestions(
          features.map((f, idx) => ({
            place_id: f.properties?.osm_id || idx,
            display_name: formatPhotonAddress(f.properties),
            lat: String(f.geometry?.coordinates?.[1] ?? ''),
            lon: String(f.geometry?.coordinates?.[0] ?? ''),
          }))
        )
      } catch {
        setSuggestions([])
      }
    }, 400)
    return () => clearTimeout(timer)
  }, [address, orderType, zoneConfig.latitude, zoneConfig.longitude])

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
    if (orderType === 'delivery' && (!deliveryLat || !deliveryLng)) {
      setError('Please click "Use My Current Location" or "Verify Typed Address" to check delivery availability.')
      return
    }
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
            deliveryLat: orderType === 'delivery' ? Number(deliveryLat) : null,
            deliveryLng: orderType === 'delivery' ? Number(deliveryLng) : null,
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
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'delivery', label: 'Home Delivery' },
                { id: 'dine_in', label: 'Dine-In' },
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
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-mono uppercase text-muted">Delivery Address & Zone</label>
                <button
                  type="button"
                  onClick={detectLocation}
                  disabled={detectingLocation}
                  className="flex items-center gap-1.5 text-xs font-mono text-gold-dark hover:underline disabled:opacity-50"
                >
                  <MapPin className="w-3.5 h-3.5" />
                  {detectingLocation ? 'Detecting...' : 'Use My Current Location'}
                </button>
              </div>
              <div className="relative">
                <textarea
                  required
                  rows={2}
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full px-4 py-2.5 rounded-xl border border-ink/15 bg-surface text-sm"
                  placeholder="House/Flat no, Street, Area, Mysore"
                />
                {suggestions.length > 0 && (
                  <ul className="absolute left-0 right-0 mt-1 bg-white border border-ink/15 rounded-2xl shadow-lg z-30 max-h-48 overflow-y-auto divide-y divide-ink/5">
                    {suggestions.map((s) => {
                      const dKm =
                        s.lat && s.lon
                          ? haversineKm(zoneConfig.latitude, zoneConfig.longitude, Number(s.lat), Number(s.lon))
                          : null
                      const inZone = dKm !== null && dKm <= zoneConfig.deliveryRadiusKm
                      return (
                        <li key={s.place_id}>
                          <button
                            type="button"
                            onClick={() => {
                              if (s.isGooglePlace && window.google?.maps?.places) {
                                const placesService = new window.google.maps.places.PlacesService(
                                  document.createElement('div')
                                )
                                placesService.getDetails(
                                  { placeId: s.place_id, fields: ['formatted_address', 'geometry'] },
                                  (place, status) => {
                                    if (
                                      status === window.google.maps.places.PlacesServiceStatus.OK &&
                                      place?.geometry?.location
                                    ) {
                                      const lat = String(place.geometry.location.lat())
                                      const lng = String(place.geometry.location.lng())
                                      const addr = place.formatted_address || s.display_name
                                      setAddress(addr)
                                      setDeliveryLat(lat)
                                      setDeliveryLng(lng)
                                      sessionStorage.setItem('deliveryAddress', addr)
                                      sessionStorage.setItem('deliveryLat', lat)
                                      sessionStorage.setItem('deliveryLng', lng)
                                    }
                                    setSuggestions([])
                                  }
                                )
                              } else {
                                setAddress(s.display_name)
                                setDeliveryLat(s.lat)
                                setDeliveryLng(s.lon)
                                sessionStorage.setItem('deliveryAddress', s.display_name)
                                sessionStorage.setItem('deliveryLat', s.lat)
                                sessionStorage.setItem('deliveryLng', s.lon)
                                setSuggestions([])
                              }
                            }}
                            className="w-full text-left px-4 py-2.5 text-xs hover:bg-cream transition-colors flex items-center justify-between gap-3"
                          >
                            <span className="line-clamp-2">{s.display_name}</span>
                            {dKm !== null && (
                              <span
                                className={`shrink-0 font-mono text-[10px] px-2 py-0.5 rounded-full ${
                                  inZone ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                                }`}
                              >
                                {dKm.toFixed(1)} km
                              </span>
                            )}
                          </button>
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
              <p className="text-[11px] text-muted">
                Tip: If your exact house/shop name isn&apos;t listed, type your street/layout or tap <strong>Use My Current Location</strong>.
              </p>
              <button
                type="button"
                onClick={geocodeManualAddress}
                className="text-xs font-mono text-ink/70 underline hover:text-ink"
              >
                Verify Typed Address
              </button>
              {deliveryLat && deliveryLng && (
                <DeliveryMap
                  restaurantLat={zoneConfig.latitude}
                  restaurantLng={zoneConfig.longitude}
                  customerLat={deliveryLat}
                  customerLng={deliveryLng}
                />
              )}
              {distanceKm !== null && (
                additionalDistanceKm === 0 ? (
                  <p className="text-xs font-mono text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2">
                    Congratulations! You get FREE DELIVERY. ({distanceKm.toFixed(2)} km • Free up to {zoneConfig.deliveryRadiusKm} km)
                  </p>
                ) : (
                  <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs space-y-0.5">
                    <p className="font-mono font-semibold">
                      Additional delivery charge: ₹{deliveryCharge}
                    </p>
                    <p>
                      Distance: {distanceKm.toFixed(2)} km • Free radius: {zoneConfig.deliveryRadiusKm} km • Extra: {additionalDistanceKm} km (₹{zoneConfig.extraKmRate}/km)
                    </p>
                  </div>
                )
              )}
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
            {orderType === 'delivery' && (
              <div className="flex justify-between text-muted">
                <span>Delivery Charge</span>
                <span>{deliveryCharge === 0 ? 'FREE (₹0)' : `₹${deliveryCharge}`}</span>
              </div>
            )}
            <div className="flex justify-between font-medium text-base pt-2">
              <span>Total Payable</span>
              <span>₹{total}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting || (orderType === 'delivery' && distanceKm !== null && !isDeliveryEligible)}
            className="w-full bg-ink text-cream py-3.5 rounded-full text-sm hover:bg-gold hover:text-ink transition-colors disabled:opacity-50"
          >
            {submitting ? 'Processing...' : `Place Order • ₹${total}`}
          </button>
        </form>
      </div>
    </div>
  )
}
