const express = require('express')
const crypto = require('crypto')
const Razorpay = require('razorpay')
const router = express.Router()
const { db, FieldValue } = require('../firebase')
const { verifyToken, requireRole } = require('../middleware/auth')

function getRazorpayClient() {
  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    throw new Error('Razorpay credentials are not configured in backend .env')
  }
  return new Razorpay({
    key_id: process.env.RAZORPAY_KEY_ID,
    key_secret: process.env.RAZORPAY_KEY_SECRET,
  })
}

// Create Dynamic UPI QR for an existing order (server-side amount)
router.post('/create-qr', async (req, res) => {
  try {
    const { orderId } = req.body
    if (!orderId) return res.status(400).json({ error: 'orderId is required' })

    const orderRef = db.collection('orders').doc(orderId)
    const orderSnap = await orderRef.get()
    if (!orderSnap.exists) return res.status(404).json({ error: 'Order not found' })

    const order = orderSnap.data()
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ error: 'Order is already paid' })
    }

    const amountInPaise = Math.round(Number(order.totalAmount || order.subtotal || 0) * 100)
    if (amountInPaise <= 0) {
      return res.status(400).json({ error: 'Invalid order amount' })
    }

    const rzp = getRazorpayClient()
    const closeBy = Math.floor(Date.now() / 1000) + 15 * 60 // 15 minutes

    const qr = await rzp.qrCodes.create({
      type: 'upi_qr',
      name: `Saffron & Ember #${orderId.slice(-6).toUpperCase()}`,
      usage: 'single_use',
      fixed_amount: true,
      payment_amount: amountInPaise,
      description: `Order ${orderId}`,
      close_by: closeBy,
      notes: { orderId },
    })

    const paymentRef = await db.collection('payments').add({
      restaurantId: order.restaurantId || 'saffron-ember',
      orderId,
      customerId: order.customerId || null,
      amount: Number(order.totalAmount || order.subtotal),
      currency: 'INR',
      paymentMethod: 'upi_qr',
      provider: 'razorpay',
      providerOrderId: null,
      providerPaymentId: null,
      providerQrId: qr.id,
      paymentStatus: 'pending',
      expiresAt: new Date(closeBy * 1000).toISOString(),
      createdAt: FieldValue.serverTimestamp(),
      verifiedAt: null,
    })

    res.status(201).json({
      paymentId: paymentRef.id,
      qrId: qr.id,
      imageUrl: qr.image_url,
      amount: Number(order.totalAmount || order.subtotal),
      expiresAt: new Date(closeBy * 1000).toISOString(),
    })
  } catch (err) {
    console.error('Create QR error:', err)
    res.status(500).json({ error: err.message || 'Failed to generate UPI QR' })
  }
})

// Create Razorpay Order for Online Payment
router.post('/create-online', async (req, res) => {
  try {
    const { orderId } = req.body
    if (!orderId) return res.status(400).json({ error: 'orderId is required' })

    const orderSnap = await db.collection('orders').doc(orderId).get()
    if (!orderSnap.exists) return res.status(404).json({ error: 'Order not found' })

    const order = orderSnap.data()
    if (order.paymentStatus === 'paid') {
      return res.status(400).json({ error: 'Order is already paid' })
    }

    const amountInPaise = Math.round(Number(order.totalAmount || order.subtotal || 0) * 100)
    const rzp = getRazorpayClient()
    const rzpOrder = await rzp.orders.create({
      amount: amountInPaise,
      currency: 'INR',
      receipt: orderId,
      notes: { orderId },
    })

    const paymentRef = await db.collection('payments').add({
      restaurantId: order.restaurantId || 'saffron-ember',
      orderId,
      customerId: order.customerId || null,
      amount: Number(order.totalAmount || order.subtotal),
      currency: 'INR',
      paymentMethod: 'online',
      provider: 'razorpay',
      providerOrderId: rzpOrder.id,
      providerPaymentId: null,
      providerQrId: null,
      paymentStatus: 'pending',
      createdAt: FieldValue.serverTimestamp(),
      verifiedAt: null,
    })

    res.status(201).json({
      paymentId: paymentRef.id,
      razorpayOrderId: rzpOrder.id,
      amount: amountInPaise,
      currency: 'INR',
      keyId: process.env.RAZORPAY_KEY_ID,
    })
  } catch (err) {
    console.error('Create online order error:', err)
    res.status(500).json({ error: err.message || 'Failed to initiate online payment' })
  }
})

// Razorpay Webhook (trusted server-side verification)
router.post('/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.headers['x-razorpay-signature']
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET
    if (!secret || !signature) {
      return res.status(400).json({ error: 'Missing webhook signature or secret' })
    }

    const rawBody = Buffer.isBuffer(req.body) ? req.body.toString('utf8') : JSON.stringify(req.body)
    const expected = crypto.createHmac('sha256', secret).update(rawBody).digest('hex')
    if (expected !== signature) {
      return res.status(400).json({ error: 'Invalid webhook signature' })
    }

    const event = Buffer.isBuffer(req.body) ? JSON.parse(rawBody) : req.body
    const eventId = req.headers['x-razorpay-event-id'] || `${event.event}_${event.created_at}`

    // Duplicate-event protection
    const eventRef = db.collection('webhookEvents').doc(eventId)
    const eventSnap = await eventRef.get()
    if (eventSnap.exists) {
      return res.json({ status: 'duplicate_ignored' })
    }
    await eventRef.set({ event: event.event, receivedAt: FieldValue.serverTimestamp() })

    const payload = event.payload || {}
    const paymentEntity = payload.payment?.entity
    const qrEntity = payload.qr_code?.entity
    const orderId =
      paymentEntity?.notes?.orderId ||
      qrEntity?.notes?.orderId ||
      null

    if (orderId) {
      if (event.event === 'payment.captured' || event.event === 'qr_code.credited') {
        await db.collection('orders').doc(orderId).update({
          paymentStatus: 'paid',
          orderStatus: 'confirmed',
          status: 'confirmed',
          providerPaymentId: paymentEntity?.id || null,
          paidAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        })

        await db.collection('invoices').doc(orderId).set(
          {
            paymentStatus: 'paid',
            verifiedAt: FieldValue.serverTimestamp(),
          },
          { merge: true }
        )

        const paySnap = await db.collection('payments').where('orderId', '==', orderId).get()
        for (const docSnap of paySnap.docs) {
          await docSnap.ref.update({
            paymentStatus: 'paid',
            providerPaymentId: paymentEntity?.id || null,
            verifiedAt: FieldValue.serverTimestamp(),
          })
        }
      } else if (event.event === 'payment.failed') {
        await db.collection('orders').doc(orderId).update({
          paymentStatus: 'failed',
          updatedAt: FieldValue.serverTimestamp(),
        })
      } else if (event.event === 'qr_code.closed') {
        const paySnap = await db.collection('payments').where('orderId', '==', orderId).get()
        for (const docSnap of paySnap.docs) {
          if (docSnap.data().paymentStatus === 'pending') {
            await docSnap.ref.update({ paymentStatus: 'expired' })
          }
        }
      }
    }

    res.json({ status: 'ok' })
  } catch (err) {
    console.error('Webhook error:', err)
    res.status(500).json({ error: 'Webhook processing failed' })
  }
})

// Staff marks Cash on Delivery / Pay at Restaurant as Paid
router.post('/:orderId/mark-cod-paid', verifyToken, requireRole('owner', 'manager', 'cashier'), async (req, res) => {
  try {
    const { orderId } = req.params
    const orderRef = db.collection('orders').doc(orderId)
    const orderSnap = await orderRef.get()
    if (!orderSnap.exists) return res.status(404).json({ error: 'Order not found' })

    const order = orderSnap.data()
    await orderRef.update({
      paymentStatus: 'paid',
      collectedBy: req.user.email || req.user.uid,
      collectedAt: FieldValue.serverTimestamp(),
      updatedAt: FieldValue.serverTimestamp(),
    })

    await db.collection('invoices').doc(orderId).set(
      {
        paymentStatus: 'paid',
        verifiedAt: FieldValue.serverTimestamp(),
      },
      { merge: true }
    )

    await db.collection('payments').add({
      restaurantId: order.restaurantId || 'saffron-ember',
      orderId,
      customerId: order.customerId || null,
      amount: Number(order.totalAmount || order.subtotal || 0),
      currency: 'INR',
      paymentMethod: order.paymentMethod || 'cash_on_delivery',
      provider: 'cash',
      providerOrderId: null,
      providerPaymentId: null,
      providerQrId: null,
      paymentStatus: 'paid',
      collectedBy: req.user.email || req.user.uid,
      createdAt: FieldValue.serverTimestamp(),
      verifiedAt: FieldValue.serverTimestamp(),
    })

    res.json({ success: true })
  } catch (err) {
    console.error('Mark COD paid error:', err)
    res.status(500).json({ error: 'Failed to mark COD paid' })
  }
})

module.exports = router
