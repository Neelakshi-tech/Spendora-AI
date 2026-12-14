import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { MotionConfig } from 'framer-motion';
import { SpendWiseProvider } from './context/SpendWiseContext';
import AtmosphericBackground from './components/AtmosphericBackground';
import Sidebar from './components/Sidebar';
import Navbar from './components/Navbar';
import ExpenseModal from './components/ExpenseModal';
import ToastContainer from './components/Toast';
import AssistantWidget from './components/AssistantWidget';
import LandingPage from './pages/LandingPage';
import Dashboard from './pages/Dashboard';
import Transactions from './pages/Transactions';
import Budgets from './pages/Budgets';
import Settings from './pages/Settings';
import AIAssistantPage from './pages/AIAssistantPage';
import StudentLife from './pages/StudentLife';

const PAGE_TITLES = {
  '/dashboard': 'Dashboard',
  '/assistant': 'AI Money Coach',
  '/transactions': 'Transactions',
  '/budgets': 'Pocket Money Planner',
  '/student-life': 'Student Life',
  '/settings': 'Profile & Settings',
};

function AppShell() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const pageTitle = PAGE_TITLES[location.pathname] || 'Spendora AI';

  if (location.pathname === '/') {
    return (
      <div className="sw-atmosphere relative min-h-screen text-[var(--sw-text-primary)]">
        <AtmosphericBackground />
        <div className="relative z-10">
          <LandingPage />
        </div>
        <ExpenseModal />
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="sw-atmosphere relative min-h-screen text-[var(--sw-text-primary)]">
      <AtmosphericBackground />

      <div className="relative z-10">
        <Sidebar mobileOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

        <div className="flex min-h-screen flex-col lg:pl-64">
          <Navbar
            onOpenSidebar={() => setSidebarOpen(true)}
            pageTitle={pageTitle}
          />

          <main className="mx-auto w-full max-w-7xl flex-1 px-4 pb-24 pt-6 sm:px-6 lg:px-8 lg:pb-10">
            <Routes>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/assistant" element={<AIAssistantPage />} />
              <Route path="/transactions" element={<Transactions />} />
              <Route path="/budgets" element={<Budgets />} />
              <Route path="/insights" element={<Navigate to="/dashboard" replace />} />
              <Route path="/student-life" element={<StudentLife />} />
              <Route path="/settings" element={<Settings />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </div>

      <AssistantWidget />
      <ExpenseModal />
      <ToastContainer />
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <SpendWiseProvider>
          <AppShell />
        </SpendWiseProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
