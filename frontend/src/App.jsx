import { lazy, Suspense } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import NavBar from './components/NavBar';
import ProtectedRoute from './components/ProtectedRoute';
import LoginPage from './pages/LoginPage';
import BookParcelPage from './pages/BookParcelPage';
import MyParcelsPage from './pages/MyParcelsPage';
import ProfilePage from './pages/ProfilePage';
const AgentPanel = lazy(() => import('./pages/AgentPanel'));
export default function App() {
  return <><NavBar /><Routes><Route path="/" element={<LoginPage />} /><Route path="/book" element={<ProtectedRoute customerOnly><BookParcelPage /></ProtectedRoute>} /><Route path="/my-parcels" element={<ProtectedRoute customerOnly><MyParcelsPage /></ProtectedRoute>} /><Route path="/agent" element={<ProtectedRoute agentOnly><Suspense fallback={<main className="container" role="status">Loading agent tools...</main>}><AgentPanel /></Suspense></ProtectedRoute>} /><Route path="/profile" element={<ProtectedRoute><ProfilePage /></ProtectedRoute>} /><Route path="*" element={<Navigate to="/" replace />} /></Routes><footer className="site-footer"><span>SwiftParcel © {new Date().getFullYear()}</span><span>Made for every mile.</span></footer></>;
}
