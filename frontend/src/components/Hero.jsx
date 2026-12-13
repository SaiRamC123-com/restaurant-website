import { motion } from 'framer-motion'

export default function Hero() {
  return (
    <section className="relative min-h-[85vh] md:h-screen min-h-[560px] flex items-end overflow-hidden">
      <div className="absolute inset-0">
        <img
          src="https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=1600&q=80"
          alt="Restaurant ambience"
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink via-ink/40 to-ink/10" />
      </div>

      <div className="relative max-w-6xl mx-auto px-5 sm:px-6 pt-28 pb-14 md:pb-24 w-full">
        <motion.p
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="font-mono text-xs uppercase tracking-[0.3em] text-gold mb-4"
        >
          Fine Dining - Est. Excellence
        </motion.p>

        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.1 }}
          className="font-display text-4xl sm:text-5xl md:text-7xl text-cream leading-[1.08] max-w-2xl"
        >
          A table, always waiting.
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.2 }}
          className="mt-6 max-w-md text-cream/70 text-lg font-body"
        >
          Seasonal ingredients, time-honored technique, and a menu built to be
          remembered. Reserve your evening, or order ahead.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.3 }}
          className="mt-7 md:mt-9 flex flex-wrap items-center gap-3 sm:gap-4"
        >
          <a
            href="#menu"
            className="bg-gold text-ink px-7 py-3 rounded-full font-body text-sm hover:bg-gold-dark transition-colors"
          >
            View Menu
          </a>
          <a
            href="#reserve"
            className="border border-cream/30 text-cream px-7 py-3 rounded-full font-body text-sm hover:bg-cream/10 transition-colors"
          >
            Reserve a Table
          </a>
        </motion.div>
      </div>
    </section>
  )
}