const express = require('express')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

const DEFAULT_RESTAURANT_ID = 'saffron-ember'

// Public: list tables (for QR identification)
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('tables').orderBy('tableNumber', 'asc').get()
    const tables = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    res.json(tables)
  } catch (err) {
    console.error('Fetch tables error:', err)
    res.status(500).json({ error: 'Failed to fetch tables' })
  }
})

// Create table (Owner/Manager)
router.post('/', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    const { tableNumber, capacity = 4, restaurantId = DEFAULT_RESTAURANT_ID } = req.body
    if (!tableNumber) {
      return res.status(400).json({ error: 'tableNumber is required' })
    }
    const tableId = `table-${tableNumber}`
    await db.collection('tables').doc(tableId).set({
      restaurantId,
      tableNumber: Number(tableNumber),
      capacity: Number(capacity),
      status: 'available',
      currentSessionId: null,
      customerName: '',
      customerPhone: '',
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    res.status(201).json({ id: tableId, tableNumber: Number(tableNumber), status: 'available' })
  } catch (err) {
    console.error('Create table error:', err)
    res.status(500).json({ error: 'Failed to create table' })
  }
})

// Update table status
router.patch('/:id', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const { status } = req.body
    await db.collection('tables').doc(req.params.id).update({
      status,
      updatedAt: FieldValue.serverTimestamp(),
    })
    res.json({ success: true })
  } catch (err) {
    console.error('Update table error:', err)
    res.status(500).json({ error: 'Failed to update table' })
  }
})

// Close dining session & free table
router.post('/:id/close-session', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const tableRef = db.collection('tables').doc(req.params.id)
    const tableSnap = await tableRef.get()
    if (!tableSnap.exists) {
      return res.status(404).json({ error: 'Table not found' })
    }
    const { currentSessionId } = tableSnap.data()
    if (currentSessionId) {
      await db.collection('diningSessions').doc(currentSessionId).update({
        status: 'closed',
        closedAt: FieldValue.serverTimestamp(),
      })
    }
    await tableRef.update({
      status: 'available',
      currentSessionId: null,
      customerName: '',
      customerPhone: '',
      updatedAt: FieldValue.serverTimestamp(),
    })
    res.json({ success: true })
  } catch (err) {
    console.error('Close session error:', err)
    res.status(500).json({ error: 'Failed to close session' })
  }
})

module.exports = router
