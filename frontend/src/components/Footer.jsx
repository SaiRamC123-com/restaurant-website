import { FiInstagram, FiMapPin, FiMail, FiPhone } from 'react-icons/fi'

export default function Footer() {
  return (
    <footer className="bg-ink border-t border-cream/10">
      <div className="max-w-6xl mx-auto px-6 py-16 grid md:grid-cols-3 gap-10 text-cream">
        <div>
          <h3 className="font-display text-2xl mb-3">Saffron &amp; Ember</h3>
          <p className="text-sm text-cream/60 font-body flex items-center gap-2 mb-4">
            <FiMapPin size={14} /> [Restaurant address here]
          </p>
          <a
            href="#"
            aria-label="Instagram"
            className="w-9 h-9 rounded-full border border-cream/20 flex items-center justify-center hover:border-gold hover:text-gold transition-colors"
          >
            <FiInstagram size={15} />
          </a>
        </div>

        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cream/50 mb-3">Hours</p>
          <p className="text-sm text-cream/70 font-body">Mon – Sun, 12:00pm – 11:00pm</p>
        </div>

        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-cream/50 mb-3">Contact</p>
          <p className="text-sm text-cream/70 font-body flex items-center gap-2 mb-1">
            <FiMail size={14} /> hello@saffronember.com
          </p>
          <p className="text-sm text-cream/70 font-body flex items-center gap-2">
            <FiPhone size={14} /> [Phone here]
          </p>
        </div>
      </div>
      <div className="text-center text-xs text-cream/40 font-mono pb-8">
        © {new Date().getFullYear()} Saffron &amp; Ember
      </div>
    </footer>
  )
}