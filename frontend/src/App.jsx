import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { CartProvider } from './context/CartContext.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import Home from './pages/Home.jsx'
import Checkout from './pages/Checkout.jsx'
import PaymentScanner from './components/PaymentScanner.jsx'
import OwnerDashboard from './pages/OwnerDashboard.jsx'
import ChatWidget from './components/ChatWidget.jsx'

export default function App() {
  return (
    <BrowserRouter>
      <CartProvider>
        <Navbar />
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/kitchen" element={<OwnerDashboard />} />
        </Routes>
        <Footer />
        <CartDrawer />
        <ChatWidget />
      </CartProvider>
    </BrowserRouter>
  )
}