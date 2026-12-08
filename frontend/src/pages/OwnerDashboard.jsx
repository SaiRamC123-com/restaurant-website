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
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'orders', label: 'Live Orders', icon: ShoppingBag },
  { id: 'tables', label: 'Table Management', icon: UtensilsCrossed },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'menu', label: 'Menu Management', icon: BookOpen },
  { id: 'kitchen', label: 'Kitchen View', icon: ChefHat },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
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
    category: 'veg-mains',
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

  const prevOrderCount = useRef(0)

  useEffect(() => {
    const unsubs = [
      onSnapshot(query(collection(db, 'orders'), orderBy('createdAt', 'desc')), (snap) => {
        const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
        if (list.length > prevOrderCount.current && prevOrderCount.current !== 0) {
          playNotificationSound()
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
      onSnapshot(collection(db, 'users'), (snap) => {
        setStaff(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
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
      ;(o.items || []).forEach((i) => {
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

  const updateOrderStatus = async (id, nextStatus) => {
    await updateDoc(doc(db, 'orders', id), {
      orderStatus: nextStatus,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    })

    if (nextStatus === 'completed') {
      const order = orders.find((o) => o.id === id)
      if (order) {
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
    if (!file) return
    if (!file.type.startsWith('image/')) return
    const storageRef = ref(storage, `menu-images/${Date.now()}-${file.name}`)
    const task = uploadBytesResumable(storageRef, file)
    task.on(
      'state_changed',
      (snap) => setUploadProgress(Math.round((snap.bytesTransferred / snap.totalBytes) * 100)),
      () => setUploadProgress(0),
      async () => {
        const url = await getDownloadURL(task.snapshot.ref)
        setNewMenu((prev) => ({ ...prev, imageUrl: url }))
        setUploadProgress(0)
      }
    )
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
    <div className="min-h-screen bg-surface text-ink pt-20 flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-ink text-cream p-6 flex flex-col justify-between shrink-0">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-1">
            Saffron & Ember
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
                  className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-body transition-colors ${
                    active ? 'bg-gold text-ink font-medium' : 'text-cream/80 hover:bg-cream/10'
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
      <main className="flex-1 p-6 md:p-10 overflow-y-auto">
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
                  <p className="font-display text-2xl mt-2">{kpi.value}</p>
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
          </div>
        )}

        {activeTab === 'orders' && (
          <div className="space-y-6">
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
                        <p className="font-mono text-xs text-gold-dark uppercase">
                          #{order.id.slice(-6).toUpperCase()} • {order.orderType || 'dine_in'}
                          {order.tableNumber ? ` • Table ${order.tableNumber}` : ''}
                        </p>
                        <h3 className="font-display text-lg">{order.customerName || 'Guest'}</h3>
                        <p className="text-xs text-muted">
                          {order.customerPhone || order.phone} • {formatISTDateTime(order.createdAt || order.orderedAt)}
                        </p>
                      </div>
                      <span className="px-3 py-1 rounded-full bg-cream text-xs font-mono uppercase">
                        {status}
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
                    </div>

                    <div className="flex justify-between items-center text-sm font-medium">
                      <span>Total ({order.paymentMethod || 'cash_on_delivery'} • {order.paymentStatus || 'pending'})</span>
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

                    <div className="flex flex-wrap gap-2">
                      {['accepted', 'preparing', 'ready', 'served', 'completed', 'rejected'].map((st) => (
                        <button
                          key={st}
                          onClick={() => updateOrderStatus(order.id, st)}
                          className={`px-3 py-1.5 rounded-full text-xs font-mono uppercase border ${
                            status === st
                              ? 'bg-ink text-cream border-ink'
                              : 'border-ink/15 hover:bg-cream'
                          }`}
                        >
                          {st}
                        </button>
                      ))}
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
                        className="w-full py-2 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink"
                      >
                        Close Session & Free Table
                      </button>
                    )}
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
                  <p className="font-display text-2xl mt-1">{m.value}</p>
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
                    { id: 'starters', label: 'Starters' },
                    { id: 'veg-mains', label: 'Veg Mains' },
                    { id: 'non-veg-mains', label: 'Non-Veg Mains' },
                    { id: 'juices', label: 'Juices' },
                    { id: 'desserts', label: 'Desserts' },
                    { id: 'special-combos', label: 'Special Combos' },
                  ].map((c) => (
                    <option key={c.id} value={c.id}>{c.label}</option>
                  ))}
                </select>
                <input
                  placeholder="Prep time (e.g. 15 mins)"
                  value={newMenu.preparationTime}
                  onChange={(e) => setNewMenu({ ...newMenu, preparationTime: e.target.value })}
                  className="px-4 py-2 rounded-xl border border-ink/15 text-sm"
                />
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
                <input type="file" accept="image/*" onChange={handleImageUpload} className="text-xs" />
                {uploadProgress > 0 && <span className="text-xs font-mono text-gold-dark">Uploading {uploadProgress}%...</span>}
              </div>
              <div className="flex gap-2">
                <button
                  type="submit"
                  className="bg-ink text-cream px-6 py-2.5 rounded-full text-sm hover:bg-gold hover:text-ink"
                >
                  {editingMenuId ? 'Save Changes' : 'Add Dish'}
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
                    <div key={item.id} className="bg-white border border-ink/10 rounded-2xl p-5 flex justify-between items-center gap-3">
                      <div>
                        <h3 className="font-display text-lg">{item.name}</h3>
                        <p className="text-xs text-muted">
                          {item.category} • ₹{item.price}
                        </p>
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
                          className={`px-3 py-1 rounded-full text-xs font-mono ${
                            avail ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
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
          <div className="space-y-4">
            <h1 className="font-display text-3xl">Kitchen Queue</h1>
            <p className="text-sm text-muted">
              Dedicated Kitchen Display is available at <code>/kitchen</code>.
            </p>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl">Analytics (Verified Transactions)</h1>
            <div className="bg-white border border-ink/10 rounded-2xl p-6 h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={revenueChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e0d5" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="revenue" fill="#1a1815" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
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
          <div className="space-y-4">
            <h1 className="font-display text-3xl">Restaurant Settings</h1>
            <div className="bg-white border border-ink/10 rounded-2xl p-6 max-w-xl space-y-3 text-sm">
              <p><strong>Restaurant ID:</strong> saffron-ember</p>
              <p><strong>Tax Rate:</strong> 5% GST</p>
              <p><strong>Payment Gateways:</strong> Cash, UPI, Online (Razorpay-ready)</p>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}
