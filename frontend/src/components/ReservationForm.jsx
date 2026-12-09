import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { collection, onSnapshot, orderBy, query } from 'firebase/firestore'
import { db } from '../firebase'

export default function ReservationForm() {
  const [form, setForm] = useState({ name: '', phone: '', date: '', time: '', guests: 2, tableNumber: '' })
  const [tables, setTables] = useState([])
  const [status, setStatus] = useState('idle') // idle | sending | success | error

  useEffect(() => {
    const q = query(collection(db, 'tables'), orderBy('tableNumber', 'asc'))
    const unsub = onSnapshot(q, (snap) => {
      setTables(snap.docs.map((d) => ({ id: d.id, ...d.data() })))
    })
    return () => unsub()
  }, [])

  function handleChange(e) {
    setForm((f) => ({ ...f, [e.target.name]: e.target.value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setStatus('sending')
    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/reservations`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      })
      if (!res.ok) throw new Error('Failed')
      setStatus('success')
      setForm({ name: '', phone: '', date: '', time: '', guests: 2, tableNumber: '' })
    } catch (err) {
      console.error(err)
      setStatus('error')
    }
  }

  return (
    <section id="reserve" className="bg-ink scroll-mt-20">
      <div className="max-w-2xl mx-auto px-6 py-20">
        <div className="text-center mb-10">
          <p className="font-mono text-xs uppercase tracking-widest text-gold mb-2">Reserve</p>
          <h2 className="font-display text-4xl text-cream">Book Your Table</h2>
        </div>

        <motion.form
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
          onSubmit={handleSubmit}
          className="grid sm:grid-cols-2 gap-4"
        >
          <input
            name="name"
            value={form.name}
            onChange={handleChange}
            required
            placeholder="Full name"
            className="bg-cream/5 border border-cream/15 rounded-xl px-4 py-3 text-cream placeholder:text-cream/40 font-body text-sm focus:outline-none focus:border-gold"
          />
          <input
            name="phone"
            value={form.phone}
            onChange={handleChange}
            required
            placeholder="Phone number"
            className="bg-cream/5 border border-cream/15 rounded-xl px-4 py-3 text-cream placeholder:text-cream/40 font-body text-sm focus:outline-none focus:border-gold"
          />
          <input
            type="date"
            name="date"
            min={new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())}
            value={form.date}
            onChange={handleChange}
            required
            className="bg-cream/5 border border-cream/15 rounded-xl px-4 py-3 text-cream font-body text-sm focus:outline-none focus:border-gold"
          />
          <input
            type="time"
            name="time"
            value={form.time}
            onChange={handleChange}
            required
            className="bg-cream/5 border border-cream/15 rounded-xl px-4 py-3 text-cream font-body text-sm focus:outline-none focus:border-gold"
          />
          <select
            name="tableNumber"
            value={form.tableNumber}
            onChange={handleChange}
            required
            className="bg-ink border border-cream/15 rounded-xl px-4 py-3 text-cream font-body text-sm focus:outline-none focus:border-gold"
          >
            <option value="">Select Table ({tables.length} available)</option>
            {tables.map((t) => (
              <option key={t.id} value={t.tableNumber}>
                Table {t.tableNumber} ({t.status || 'available'})
              </option>
            ))}
          </select>
          <input
            type="number"
            name="guests"
            min="1"
            max="20"
            value={form.guests}
            onChange={handleChange}
            placeholder="Guests"
            className="bg-cream/5 border border-cream/15 rounded-xl px-4 py-3 text-cream placeholder:text-cream/40 font-body text-sm focus:outline-none focus:border-gold sm:col-span-2"
          />

          <button
            type="submit"
            disabled={status === 'sending'}
            className="sm:col-span-2 bg-gold text-ink py-3 rounded-full font-body text-sm hover:bg-gold-dark transition-colors disabled:opacity-50"
          >
            {status === 'sending' ? 'Booking...' : 'Confirm Reservation'}
          </button>

          {status === 'success' && (
            <p className="sm:col-span-2 text-center text-emerald-400 text-sm font-body">
              Table reserved — we'll see you then.
            </p>
          )}
          {status === 'error' && (
            <p className="sm:col-span-2 text-center text-rose-400 text-sm font-body">
              Something went wrong — please try again.
            </p>
          )}
        </motion.form>
      </div>
    </section>
  )
}