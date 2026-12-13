import { Link } from 'react-router-dom'

export default function PrivacyPolicy() {
  return (
    <div className="min-h-screen bg-surface text-ink py-24 px-6">
      <div className="max-w-3xl mx-auto bg-white border border-ink/10 rounded-3xl p-8 md:p-12 space-y-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-2">
            Sharada Cafe
          </p>
          <h1 className="font-display text-3xl md:text-4xl">Privacy Policy</h1>
          <p className="text-xs text-muted mt-1">Last updated: December 2026</p>
        </div>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">1. Information We Collect</h2>
          <p>
            When you place an order or reserve a table at Sharada Cafe, we collect your name,
            phone number, delivery address (for home delivery), and order details solely to fulfill
            your request.
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">2. Location &amp; Delivery</h2>
          <p>
            Device location or address coordinates are used only to calculate delivery distance and
            applicable delivery charges from Sharada Cafe (1082, Vinaya Marga, Siddhartha Layout,
            Mysore – 570011).
          </p>
        </section>

        <section className="space-y-2 text-sm text-ink/80 leading-relaxed">
          <h2 className="font-display text-lg text-ink">3. Payments &amp; Data Security</h2>
          <p>
            Online payments are processed securely through Razorpay. We do not store raw card or
            UPI credentials on our servers. Order and invoice records are stored securely in Firebase
            Firestore.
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
