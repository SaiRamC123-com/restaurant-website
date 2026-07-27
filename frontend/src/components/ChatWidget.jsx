import { useState } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { useCart } from '../context/CartContext';
import { menu } from '../data/menu';

export default function ChatWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { role: 'assistant', content: "Hi! Ask me about the menu or say what you'd like to order." },
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const { addItem } = useCart();

  async function sendMessage() {
    if (!input.trim()) return;
    const userMsg = { role: 'user', content: input };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const res = await fetch(`${import.meta.env.VITE_API_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: input,
          history: messages.map((m) => ({ role: m.role, content: m.content })),
        }),
      });
      const data = await res.json();

      setMessages((prev) => [...prev, { role: 'assistant', content: data.reply }]);

      data.actions?.forEach((action) => {
        const item = menu.find((m) => m.id === action.id);
        if (item) addItem(item, action.qty || 1);
      });
    } catch (err) {
      setMessages((prev) => [...prev, { role: 'assistant', content: 'Sorry, something went wrong.' }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed bottom-6 right-6 z-50">
      {open ? (
        <div className="w-80 h-[28rem] bg-cream border border-ink/10 rounded-2xl shadow-2xl flex flex-col overflow-hidden">
          <div className="bg-ink text-cream px-5 py-4 flex justify-between items-center">
            <span className="font-display text-lg tracking-wide">Ask Saffron &amp; Ember</span>
            <button onClick={() => setOpen(false)} className="text-cream/70 hover:text-cream">
              <X size={18} />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-4 space-y-3 text-sm bg-cream">
            {messages.map((m, i) => (
              <div key={i} className={m.role === 'user' ? 'text-right' : 'text-left'}>
                <span
                  className={`inline-block px-4 py-2 rounded-2xl max-w-[85%] font-body ${
                    m.role === 'user'
                      ? 'bg-ink text-cream rounded-br-sm'
                      : 'bg-white text-ink border border-ink/10 rounded-bl-sm'
                  }`}
                >
                  {m.content}
                </span>
              </div>
            ))}
            {loading && (
              <p className="text-muted text-xs font-body italic">Saffron &amp; Ember is typing…</p>
            )}
          </div>

          <div className="p-3 border-t border-ink/10 flex gap-2 bg-cream">
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
              placeholder="Ask or order..."
              className="flex-1 border border-ink/15 rounded-full px-4 py-2 text-sm font-body focus:outline-none focus:border-gold"
            />
            <button
              onClick={sendMessage}
              className="bg-ink text-cream w-10 h-10 rounded-full flex items-center justify-center shrink-0 hover:bg-ink/90"
            >
              <Send size={16} />
            </button>
          </div>
        </div>
      ) : (
        <button
          onClick={() => setOpen(true)}
          className="bg-ink text-gold w-14 h-14 rounded-full shadow-xl flex items-center justify-center hover:scale-105 transition-transform"
        >
          <MessageCircle size={26} />
        </button>
      )}
    </div>
  );
}