import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppLayout from './components/AppLayout';
import ProtectedRoute from './components/ProtectedRoute';
import { getRoleHomeRoute, getStoredToken, getStoredUser } from './services/api';
import ClientView from './views/ClientView';
import ColisView from './views/ColisView';
import DashboardView from './views/DashboardView';
import DestinatairesView from './views/DestinatairesView';
import LivreurView from './views/LivreurView';
import LivreursView from './views/LivreursView';
import LoginView from './views/LoginView';
import SignupView from './views/SignupView';
import TrackingView from './views/TrackingView';
import ZonesView from './views/ZonesView';

function RootRedirect() {
  const token = getStoredToken();
  const user = getStoredUser();
  if (!token || !user) {
    return <Navigate to="/login" replace />;
  }
  return <Navigate to={getRoleHomeRoute(user.role)} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginView />} />
        <Route path="/signup" element={<SignupView />} />
        <Route path="/suivi" element={<TrackingView />} />

        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout>
                <DashboardView />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/colis"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout>
                <ColisView />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/zones"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout>
                <ZonesView />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/livreurs"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout>
                <LivreursView />
              </AppLayout>
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/destinataires"
          element={
            <ProtectedRoute allowedRoles={['admin']}>
              <AppLayout>
                <DestinatairesView />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/client"
          element={
            <ProtectedRoute allowedRoles={['client']}>
              <AppLayout>
                <ClientView />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/livreur"
          element={
            <ProtectedRoute allowedRoles={['livreur']}>
              <AppLayout>
                <LivreurView />
              </AppLayout>
            </ProtectedRoute>
          }
        />

        <Route path="/" element={<RootRedirect />} />
        <Route path="*" element={<RootRedirect />} />
      </Routes>
    </BrowserRouter>
  );
}
