const express = require('express')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole, optionalAuth } = require('../middleware/auth')

const DEFAULT_RESTAURANT_ID = 'saffron-ember'
const TAX_RATE = 0.05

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

// Create a new order (customer dine-in or online)
router.post('/', optionalAuth, async (req, res) => {
  try {
    const {
      items,
      customerName,
      phone,
      customerPhone,
      email,
      address,
      deliveryLat,
      deliveryLng,
      orderType = 'delivery',
      tableId = null,
      tableNumber = null,
      sessionId = null,
      paymentMethod = 'cash_on_delivery',
      discount = 0,
      restaurantId = DEFAULT_RESTAURANT_ID,
    } = req.body

    if (orderType === 'takeaway' || orderType === 'pickup') {
      return res.status(400).json({ error: 'Takeaway and pickup are not available. Home delivery only.' })
    }

    let deliveryDistanceKm = 0
    let freeDeliveryRadiusKm = 4
    let additionalDistanceKm = 0
    let deliveryCharge = 0

    if (orderType === 'delivery') {
      const restSnap = await db.collection('restaurants').doc(restaurantId).get()
      const rest = restSnap.exists ? restSnap.data() : {}
      const deliveryEnabled = rest.deliveryEnabled !== false
      const restLat = Number(rest.latitude ?? 12.2935)
      const restLng = Number(rest.longitude ?? 76.68)
      freeDeliveryRadiusKm = Number(rest.freeDeliveryRadiusKm ?? rest.deliveryRadiusKm ?? 4)
      const extraKmRate = Number(rest.extraKmRate ?? 10)

      if (!deliveryEnabled) {
        return res.status(403).json({ error: 'Home delivery is currently disabled.' })
      }
      const lat = Number(deliveryLat)
      const lng = Number(deliveryLng)
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
        return res.status(400).json({ error: 'Valid delivery coordinates are required to verify delivery zone.' })
      }
      deliveryDistanceKm = Math.round(haversineKm(restLat, restLng, lat, lng) * 100) / 100
      additionalDistanceKm = Math.max(0, Math.ceil(deliveryDistanceKm - freeDeliveryRadiusKm))
      deliveryCharge = additionalDistanceKm * extraKmRate
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' })
    }

    const cleanPhone = (customerPhone || phone || '').trim()
    const cleanName = (customerName || 'Guest').trim()

    // Server-side price snapshot & validation (parallelized)
    const menuSnaps = await Promise.all(
      items.map((item) =>
        item.id ? db.collection('menuItems').doc(String(item.id)).get() : Promise.resolve(null)
      )
    )

    const validatedItems = []
    let subtotal = 0

    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx]
      const menuSnap = menuSnaps[idx]
      const qty = Math.max(1, Number(item.qty || item.quantity || 1))
      let unitPrice = Number(item.price || 0)
      let itemName = item.name || 'Menu Item'

      if (menuSnap && menuSnap.exists) {
        const menuData = menuSnap.data()
        if (menuData.isArchived === true || menuData.isAvailable === false || menuData.available === false) {
          return res.status(400).json({ error: `${menuData.name || itemName} is currently unavailable` })
        }
        unitPrice = Number(menuData.price || unitPrice)
        itemName = menuData.name || itemName
      }

      const lineTotal = unitPrice * qty
      subtotal += lineTotal
      validatedItems.push({
        id: String(item.id || ''),
        name: itemName,
        price: unitPrice,
        qty,
        lineTotal,
      })
    }

    const tax = Math.round(subtotal * TAX_RATE * 100) / 100
    const safeDiscount = Math.max(0, Number(discount) || 0)
    const totalAmount = Math.max(0, Math.round((subtotal + tax + deliveryCharge - safeDiscount) * 100) / 100)

    // Upsert customer record if phone is provided
    let customerId = req.user?.uid || null
    if (cleanPhone) {
      const custQuery = await db
        .collection('customers')
        .where('phone', '==', cleanPhone)
        .limit(1)
        .get()

      if (custQuery.empty) {
        const custRef = await db.collection('customers').add({
          restaurantId,
          name: cleanName,
          phone: cleanPhone,
          email: email || '',
          address: address || '',
          totalOrders: 1,
          totalSpent: 0,
          lastOrderAt: FieldValue.serverTimestamp(),
          createdAt: FieldValue.serverTimestamp(),
        })
        customerId = custRef.id
      } else {
        const custDoc = custQuery.docs[0]
        customerId = custDoc.id
        await custDoc.ref.update({
          name: cleanName,
          email: email || custDoc.data().email || '',
          address: address || custDoc.data().address || '',
          totalOrders: FieldValue.increment(1),
          lastOrderAt: FieldValue.serverTimestamp(),
        })
      }
    }

    // Handle dine-in session
    let activeSessionId = sessionId
    if (orderType === 'dine_in' && tableNumber) {
      if (!activeSessionId) {
        const sessionRef = await db.collection('diningSessions').add({
          restaurantId,
          tableId: tableId || `table-${tableNumber}`,
          tableNumber: Number(tableNumber),
          customerName: cleanName,
          customerPhone: cleanPhone,
          status: 'active',
          createdAt: FieldValue.serverTimestamp(),
        })
        activeSessionId = sessionRef.id

        if (tableId) {
          await db.collection('tables').doc(tableId).set(
            {
              status: 'ordering',
              currentSessionId: activeSessionId,
              customerName: cleanName,
              customerPhone: cleanPhone,
              updatedAt: FieldValue.serverTimestamp(),
            },
            { merge: true }
          )
        }
      }
    }

    const order = {
      restaurantId,
      customerId,
      customerName: cleanName,
      customerPhone: cleanPhone,
      phone: cleanPhone,
      email: email || '',
      address: address || '',
      deliveryLat: deliveryLat ? Number(deliveryLat) : null,
      deliveryLng: deliveryLng ? Number(deliveryLng) : null,
      orderType,
      tableId,
      tableNumber: tableNumber ? Number(tableNumber) : null,
      sessionId: activeSessionId,
      items: validatedItems,
      subtotal,
      tax,
      deliveryDistanceKm,
      freeDeliveryRadiusKm,
      additionalDistanceKm,
      deliveryCharge,
      discount: safeDiscount,
      totalAmount,
      orderStatus: 'new',
      status: 'new',
      paymentStatus: 'pending',
      paymentMethod,
      createdAt: FieldValue.serverTimestamp(),
      orderedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    }

    const docRef = await db.collection('orders').add(order)
    const invoiceNumber = `SE-${new Date().getFullYear()}-${docRef.id.slice(-6).toUpperCase()}`

    // Idempotent digital invoice linked 1:1 with orderId (parallelized)
    await Promise.all([
      db.collection('invoices').doc(docRef.id).set({
        invoiceId: docRef.id,
        invoiceNumber,
        orderId: docRef.id,
        restaurantId,
        customerId,
        customerName: cleanName,
        customerPhone: cleanPhone,
        orderType,
        tableNumber: tableNumber ? Number(tableNumber) : null,
        itemsSnapshot: validatedItems,
        subtotal,
        discount: safeDiscount,
        deliveryCharge,
        taxBreakdown: { gstRate: TAX_RATE, gstAmount: tax },
        totalAmount,
        currency: 'INR',
        paymentMethod,
        paymentStatus: 'pending',
        invoiceStatus: 'issued',
        createdAt: FieldValue.serverTimestamp(),
      }),
      docRef.update({ invoiceId: docRef.id, invoiceNumber }),
    ])

    res.status(201).json({
      id: docRef.id,
      orderId: docRef.id,
      invoiceId: docRef.id,
      invoiceNumber,
      sessionId: activeSessionId,
      subtotal,
      tax,
      totalAmount,
      orderStatus: 'new',
      paymentStatus: 'pending',
    })
  } catch (err) {
    console.error('Create order error:', err)
    res.status(500).json({ error: err.message || 'Failed to place order' })
  }
})

// Get all orders (staff only)
router.get('/', verifyToken, requireRole('owner', 'manager', 'kitchen', 'cashier'), async (req, res) => {
  try {
    const snapshot = await db.collection('orders').orderBy('createdAt', 'desc').limit(200).get()
    const orders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    res.json(orders)
  } catch (err) {
    console.error('Fetch orders error:', err)
    res.status(500).json({ error: 'Failed to fetch orders' })
  }
})

// Update order status (staff only)
router.patch('/:id', verifyToken, requireRole('owner', 'manager', 'kitchen', 'cashier'), async (req, res) => {
  try {
    const { orderStatus, status, paymentStatus } = req.body
    const updates = { updatedAt: FieldValue.serverTimestamp() }
    if (orderStatus || status) {
      const nextStatus = orderStatus || status
      updates.orderStatus = nextStatus
      updates.status = nextStatus
    }
    if (paymentStatus) {
      updates.paymentStatus = paymentStatus
    }
    await db.collection('orders').doc(req.params.id).update(updates)
    res.json({ success: true })
  } catch (err) {
    console.error('Update order error:', err)
    res.status(500).json({ error: 'Failed to update order' })
  }
})

module.exports = router
