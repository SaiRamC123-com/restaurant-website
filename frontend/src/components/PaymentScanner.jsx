export default function PaymentScanner({ amount, onConfirm, onClose }) {
  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-2xl p-8 max-w-sm w-full text-center shadow-xl">
        <h2 className="text-xl font-serif mb-2">Scan to Pay</h2>
        <p className="text-gray-500 mb-4">₹{amount}</p>

        <img
          src={`https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=upi://pay?pa=8688382404@ybl%26am=${amount}%26cu=INR`}
          alt="Payment QR"
          className="mx-auto mb-6 rounded-lg"
        />

        <button onClick={onConfirm} className="w-full bg-black text-white py-3 rounded-full mb-2">
          I've Paid
        </button>
        <button onClick={onClose} className="text-sm text-gray-400">Cancel</button>
      </div>
    </div>
  );
}