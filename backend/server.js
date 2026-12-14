const express = require('express')
const cors = require('cors')
require('dotenv').config()

const ordersRoute = require('./routes/orders')
const reservationsRoute = require('./routes/reservations')
const chatRoute = require('./routes/chat')
const tablesRoute = require('./routes/tables')
const menuRoute = require('./routes/menu')
const billingRoute = require('./routes/billing')
const staffRoute = require('./routes/staff')
const paymentsRoute = require('./routes/payments')
const geocodeRoute = require('./routes/geocode')
const growthAiRoute = require('./routes/growthAi')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use('/api/payments/webhook', express.raw({ type: 'application/json' }))
app.use(express.json({ limit: '5mb' }))

app.use('/api/orders', ordersRoute)
app.use('/api/reservations', reservationsRoute)
app.use('/api/chat', chatRoute)
app.use('/api/tables', tablesRoute)
app.use('/api/menu', menuRoute)
app.use('/api/billing', billingRoute)
app.use('/api/staff', staffRoute)
app.use('/api/payments', paymentsRoute)
app.use('/api/geocode', geocodeRoute)
app.use('/api/growth-ai', growthAiRoute)

app.get('/', (req, res) => {
  res.send('Restaurant API is running')
})

app.listen(PORT, '0.0.0.0', () => {
  console.log(`Server running on port ${PORT}`)
})