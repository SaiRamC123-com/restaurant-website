const express = require('express')
const router = express.Router()

router.get('/search', async (req, res) => {
  try {
    const { q = '', lat = '12.2935', lon = '76.68' } = req.query
    const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(q)}&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&limit=6`
    const response = await fetch(url)
    const data = await response.json()
    res.json(data)
  } catch (err) {
    res.status(500).json({ features: [] })
  }
})

router.get('/reverse', async (req, res) => {
  try {
    const { lat, lon } = req.query
    const url = `https://photon.komoot.io/reverse?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`
    const response = await fetch(url)
    const data = await response.json()
    res.json(data)
  } catch (err) {
    res.status(500).json({ features: [] })
  }
})

module.exports = router
