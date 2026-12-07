import { useEffect, useRef, useState } from 'react'
import { collection, onSnapshot, orderBy, query, updateDoc, doc, serverTimestamp } from 'firebase/firestore'
import { db } from '../firebase'
import { playNotificationSound } from '../utils/sound'
import { ChefHat, Clock, Volume2, VolumeX } from 'lucide-react'

const KITCHEN_STATUSES = ['new', 'accepted', 'preparing', 'ready']

export default function KitchenDisplay() {
  const [orders, setOrders] = useState([])
  const [soundEnabled, setSoundEnabled] = useState(true)
  const prevCountRef = useRef(0)

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('createdAt', 'desc'))
    const unsub = onSnapshot(q, (snap) => {
      const list = snap.docs.map((d) => ({ id: d.id, ...d.data() }))
      const active = list.filter((o) => KITCHEN_STATUSES.includes(o.orderStatus || o.status || 'new'))
      if (soundEnabled && active.length > prevCountRef.current && prevCountRef.current !== 0) {
        playNotificationSound()
      }
      prevCountRef.current = active.length
      setOrders(active)
    })
    return () => unsub()
  }, [soundEnabled])

  const updateStatus = async (orderId, nextStatus) => {
    await updateDoc(doc(db, 'orders', orderId), {
      orderStatus: nextStatus,
      status: nextStatus,
      updatedAt: serverTimestamp(),
    })
  }

  return (
    <div className="min-h-screen bg-ink text-cream py-24 px-6">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-gold mb-1">
              Saffron & Ember
            </p>
            <h1 className="font-display text-3xl md:text-4xl flex items-center gap-3">
              <ChefHat className="w-8 h-8 text-gold" /> Kitchen Display System
            </h1>
          </div>
          <button
            onClick={() => setSoundEnabled((s) => !s)}
            className="flex items-center gap-2 px-4 py-2 rounded-full border border-cream/20 text-sm hover:bg-cream/10"
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-gold" /> : <VolumeX className="w-4 h-4 text-muted" />}
            {soundEnabled ? 'Sound On' : 'Sound Muted'}
          </button>
        </div>

        {orders.length === 0 ? (
          <div className="border border-cream/10 rounded-3xl p-12 text-center text-cream/60">
            No active kitchen orders right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {orders.map((order) => {
              const status = order.orderStatus || order.status || 'new'
              return (
                <div
                  key={order.id}
                  className="bg-surface text-ink rounded-3xl p-6 flex flex-col justify-between border border-gold/30"
                >
                  <div>
                    <div className="flex items-center justify-between mb-3">
                      <span className="font-mono text-xs uppercase tracking-wider px-3 py-1 rounded-full bg-ink text-cream">
                        #{order.id.slice(-6).toUpperCase()}
                      </span>
                      <span className="font-mono text-xs uppercase px-3 py-1 rounded-full bg-gold/20 text-ink">
                        {order.orderType === 'dine_in' && order.tableNumber
                          ? `Table ${order.tableNumber}`
                          : order.orderType || 'dine_in'}
                      </span>
                    </div>

                    <p className="text-xs text-muted flex items-center gap-1 mb-4">
                      <Clock className="w-3.5 h-3.5" />
                      {order.customerName || 'Guest'} • Status: <strong className="uppercase">{status}</strong>
                    </p>

                    <ul className="space-y-2 border-t border-ink/10 pt-4 mb-6">
                      {(order.items || []).map((item, idx) => (
                        <li key={idx} className="flex justify-between text-sm font-medium">
                          <span>
                            {item.qty} × {item.name}
                          </span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {status === 'new' && (
                      <button
                        onClick={() => updateStatus(order.id, 'accepted')}
                        className="col-span-2 bg-ink text-cream py-2.5 rounded-full text-xs font-mono uppercase tracking-wider hover:bg-gold hover:text-ink transition-colors"
                      >
                        Accept Order
                      </button>
                    )}
                    {(status === 'new' || status === 'accepted') && (
                      <button
                        onClick={() => updateStatus(order.id, 'preparing')}
                        className="col-span-2 bg-gold text-ink py-2.5 rounded-full text-xs font-mono uppercase tracking-wider hover:bg-gold-dark transition-colors"
                      >
                        Start Preparing
                      </button>
                    )}
                    {status === 'preparing' && (
                      <button
                        onClick={() => updateStatus(order.id, 'ready')}
                        className="col-span-2 bg-green-700 text-white py-2.5 rounded-full text-xs font-mono uppercase tracking-wider hover:bg-green-800 transition-colors"
                      >
                        Mark Ready
                      </button>
                    )}
                    {status === 'ready' && (
                      <button
                        onClick={() => updateStatus(order.id, 'served')}
                        className="col-span-2 border border-ink/20 text-ink py-2.5 rounded-full text-xs font-mono uppercase tracking-wider hover:bg-ink hover:text-cream transition-colors"
                      >
                        Mark Served
                      </button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
