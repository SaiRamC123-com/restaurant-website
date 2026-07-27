const express = require('express')
const router = express.Router()
const { db } = require('../firebase')

// Create a new order
router.post('/', async (req, res) => {
  try {
    const { items, subtotal, customerName, phone, tableNumber } = req.body

    if (!items || items.length === 0) {
      return res.status(400).json({ error: 'Order must contain at least one item' })
    }

    const order = {
      items,
      subtotal,
      customerName: customerName || 'Guest',
      phone: phone || '',
      tableNumber: tableNumber || null,
      status: 'received',
      createdAt: new Date().toISOString(),
    }

    const docRef = await db.collection('orders').add(order)
    res.status(201).json({ id: docRef.id, ...order })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to place order' })
  }
})

// Get all orders (for owner dashboard)
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('orders').orderBy('createdAt', 'desc').get()
    const orders = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    res.json(orders)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch orders' })
  }
})

// Update order status
router.patch('/:id', async (req, res) => {
  try {
    const { status } = req.body
    await db.collection('orders').doc(req.params.id).update({ status })
    res.json({ success: true })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to update order' })
  }
})

module.exports = router