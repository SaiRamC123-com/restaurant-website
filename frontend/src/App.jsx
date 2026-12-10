import { useEffect } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { CartProvider } from './context/CartContext.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import Navbar from './components/Navbar.jsx'
import Footer from './components/Footer.jsx'
import CartDrawer from './components/CartDrawer.jsx'
import Home from './pages/Home.jsx'
import Checkout from './pages/Checkout.jsx'
import OwnerDashboard from './pages/OwnerDashboard.jsx'
import KitchenDisplay from './pages/KitchenDisplay.jsx'
import Login from './pages/Login.jsx'
import OrderTracking from './pages/OrderTracking.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'

export default function App() {
  useEffect(() => {
    const params = new URLSearchParams(window.location.search)
    const table = params.get('table')
    if (table) {
      sessionStorage.setItem('tableNumber', table)
    }
    const apiBase = import.meta.env.VITE_API_URL
    if (apiBase) {
      fetch(apiBase).catch(() => {})
    }
  }, [])

  return (
    <BrowserRouter>
      <AuthProvider>
        <CartProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/checkout" element={<Checkout />} />
            <Route path="/login" element={<Login />} />
            <Route path="/track/:orderId" element={<OrderTracking />} />
            <Route
              path="/owner"
              element={
                <ProtectedRoute allowedRoles={['owner', 'manager', 'cashier']}>
                  <OwnerDashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/kitchen"
              element={
                <ProtectedRoute allowedRoles={['owner', 'manager', 'kitchen']}>
                  <KitchenDisplay />
                </ProtectedRoute>
              }
            />
          </Routes>
          <Footer />
          <CartDrawer />
        </CartProvider>
      </AuthProvider>
    </BrowserRouter>
  )
}
