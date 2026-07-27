import { motion } from 'framer-motion'

export default function About() {
  return (
    <section id="about" className="bg-surface scroll-mt-20">
      <div className="max-w-6xl mx-auto px-6 py-20 grid md:grid-cols-2 gap-12 items-center">
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          whileInView={{ opacity: 1, scale: 1 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.7 }}
        >
          <img
            src="https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=1200&q=80"
            alt="Our kitchen"
            className="rounded-3xl object-cover w-full h-[420px] shadow-lg"
          />
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: '-100px' }}
          transition={{ duration: 0.6 }}
        >
          <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Our Story</p>
          <h2 className="font-display text-4xl mb-5 text-ink">Cooked with patience.</h2>
          <p className="text-muted font-body leading-relaxed max-w-md">
            Every dish here starts hours, sometimes days, before it reaches your
            table — slow-braised gravies, hand-ground spices, and recipes passed
            down through generations of our kitchen. We don't rush flavor.
          </p>
        </motion.div>
      </div>
    </section>
  )
}