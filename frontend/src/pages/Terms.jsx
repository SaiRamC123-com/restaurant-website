import { Link } from 'react-router-dom'

export default function Terms() {
  return (
    <div className="min-h-screen bg-surface text-ink py-24 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-ink/10 rounded-3xl p-8 md:p-12 space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-2">
            Sharada Cafe
          </p>
          <h1 className="font-display text-3xl md:text-4xl">Terms &amp; Conditions</h1>
          <p className="text-xs text-muted mt-1">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">1. Orders &amp; Pricing</h2>
          <p>
            All menu prices are in INR and exclude applicable GST (5%). Home delivery is free within
            the configured free delivery radius; orders beyond that radius incur ₹10 per additional
            kilometer (rounded up).
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">2. Order Acceptance &amp; Cancellation</h2>
          <p>
            Orders are subject to kitchen availability. Sharada Cafe reserves the right to reject or
            cancel an order with a stated reason if items are unavailable or operational issues
            occur.
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">3. Contact</h2>
          <p>
            Sharada Cafe, 1082, Vinaya Marga, Near Jain Temple, Siddhartha Layout, Mysore,
            Karnataka – 570011, India.
          </p>
        </section>

        <div className="pt-4">
          <Link to="/" className="text-xs font-mono uppercase text-gold-dark underline">
            ← Back to Menu
          </Link>
        </div>
      </div>
    </div>
  )
}
