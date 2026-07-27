const express = require('express')
const router = express.Router()
const { db } = require('../firebase')

router.post('/', async (req, res) => {
  try {
    const { name, phone, date, time, guests } = req.body

    if (!name || !phone || !date || !time) {
      return res.status(400).json({ error: 'Missing required reservation fields' })
    }

    const reservation = {
      name,
      phone,
      date,
      time,
      guests: guests || 2,
      status: 'pending',
      createdAt: new Date().toISOString(),
    }

    const docRef = await db.collection('reservations').add(reservation)
    res.status(201).json({ id: docRef.id, ...reservation })
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to create reservation' })
  }
})

router.get('/', async (req, res) => {
  try {
    const snapshot = await db.collection('reservations').orderBy('createdAt', 'desc').get()
    const reservations = snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }))
    res.json(reservations)
  } catch (err) {
    console.error(err)
    res.status(500).json({ error: 'Failed to fetch reservations' })
  }
})

module.exports = router