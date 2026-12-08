import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'

const PETALS = Array.from({ length: 28 }, (_, i) => ({
  id: i,
  left: (i * 3.6 + (i % 5) * 2) % 98,
  delay: (i % 7) * 0.25,
  duration: 4 + (i % 4) * 0.7,
  drift: (i % 2 === 0 ? 1 : -1) * (25 + (i % 3) * 15),
  size: 10 + (i % 4) * 4,
  type: i % 5 === 0 ? 'sparkle' : i % 3 === 0 ? 'cream' : 'rose',
}))

export default function FlowerShower({ active }) {
  const [visible, setVisible] = useState(active)

  useEffect(() => {
    if (!active) return
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    if (prefersReduced) {
      setVisible(false)
      return
    }
    setVisible(true)
    const timer = setTimeout(() => setVisible(false), 6000)
    return () => clearTimeout(timer)
  }, [active])

  if (!visible) return null

  return (
    <div className="pointer-events-none fixed inset-0 z-50 overflow-hidden" aria-hidden="true">
      {PETALS.map((p) => (
        <motion.div
          key={p.id}
          initial={{ y: -30, x: 0, opacity: 0, rotate: 0 }}
          animate={{
            y: '105vh',
            x: [0, p.drift, -p.drift * 0.6, p.drift * 0.4],
            opacity: [0, 0.9, 0.85, 0],
            rotate: 360,
          }}
          transition={{
            duration: p.duration,
            delay: p.delay,
            ease: 'easeInOut',
          }}
          style={{ left: `${p.left}%`, position: 'absolute', top: 0 }}
        >
          {p.type === 'sparkle' ? (
            <span className="text-gold text-sm">✦</span>
          ) : (
            <span
              style={{
                display: 'block',
                width: p.size,
                height: p.size * 0.7,
                borderRadius: '60% 40% 70% 30%',
                backgroundColor: p.type === 'cream' ? '#f3ede0' : '#f4a7b9',
                boxShadow: '0 2px 6px rgba(0,0,0,0.08)',
              }}
            />
          )}
        </motion.div>
      ))}
    </div>
  )
}
