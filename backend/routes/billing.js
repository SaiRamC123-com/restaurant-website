const express = require('express')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

const DEFAULT_RESTAURANT_ID = 'saffron-ember'
const TAX_RATE = 0.05

// Generate itemized bill from orderId or sessionId
router.post('/generate', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const { orderId, sessionId, discount = 0, paymentMethod = 'cash', restaurantId = DEFAULT_RESTAURANT_ID } = req.body

    let orders = []
    if (sessionId) {
      const snap = await db.collection('orders').where('sessionId', '==', sessionId).get()
      orders = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
    } else if (orderId) {
      const doc = await db.collection('orders').doc(orderId).get()
      if (doc.exists) orders = [{ id: doc.id, ...doc.data() }]
    }

    if (orders.length === 0) {
      return res.status(404).json({ error: 'No orders found for billing' })
    }

    const items = orders.flatMap((o) => o.items || [])
    const subtotal = items.reduce((sum, i) => sum + Number(i.lineTotal || i.price * i.qty || 0), 0)
    const tax = Math.round(subtotal * TAX_RATE * 100) / 100
    const safeDiscount = Math.max(0, Number(discount) || 0)
    const finalAmount = Math.max(0, Math.round((subtotal + tax - safeDiscount) * 100) / 100)

    const billData = {
      restaurantId,
      orderIds: orders.map((o) => o.id),
      sessionId: sessionId || null,
      tableNumber: orders[0].tableNumber || null,
      customerName: orders[0].customerName || 'Guest',
      customerPhone: orders[0].customerPhone || '',
      items,
      subtotal,
      tax,
      discount: safeDiscount,
      finalAmount,
      paymentMethod,
      paymentStatus: 'pending',
      createdAt: FieldValue.serverTimestamp(),
    }

    const billRef = await db.collection('bills').add(billData)
    res.status(201).json({ id: billRef.id, ...billData })
  } catch (err) {
    console.error('Generate bill error:', err)
    res.status(500).json({ error: 'Failed to generate bill' })
  }
})

// Record payment for a bill
router.post('/:billId/pay', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const { paymentMethod = 'cash', transactionRef = '' } = req.body
    const billRef = db.collection('bills').doc(req.params.billId)
    const billSnap = await billRef.get()
    if (!billSnap.exists) {
      return res.status(404).json({ error: 'Bill not found' })
    }

    const bill = billSnap.data()
    await db.collection('payments').add({
      restaurantId: bill.restaurantId || DEFAULT_RESTAURANT_ID,
      billId: req.params.billId,
      orderIds: bill.orderIds || [],
      amount: bill.finalAmount,
      paymentMethod,
      transactionRef,
      status: 'successful',
      createdAt: FieldValue.serverTimestamp(),
    })

    await billRef.update({
      paymentStatus: 'successful',
      paymentMethod,
      paidAt: FieldValue.serverTimestamp(),
    })

    for (const oid of bill.orderIds || []) {
      await db.collection('orders').doc(oid).update({
        paymentStatus: 'successful',
        paymentMethod,
        updatedAt: FieldValue.serverTimestamp(),
      })
    }

    res.json({ success: true })
  } catch (err) {
    console.error('Record payment error:', err)
    res.status(500).json({ error: 'Failed to record payment' })
  }
})

// List bills
router.get('/', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const snap = await db.collection('bills').orderBy('createdAt', 'desc').limit(100).get()
    res.json(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch bills' })
  }
})

module.exports = router
