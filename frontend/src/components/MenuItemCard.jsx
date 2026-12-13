import { useState } from 'react'
import { motion } from 'framer-motion'
import { useCart } from '../context/CartContext'

export default function MenuItemCard({ item, onOpen }) {
  const [qty, setQty] = useState(1)
  const { addItem } = useCart()

  const isAvailable = item.available !== false

  function handleAdd(e) {
    e.stopPropagation() // prevent triggering onOpen when clicking Add
    if (!isAvailable) return
    addItem(item, qty)
    setQty(1)
  }

  function incQty(e) {
    e.stopPropagation()
    setQty((q) => q + 1)
  }

  function decQty(e) {
    e.stopPropagation()
    setQty((q) => Math.max(1, q - 1))
  }

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -16 }}
      transition={{ duration: 0.35 }}
      onClick={() => onOpen(item)}
      className="group cursor-pointer rounded-2xl overflow-hidden bg-surface shadow-sm hover:shadow-lg transition-shadow duration-300"
    >
      <div className="relative aspect-square overflow-hidden">
        <img
          src={item.image}
          alt={item.name}
          loading="lazy"
          className={`w-full h-full object-cover transition-transform duration-500 ${
            isAvailable ? 'group-hover:scale-105' : 'blur-sm opacity-60 grayscale'
          }`}
        />
        <span
          className={`absolute top-3 left-3 w-5 h-5 rounded-sm border-2 flex items-center justify-center bg-cream ${
            item.isVeg ? 'border-emerald-600' : 'border-rose-700'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${item.isVeg ? 'bg-emerald-600' : 'bg-rose-700'}`}
          />
        </span>
        {!isAvailable && (
          <div className="absolute inset-0 flex items-center justify-center bg-ink/30">
            <span className="-rotate-12 px-4 py-1.5 rounded-full bg-rose-700 text-white text-xs font-mono uppercase tracking-widest shadow-lg border border-white/30">
              Sold Out
            </span>
          </div>
        )}
      </div>

      <div className="p-4">
        {item.subCategory && (
          <p className="font-mono text-[10px] uppercase tracking-wider text-gold-dark mb-1">
            {item.subCategory}
          </p>
        )}
        <h3 className="font-display text-lg text-ink">{item.name}</h3>
        <p className="text-xs text-muted font-body mt-1 line-clamp-2">{item.desc}</p>
        <div className="flex items-center justify-between mt-3">
          <span className="font-mono text-sm text-gold">₹{item.price}</span>
          <span className="text-xs font-body text-muted group-hover:text-ink transition-colors">
            View →
          </span>
        </div>

        <div className="flex items-center justify-between mt-3">
          <div className="flex items-center border rounded-full">
            <button onClick={decQty} className="px-2 text-sm">−</button>
            <span className="px-2 text-sm">{qty}</span>
            <button onClick={incQty} className="px-2 text-sm">+</button>
          </div>
          <button
            onClick={handleAdd}
            disabled={!isAvailable}
            className="bg-black text-white text-xs px-4 py-1.5 rounded-full disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isAvailable ? 'Add' : 'Sold Out'}
          </button>
        </div>
      </div>
    </motion.div>
  )
}