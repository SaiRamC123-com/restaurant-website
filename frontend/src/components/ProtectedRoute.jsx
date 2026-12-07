import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'

export default function ProtectedRoute({ allowedRoles, children }) {
  const { user, profile, loading } = useAuth()

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <p className="font-mono text-sm text-muted">Verifying access...</p>
      </div>
    )
  }

  if (!user) {
    return <Navigate to="/login" replace />
  }

  if (allowedRoles && !allowedRoles.includes(profile?.role)) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center px-6 text-center">
        <h1 className="font-display text-3xl text-ink mb-2">Access Restricted</h1>
        <p className="text-muted text-sm max-w-md">
          Your account role ({profile?.role || 'customer'}) does not have permission to view this page.
        </p>
      </div>
    )
  }

  return children
}
