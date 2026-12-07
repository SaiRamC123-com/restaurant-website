import { useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';

export default function CartDrawer() {
  const navigate = useNavigate();
  const {
    items,
    updateQty,
    removeItem,
    subtotal,
    isCartOpen,
    setIsCartOpen,
  } = useCart();

  function handlePlaceOrderClick() {
    if (items.length === 0) return;
    setIsCartOpen(false);
    navigate('/checkout');
  }

  if (!isCartOpen) return null;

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
    </div>
  );
}