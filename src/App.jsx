import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { isSupabaseConfigured } from './lib/supabaseClient';
import { AuthProvider } from './context/AuthContext';
import { DevTrackProvider } from './context/DevTrackContext';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Learning from './pages/Learning';
import Tasks from './pages/Tasks';
import Goals from './pages/Goals';
import Calendar from './pages/Calendar';
import Analytics from './pages/Analytics';
import Reports from './pages/Reports';
import Settings from './pages/Settings';
import Login from './pages/Login';
import Signup from './pages/Signup';
import ConfigError from './pages/ConfigError';

export default function App() {
  // Missing or invalid Supabase environment variables: explain how to fix them
  // instead of crashing. DevTrackProvider is kept so the saved theme still applies.
  if (!isSupabaseConfigured) {
    return (
      <DevTrackProvider>
        <ConfigError />
      </DevTrackProvider>
    );
  }

  return (
    <AuthProvider>
      <DevTrackProvider>
        <BrowserRouter>
          <Routes>
            <Route element={<PublicOnlyRoute />}>
              <Route path="/login" element={<Login />} />
              <Route path="/signup" element={<Signup />} />
            </Route>

            <Route element={<ProtectedRoute />}>
              <Route element={<Layout />}>
                <Route index element={<Dashboard />} />
                <Route path="/learning" element={<Learning />} />
                <Route path="/tasks" element={<Tasks />} />
                <Route path="/goals" element={<Goals />} />
                <Route path="/calendar" element={<Calendar />} />
                <Route path="/analytics" element={<Analytics />} />
                <Route path="/reports" element={<Reports />} />
                <Route path="/settings" element={<Settings />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Route>
            </Route>
          </Routes>
        </BrowserRouter>
      </DevTrackProvider>
    </AuthProvider>
  );
}
