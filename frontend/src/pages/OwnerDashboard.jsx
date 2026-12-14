import { useEffect, useMemo, useRef, useState } from 'react'
import {
  collection,
  onSnapshot,
  orderBy,
  query,
  doc,
  updateDoc,
  addDoc,
  deleteDoc,
  setDoc,
  serverTimestamp,
} from 'firebase/firestore'
import { db, storage } from '../firebase'
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage'
import { useAuth } from '../context/AuthContext'
import { playNotificationSound } from '../utils/sound'
import { speakOrderAlert } from '../utils/voice'
import DigitalInvoiceCard from '../components/DigitalInvoiceCard'
import GrowthOS from '../components/GrowthOS'
import { QRCodeSVG } from 'qrcode.react'
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts'
import {
  LayoutDashboard,
  ShoppingBag,
  UtensilsCrossed,
  Users,
  Receipt,
  BookOpen,
  ChefHat,
  BarChart3,
  UserCog,
  Settings,
  LogOut,
  Printer,
  Plus,
  Trash2,
  Sparkles,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Live Orders', icon: ShoppingBag },
  { id: 'tables', label: 'Table Management', icon: UtensilsCrossed },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'menu', label: 'Menu Management', icon: BookOpen },
  { id: 'kitchen', label: 'Kitchen View', icon: ChefHat },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'growth', label: 'Growth OS', icon: Sparkles },
  { id: 'staff', label: 'Staff', icon: UserCog },
  { id: 'settings', label: 'Settings', icon: Settings },
]

export default function OwnerDashboard() {
  const { profile, logout } = useAuth()
  const [activeTab, setActiveTab] = useState('overview')
  const [orders, setOrders] = useState([])
  const [tables, setTables] = useState([])
  const [customers, setCustomers] = useState([])
  const [menuItems, setMenuItems] = useState([])
  const [invoices, setInvoices] = useState([])
  const [reservations, setReservations] = useState([])
  const [kitchenPhotos, setKitchenPhotos] = useState([])
  const [kitchenPhotoDesc, setKitchenPhotoDesc] = useState('')
  const [kitchenPhotoCat, setKitchenPhotoCat] = useState('Prep Station')
  const [staff, setStaff] = useState([])
  const [invoiceSearch, setInvoiceSearch] = useState('')
  const [invoicePayFilter, setInvoicePayFilter] = useState('all')
  const [invoiceTypeFilter, setInvoiceTypeFilter] = useState('all')
  const [selectedInvoice, setSelectedInvoice] = useState(null)

  // Filters
  const [orderTypeFilter, setOrderTypeFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentMethodFilter, setPaymentMethodFilter] = useState('all')
  const [paymentStatusFilter, setPaymentStatusFilter] = useState('all')
  const [dateFilter, setDateFilter] = useState('today')
  const [customStart, setCustomStart] = useState('')
  const [customEnd, setCustomEnd] = useState('')

  // Forms
  const [newTableNum, setNewTableNum] = useState('')
  const [newMenu, setNewMenu] = useState({
    name: '',
    price: '',
    discountPrice: '',
    category: 'beverages-desserts',
    subCategory: '',
    description: '',
    imageUrl: '',
    isVegetarian: true,
    isAvailable: true,
    isBestseller: false,
    preparationTime: '15 mins',
  })
  const [editingMenuId, setEditingMenuId] = useState(null)
  const [menuSearch, setMenuSearch] = useState('')
  const [menuFilter, setMenuFilter] = useState('active')
  const [uploadProgress, setUploadProgress] = useState(0)
  const [zoneSettings, setZoneSettings] = useState({
    latitude: '12.2935',
    longitude: '76.68',
    deliveryRadiusKm: '4',
    extraKmRate: '10',
    deliveryEnabled: true,
  })
  const [zoneSavedMsg, setZoneSavedMsg] = useState('')
  const [liveAlert, setLiveAlert] = useState(null)
  const [rejectingOrder, setRejectingOrder] = useState(null)
  const [rejectionReason, setRejectionReason] = useState('Restaurant temporarily unavailable.')
  const [customRejectionReason, setCustomRejectionReason] = useState('')
  const [assigningOrder, setAssigningOrder] = useState(null)
  const [deliveryPartnerForm, setDeliveryPartnerForm] = useState({ name: '', phone: '' })

  const prevOrderCount = useRef(0)
  const prevReservationCount = useRef(0)

  useEffect(() => {
    const unsubs = [
      onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        if (list.length > prevOrderCount.current && prevOrderCount.current !== 0) {
          const newest = list[0]
          playNotificationSound()
          if (newest) {
            const isDelivery = newest.orderType === 'delivery'
            const msg = isDelivery
              ? `New home delivery order received from ${newest.customerName || 'Guest'}.`
              : `New dine-in order received${newest.tableNumber ? ` for Table ${newest.tableNumber}` : ''}.`
            speakOrderAlert(msg)
            setLiveAlert({
              id: newest.id,
              orderType: newest.orderType || 'dine_in',
              tableNumber: newest.tableNumber,
              customerName: newest.customerName || 'Guest',
              totalAmount: newest.totalAmount || newest.subtotal || 0,
            })
          }
        }
        prevOrderCount.current = list.length
        setOrders(list)
      }),
      onSnapshot(query(collection(db, 'tables'), orderBy('tableNumber', 'asc')), (snap) => {
        setTables(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'customers'), (snap) => {
        setCustomers(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'menuItems'), (snap) => {
        setMenuItems(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(query(collection(db, 'invoices'), orderBy('createdAt', 'desc')), (snap) => {
        setInvoices(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(query(collection(db, 'reservations'), orderBy('createdAt', 'desc')), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        if (list.length > prevReservationCount.current && prevReservationCount.current !== 0) {
          playNotificationSound()
          const newest = list[0]
          if (newest) {
            speakOrderAlert(`New table reservation received from ${newest.name || 'Guest'}.`)
          }
        }
        prevReservationCount.current = list.length
        setReservations(list)
      }),
      onSnapshot(collection(db, 'kitchenPhotos'), (snap) => {
        setKitchenPhotos(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(collection(db, 'users'), (snap) => {
        setStaff(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
      }),
      onSnapshot(doc(db, 'restaurants', 'saffron-ember'), (snap) => {
        if (snap.exists()) {
          const d = snap.data()
          setZoneSettings({
            latitude: String(d.latitude ?? 17.385044),
            longitude: String(d.longitude ?? 78.486671),
            deliveryRadiusKm: String(d.deliveryRadiusKm ?? 4),
            deliveryEnabled: d.deliveryEnabled !== false,
          })
        }
      }),
    ]
    return () => unsubs.forEach((u) => u())
  }, [])

  const toISTDateString = (ts) => {
    if (!ts) return ''
    const d = ts.toDate ? ts.toDate() : new Date(ts)
    if (Number.isNaN(d.getTime())) return ''
    return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)
  }

  const ordersRef = useRef([])
  useEffect(() => {
    ordersRef.current = orders
  }, [orders])

  useEffect(() => {
    if (!navigator.geolocation) return

    const pushLocation = () => {
      const activeDeliveries = ordersRef.current.filter(
        (o) =>
          o.orderType === 'delivery' &&
          o.deliveryPartner &&
          ['ready', 'served'].includes(o.orderStatus || o.status)
      )
      if (activeDeliveries.length === 0) return

      navigator.geolocation.getCurrentPosition(async (pos) => {
        const lat = pos.coords.latitude
        const lng = pos.coords.longitude
        const needsUpdate = activeDeliveries.some(
          (o) =>
            Math.abs((o.deliveryPartner?.lat || 0) - lat) > 0.0005 ||
            Math.abs((o.deliveryPartner?.lng || 0) - lng) > 0.0005
        )
        if (!needsUpdate) return

        let readable = `${lat.toFixed(4)}, ${lng.toFixed(4)}`
        try {
          const apiBase = import.meta.env.VITE_API_URL || 'http://localhost:5000'
          const res = await fetch(`${apiBase}/api/geocode/reverse?lat=${lat}&lon=${lng}`)
          const data = await res.json()
          const p = data?.features?.[0]?.properties
          if (p) {
            const addr = [p.name, p.street, p.district || p.locality, p.city].filter(Boolean).join(', ')
            if (addr) readable = addr
          }
        } catch {
          // Keep fallback
        }
        for (const o of activeDeliveries) {
          await updateDoc(doc(db, 'orders', o.id), {
            'deliveryPartner.lat': lat,
            'deliveryPartner.lng': lng,
            'deliveryPartner.location': readable,
            'deliveryPartner.updatedAt': serverTimestamp(),
          })
        }
      })
    }

    const timer = setInterval(pushLocation, 15000)
    return () => clearInterval(timer)
  }, [])

  const formatISTDateTime = (ts) => {
    if (!ts) return 'Just now'
    const d = ts.toDate ? ts.toDate() : new Date(ts)
    if (Number.isNaN(d.getTime())) return 'Just now'
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(d)
  }

  const todayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())
  const yesterdayDate = new Date()
  yesterdayDate.setDate(yesterdayDate.getDate() - 1)
  const yesterdayIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(yesterdayDate)
  const sevenDaysAgo = new Date()
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6)
  const sevenDaysAgoIST = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(sevenDaysAgo)
  const monthPrefixIST = todayIST.slice(0, 7)

  const genuineOrders = useMemo(
    () => orders.filter((o) => o.isTest !== true),
    [orders]
  )

  const dateFilteredOrders = useMemo(() => {
    return genuineOrders.filter((o) => {
      if (dateFilter === 'all') return true
      const dStr = toISTDateString(o.createdAt || o.orderedAt)
      if (!dStr) return dateFilter === 'today'
      if (dateFilter === 'today') return dStr === todayIST
      if (dateFilter === 'yesterday') return dStr === yesterdayIST
      if (dateFilter === 'last7') return dStr >= sevenDaysAgoIST && dStr <= todayIST
      if (dateFilter === 'month') return dStr.startsWith(monthPrefixIST)
      if (dateFilter === 'custom') {
        if (customStart && dStr < customStart) return false
        if (customEnd && dStr > customEnd) return false
        return true
      }
      return true
    })
  }, [genuineOrders, dateFilter, todayIST, yesterdayIST, sevenDaysAgoIST, monthPrefixIST, customStart, customEnd])

  const completedPaidOrders = useMemo(
    () =>
      dateFilteredOrders.filter(
        (o) =>
          (o.paymentStatus === 'paid' || o.paymentStatus === 'successful') &&
          o.orderStatus !== 'cancelled' &&
          o.orderStatus !== 'rejected'
      ),
    [dateFilteredOrders]
  )

  const totalRevenue = useMemo(
    () => completedPaidOrders.reduce((sum, o) => sum + Number(o.totalAmount || o.subtotal || 0), 0),
    [completedPaidOrders]
  )

  const pendingOrdersCount = useMemo(
    () =>
      dateFilteredOrders.filter((o) =>
        ['new', 'accepted', 'confirmed', 'preparing', 'ready'].includes(o.orderStatus || o.status || 'new')
      ).length,
    [dateFilteredOrders]
  )

  const activeTablesCount = useMemo(
    () => tables.filter((t) => t.status !== 'available').length,
    [tables]
  )

  const avgOrderValue = completedPaidOrders.length
    ? Math.round(totalRevenue / completedPaidOrders.length)
    : 0

  const bestSellingItems = useMemo(() => {
    const counts = {}
    orders.forEach((o) => {
      ; (o.items || []).forEach((i) => {
        counts[i.name] = (counts[i.name] || 0) + Number(i.qty || 1)
      })
    })
    return Object.entries(counts)
      .map(([name, qty]) => ({ name, qty }))
      .sort((a, b) => b.qty - a.qty)
      .slice(0, 5)
  }, [orders])

  const revenueChartData = useMemo(() => {
    const byType = { dine_in: 0, delivery: 0, takeaway: 0 }
    completedPaidOrders.forEach((o) => {
      const t = o.orderType || 'dine_in'
      byType[t] = (byType[t] || 0) + Number(o.totalAmount || o.subtotal || 0)
    })
    return [
      { name: 'Dine-In', revenue: byType.dine_in },
      { name: 'Delivery', revenue: byType.delivery },
      { name: 'Takeaway', revenue: byType.takeaway },
    ]
  }, [completedPaidOrders])

  const filteredOrders = useMemo(() => {
    return dateFilteredOrders.filter((o) => {
      const typeOk = orderTypeFilter === 'all' || o.orderType === orderTypeFilter
      const st = o.orderStatus || o.status || 'new'
      const statusOk = statusFilter === 'all' || st === statusFilter
      const pmOk = paymentMethodFilter === 'all' || o.paymentMethod === paymentMethodFilter
      const psOk = paymentStatusFilter === 'all' || (o.paymentStatus || 'pending') === paymentStatusFilter
      return typeOk && statusOk && pmOk && psOk
    })
  }, [dateFilteredOrders, orderTypeFilter, statusFilter, paymentMethodFilter, paymentStatusFilter])

  const markCodPaid = async (orderId) => {
    await updateDoc(doc(db, 'orders', orderId), {
      paymentStatus: 'paid',
      collectedBy: profile?.email || 'staff',
      collectedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    await setDoc(
      doc(db, 'invoices', orderId),
      {
        paymentStatus: 'paid',
        verifiedAt: serverTimestamp(),
      },
      { merge: true }
    )
  }

  const confirmRejectOrder = async () => {
    if (!rejectingOrder) return
    const finalReason =
      rejectionReason === 'Other'
        ? customRejectionReason.trim() || 'Unable to fulfill order at this time.'
        : rejectionReason
    await updateDoc(doc(db, 'orders', rejectingOrder.id), {
      orderStatus: 'rejected',
      status: 'rejected',
      rejectionReason: finalReason,
      rejectedAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    setRejectingOrder(null)
    setCustomRejectionReason('')
  }

  const updateOrderStatus = async (id, nextStatus) => {
    await updateDoc(doc(db, 'orders', id), {
      orderStatus: nextStatus,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    })

    if (nextStatus === 'completed') {
      const order = orders.find((o) => o.id === id)
      if (order && (order.paymentStatus === 'paid' || order.paymentStatus === 'successful')) {
        const itemsSnapshot = (order.items || []).map((i) => ({
          id: i.id || '',
          name: i.name,
          price: Number(i.price || 0),
          qty: Number(i.qty || 1),
          lineTotal: Number(i.lineTotal || Number(i.price || 0) * Number(i.qty || 1)),
        }))
        const subtotal = Number(order.subtotal || itemsSnapshot.reduce((s, i) => s + i.lineTotal, 0))
        const gstAmount = Number(order.tax ?? Math.round(subtotal * 0.05 * 100) / 100)
        const totalAmount = Number(order.totalAmount || subtotal + gstAmount)

        await setDoc(
          doc(db, 'invoices', id),
          {
            invoiceId: id,
            invoiceNumber: order.invoiceNumber || `SE-${new Date().getFullYear()}-${id.slice(-6).toUpperCase()}`,
            orderId: id,
            restaurantId: order.restaurantId || 'saffron-ember',
            customerName: order.customerName || 'Guest',
            customerPhone: order.customerPhone || order.phone || '',
            orderType: order.orderType || 'dine_in',
            tableNumber: order.tableNumber || null,
            itemsSnapshot,
            subtotal,
            discount: Number(order.discount || 0),
            taxBreakdown: { gstRate: 0.05, gstAmount },
            totalAmount,
            currency: 'INR',
            paymentMethod: order.paymentMethod || 'cash_on_delivery',
            paymentStatus: order.paymentStatus || 'pending',
            invoiceStatus: 'issued',
            createdAt: order.createdAt || order.orderedAt || serverTimestamp(),
          },
          { merge: true }
        )
      }
    }
  }

  const handleAddTable = async (e) => {
    e.preventDefault()
    if (!newTableNum) return
    const num = Number(newTableNum)
    await setDoc(doc(db, 'tables', `table-${num}`), {
      restaurantId: 'saffron-ember',
      tableNumber: num,
      capacity: 4,
      status: 'available',
      currentSessionId: null,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    })
    setNewTableNum('')
  }

  const handleCloseTableSession = async (table) => {
    if (table.currentSessionId) {
      await updateDoc(doc(db, 'diningSessions', table.currentSessionId), {
        status: 'closed',
        closedAt: serverTimestamp(),
      })
    }
    await updateDoc(doc(db, 'tables', table.id), {
      status: 'available',
      currentSessionId: null,
      customerName: '',
      customerPhone: '',
      updatedAt: serverTimestamp(),
    })
  }

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) return
    setUploadProgress(50)
    const reader = new FileReader()
    reader.onload = (ev) => {
      const img = new Image()
      img.onload = () => {
        const canvas = document.createElement('canvas')
        const maxW = 500
        const scale = Math.min(1, maxW / img.width)
        canvas.width = img.width * scale
        canvas.height = img.height * scale
        canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
        setNewMenu((prev) => ({ ...prev, imageUrl: canvas.toDataURL('image/jpeg', 0.75) }))
        setUploadProgress(0)
      }
      img.src = ev.target.result
    }
    reader.readAsDataURL(file)
  }

  const handleAddMenu = async (e) => {
    e.preventDefault()
    if (!newMenu.name.trim() || Number(newMenu.price) <= 0) return
    const payload = {
      restaurantId: 'saffron-ember',
      name: newMenu.name.trim(),
      price: Number(newMenu.price),
      discountPrice: newMenu.discountPrice ? Number(newMenu.discountPrice) : null,
      category: newMenu.category,
      subCategory: newMenu.subCategory || '',
      description: newMenu.description.trim(),
      imageUrl: newMenu.imageUrl || '/images/paneer-tikka.jpg',
      isVegetarian: Boolean(newMenu.isVegetarian),
      isVeg: Boolean(newMenu.isVegetarian),
      isAvailable: Boolean(newMenu.isAvailable),
      available: Boolean(newMenu.isAvailable),
      isBestseller: Boolean(newMenu.isBestseller),
      preparationTime: newMenu.preparationTime || '15 mins',
      isArchived: false,
      updatedAt: serverTimestamp(),
      updatedBy: profile?.email || 'owner',
    }
    if (editingMenuId) {
      await updateDoc(doc(db, 'menuItems', editingMenuId), payload)
      setEditingMenuId(null)
    } else {
      await addDoc(collection(db, 'menuItems'), {
        ...payload,
        createdAt: serverTimestamp(),
        createdBy: profile?.email || 'owner',
      })
    }
    setNewMenu({
      name: '',
      price: '',
      discountPrice: '',
      category: 'veg-mains',
      description: '',
      imageUrl: '',
      isVegetarian: true,
      isAvailable: true,
      isBestseller: false,
      preparationTime: '15 mins',
    })
    e.target.reset()
  }

  const toggleMenuAvailability = async (item) => {
    const next = !(item.isAvailable ?? item.available ?? true)
    await updateDoc(doc(db, 'menuItems', item.id), {
      available: next,
      isAvailable: next,
      updatedAt: serverTimestamp(),
    })
  }

  const archiveMenuItem = async (id) => {
    await updateDoc(doc(db, 'menuItems', id), {
      isArchived: true,
      available: false,
      isAvailable: false,
      updatedAt: serverTimestamp(),
    })
  }

  const updateStaffRole = async (uid, role) => {
    await updateDoc(doc(db, 'users', uid), { role, updatedAt: serverTimestamp() })
  }

  return (
    <div className="min-h-screen bg-surface text-ink flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-ink text-cream p-6 flex flex-col justify-between shrink-0 print:hidden">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-1">
            Sharada Cafe
          </p>
          <h2 className="font-display text-2xl mb-6">Owner Suite</h2>
          <nav className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon
              const active = activeTab === item.id
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id)}
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-body transition-colors ${active ? 'bg-gold text-ink font-medium' : 'text-cream/80 hover:bg-cream/10'
                    }`}
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </button>
              )
            })}
          </nav>
        </div>
        <div className="pt-6 border-t border-cream/10 mt-6">
          <p className="text-xs text-cream/60 mb-2 truncate">{profile?.email}</p>
          <button
            onClick={logout}
            className="w-full flex items-center gap-2 text-xs font-mono uppercase tracking-wider text-gold hover:text-cream"
          >
            <LogOut className="w-4 h-4" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 sm:p-6 md:p-10 overflow-y-auto">
        {liveAlert && (
          <div
            className={`mb-6 rounded-2xl p-4 border flex flex-wrap items-center justify-between gap-3 ${
              liveAlert.orderType === 'delivery'
                ? 'bg-purple-50 border-purple-200 text-purple-950'
                : 'bg-amber-50 border-amber-200 text-amber-950'
            }`}
          >
            <div>
              <p className="font-mono text-xs uppercase tracking-wider font-semibold">
                {liveAlert.orderType === 'delivery'
                  ? 'New Home Delivery Order Received'
                  : `New Dine-In Order Received${liveAlert.tableNumber ? ` • Table ${liveAlert.tableNumber}` : ''}`}
              </p>
              <p className="text-sm mt-0.5">
                {liveAlert.customerName} • ₹{liveAlert.totalAmount}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => {
                  setActiveTab('orders')
                  setLiveAlert(null)
                }}
                className="px-4 py-1.5 rounded-full bg-ink text-cream text-xs font-mono uppercase"
              >
                View Order
              </button>
              <button
                onClick={() => setLiveAlert(null)}
                className="px-3 py-1.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
              >
                Dismiss
              </button>
            </div>
          </div>
        )}
        {activeTab === 'overview' && (
          <div className="space-y-8">
            <h1 className="font-display text-3xl">Dashboard Overview</h1>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                { label: 'Verified Revenue', value: `₹${totalRevenue}` },
                { label: 'Total Orders', value: orders.length },
                { label: 'Pending Orders', value: pendingOrdersCount },
                { label: 'Active Tables', value: `${activeTablesCount}/${tables.length}` },
                { label: 'Completed Orders', value: completedPaidOrders.length },
                { label: 'Total Customers', value: customers.length },
                { label: 'Avg Order Value', value: `₹${avgOrderValue}` },
              ].map((kpi) => (
                <div key={kpi.label} className="bg-white border border-ink/10 rounded-2xl p-5">
                  <p className="font-mono text-xs uppercase tracking-wider text-muted">{kpi.label}</p>
                  <p className="font-body font-semibold text-2xl mt-2">{kpi.value}</p>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-white border border-ink/10 rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4">Revenue by Order Type</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#c9a86a" radius={[8, 8, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="bg-white border border-ink/10 rounded-2xl p-6">
                <h2 className="font-display text-xl mb-4">Best-Selling Items</h2>
                <div className="space-y-3">
                  {bestSellingItems.map((item) => (
                    <div key={item.name} className="flex justify-between text-sm border-b border-ink/5 pb-2">
                      <span>{item.name}</span>
                      <span className="font-mono text-gold-dark">{item.qty} sold</span>
                    </div>
                  ))}
                  {bestSellingItems.length === 0 && <p className="text-sm text-muted">No sales data yet.</p>}
                </div>
              </div>
            </div>

            {/* Table Reservations */}
            {(() => {
              const upcomingReservations = reservations.filter((r) => !r.date || r.date >= todayIST)
              return (
                <div className="bg-white border border-ink/10 rounded-2xl p-6">
                  <h2 className="font-display text-xl mb-4">
                    Table Reservations ({upcomingReservations.length})
                  </h2>
                  <div className="space-y-3">
                    {upcomingReservations.slice(0, 10).map((r) => (
                      <div key={r.id} className="flex flex-wrap justify-between items-center gap-2 text-sm border-b border-ink/5 pb-2">
                        <div>
                          <span className="font-medium">{r.name || 'Guest'}</span>
                          <span className="text-xs text-muted ml-2">
                            {r.tableNumber ? `Table ${r.tableNumber} • ` : ''}
                            {r.guests ? `${r.guests} guests` : ''} • {r.date || ''} {r.time || ''}
                          </span>
                        </div>
                        <span className="font-mono text-xs text-gold-dark">{r.phone || r.email || 'Reserved'}</span>
                      </div>
                    ))}
                    {upcomingReservations.length === 0 && (
                      <p className="text-sm text-muted">No upcoming table reservations.</p>
                    )}
                  </div>
                </div>
              )
            })()}
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-6 print:hidden">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-3xl">Live Orders</h1>
              <div className="flex flex-wrap gap-3">
                <select
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm font-medium"
                >
                  <option value="today">Today</option>
                  <option value="yesterday">Yesterday</option>
                  <option value="last7">Last 7 Days</option>
                  <option value="month">This Month</option>
                  <option value="all">All History</option>
                  <option value="custom">Custom Range</option>
                </select>
                {dateFilter === 'custom' && (
                  <>
                    <input
                      type="date"
                      value={customStart}
                      onChange={(e) => setCustomStart(e.target.value)}
                      className="px-3 py-2 rounded-full border border-ink/15 bg-white text-sm"
                    />
                    <input
                      type="date"
                      value={customEnd}
                      onChange={(e) => setCustomEnd(e.target.value)}
                      className="px-3 py-2 rounded-full border border-ink/15 bg-white text-sm"
                    />
                  </>
                )}
                <select
                  value={orderTypeFilter}
                  onChange={(e) => setOrderTypeFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Types</option>
                  <option value="dine_in">Dine-In</option>
                  <option value="delivery">Delivery</option>
                  <option value="takeaway">Takeaway</option>
                </select>
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Statuses</option>
                  <option value="new">New</option>
                  <option value="accepted">Accepted</option>
                  <option value="preparing">Preparing</option>
                  <option value="ready">Ready</option>
                  <option value="served">Served</option>
                  <option value="completed">Completed</option>
                </select>
                <select
                  value={paymentMethodFilter}
                  onChange={(e) => setPaymentMethodFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Payment Methods</option>
                  <option value="cash_on_delivery">Cash on Delivery</option>
                  <option value="upi_qr">UPI QR</option>
                  <option value="online">Online</option>
                </select>
                <select
                  value={paymentStatusFilter}
                  onChange={(e) => setPaymentStatusFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Payment Statuses</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {filteredOrders.map((order) => {
                const status = order.orderStatus || order.status || 'new'
                return (
                  <div key={order.id} className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs text-muted">
                            #{order.id.slice(-6).toUpperCase()}
                          </span>
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono uppercase ${
                              order.orderType === 'delivery'
                                ? 'bg-purple-100 text-purple-800'
                                : 'bg-amber-100 text-amber-800'
                            }`}
                          >
                            {order.orderType === 'delivery'
                              ? 'Home Delivery'
                              : `Dine-In${order.tableNumber ? ` • Table ${order.tableNumber}` : ''}`}
                          </span>
                        </div>
                        <h3 className="font-display text-lg">{order.customerName || 'Guest'}</h3>
                        <p className="text-xs text-muted">
                          {order.customerPhone || order.phone} • {formatISTDateTime(order.createdAt || order.orderedAt)}
                        </p>
                        {order.orderType === 'delivery' && order.address && (
                          <div className="text-xs text-ink/80 mt-1 space-y-1">
                            <p><strong>Address:</strong> {order.address}</p>
                            {order.deliveryLat && order.deliveryLng ? (
                              (() => {
                                const toRad = (v) => (v * Math.PI) / 180
                                const R = 6371
                                const dLat = toRad(Number(order.deliveryLat) - Number(zoneSettings.latitude))
                                const dLon = toRad(Number(order.deliveryLng) - Number(zoneSettings.longitude))
                                const a =
                                  Math.sin(dLat / 2) ** 2 +
                                  Math.cos(toRad(Number(zoneSettings.latitude))) *
                                    Math.cos(toRad(Number(order.deliveryLat))) *
                                    Math.sin(dLon / 2) ** 2
                                const distKm = R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
                                const inZone = distKm <= Number(zoneSettings.deliveryRadiusKm)
                                return (
                                  <p className="flex flex-wrap items-center gap-2">
                                    <span className={inZone ? 'text-emerald-700 font-mono' : 'text-rose-700 font-mono'}>
                                      {distKm.toFixed(2)} km • {inZone ? 'Inside Zone' : 'Outside Zone'}
                                    </span>
                                    <a
                                      href={`https://www.google.com/maps/dir/?api=1&origin=${zoneSettings.latitude},${zoneSettings.longitude}&destination=${order.deliveryLat},${order.deliveryLng}`}
                                      target="_blank"
                                      rel="noreferrer"
                                      className="text-gold-dark underline font-mono"
                                    >
                                      Open in Maps
                                    </a>
                                  </p>
                                )
                              })()
                            ) : (
                              <p className="text-muted font-mono">Distance unavailable</p>
                            )}
                          </div>
                        )}
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-mono uppercase ${status === 'new' ? 'bg-amber-200 text-amber-950 font-semibold' : 'bg-cream'}`}>
                        {status === 'new' ? 'NEW ORDER – ACTION REQUIRED' : status}
                      </span>
                    </div>

                    <div className="border-t border-b border-ink/10 py-3 space-y-1 text-sm">
                      {(order.items || []).map((item, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span>
                            {item.qty} × {item.name}
                          </span>
                          <span>₹{item.lineTotal || item.price * item.qty}</span>
                        </div>
                      ))}
                      {(order.paymentStatus === 'paid' || order.paymentStatus === 'successful') && (
                        <button
                          onClick={() => {
                            const existing = invoices.find((i) => i.orderId === order.id || i.id === order.id)
                            if (existing) {
                              setSelectedInvoice(existing)
                            } else {
                              const itemsSnapshot = (order.items || []).map((i) => ({
                                id: i.id || '',
                                name: i.name,
                                price: Number(i.price || 0),
                                qty: Number(i.qty || 1),
                                lineTotal: Number(i.lineTotal || Number(i.price || 0) * Number(i.qty || 1)),
                              }))
                              const sub = Number(order.subtotal || itemsSnapshot.reduce((s, i) => s + i.lineTotal, 0))
                              const gst = Number(order.tax ?? Math.round(sub * 0.05 * 100) / 100)
                              setSelectedInvoice({
                                invoiceNumber: order.invoiceNumber || `SE-${new Date().getFullYear()}-${order.id.slice(-6).toUpperCase()}`,
                                orderId: order.id,
                                customerName: order.customerName || 'Guest',
                                customerPhone: order.customerPhone || order.phone || '',
                                itemsSnapshot,
                                subtotal: sub,
                                taxBreakdown: { gstAmount: gst },
                                totalAmount: Number(order.totalAmount || sub + gst),
                                paymentStatus: order.paymentStatus || 'paid',
                                createdAt: order.createdAt || order.orderedAt,
                              })
                            }
                          }}
                          className="px-3 py-1.5 rounded-full text-xs font-mono uppercase bg-gold text-ink hover:bg-gold-dark flex items-center gap-1"
                        >
                          <Receipt className="w-3.5 h-3.5" /> Digital Bill
                        </button>
                      )}
                    </div>

                    <div className="flex justify-between items-center text-sm font-medium">
                      <span>
                        Total ({order.paymentMethod || 'cash_on_delivery'} • {order.paymentStatus || 'pending'})
                        {order.orderType === 'delivery' && ` • Delivery: ₹${order.deliveryCharge || 0}`}
                      </span>
                      <span>₹{order.totalAmount || order.subtotal}</span>
                    </div>

                    {order.paymentMethod === 'cash_on_delivery' && order.paymentStatus !== 'paid' && (
                      <button
                        onClick={() => markCodPaid(order.id)}
                        className="w-full py-2 rounded-full bg-emerald-700 text-white text-xs font-mono uppercase hover:bg-emerald-800"
                      >
                        Mark Cash Received
                      </button>
                    )}

                    {status === 'new' ? (
                      <div className="grid grid-cols-2 gap-3">
                        <button
                          onClick={() => updateOrderStatus(order.id, 'accepted')}
                          className="py-2.5 rounded-full bg-emerald-700 text-white text-xs font-mono uppercase hover:bg-emerald-800"
                        >
                          Accept Order
                        </button>
                        <button
                          onClick={() => setRejectingOrder(order)}
                          className="py-2.5 rounded-full bg-rose-700 text-white text-xs font-mono uppercase hover:bg-rose-800"
                        >
                          Reject Order
                        </button>
                      </div>
                    ) : null}

                    <div className="flex flex-wrap gap-2">
                      {['accepted', 'preparing', 'ready', 'served', 'completed', 'rejected'].map((st) => (
                        <button
                          key={st}
                          onClick={() => {
                            if (st === 'rejected') {
                              setRejectingOrder(order)
                            } else if (st === 'ready' && order.orderType === 'delivery') {
                              setAssigningOrder(order)
                            } else {
                              updateOrderStatus(order.id, st)
                            }
                          }}
                          className={`px-3 py-1.5 rounded-full text-xs font-mono uppercase border ${status === st
                              ? 'bg-ink text-cream border-ink'
                              : 'border-ink/15 hover:bg-cream'
                            }`}
                        >
                          {st}
                        </button>
                      ))}
                      {(order.paymentStatus === 'paid' || order.paymentStatus === 'successful') && (
                        <button
                          onClick={() => {
                            const existing = invoices.find((i) => i.orderId === order.id || i.id === order.id)
                            if (existing) {
                              setSelectedInvoice(existing)
                            } else {
                              const itemsSnapshot = (order.items || []).map((i) => ({
                                id: i.id || '',
                                name: i.name,
                                price: Number(i.price || 0),
                                qty: Number(i.qty || 1),
                                lineTotal: Number(i.lineTotal || Number(i.price || 0) * Number(i.qty || 1)),
                              }))
                              const sub = Number(order.subtotal || itemsSnapshot.reduce((s, i) => s + i.lineTotal, 0))
                              const gst = Number(order.tax ?? Math.round(sub * 0.05 * 100) / 100)
                              setSelectedInvoice({
                                invoiceNumber: order.invoiceNumber || `SE-${new Date().getFullYear()}-${order.id.slice(-6).toUpperCase()}`,
                                orderId: order.id,
                                customerName: order.customerName || 'Guest',
                                customerPhone: order.customerPhone || order.phone || '',
                                itemsSnapshot,
                                subtotal: sub,
                                taxBreakdown: { gstAmount: gst },
                                totalAmount: Number(order.totalAmount || sub + gst),
                                paymentStatus: order.paymentStatus || 'paid',
                                createdAt: order.createdAt || order.orderedAt,
                              })
                            }
                          }}
                          className="px-3 py-1.5 rounded-full text-xs font-mono uppercase bg-gold text-ink hover:bg-gold-dark flex items-center gap-1"
                        >
                          <Receipt className="w-3.5 h-3.5" /> Digital Bill
                        </button>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeTab === 'tables' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-3xl">Table Management & QR Codes</h1>
              <form onSubmit={handleAddTable} className="flex gap-2">
                <input
                  type="number"
                  min="1"
                  placeholder="Table #"
                  value={newTableNum}
                  onChange={(e) => setNewTableNum(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm w-28"
                />
                <button
                  type="submit"
                  className="bg-ink text-cream px-5 py-2 rounded-full text-sm flex items-center gap-1 hover:bg-gold hover:text-ink"
                >
                  <Plus className="w-4 h-4" /> Add Table
                </button>
              </form>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {tables.map((table) => {
                const qrUrl = `${window.location.origin}/?table=${table.tableNumber}`
                return (
                  <div key={table.id} className="bg-white border border-ink/10 rounded-2xl p-6 flex flex-col items-center text-center">
                    <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-cream mb-3">
                      {table.status}
                    </span>
                    <h3 className="font-display text-2xl mb-1">Table {table.tableNumber}</h3>
                    <p className="text-xs text-muted mb-4">{table.customerName || 'No active guest'}</p>
                    <div className="p-3 bg-surface rounded-xl border border-ink/10 mb-4">
                      <QRCodeSVG value={qrUrl} size={110} />
                    </div>
                    {table.status !== 'available' && (
                      <button
                        onClick={() => handleCloseTableSession(table)}
                        className="w-full py-2 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink mb-2"
                      >
                        Close Session & Free Table
                      </button>
                    )}
                    <button
                      onClick={() => deleteDoc(doc(db, 'tables', table.id))}
                      className="w-full py-2 rounded-full border border-rose-200 text-rose-700 text-xs font-mono uppercase hover:bg-rose-50"
                    >
                      Remove Table
                    </button>
                  </div>
                )
              })}
            </div>
          </div>
        )}

        {activeTab === 'customers' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl">Customer Management</h1>
            <div className="bg-white border border-ink/10 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink/10 font-mono text-xs uppercase text-muted">
                  <tr>
                    <th className="p-4">Name</th>
                    <th className="p-4">Phone</th>
                    <th className="p-4">Total Orders</th>
                    <th className="p-4">Total Spent</th>
                    <th className="p-4">Last Order Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.values(
                    genuineOrders.reduce((acc, o) => {
                      const key = o.customerPhone || o.phone || o.customerName || o.id
                      if (!acc[key]) {
                        acc[key] = {
                          id: key,
                          name: o.customerName || 'Guest',
                          phone: o.customerPhone || o.phone || '—',
                          totalOrders: 0,
                          totalSpent: 0,
                          lastOrderAt: o.createdAt || o.orderedAt,
                        }
                      }
                      acc[key].totalOrders += 1
                      if (o.paymentStatus === 'paid' || o.paymentStatus === 'successful') {
                        acc[key].totalSpent += Number(o.totalAmount || o.subtotal || 0)
                      }
                      return acc
                    }, {})
                  ).map((c) => (
                    <tr key={c.id} className="border-b border-ink/5">
                      <td className="p-4 font-medium">{c.name}</td>
                      <td className="p-4">{c.phone}</td>
                      <td className="p-4">{c.totalOrders}</td>
                      <td className="p-4">₹{c.totalSpent}</td>
                      <td className="p-4 text-xs text-muted">{formatISTDateTime(c.lastOrderAt)}</td>
                    </tr>
                  ))}
                  {genuineOrders.length === 0 && (
                    <tr>
                      <td colSpan={5} className="p-6 text-center text-muted">
                        No customer orders yet.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'billing' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 print:hidden">
              <h1 className="font-display text-3xl">Billing & Digital Invoices</h1>
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Search invoice # or customer..."
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm w-56"
                />
                <select
                  value={invoicePayFilter}
                  onChange={(e) => setInvoicePayFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Payment Status</option>
                  <option value="pending">Pending</option>
                  <option value="paid">Paid</option>
                  <option value="failed">Failed</option>
                  <option value="refunded">Refunded</option>
                </select>
                <select
                  value={invoiceTypeFilter}
                  onChange={(e) => setInvoiceTypeFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="all">All Order Types</option>
                  <option value="dine_in">Dine-In</option>
                  <option value="delivery">Delivery</option>
                  <option value="takeaway">Takeaway</option>
                </select>
              </div>
            </div>

            {/* Daily / Weekly / Monthly Billing Summaries */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 print:hidden">
              {[
                {
                  label: "Today's Billed (Paid)",
                  value: invoices
                    .filter((i) => i.paymentStatus === 'paid' && toISTDateString(i.createdAt) === todayIST)
                    .reduce((s, i) => s + Number(i.totalAmount || 0), 0),
                },
                {
                  label: 'Last 7 Days (Paid)',
                  value: invoices
                    .filter((i) => i.paymentStatus === 'paid' && toISTDateString(i.createdAt) >= sevenDaysAgoIST)
                    .reduce((s, i) => s + Number(i.totalAmount || 0), 0),
                },
                {
                  label: 'This Month (Paid)',
                  value: invoices
                    .filter((i) => i.paymentStatus === 'paid' && toISTDateString(i.createdAt).startsWith(monthPrefixIST))
                    .reduce((s, i) => s + Number(i.totalAmount || 0), 0),
                },
              ].map((s) => (
                <div key={s.label} className="bg-white border border-ink/10 rounded-2xl p-5">
                  <p className="font-mono text-xs uppercase text-muted">{s.label}</p>
                  <p className="font-display text-2xl mt-1">₹{s.value}</p>
                </div>
              ))}
            </div>

            <div className="space-y-4 print:hidden">
              {invoices
                .filter((inv) => {
                  const isPaid = inv.paymentStatus === 'paid' || inv.paymentStatus === 'successful'
                  if (!isPaid) return false
                  const q = invoiceSearch.toLowerCase()
                  const matchQ =
                    !q ||
                    (inv.invoiceNumber || '').toLowerCase().includes(q) ||
                    (inv.customerName || '').toLowerCase().includes(q)
                  const matchPay = invoicePayFilter === 'all' || (inv.paymentStatus || 'pending') === invoicePayFilter
                  const matchType = invoiceTypeFilter === 'all' || inv.orderType === invoiceTypeFilter
                  return matchQ && matchPay && matchType
                })
                .map((inv) => (
                  <div key={inv.id} className="bg-white border border-ink/10 rounded-2xl p-6 flex flex-wrap justify-between items-center gap-4">
                    <div>
                      <p className="font-mono text-xs text-gold-dark uppercase">
                        {inv.invoiceNumber || `SE-${inv.id.slice(-6).toUpperCase()}`} • {inv.orderType || 'dine_in'} • {inv.paymentMethod} • {inv.paymentStatus}
                      </p>
                      <h3 className="font-display text-lg">
                        {inv.customerName || 'Guest'} {inv.customerPhone ? `(${inv.customerPhone})` : ''}
                      </h3>
                      <p className="text-xs text-muted">{formatISTDateTime(inv.createdAt)}</p>
                      <p className="text-sm text-muted mt-1">
                        Subtotal: ₹{inv.subtotal} • Tax: ₹{inv.taxBreakdown?.gstAmount ?? 0} • Total: <strong>₹{inv.totalAmount}</strong>
                      </p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setSelectedInvoice(inv)}
                        className="px-4 py-2 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                      >
                        View / Print
                      </button>
                    </div>
                  </div>
                ))}
              {invoices.length === 0 && <p className="text-muted text-sm">No invoices generated yet.</p>}
            </div>

            {/* Assign Delivery Partner Modal */}
            {assigningOrder && (
              <div className="fixed inset-0 bg-ink/50 z-50 flex items-center justify-center p-4 print:hidden">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    await updateDoc(doc(db, 'orders', assigningOrder.id), {
                      orderStatus: 'ready',
                      status: 'ready',
                      deliveryPartner: {
                        name: deliveryPartnerForm.name.trim(),
                        phone: deliveryPartnerForm.phone.trim(),
                        location: 'Detecting live location...',
                      },
                      updatedAt: serverTimestamp(),
                    })
                    setAssigningOrder(null)
                    setDeliveryPartnerForm({ name: '', phone: '' })
                  }}
                  className="bg-white rounded-3xl max-w-md w-full p-8 space-y-4"
                >
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-gold-dark mb-1">
                      Ready for Delivery
                    </p>
                    <h2 className="font-display text-2xl text-ink">Assign Delivery Partner</h2>
                  </div>
                  <input
                    required
                    placeholder="Delivery Boy Name"
                    value={deliveryPartnerForm.name}
                    onChange={(e) => setDeliveryPartnerForm({ ...deliveryPartnerForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink/15 text-sm"
                  />
                  <input
                    required
                    placeholder="Phone Number"
                    value={deliveryPartnerForm.phone}
                    onChange={(e) => setDeliveryPartnerForm({ ...deliveryPartnerForm, phone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink/15 text-sm"
                  />
                  <p className="text-xs text-muted">
                    Live GPS location will update automatically every 10 seconds.
                  </p>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                    >
                      Save & Mark Ready
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssigningOrder(null)}
                      className="px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Order Rejection Modal */}
            {rejectingOrder && (
              <div className="fixed inset-0 bg-ink/50 z-50 flex items-center justify-center p-4 print:hidden">
                <div className="bg-white rounded-3xl max-w-md w-full p-8 space-y-5">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-rose-700 mb-1">
                      Confirm Rejection
                    </p>
                    <h2 className="font-display text-2xl text-ink">
                      Reject Order #{rejectingOrder.id.slice(-6).toUpperCase()}?
                    </h2>
                    <p className="text-xs text-muted mt-1">
                      {rejectingOrder.customerName || 'Guest'} •{' '}
                      {rejectingOrder.orderType === 'delivery' ? 'Home Delivery' : 'Dine-In'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-mono uppercase text-muted">
                      Select Rejection Reason
                    </label>
                    {[
                      'Restaurant temporarily unavailable.',
                      'Kitchen operational issue.',
                      'Ingredients unavailable.',
                      'Too many orders.',
                      'Technical issue.',
                      'Other',
                    ].map((r) => (
                      <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name="rejectionReason"
                          checked={rejectionReason === r}
                          onChange={() => setRejectionReason(r)}
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                    {rejectionReason === 'Other' && (
                      <input
                        type="text"
                        placeholder="Enter custom reason..."
                        value={customRejectionReason}
                        onChange={(e) => setCustomRejectionReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-ink/15 text-sm mt-2"
                      />
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={confirmRejectOrder}
                      className="flex-1 py-2.5 rounded-full bg-rose-700 text-white text-xs font-mono uppercase hover:bg-rose-800"
                    >
                      Confirm Rejection
                    </button>
                    <button
                      onClick={() => setRejectingOrder(null)}
                      className="px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Printable Invoice Modal */}
            {selectedInvoice && (
              <div className="fixed inset-0 bg-ink/50 z-50 flex items-center justify-center p-4 print:static print:bg-white print:p-0">
                <div className="bg-white rounded-3xl max-w-lg w-full p-8 space-y-5 print:rounded-none print:max-w-full">
                  <div className="flex justify-between items-start border-b border-ink/10 pb-4">
                    <div>
                      <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold">Saffron & Ember</p>
                      <h2 className="font-display text-2xl">Digital Invoice</h2>
                      <p className="font-mono text-xs text-muted">{selectedInvoice.invoiceNumber}</p>
                    </div>
                    <span className="px-3 py-1 rounded-full bg-cream text-xs font-mono uppercase">
                      {selectedInvoice.paymentStatus}
                    </span>
                  </div>
                  <div className="text-xs text-muted space-y-1">
                    <p><strong>Customer:</strong> {selectedInvoice.customerName || 'Guest'} ({selectedInvoice.customerPhone || '—'})</p>
                    <p><strong>Date:</strong> {formatISTDateTime(selectedInvoice.createdAt)}</p>
                    <p><strong>Order ID:</strong> {selectedInvoice.orderId}</p>
                  </div>
                  <div className="border-t border-b border-ink/10 py-3 space-y-1.5 text-sm">
                    {(selectedInvoice.itemsSnapshot || []).map((item, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>{item.qty} × {item.name}</span>
                        <span>₹{item.lineTotal || item.price * item.qty}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-sm">
                    <div className="flex justify-between text-muted"><span>Subtotal</span><span>₹{selectedInvoice.subtotal}</span></div>
                    <div className="flex justify-between text-muted"><span>GST (5%)</span><span>₹{selectedInvoice.taxBreakdown?.gstAmount ?? 0}</span></div>
                    <div className="flex justify-between font-medium text-base pt-1"><span>Total</span><span>₹{selectedInvoice.totalAmount}</span></div>
                  </div>
                  <div className="flex gap-3 pt-2 print:hidden">
                    <button
                      onClick={() => window.print()}
                      className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                    >
                      <Printer className="w-4 h-4" /> Print / Download PDF
                    </button>
                    <button
                      onClick={() => setSelectedInvoice(null)}
                      className="px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
                    >
                      Close
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'menu' && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h1 className="font-display text-3xl">Menu Management</h1>
              <div className="flex gap-2">
                <input
                  placeholder="Search dishes..."
                  value={menuSearch}
                  onChange={(e) => setMenuSearch(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                />
                <select
                  value={menuFilter}
                  onChange={(e) => setMenuFilter(e.target.value)}
                  className="px-4 py-2 rounded-full border border-ink/15 bg-white text-sm"
                >
                  <option value="active">Active</option>
                  <option value="unavailable">Unavailable</option>
                  <option value="archived">Archived</option>
                </select>
              </div>
            </div>

            {/* Menu Analytics */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Total Dishes', value: menuItems.length },
                { label: 'Available', value: menuItems.filter((i) => !i.isArchived && (i.isAvailable ?? i.available ?? true)).length },
                { label: 'Unavailable', value: menuItems.filter((i) => !i.isArchived && !(i.isAvailable ?? i.available ?? true)).length },
                { label: 'Archived', value: menuItems.filter((i) => i.isArchived).length },
              ].map((m) => (
                <div key={m.label} className="bg-white border border-ink/10 rounded-2xl p-4">
                  <p className="font-mono text-xs uppercase text-muted">{m.label}</p>
                  <p className="font-body font-semibold text-2xl mt-1">{m.value}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleAddMenu} className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl">{editingMenuId ? 'Edit Dish' : 'Add New Dish'}</h2>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input
                  placeholder="Dish name *"
                  value={newMenu.name}
                  onChange={(e) => setNewMenu({ ...newMenu, name: e.target.value })}
                  className="px-4 py-2 rounded-xl border border-ink/15 text-sm"
                  required
                />
                <input
                  type="number"
                  min="1"
                  placeholder="Price (₹) *"
                  value={newMenu.price}
                  onChange={(e) => setNewMenu({ ...newMenu, price: e.target.value })}
                  className="px-4 py-2 rounded-xl border border-ink/15 text-sm"
                  required
                />
                <select
                  value={newMenu.category}
                  onChange={(e) => setNewMenu({ ...newMenu, category: e.target.value })}
                  className="px-4 py-2 rounded-xl border border-ink/15 text-sm bg-white"
                >
                  {[
                    { id: 'beverages-desserts', label: 'Beverages & Desserts' },
                    { id: 'burgers-sandwiches', label: 'Burgers & Sandwiches' },
                    { id: 'pasta-rolls', label: 'Pasta & Rolls' },
                    { id: 'pizzas-garlic-bread', label: 'Pizzas & Garlic Bread' },
                    { id: 'chinese-starters', label: 'Chinese Starters' },
                    { id: 'noodles-rice', label: 'Noodles & Rice' },
                    { id: 'soups', label: 'Soups' },
                    { id: 'special-combos', label: 'Special Combos' },
                  ].map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                {newMenu.category === 'burgers-sandwiches' && (
                  <select
                    value={newMenu.subCategory}
                    onChange={(e) => setNewMenu({ ...newMenu, subCategory: e.target.value })}
                    className="px-4 py-2 rounded-xl border border-ink/15 text-sm bg-white"
                  >
                    <option value="">Sub-category (optional)</option>
                    <option value="Gourmet Burgers">Gourmet Burgers</option>
                    <option value="Tortilla Rolls">Tortilla Rolls</option>
                    <option value="Grilled Sandwiches">Grilled Sandwiches</option>
                    <option value="Artisan Pasta">Artisan Pasta</option>
                  </select>
                )}
                <div className="flex items-center border border-ink/15 rounded-xl px-4 py-2 bg-white">
                  <input
                    type="number"
                    min="1"
                    placeholder="15"
                    value={String(newMenu.preparationTime || '').replace(/\D/g, '')}
                    onChange={(e) =>
                      setNewMenu({
                        ...newMenu,
                        preparationTime: e.target.value ? `${e.target.value} mins` : '',
                      })
                    }
                    className="w-full text-sm focus:outline-none"
                  />
                  <span className="text-xs font-mono text-muted ml-2">mins</span>
                </div>
              </div>
              <textarea
                rows={2}
                placeholder="Description"
                value={newMenu.description}
                onChange={(e) => setNewMenu({ ...newMenu, description: e.target.value })}
                className="w-full px-4 py-2 rounded-xl border border-ink/15 text-sm"
              />
              <div className="flex flex-wrap items-center gap-4 text-sm">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newMenu.isVegetarian}
                    onChange={(e) => setNewMenu({ ...newMenu, isVegetarian: e.target.checked })}
                  />
                  Vegetarian
                </label>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={newMenu.isAvailable}
                    onChange={(e) => setNewMenu({ ...newMenu, isAvailable: e.target.checked })}
                  />
                  Available
                </label>
                <label className="cursor-pointer px-4 py-2 rounded-xl border border-dashed border-ink/25 bg-surface text-xs font-mono hover:border-gold">
                  {newMenu.imageUrl ? 'Change Photo' : 'Choose Dish Photo'}
                  <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                </label>
                {uploadProgress > 0 && (
                  <span className="text-xs font-mono text-gold-dark">Uploading {uploadProgress}%...</span>
                )}
                {newMenu.imageUrl && (
                  <img
                    src={newMenu.imageUrl}
                    alt="Dish Preview"
                    className="w-20 h-20 rounded-2xl object-cover border border-ink/15 shadow-sm"
                  />
                )}
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  disabled={uploadProgress > 0}
                  className="bg-ink text-cream px-6 py-2.5 rounded-full text-sm hover:bg-gold hover:text-ink disabled:opacity-50"
                >
                  {uploadProgress > 0 ? `Uploading ${uploadProgress}%...` : editingMenuId ? 'Save Changes' : 'Add Dish'}
                </button>
                {editingMenuId && (
                  <button
                    type="button"
                    onClick={() => setEditingMenuId(null)}
                    className="px-5 py-2.5 rounded-full border border-ink/15 text-sm"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {menuItems
                .filter((item) => {
                  const q = menuSearch.toLowerCase()
                  if (q && !(item.name || '').toLowerCase().includes(q)) return false
                  if (menuFilter === 'archived') return item.isArchived === true
                  if (menuFilter === 'unavailable') return !item.isArchived && !(item.isAvailable ?? item.available ?? true)
                  return !item.isArchived
                })
                .map((item) => {
                  const avail = item.isAvailable ?? item.available ?? true
                  return (
                    <div key={item.id} className="bg-white border border-ink/10 rounded-2xl p-4 flex justify-between items-center gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <img
                          src={item.imageUrl || item.image || '/images/paneer-tikka.jpg'}
                          alt={item.name}
                          className="w-14 h-14 rounded-xl object-cover border border-ink/10 shrink-0"
                        />
                        <div className="min-w-0">
                          <h3 className="font-display text-lg truncate">{item.name}</h3>
                          <p className="text-xs text-muted">
                            {item.category} • ₹{item.price}
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingMenuId(item.id)
                            setNewMenu({
                              name: item.name || '',
                              price: String(item.price || ''),
                              discountPrice: item.discountPrice ? String(item.discountPrice) : '',
                              category: item.category || 'Veg Mains',
                              description: item.description || '',
                              imageUrl: item.imageUrl || item.image || '',
                              isVegetarian: item.isVegetarian ?? item.veg ?? true,
                              isAvailable: avail,
                              isBestseller: Boolean(item.isBestseller),
                              preparationTime: item.preparationTime || '15 mins',
                            })
                          }}
                          className="px-3 py-1 rounded-full border border-ink/15 text-xs font-mono"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => toggleMenuAvailability(item)}
                          className={`px-3 py-1 rounded-full text-xs font-mono ${avail ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                            }`}
                        >
                          {avail ? 'Available' : 'Sold Out'}
                        </button>
                        {!item.isArchived && (
                          <button onClick={() => archiveMenuItem(item.id)} title="Archive" className="text-muted hover:text-red-600">
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
            </div>
          </div>
        )}

        {activeTab === 'kitchen' && (
          <div className="space-y-6">
            <div>
              <h1 className="font-display text-3xl">Kitchen View &amp; Photos</h1>
              <p className="text-sm text-muted mt-1">
                Dedicated Kitchen Display is available at <code>/kitchen</code>.
              </p>
            </div>

            <div className="bg-white border border-ink/10 rounded-2xl p-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-xl">Kitchen Photos</h2>
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    placeholder="Category (e.g. Prep Station)"
                    value={kitchenPhotoCat}
                    onChange={(e) => setKitchenPhotoCat(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-ink/15 text-xs"
                  />
                  <input
                    type="text"
                    placeholder="Description..."
                    value={kitchenPhotoDesc}
                    onChange={(e) => setKitchenPhotoDesc(e.target.value)}
                    className="px-3 py-1.5 rounded-xl border border-ink/15 text-xs"
                  />
                  <label className="cursor-pointer bg-ink text-cream px-4 py-2 rounded-full text-xs font-mono uppercase hover:bg-gold hover:text-ink">
                    + Add Photo
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      onChange={(e) => {
                        const file = e.target.files?.[0]
                        if (!file || !file.type.startsWith('image/')) return
                        const reader = new FileReader()
                        reader.onload = (ev) => {
                          const img = new Image()
                          img.onload = async () => {
                            const canvas = document.createElement('canvas')
                            const maxW = 500
                            const scale = Math.min(1, maxW / img.width)
                            canvas.width = img.width * scale
                            canvas.height = img.height * scale
                            canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
                            await addDoc(collection(db, 'kitchenPhotos'), {
                              imageUrl: canvas.toDataURL('image/jpeg', 0.7),
                              category: kitchenPhotoCat.trim() || 'Kitchen',
                              description: kitchenPhotoDesc.trim() || '',
                              createdAt: serverTimestamp(),
                            })
                            setKitchenPhotoDesc('')
                          }
                          img.src = ev.target.result
                        }
                        reader.readAsDataURL(file)
                      }}
                    />
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                {kitchenPhotos.map((p) => (
                  <div key={p.id} className="relative rounded-2xl overflow-hidden border border-ink/10 bg-surface flex flex-col">
                    <div className="relative aspect-square">
                      <img src={p.imageUrl} alt={p.category || 'Kitchen'} className="w-full h-full object-cover" />
                      <button
                        onClick={() => deleteDoc(doc(db, 'kitchenPhotos', p.id))}
                        className="absolute top-2 right-2 bg-rose-700 text-white p-1.5 rounded-full hover:bg-rose-800"
                        title="Remove Photo"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="p-3 text-xs">
                      <p className="font-mono uppercase text-gold-dark">{p.category || 'Kitchen'}</p>
                      {p.description && <p className="text-muted mt-0.5 line-clamp-2">{p.description}</p>}
                    </div>
                  </div>
                ))}
                {kitchenPhotos.length === 0 && (
                  <p className="col-span-full text-sm text-muted">No kitchen photos added yet.</p>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (() => {
          const paidGenuine = genuineOrders.filter(
            (o) =>
              (o.paymentStatus === 'paid' || o.paymentStatus === 'successful') &&
              o.orderStatus !== 'cancelled' &&
              o.orderStatus !== 'rejected'
          )

          const dailyMap = {}
          for (let i = 6; i >= 0; i--) {
            const d = new Date()
            d.setDate(d.getDate() - i)
            const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d)
            dailyMap[key] = { name: key.slice(5), revenue: 0 }
          }
          paidGenuine.forEach((o) => {
            const k = toISTDateString(o.createdAt || o.orderedAt)
            if (dailyMap[k]) dailyMap[k].revenue += Number(o.totalAmount || o.subtotal || 0)
          })
          const dailySeries = Object.values(dailyMap)

          const weeklySeries = [3, 2, 1, 0].map((w) => {
            const end = new Date()
            end.setDate(end.getDate() - w * 7)
            const start = new Date()
            start.setDate(start.getDate() - (w * 7 + 6))
            const startStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(start)
            const endStr = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(end)
            const rev = paidGenuine
              .filter((o) => {
                const k = toISTDateString(o.createdAt || o.orderedAt)
                return k >= startStr && k <= endStr
              })
              .reduce((s, o) => s + Number(o.totalAmount || o.subtotal || 0), 0)
            return { name: w === 0 ? 'This Week' : `${w}w ago`, revenue: rev }
          })

          const monthlyMap = {}
          for (let m = 5; m >= 0; m--) {
            const d = new Date()
            d.setMonth(d.getMonth() - m)
            const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(d).slice(0, 7)
            monthlyMap[key] = { name: key, revenue: 0 }
          }
          paidGenuine.forEach((o) => {
            const k = toISTDateString(o.createdAt || o.orderedAt).slice(0, 7)
            if (monthlyMap[k]) monthlyMap[k].revenue += Number(o.totalAmount || o.subtotal || 0)
          })
          const monthlySeries = Object.values(monthlyMap)

          const todayRev = dailySeries[dailySeries.length - 1]?.revenue || 0
          const weekRev = weeklySeries[weeklySeries.length - 1]?.revenue || 0
          const monthRev = monthlySeries[monthlySeries.length - 1]?.revenue || 0

          return (
            <div className="space-y-6">
              <h1 className="font-display text-3xl">Revenue Analytics (Verified Paid)</h1>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {[
                  { label: "Today's Revenue", value: `₹${todayRev}` },
                  { label: "This Week's Revenue", value: `₹${weekRev}` },
                  { label: "This Month's Revenue", value: `₹${monthRev}` },
                ].map((c) => (
                  <div key={c.label} className="bg-white border border-ink/10 rounded-2xl p-5">
                    <p className="font-mono text-xs uppercase text-muted">{c.label}</p>
                    <p className="font-body font-semibold text-2xl mt-1">{c.value}</p>
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <div className="bg-white border border-ink/10 rounded-2xl p-6 h-72">
                  <h2 className="font-display text-lg mb-3">Everyday Revenue (7 Days)</h2>
                  <ResponsiveContainer width="100%" height="85%">
                    <BarChart data={dailySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#c9a86a" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white border border-ink/10 rounded-2xl p-6 h-72">
                  <h2 className="font-display text-lg mb-3">Weekly Revenue (4 Weeks)</h2>
                  <ResponsiveContainer width="100%" height="85%">
                    <BarChart data={weeklySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#1a1815" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>

                <div className="bg-white border border-ink/10 rounded-2xl p-6 h-72">
                  <h2 className="font-display text-lg mb-3">Monthly Revenue (6 Months)</h2>
                  <ResponsiveContainer width="100%" height="85%">
                    <BarChart data={monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                      <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                      <YAxis tick={{ fontSize: 11 }} />
                      <Tooltip />
                      <Bar dataKey="revenue" fill="#a3854f" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>
            </div>
          )
        })()}

        {activeTab === 'growth' && (
          <GrowthOS orders={genuineOrders} menuItems={menuItems} />
        )}

        {activeTab === 'staff' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl">Staff Management</h1>
            <div className="bg-white border border-ink/10 rounded-2xl overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-ink/10 font-mono text-xs uppercase text-muted">
                  <tr>
                    <th className="p-4">Email</th>
                    <th className="p-4">Role</th>
                  </tr>
                </thead>
                <tbody>
                  {staff.map((u) => (
                    <tr key={u.id} className="border-b border-ink/5">
                      <td className="p-4">{u.email || u.id}</td>
                      <td className="p-4">
                        <select
                          value={u.role || 'customer'}
                          onChange={(e) => updateStaffRole(u.id, e.target.value)}
                          className="px-3 py-1.5 rounded-lg border border-ink/15 bg-surface text-xs"
                        >
                          <option value="owner">Owner</option>
                          <option value="manager">Manager</option>
                          <option value="kitchen">Kitchen Staff</option>
                          <option value="cashier">Cashier</option>
                          <option value="customer">Customer</option>
                        </select>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl">Restaurant & Delivery Zone Settings</h1>
            <div className="bg-white border border-ink/10 rounded-2xl p-6 max-w-xl space-y-4 text-sm">
              <p><strong>Restaurant Name:</strong> Sharada Cafe</p>
              <p><strong>Address:</strong> 1082, Vinaya Marga, Near Jain Temple, Siddhartha Layout, Mysore, Karnataka – 570011, India.</p>
              <p><strong>Tax Rate:</strong> 5% GST</p>
              <p><strong>Payment Gateways:</strong> Cash on Delivery, UPI QR, Online (Razorpay-ready)</p>

              <form
                onSubmit={async (e) => {
                  e.preventDefault()
                  await setDoc(
                    doc(db, 'restaurants', 'saffron-ember'),
                    {
                      latitude: Number(zoneSettings.latitude),
                      longitude: Number(zoneSettings.longitude),
                      deliveryRadiusKm: Number(zoneSettings.deliveryRadiusKm),
                      freeDeliveryRadiusKm: Number(zoneSettings.deliveryRadiusKm),
                      extraKmRate: Number(zoneSettings.extraKmRate || 10),
                      deliveryEnabled: Boolean(zoneSettings.deliveryEnabled),
                      updatedAt: serverTimestamp(),
                    },
                    { merge: true }
                  )
                  setZoneSavedMsg('Delivery zone settings saved!')
                  setTimeout(() => setZoneSavedMsg(''), 3000)
                }}
                className="border-t border-ink/10 pt-4 space-y-3"
              >
                <h2 className="font-display text-lg">Delivery Zone Settings</h2>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-muted mb-1">Restaurant Latitude</label>
                    <input
                      type="number"
                      step="any"
                      value={zoneSettings.latitude}
                      onChange={(e) => setZoneSettings({ ...zoneSettings, latitude: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-ink/15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-muted mb-1">Restaurant Longitude</label>
                    <input
                      type="number"
                      step="any"
                      value={zoneSettings.longitude}
                      onChange={(e) => setZoneSettings({ ...zoneSettings, longitude: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-ink/15"
                      required
                    />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-mono text-muted mb-1">Free Delivery Radius (km)</label>
                    <input
                      type="number"
                      step="0.5"
                      min="1"
                      max="20"
                      value={zoneSettings.deliveryRadiusKm}
                      onChange={(e) => setZoneSettings({ ...zoneSettings, deliveryRadiusKm: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-ink/15"
                      required
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-mono text-muted mb-1">Extra Charge / km (₹)</label>
                    <input
                      type="number"
                      min="0"
                      value={zoneSettings.extraKmRate}
                      onChange={(e) => setZoneSettings({ ...zoneSettings, extraKmRate: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-ink/15"
                      required
                    />
                  </div>
                </div>
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={zoneSettings.deliveryEnabled}
                    onChange={(e) => setZoneSettings({ ...zoneSettings, deliveryEnabled: e.target.checked })}
                  />
                  Enable Home Delivery
                </label>
                <button
                  type="submit"
                  className="bg-ink text-cream px-5 py-2.5 rounded-full text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                >
                  Save Delivery Zone
                </button>
                {zoneSavedMsg && <p className="text-xs text-emerald-700 font-mono">{zoneSavedMsg}</p>}
              </form>
            </div>
          </div>
        )}
            {/* Assign Delivery Partner Modal */}
            {assigningOrder && (
              <div className="fixed inset-0 bg-ink/50 z-50 flex items-center justify-center p-4 print:hidden">
                <form
                  onSubmit={async (e) => {
                    e.preventDefault()
                    await updateDoc(doc(db, 'orders', assigningOrder.id), {
                      orderStatus: 'ready',
                      status: 'ready',
                      deliveryPartner: {
                        name: deliveryPartnerForm.name.trim(),
                        phone: deliveryPartnerForm.phone.trim(),
                        location: 'Detecting live location...',
                      },
                      updatedAt: serverTimestamp(),
                    })
                    setAssigningOrder(null)
                    setDeliveryPartnerForm({ name: '', phone: '' })
                  }}
                  className="bg-white rounded-3xl max-w-md w-full p-8 space-y-4"
                >
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-gold-dark mb-1">
                      Ready for Delivery
                    </p>
                    <h2 className="font-display text-2xl text-ink">Assign Delivery Partner</h2>
                  </div>
                  <input
                    required
                    placeholder="Delivery Boy Name"
                    value={deliveryPartnerForm.name}
                    onChange={(e) => setDeliveryPartnerForm({ ...deliveryPartnerForm, name: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink/15 text-sm"
                  />
                  <input
                    required
                    placeholder="Phone Number"
                    value={deliveryPartnerForm.phone}
                    onChange={(e) => setDeliveryPartnerForm({ ...deliveryPartnerForm, phone: e.target.value })}
                    className="w-full px-4 py-2.5 rounded-xl border border-ink/15 text-sm"
                  />
                  <p className="text-xs text-muted">
                    Live GPS location will update automatically every 10 seconds.
                  </p>
                  <div className="flex gap-3 pt-2">
                    <button
                      type="submit"
                      className="flex-1 py-2.5 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                    >
                      Save & Mark Ready
                    </button>
                    <button
                      type="button"
                      onClick={() => setAssigningOrder(null)}
                      className="px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* Order Rejection Modal */}
            {rejectingOrder && (
              <div className="fixed inset-0 bg-ink/50 z-50 flex items-center justify-center p-4 print:hidden">
                <div className="bg-white rounded-3xl max-w-md w-full p-8 space-y-5">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-widest text-rose-700 mb-1">
                      Confirm Rejection
                    </p>
                    <h2 className="font-display text-2xl text-ink">
                      Reject Order #{rejectingOrder.id.slice(-6).toUpperCase()}?
                    </h2>
                    <p className="text-xs text-muted mt-1">
                      {rejectingOrder.customerName || 'Guest'} •{' '}
                      {rejectingOrder.orderType === 'delivery' ? 'Home Delivery' : 'Dine-In'}
                    </p>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-mono uppercase text-muted">
                      Select Rejection Reason
                    </label>
                    {[
                      'Restaurant temporarily unavailable.',
                      'Kitchen operational issue.',
                      'Ingredients unavailable.',
                      'Too many orders.',
                      'Technical issue.',
                      'Other',
                    ].map((r) => (
                      <label key={r} className="flex items-center gap-2 text-sm cursor-pointer">
                        <input
                          type="radio"
                          name="rejectionReason"
                          checked={rejectionReason === r}
                          onChange={() => setRejectionReason(r)}
                        />
                        <span>{r}</span>
                      </label>
                    ))}
                    {rejectionReason === 'Other' && (
                      <input
                        type="text"
                        placeholder="Enter custom reason..."
                        value={customRejectionReason}
                        onChange={(e) => setCustomRejectionReason(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-ink/15 text-sm mt-2"
                      />
                    )}
                  </div>

                  <div className="flex gap-3 pt-2">
                    <button
                      onClick={confirmRejectOrder}
                      className="flex-1 py-2.5 rounded-full bg-rose-700 text-white text-xs font-mono uppercase hover:bg-rose-800"
                    >
                      Confirm Rejection
                    </button>
                    <button
                      onClick={() => setRejectingOrder(null)}
                      className="px-5 py-2.5 rounded-full border border-ink/15 text-xs font-mono uppercase"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Printable Invoice Modal */}
            {selectedInvoice && (
              <div className="fixed inset-0 bg-ink/60 z-50 flex items-center justify-center p-4 overflow-y-auto print:static print:bg-white print:p-0">
                <div className="max-w-lg w-full">
                  <DigitalInvoiceCard
                    invoice={{
                      ...selectedInvoice,
                      dateFormatted: formatISTDateTime(selectedInvoice.createdAt),
                    }}
                    onClose={() => setSelectedInvoice(null)}
                  />
                </div>
              </div>
            )}
      </main>
    </div>
  )
}
