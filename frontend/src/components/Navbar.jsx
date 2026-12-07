import { useState, useEffect } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { FiShoppingBag, FiMenu, FiX } from 'react-icons/fi'
import { useCart } from '../context/CartContext.jsx'

export default function Navbar() {
  const { itemCount, setIsCartOpen } = useCart()
  const [mobileOpen, setMobileOpen] = useState(false)
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    function onScroll() {
      setScrolled(window.scrollY > 40)
    }
    window.addEventListener('scroll', onScroll)
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  const links = [
    { href: '/#menu', label: 'Menu' },
    { href: '/#reserve', label: 'Reserve' },
    { href: '/#about', label: 'About' },
  ]

  return (
    <header
      className={`fixed top-0 w-full z-40 transition-colors duration-300 ${
        scrolled ? 'bg-ink/95 backdrop-blur-sm shadow-lg' : 'bg-transparent'
      }`}
    >
      <nav className="max-w-6xl mx-auto px-6 py-5 flex items-center justify-between">
        <a href="/" className="font-display text-xl tracking-tight text-cream">
          Saffron <span className="text-gold">&</span> Ember
        </a>

        <div className="hidden md:flex items-center gap-8 font-body text-sm text-cream/70">
          {links.map((l) => (
            <a key={l.label} href={l.href} className="hover:text-gold transition-colors">
              {l.label}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setIsCartOpen(true)}
            className="relative flex items-center gap-2 border border-cream/20 rounded-full px-4 py-2 text-sm font-mono text-cream hover:border-gold hover:text-gold transition-colors"
            aria-label="Open cart"
          >
            <FiShoppingBag size={16} />
            <span>Order</span>
            <AnimatePresence>
              {itemCount > 0 && (
                <motion.span
                  key={itemCount}
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  exit={{ scale: 0 }}
                  className="absolute -top-2 -right-2 bg-gold text-ink text-xs w-5 h-5 rounded-full flex items-center justify-center"
                >
                  {itemCount}
                </motion.span>
              )}
            </AnimatePresence>
          </button>

          <button
            onClick={() => setMobileOpen(!mobileOpen)}
            className="md:hidden w-9 h-9 flex items-center justify-center text-cream"
            aria-label="Toggle menu"
          >
            {mobileOpen ? <FiX size={20} /> : <FiMenu size={20} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="md:hidden overflow-hidden bg-ink/98 border-t border-cream/10"
          >
            <div className="flex flex-col px-6 py-4 gap-4 font-body text-sm text-cream/70">
              {links.map((l) => (
                <a
                  key={l.label}
                  href={l.href}
                  onClick={() => setMobileOpen(false)}
                  className="hover:text-gold transition-colors"
                >
                  {l.label}
                </a>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}