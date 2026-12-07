const express = require('express')
const router = express.Router()
const { db, auth, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

const VALID_ROLES = ['owner', 'manager', 'kitchen', 'cashier', 'customer']

// List staff users
router.get('/', verifyToken, requireRole('owner', 'manager'), async (req, res) => {
  try {
    const snap = await db.collection('users').get()
    res.json(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch staff' })
  }
})

// Assign role (Owner only)
router.post('/role', verifyToken, requireRole('owner'), async (req, res) => {
  try {
    const { uid, role, restaurantId = 'saffron-ember' } = req.body
    if (!uid || !VALID_ROLES.includes(role)) {
      return res.status(400).json({ error: 'Valid uid and role are required' })
    }
    await auth.setCustomUserClaims(uid, { role, restaurantId })
    await db.collection('users').doc(uid).set(
      {
        role,
        restaurantId,
        updatedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    )
    res.json({ success: true, uid, role })
  } catch (err) {
    console.error('Assign role error:', err)
    res.status(500).json({ error: 'Failed to assign role' })
  }
})

module.exports = router
