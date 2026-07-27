const express = require('express')
const cors = require('cors')
require('dotenv').config()

const ordersRoute = require('./routes/orders')
const reservationsRoute = require('./routes/reservations')
const chatRoute = require('./routes/chat')

const app = express()
const PORT = process.env.PORT || 5000

app.use(cors())
app.use(express.json())

app.use('/api/orders', ordersRoute)
app.use('/api/reservations', reservationsRoute)
app.use('/api/chat', chatRoute)

app.get('/', (req, res) => {
  res.send('Restaurant API is running')
})

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`)
})