import { useEffect, useState } from 'react';
import { collection, query, orderBy, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';

function CountdownBadge({ deliverBy }) {
  const [remaining, setRemaining] = useState('');

  useEffect(() => {
    const interval = setInterval(() => {
      const diffMs = deliverBy.toDate() - new Date();
      if (diffMs <= 0) {
        setRemaining('Overdue');
        return;
      }
      const mins = Math.floor(diffMs / 60000);
      const secs = Math.floor((diffMs % 60000) / 1000);
      setRemaining(`${mins}m ${secs}s`);
    }, 1000);
    return () => clearInterval(interval);
  }, [deliverBy]);

  return (
    <span className={`text-sm font-mono px-3 py-1 rounded-full ${
      remaining === 'Overdue' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'
    }`}>
      {remaining}
    </span>
  );
}

export default function OwnerDashboard() {
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    const q = query(collection(db, 'orders'), orderBy('orderedAt', 'desc'));
    const unsubscribe = onSnapshot(q, (snapshot) => {
      setOrders(snapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() })));
    });
    return () => unsubscribe();
  }, []);

  return (
    <div className="max-w-3xl mx-auto py-10 px-6">
      <h1 className="text-3xl font-serif mb-8">Kitchen Orders</h1>
      <div className="space-y-4">
        {orders.map((order) => (
          <div key={order.id} className="border rounded-2xl p-5 flex justify-between items-start">
            <div>
              {order.items.map((item) => (
                <p key={item.id} className="text-sm">
                  {item.qty} × {item.name}
                </p>
              ))}
              <p className="text-xs text-gray-400 mt-2">Total: ₹{order.subtotal}</p>
            </div>
            <CountdownBadge deliverBy={order.deliverBy} />
          </div>
        ))}
        {orders.length === 0 && (
          <p className="text-gray-400 text-center">No orders yet.</p>
        )}
      </div>
    </div>
  );
}