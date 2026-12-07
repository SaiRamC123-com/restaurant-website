const { auth, db } = require('../firebase')

async function resolveUserProfile(decoded) {
  let role = decoded.role || 'customer'
  let restaurantId = decoded.restaurantId || 'saffron-ember'

  if (!decoded.role) {
    const userDoc = await db.collection('users').doc(decoded.uid).get()
    if (userDoc.exists) {
      const data = userDoc.data()
      role = data.role || 'customer'
      restaurantId = data.restaurantId || restaurantId
    }
  }

  return {
    uid: decoded.uid,
    email: decoded.email || '',
    name: decoded.name || '',
    role,
    restaurantId,
  }
}

async function verifyToken(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    if (!header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Missing or invalid authorization header' })
    }
    const token = header.slice(7)
    const decoded = await auth.verifyIdToken(token)
    req.user = await resolveUserProfile(decoded)
    next()
  } catch (err) {
    console.error('Auth error:', err.message)
    return res.status(401).json({ error: 'Unauthorized' })
  }
}

async function optionalAuth(req, res, next) {
  try {
    const header = req.headers.authorization || ''
    if (header.startsWith('Bearer ')) {
      const token = header.slice(7)
      const decoded = await auth.verifyIdToken(token)
      req.user = await resolveUserProfile(decoded)
    }
  } catch {
    // Guest fallback
  }
  next()
}

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ error: 'Authentication required' })
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ error: 'Insufficient permissions' })
    }
    next()
  }
}

module.exports = { verifyToken, optionalAuth, requireRole }
