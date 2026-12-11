import './App.css'
import AdminPage from './pages/admin/AdminPage'
import HomePage from './pages/HomePage/HomePage'

export default function App() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/'

  return path === '/admin' ? <AdminPage /> : <HomePage />
}
