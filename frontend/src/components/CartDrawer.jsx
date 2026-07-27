import { useState } from 'react';
import { useCart } from '../context/CartContext';
import PaymentScanner from './PaymentScanner';
import { collection, addDoc, Timestamp } from 'firebase/firestore';
import { db } from '../firebase';

export default function CartDrawer() {
  const {
    items,
    updateQty,
    removeItem,
    clearCart,
    subtotal,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  const [showScanner, setShowScanner] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState(null); // NEW

  function handlePlaceOrderClick() {
    if (items.length === 0) return;
    setShowScanner(true);
  }

  function handlePaymentConfirmed() {
    setShowScanner(false);
    placeOrder();
  }

  async function placeOrder() {
    const now = new Date();
    const deliverBy = new Date(now.getTime() + 10 * 60 * 1000);

    await addDoc(collection(db, 'orders'), {
      items,
      subtotal,
      status: 'paid',
      orderedAt: Timestamp.fromDate(now),
      deliverBy: Timestamp.fromDate(deliverBy),
    });

    setConfirmedOrder({ items, subtotal, deliverBy }); // show their own receipt
    clearCart();
  }

  if (!isCartOpen) return null;

  // NEW: confirmation screen shown after payment
  if (confirmedOrder) {
    return (
      <div className="fixed top-0 right-0 h-full w-full max-w-sm bg-white shadow-xl z-40 flex flex-col p-6">
        <h2 className="text-xl font-serif mb-1">Order Confirmed</h2>
        <p className="text-sm text-gray-400 mb-6">
          Your food will arrive in about 10 minutes.
        </p>

        <div className="flex-1 space-y-3">
          {confirmedOrder.items.map((item) => (
            <div key={item.id} className="flex justify-between text-sm">
              <span>{item.qty} × {item.name}</span>
              <span>₹{item.price * item.qty}</span>
            </div>
          ))}
        </div>

        <div className="border-t pt-4 mt-4 flex justify-between font-medium">
          <span>Total Paid</span>
          <span>₹{confirmedOrder.subtotal}</span>
        </div>

        <button
          onClick={() => {
            setConfirmedOrder(null);
            setIsCartOpen(false);
          }}
          className="mt-6 w-full bg-black text-white py-3 rounded-full"
        >
          Done
        </button>
      </div>
    );
  }

  return (
    <div className="fixed top-0 right-0 h-full w-full max-w-sm bg-white shadow-xl z-40 flex flex-col">
      <div className="flex items-center justify-between p-6 border-b">
        <div>
          <p className="text-xs uppercase tracking-wide text-gray-400">Your Order</p>
          <h2 className="text-xl font-serif">Ticket</h2>
        </div>
        <button onClick={() => setIsCartOpen(false)} className="text-2xl leading-none">&times;</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-4">
        {items.length === 0 && (
          <p className="text-gray-400 text-sm text-center mt-10">Your ticket is empty.</p>
        )}

        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium">{item.name}</p>
              <p className="text-xs text-gray-400">₹{item.price} each</p>
              <div className="flex items-center gap-2 mt-1 border rounded-full w-fit">
                <button onClick={() => updateQty(item.id, item.qty - 1)} className="px-2">−</button>
                <span className="px-1">{item.qty}</span>
                <button onClick={() => updateQty(item.id, item.qty + 1)} className="px-2">+</button>
              </div>
            </div>
            <div className="flex flex-col items-end gap-1">
              <span>₹{item.price * item.qty}</span>
              <button onClick={() => removeItem(item.id)} className="text-xs text-gray-400">
                Remove
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="p-6 border-t">
        <div className="flex justify-between mb-4">
          <span>Subtotal</span>
          <span className="font-medium">₹{subtotal}</span>
        </div>
        <button
          onClick={handlePlaceOrderClick}
          disabled={items.length === 0}
          className="w-full bg-black text-white py-4 rounded-full disabled:opacity-40"
        >
          Place Order
        </button>
      </div>

      {showScanner && (
        <PaymentScanner
          amount={subtotal}
          onConfirm={handlePaymentConfirmed}
          onClose={() => setShowScanner(false)}
        />
      )}
    </div>
  );
}