import { useEffect } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router-dom';
import { ProtectedRoute } from './components/ProtectedRoute';
import { ErrorBoundary } from './components/ui/StateComponents';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { MainLayout } from './layouts/MainLayout';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AdminOpportunitiesPage } from './pages/AdminOpportunitiesPage';
import { AdminUsersPage } from './pages/AdminUsersPage';
import { ContactPage } from './pages/ContactPage';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { OpportunitiesPage } from './pages/OpportunitiesPage';
import { OpportunityDetailsPage } from './pages/OpportunityDetailsPage';
import { OrganizationPortalPage } from './pages/OrganizationPortalPage';
import { OrganizationSubmissionsPage } from './pages/OrganizationSubmissionsPage';
import { ProfilePage } from './pages/ProfilePage';
import { RegisterPage } from './pages/RegisterPage';
import { ResetPasswordPage } from './pages/ResetPasswordPage';
import { RoadmapPage } from './pages/RoadmapPage';
import { SavedOpportunitiesPage } from './pages/SavedOpportunitiesPage';
import { StudentDashboardPage } from './pages/StudentDashboardPage';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [pathname]);
  return null;
}

function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center">
      <p className="font-mono text-sm font-semibold text-[#1D4ED8]">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold text-[#0F2547]">Page Not Found</h1>
      <p className="mt-3 text-sm text-slate-600">
        The page you requested does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-6 inline-block rounded-lg bg-[#0F2547] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#173461] transition-colors"
      >
        Return Home
      </Link>
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter basename="/Student-Opportunity-Roadmap">
        <ScrollToTop />
        <ToastProvider>
          <AuthProvider>
            <MainLayout>
              <Routes>
                {/* Public Routes */}
                <Route path="/" element={<HomePage />} />
                <Route path="/opportunities" element={<OpportunitiesPage />} />
                <Route path="/opportunities/:id" element={<OpportunityDetailsPage />} />
                <Route path="/roadmap" element={<RoadmapPage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/reset-password" element={<ResetPasswordPage />} />

                {/* Authenticated Routes */}
                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute allowedRoles={['Student', 'Organization', 'Admin']}>
                      <StudentDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['Student', 'Organization', 'Admin']}>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/saved"
                  element={
                    <ProtectedRoute allowedRoles={['Student', 'Organization', 'Admin']}>
                      <SavedOpportunitiesPage />
                    </ProtectedRoute>
                  }
                />

                {/* Organization Portal Routes */}
                <Route
                  path="/organization"
                  element={
                    <ProtectedRoute allowedRoles={['Organization', 'Admin']}>
                      <OrganizationPortalPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/organization/submissions"
                  element={
                    <ProtectedRoute allowedRoles={['Organization', 'Admin']}>
                      <OrganizationSubmissionsPage />
                    </ProtectedRoute>
                  }
                />

                {/* Admin Dashboard Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['Admin']}>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/opportunities"
                  element={
                    <ProtectedRoute allowedRoles={['Admin']}>
                      <AdminOpportunitiesPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin/users"
                  element={
                    <ProtectedRoute allowedRoles={['Admin']}>
                      <AdminUsersPage />
                    </ProtectedRoute>
                  }
                />

                {/* Safe Fallback */}
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </MainLayout>
          </AuthProvider>
        </ToastProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
