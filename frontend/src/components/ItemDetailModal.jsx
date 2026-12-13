import { motion } from 'framer-motion'
import { FiX, FiPlus, FiMinus } from 'react-icons/fi'
import { useState } from 'react'
import { useCart } from '../context/CartContext.jsx'

export default function ItemDetailModal({ item, onClose }) {
  const { addItem } = useCart()
  const [qty, setQty] = useState(1)
  const [added, setAdded] = useState(false)

  function handleAdd() {
    for (let i = 0; i < qty; i++) addItem(item)
    setAdded(true)
    setTimeout(() => {
      setAdded(false)
      onClose()
    }, 700)
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="absolute inset-0 bg-ink/60 backdrop-blur-sm"
      />

      <motion.div
        initial={{ opacity: 0, scale: 0.92, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92, y: 20 }}
        transition={{ type: 'spring', damping: 26, stiffness: 300 }}
        className="relative max-w-lg w-full bg-surface rounded-3xl overflow-hidden shadow-2xl max-h-[85vh] overflow-y-auto"
      >
        <div className="relative">
          <img
            src={item.image}
            alt={item.name}
            className="w-full h-64 md:h-80 object-cover"
          />
          <button
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 w-9 h-9 rounded-full bg-cream/90 backdrop-blur-sm flex items-center justify-center hover:bg-cream transition-colors"
          >
            <FiX size={18} />
          </button>
          <span
            className={`absolute top-4 left-4 w-6 h-6 rounded-sm border-2 flex items-center justify-center bg-cream ${
              item.isVeg ? 'border-emerald-600' : 'border-rose-700'
            }`}
          >
            <span className={`w-2.5 h-2.5 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-700'}`} />
          </span>
        </div>

        <div className="p-6">
          <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">
            {item.category}{item.subCategory ? ` • ${item.subCategory}` : ''}
          </p>
          <h2 className="font-display text-3xl text-ink mb-3">{item.name}</h2>
          <p className="text-muted font-body leading-relaxed mb-6">{item.desc}</p>

          <div className="flex items-center justify-between">
            <span className="font-mono text-xl text-ink">₹{item.price}</span>

            <div className="flex items-center gap-3">
              <div className="flex items-center gap-3 border border-ink/15 rounded-full px-3 py-2">
                <button
                  onClick={() => setQty((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="w-6 h-6 flex items-center justify-center hover:text-gold"
                >
                  <FiMinus size={14} />
                </button>
                <span className="w-4 text-center font-mono text-sm">{qty}</span>
                <button
                  onClick={() => setQty((q) => q + 1)}
                  aria-label="Increase quantity"
                  className="w-6 h-6 flex items-center justify-center hover:text-gold"
                >
                  <FiPlus size={14} />
                </button>
              </div>

              <button
                onClick={handleAdd}
                disabled={item.available === false}
                className={`px-6 py-3 rounded-full font-body text-sm transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                  added ? 'bg-emerald-600 text-cream' : 'bg-ink text-cream hover:bg-gold hover:text-ink'
                }`}
              >
                {item.available === false ? 'Sold Out' : added ? 'Added ✓' : 'Add to Order'}
              </button>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  )
}