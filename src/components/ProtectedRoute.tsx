import React from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import type { UserRole } from '../types';
import { LoadingState } from './ui/StateComponents';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-12">
        <LoadingState message="Checking your session..." />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    const homeForRole =
      user.role === 'Admin'
        ? '/admin'
        : user.role === 'Organization'
          ? '/organization'
          : '/dashboard';

    return (
      <div className="mx-auto max-w-xl px-4 py-16">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-8 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-red-600">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-xl font-bold text-[#0F2547]">Access Restricted</h1>
          <p className="mt-2 text-sm text-slate-600">
            This area requires {allowedRoles.join(' or ')} permissions. Your account is currently
            signed in with the <strong className="text-[#0F2547]">{user.role}</strong> role.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              to={homeForRole}
              className="rounded-lg bg-[#0F2547] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#173461] transition-colors"
            >
              Go to Your Workspace
            </Link>
            <Link
              to="/"
              className="rounded-lg border border-[#DCE5F0] bg-white px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 transition-colors"
            >
              Return Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
