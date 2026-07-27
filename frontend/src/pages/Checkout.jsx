import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { FiCheckCircle } from 'react-icons/fi'

export default function Checkout() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-surface px-6">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="text-center max-w-sm"
      >
        <FiCheckCircle size={56} className="text-emerald-600 mx-auto mb-6" />
        <h1 className="font-display text-3xl text-ink mb-3">Order Confirmed</h1>
        <p className="text-muted font-body mb-8">
          Your ticket has been sent to the kitchen. Thank you for dining with us.
        </p>
        <Link
          to="/"
          className="inline-block bg-ink text-cream px-6 py-3 rounded-full font-body text-sm hover:bg-gold hover:text-ink transition-colors"
        >
          Back to Menu
        </Link>
      </motion.div>
    </div>
  )
}