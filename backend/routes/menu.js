const express = require('express')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

const DEFAULT_RESTAURANT_ID = 'saffron-ember'

// Public: get menu items
router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('menuItems').get()
    const items = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    res.json(items)
  } catch (err) {
    console.error('Fetch menu error:', err)
    res.status(500).json({ error: 'Failed to fetch menu' })
  }
})

// Create menu item
router.post('/', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    const {
      name,
      description = '',
      price,
      category = 'Main Course',
      image = '',
      veg = true,
      available = true,
      restaurantId = DEFAULT_RESTAURANT_ID,
    } = req.body

    if (!name || price === undefined) {
      return res.status(400).json({ error: 'name and price are required' })
    }

    const docRef = await db.collection('menuItems').add({
      restaurantId,
      name,
      description,
      price: Number(price),
      category,
      image,
      veg: Boolean(veg),
      available: Boolean(available),
      createdAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })
    res.status(201).json({ id: docRef.id, name, price: Number(price), category, available: Boolean(available) })
  } catch (err) {
    console.error('Create menu item error:', err)
    res.status(500).json({ error: 'Failed to create menu item' })
  }
})

// Update menu item
router.patch('/:id', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    const updates = { ...req.body, updatedAt: FieldValue.serverTimestamp() }
    if (updates.price !== undefined) updates.price = Number(updates.price)
    await db.collection('menuItems').doc(req.params.id).update(updates)
    res.json({ success: true })
  } catch (err) {
    console.error('Update menu item error:', err)
    res.status(500).json({ error: 'Failed to update menu item' })
  }
})

// Delete menu item
router.delete('/:id', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    await db.collection('menuItems').doc(req.params.id).delete()
    res.json({ success: true })
  } catch (err) {
    console.error('Delete menu item error:', err)
    res.status(500).json({ error: 'Failed to delete menu item' })
  }
})

// Categories
router.get('/categories', async (req, res) => {
  try {
    const snapshot = await db.collection('categories').get()
    res.json(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })))
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch categories' })
  }
})

router.post('/categories', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    const { name, restaurantId = DEFAULT_RESTAURANT_ID } = req.body
    if (!name) return res.status(400).json({ error: 'name is required' })
    const docRef = await db.collection('categories').add({
      restaurantId,
      name,
      createdAt: FieldValue.serverTimestamp(),
    })
    res.status(201).json({ id: docRef.id, name })
  } catch (err) {
    res.status(500).json({ error: 'Failed to create category' })
  }
})

module.exports = router
