import { motion } from 'framer-motion'

const photos = [
  'https://images.unsplash.com/photo-1552566626-52f8b828add9?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1414235077428-338989a2e8c0?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=500&q=80',
  'https://images.unsplash.com/photo-1577106263724-2c8e03bfe9cf?auto=format&fit=crop&w=500&q=80',
]

export default function Gallery() {
  return (
    <section className="bg-ink py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-10">
          <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Ambience</p>
          <h2 className="font-display text-4xl text-cream">A Room Worth Remembering</h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {photos.map((src, i) => (
            <motion.img
              key={src}
              src={src}
              alt="Restaurant ambience"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="rounded-2xl object-cover w-full h-48 md:h-64 hover:scale-105 transition-transform duration-500"
            />
          ))}
        </div>
      </div>
    </section>
  )
}