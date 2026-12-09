import { Printer, Download, CheckCircle2 } from 'lucide-react'

export default function DigitalInvoiceCard({ invoice, onClose }) {
  if (!invoice) return null

  const items = invoice.itemsSnapshot || invoice.items || []
  const subtotal = Number(invoice.subtotal || 0)
  const gst = Number(invoice.taxBreakdown?.gstAmount ?? invoice.tax ?? 0)
  const deliveryCharge = Number(invoice.deliveryCharge || 0)
  const discount = Number(invoice.discount || 0)
  const totalAmount = Number(invoice.totalAmount || subtotal + gst + deliveryCharge - discount)
  const payStatus = invoice.paymentStatus || 'paid'
  const payMethod = (invoice.paymentMethod || 'cash_on_delivery').replace(/_/g, ' ')

  return (
    <div className="bg-surface border border-gold/40 rounded-3xl overflow-hidden shadow-xl">
      {/* Luxury Dark Header */}
      <div className="bg-ink text-cream px-8 py-6 flex flex-wrap items-start justify-between gap-4 border-b border-gold/30">
        <div>
          <p className="font-mono text-[11px] uppercase tracking-[0.3em] text-gold mb-1">
            Official Tax Invoice
          </p>
          <h2 className="font-display text-3xl tracking-tight">
            Sharada <span className="text-gold">Cafe</span>
          </h2>
          <p className="text-[11px] text-cream/65 mt-1 max-w-xs">
            1082, Vinaya Marga, Near Jain Temple, Siddhartha Layout, Mysore, Karnataka – 570011
          </p>
        </div>
        <div className="text-right">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold text-ink text-[11px] font-mono uppercase font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" /> {payStatus}
          </span>
          <p className="font-mono text-xs text-gold mt-2">
            {invoice.invoiceNumber || `SE-${String(invoice.orderId || '').slice(-6).toUpperCase()}`}
          </p>
          <p className="font-mono text-[10px] text-cream/60 uppercase mt-0.5">{payMethod}</p>
        </div>
      </div>

      {/* Body */}
      <div className="p-8 space-y-6">
        <div className="grid grid-cols-2 gap-4 text-xs bg-cream/60 rounded-2xl p-4 border border-ink/5">
          <div>
            <p className="font-mono uppercase text-muted text-[10px]">Billed To</p>
            <p className="font-display text-base text-ink mt-0.5">{invoice.customerName || 'Guest'}</p>
            {invoice.customerPhone && <p className="text-muted">{invoice.customerPhone}</p>}
          </div>
          <div className="text-right">
            <p className="font-mono uppercase text-muted text-[10px]">Order Reference</p>
            <p className="font-mono text-ink mt-0.5">
              #{String(invoice.orderId || '').slice(-6).toUpperCase()}
            </p>
            {invoice.dateFormatted && <p className="text-muted">{invoice.dateFormatted}</p>}
          </div>
        </div>

        {/* Itemized Table */}
        <div className="divide-y divide-ink/10 text-sm">
          {items.map((item, idx) => (
            <div key={idx} className="py-2.5 flex justify-between items-center">
              <div>
                <span className="font-medium text-ink">{item.name}</span>
                <span className="text-xs text-muted ml-2">
                  {item.qty} × ₹{item.price}
                </span>
              </div>
              <span className="font-mono text-ink">₹{item.lineTotal || item.price * item.qty}</span>
            </div>
          ))}
        </div>

        {/* Totals */}
        <div className="bg-cream/40 rounded-2xl p-5 border border-gold/20 space-y-2 text-sm">
          <div className="flex justify-between text-muted">
            <span>Food Subtotal</span>
            <span className="font-mono">₹{subtotal}</span>
          </div>
          <div className="flex justify-between text-muted">
            <span>GST (5%)</span>
            <span className="font-mono">₹{gst}</span>
          </div>
          {deliveryCharge > 0 && (
            <div className="flex justify-between text-muted">
              <span>Delivery Charge</span>
              <span className="font-mono">₹{deliveryCharge}</span>
            </div>
          )}
          {discount > 0 && (
            <div className="flex justify-between text-emerald-700">
              <span>Discount</span>
              <span className="font-mono">-₹{discount}</span>
            </div>
          )}
          <div className="flex justify-between items-center pt-3 border-t border-ink/10 font-display text-xl text-ink">
            <span>Total Paid</span>
            <span className="font-mono text-gold-dark">₹{totalAmount}</span>
          </div>
        </div>

        <p className="text-center font-mono text-[11px] text-muted">
          Thank you for dining with Sharada Cafe.
        </p>

        {/* Actions */}
        <div className="flex flex-wrap gap-3 print:hidden">
          <button
            onClick={() => window.print()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full bg-ink text-cream text-xs font-mono uppercase hover:bg-gold hover:text-ink transition-colors"
          >
            <Printer className="w-4 h-4" /> Print Invoice
          </button>
          <button
            onClick={() => window.print()}
            className="flex-1 flex items-center justify-center gap-2 py-3 rounded-full border border-ink/20 text-xs font-mono uppercase hover:bg-cream transition-colors"
          >
            <Download className="w-4 h-4" /> Download PDF
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-5 py-3 rounded-full border border-ink/15 text-xs font-mono uppercase hover:bg-cream"
            >
              Close
            </button>
          )}
        </div>
      </div>
    </div>
  )
}
