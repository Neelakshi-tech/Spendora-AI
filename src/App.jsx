import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { CoachProvider } from './context/CoachContext';
import AppShell from './components/AppShell';
import ErrorBoundary from './components/ErrorBoundary';
import { Button, Skeleton, Spinner } from './components/ui';
import { Login, Signup, ForgotPassword, ResetPassword, PublicOnly } from './pages/Auth';
import NotConfigured from './pages/NotConfigured';
import { isConfigured } from './lib/supabase';

const Dashboard = lazy(() => import('./pages/Dashboard'));
const Transactions = lazy(() => import('./pages/Transactions'));
const Plan = lazy(() => import('./pages/Plan'));
const Coach = lazy(() => import('./pages/Coach'));
const Reports = lazy(() => import('./pages/Reports'));
const Settings = lazy(() => import('./pages/Settings'));

function Protected() {
  const { session, loading } = useAuth();
  const loc = useLocation();
  if (loading) return <div className="app-bg flex min-h-screen items-center justify-center"><Spinner className="h-8 w-8" /></div>;
  if (!session) return <Navigate to="/login" replace state={{ from: loc.pathname }} />;
  return <DataProvider><CoachProvider><AppShell /></CoachProvider></DataProvider>;
}

const Fallback = () => <div className="space-y-4"><Skeleton className="h-10 w-56" /><Skeleton className="h-64" /></div>;
const page = (El) => <Suspense fallback={<Fallback />}><El /></Suspense>;

function NotFound() {
  return (
    <div className="app-bg flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="font-display text-7xl font-extrabold" style={{ color: 'var(--accent)' }}>404</p>
      <h1 className="text-2xl font-bold">That page doesn't exist</h1>
      <Link to="/dashboard"><Button>Back to dashboard</Button></Link>
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <ErrorBoundary>
          {!isConfigured ? <NotConfigured /> : (
            <BrowserRouter>
              <AuthProvider>
                <Routes>
                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="/login" element={<PublicOnly><Login /></PublicOnly>} />
                  <Route path="/signup" element={<PublicOnly><Signup /></PublicOnly>} />
                  <Route path="/forgot-password" element={<PublicOnly><ForgotPassword /></PublicOnly>} />
                  <Route path="/reset-password" element={<ResetPassword />} />
                  <Route element={<Protected />}>
                    <Route path="/dashboard" element={page(Dashboard)} />
                    <Route path="/transactions" element={page(Transactions)} />
                    <Route path="/plan" element={page(Plan)} />
                    <Route path="/budgets" element={<Navigate to="/plan?tab=budgets" replace />} />
                    <Route path="/goals" element={<Navigate to="/plan?tab=goals" replace />} />
                    <Route path="/bills" element={<Navigate to="/plan?tab=bills" replace />} />
                    <Route path="/coach" element={page(Coach)} />
                    <Route path="/reports" element={page(Reports)} />
                    <Route path="/learn" element={<Navigate to="/dashboard" replace />} />
                    <Route path="/settings" element={page(Settings)} />
                  </Route>
                  <Route path="*" element={<NotFound />} />
                </Routes>
              </AuthProvider>
            </BrowserRouter>
          )}
        </ErrorBoundary>
      </ToastProvider>
    </ThemeProvider>
  );
}
