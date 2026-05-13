import { Routes, Route, Navigate } from 'react-router-dom'
import { ProtectedRoute } from './components/ProtectedRoute'
import AppLayout from './layouts/AppLayout'
import Login from './pages/Login'
import Home from './pages/Home'
import CampusHub from './pages/CampusHub'
import Videos from './pages/Videos'
import SmallGroups from './pages/SmallGroups'
import Pathways from './pages/Pathways'
import Leadership from './pages/Leadership'
import Community from './pages/Community'
import LuxKids from './pages/LuxKids'
import AdminPanel from './pages/AdminPanel'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />

      <Route
        path="/"
        element={
          <ProtectedRoute>
            <AppLayout />
          </ProtectedRoute>
        }
      >
        <Route index element={<Navigate to="/home" replace />} />
        <Route path="home" element={<Home />} />
        <Route path="campus-hub" element={<CampusHub />} />
        <Route path="videos" element={<Videos />} />
        <Route path="small-groups" element={<SmallGroups />} />
        <Route path="pathways" element={<Pathways />} />
        <Route
          path="leadership"
          element={
            <ProtectedRoute allowedRoles={['leader', 'admin']}>
              <Leadership />
            </ProtectedRoute>
          }
        />
        <Route path="community" element={<Community />} />
        <Route
          path="lux-kids"
          element={
            <ProtectedRoute allowedRoles={['kids_volunteer', 'parent', 'admin']}>
              <LuxKids />
            </ProtectedRoute>
          }
        />
        <Route
          path="admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AdminPanel />
            </ProtectedRoute>
          }
        />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
