import { motion } from 'framer-motion'
import { FiStar } from 'react-icons/fi'

const reviews = [
  {
    name: 'Ananya R.',
    text: 'Best butter chicken I have had outside of Delhi. The ambience matched the food perfectly.',
    rating: 5,
  },
  {
    name: 'Karthik M.',
    text: 'Reserved a table for an anniversary dinner — everything from service to plating felt five-star.',
    rating: 5,
  },
  {
    name: 'Divya S.',
    text: 'The dal makhani alone is worth the visit. Will absolutely be back with family.',
    rating: 5,
  },
]

export default function Testimonials() {
  return (
    <section className="bg-surface py-20">
      <div className="max-w-6xl mx-auto px-6">
        <div className="text-center mb-12">
          <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Guest Reviews</p>
          <h2 className="font-display text-4xl text-ink">Loved by Our Guests</h2>
        </div>

        <div className="grid md:grid-cols-3 gap-6">
          {reviews.map((r, i) => (
            <motion.div
              key={r.name}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: i * 0.1 }}
              className="bg-white rounded-2xl p-6 shadow-sm border border-ink/5"
            >
              <div className="flex gap-1 text-gold mb-3">
                {Array.from({ length: r.rating }).map((_, idx) => (
                  <FiStar key={idx} size={14} fill="currentColor" />
                ))}
              </div>
              <p className="text-muted font-body text-sm leading-relaxed mb-4">"{r.text}"</p>
              <p className="font-display text-ink">{r.name}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  )
}