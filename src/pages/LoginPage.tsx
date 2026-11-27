import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Database, Eye, EyeOff, KeyRound, LogIn, MailCheck, ShieldCheck } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { SupabaseSetupModal } from '../components/ui/Modal';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabaseConfigWarning } from '../lib/supabase';
import type { UserRole } from '../types';

export function LoginPage() {
  const { login, bootstrapAdmin, sendPasswordReset, isPreviewMode, adminStatus, enterPreviewRole } =
    useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: string } | null)?.from;
  const designatedAdminEmail = adminStatus?.adminEmail || 'srujands87@gmail.com';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [setupOpen, setSetupOpen] = useState(false);

  // Password reset state (Supabase Auth)
  const [showResetBox, setShowResetBox] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetSending, setResetSending] = useState(false);
  const [resetMessage, setResetMessage] = useState<string | null>(null);
  const [resetError, setResetError] = useState<string | null>(null);

  // First-run server admin claim form state (shown only when ADMIN_PASSWORD env is unset and unclaimed)
  const [showAdminClaim, setShowAdminClaim] = useState(false);
  const [claimPassword, setClaimPassword] = useState('');
  const [claimConfirm, setClaimConfirm] = useState('');
  const [claimError, setClaimError] = useState<string | null>(null);
  const [claiming, setClaiming] = useState(false);

  const routeByRole = (role: UserRole) => {
    if (from && from !== '/login' && from !== '/register') return from;
    if (role === 'Admin') return '/admin';
    if (role === 'Organization') return '/organization';
    return '/dashboard';
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setError('Please enter a valid email address.');
      return;
    }
    if (!password) {
      setError('Please enter your password.');
      return;
    }

    setSubmitting(true);
    const result = await login({ email, password });
    setSubmitting(false);

    if (result.error) {
      setError(result.error);
      return;
    }

    showToast('Signed in successfully.', 'success');
    navigate(routeByRole(result.role || 'Student'), { replace: true });
  };

  const handleSendReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setResetError(null);
    setResetMessage(null);

    const targetEmail = (resetEmail || email).trim();
    if (!targetEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(targetEmail)) {
      setResetError('Enter your account email address to receive a password reset link.');
      return;
    }

    setResetSending(true);
    const res = await sendPasswordReset(targetEmail);
    setResetSending(false);

    if (res.error) {
      setResetError(res.error);
      return;
    }

    setResetMessage(
      `Password reset link sent to ${targetEmail}. Check your inbox (and spam folder) to set a new password.`
    );
    showToast('Password reset email sent.', 'success');
  };

  const handleClaimAdmin = async (e: React.FormEvent) => {
    e.preventDefault();
    setClaimError(null);

    if (claimPassword.length < 8) {
      setClaimError('Choose a password of at least 8 characters.');
      return;
    }
    if (claimPassword !== claimConfirm) {
      setClaimError('Passwords do not match.');
      return;
    }

    setClaiming(true);
    const res = await bootstrapAdmin(designatedAdminEmail, claimPassword);
    setClaiming(false);

    if (res.error) {
      setClaimError(res.error);
      return;
    }

    showToast('Admin password configured securely on the server.', 'success');
    navigate('/admin', { replace: true });
  };

  const handlePreviewEnter = (role: 'Student' | 'Organization') => {
    enterPreviewRole(role);
    showToast(`Opened ${role} preview workspace.`, 'info');
    navigate(routeByRole(role), { replace: true });
  };

  return (
    <div className="mx-auto max-w-md px-4 py-12 sm:py-16">
      <div className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandLogo className="h-11 w-11" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#0F2547]">
            Sign in to your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Access your personalized roadmap, saved opportunities, and profile.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-4">
          {supabaseConfigWarning && (
            <div
              role="alert"
              className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
            >
              {supabaseConfigWarning}
            </div>
          )}
          {error && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm leading-relaxed text-red-700"
            >
              {error}
            </div>
          )}

          <div>
            <label htmlFor="login-email" className="block text-sm font-medium text-[#0F2547]">
              Email Address
            </label>
            <input
              id="login-email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label htmlFor="login-password" className="block text-sm font-medium text-[#0F2547]">
                Password
              </label>
              {!isPreviewMode && (
                <button
                  type="button"
                  onClick={() => {
                    setShowResetBox((prev) => !prev);
                    setResetEmail(email);
                    setResetError(null);
                    setResetMessage(null);
                  }}
                  className="text-xs font-medium text-[#1D4ED8] hover:underline"
                >
                  Forgot / Reset Password?
                </button>
              )}
            </div>
            <div className="relative mt-1.5">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-lg border border-[#CBD5E1] py-2.5 pl-3.5 pr-10 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute inset-y-0 right-0 inline-flex items-center px-3 text-slate-500 hover:text-[#0F2547]"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <Eye className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            {submitting ? 'Signing in...' : 'Login'}
          </button>
        </form>

        {!isPreviewMode && showResetBox && (
          <form
            onSubmit={handleSendReset}
            className="mt-5 rounded-xl border border-[#DCE5F0] bg-[#F4F8FC] p-4 space-y-3"
          >
            <div className="flex items-start gap-2.5">
              <MailCheck className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <h2 className="text-xs font-bold text-[#0F2547]">Reset or Set Account Password</h2>
                <p className="mt-0.5 text-xs text-slate-600">
                  Send a secure Supabase password reset link to your email address.
                </p>
              </div>
            </div>

            {resetError && (
              <p role="alert" className="text-xs text-red-700">
                {resetError}
              </p>
            )}
            {resetMessage && (
              <p role="status" className="text-xs font-medium text-emerald-800">
                {resetMessage}
              </p>
            )}

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="email"
                value={resetEmail}
                onChange={(e) => setResetEmail(e.target.value)}
                placeholder="you@example.com"
                className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F2547]"
              />
              <button
                type="submit"
                disabled={resetSending}
                className="rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173461] disabled:opacity-60"
              >
                {resetSending ? 'Sending...' : 'Send Reset Link'}
              </button>
            </div>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          New to Student Opportunity Roadmap?{' '}
          <Link to="/register" className="font-semibold text-[#1D4ED8] hover:underline">
            Create an account
          </Link>
        </p>
      </div>

      {/* First-Run Server Admin Setup (shown only when ADMIN_PASSWORD env secret is unset & unclaimed) */}
      {isPreviewMode && adminStatus?.requiresSetup && (
        <div className="mt-6 rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <div className="flex items-start gap-3">
            <KeyRound className="h-5 w-5 text-[#0F2547] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-sm font-bold text-[#0F2547]">First-Run Admin Setup</h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Designated admin email: <strong className="text-[#0F2547]">{designatedAdminEmail}</strong>.
                Set your admin password securely on the server (or add <code className="font-mono">ADMIN_PASSWORD</code> in Settings → Secrets).
              </p>

              {!showAdminClaim ? (
                <button
                  type="button"
                  onClick={() => setShowAdminClaim(true)}
                  className="mt-3 rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173461] transition-colors"
                >
                  Set Admin Password
                </button>
              ) : (
                <form onSubmit={handleClaimAdmin} className="mt-3.5 space-y-3">
                  {claimError && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700"
                    >
                      {claimError}
                    </div>
                  )}
                  <div>
                    <label htmlFor="claim-email" className="block text-xs font-medium text-[#0F2547]">
                      Admin Email
                    </label>
                    <input
                      id="claim-email"
                      type="email"
                      value={designatedAdminEmail}
                      disabled
                      className="mt-1 w-full rounded-lg border border-[#E2EBF5] bg-slate-50 px-3 py-2 text-xs text-slate-600"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-pass" className="block text-xs font-medium text-[#0F2547]">
                      Choose Admin Password
                    </label>
                    <input
                      id="claim-pass"
                      type="password"
                      value={claimPassword}
                      onChange={(e) => setClaimPassword(e.target.value)}
                      placeholder="Min. 8 characters"
                      className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F2547]"
                    />
                  </div>
                  <div>
                    <label htmlFor="claim-confirm" className="block text-xs font-medium text-[#0F2547]">
                      Confirm Admin Password
                    </label>
                    <input
                      id="claim-confirm"
                      type="password"
                      value={claimConfirm}
                      onChange={(e) => setClaimConfirm(e.target.value)}
                      placeholder="Repeat password"
                      className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs text-[#0F2547]"
                    />
                  </div>
                  <div className="flex gap-2">
                    <button
                      type="submit"
                      disabled={claiming}
                      className="rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173461] disabled:opacity-60"
                    >
                      {claiming ? 'Saving...' : 'Claim Admin Access'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAdminClaim(false)}
                      className="rounded-lg border border-[#CBD5E1] px-3 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Preview Mode Student/Organization Helper */}
      {isPreviewMode && (
        <div className="mt-6 rounded-2xl border border-[#BFDBFE] bg-white p-5">
          <div className="flex items-start gap-3">
            <Database className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1">
              <h2 className="text-sm font-bold text-[#0F2547]">
                Local Preview Mode (Supabase Not Connected Yet)
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Try the Student or Organization preview workspaces right away, or sign in above with{' '}
                <strong className="text-[#0F2547]">{designatedAdminEmail}</strong> after setting your
                admin password.
              </p>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => handlePreviewEnter('Student')}
                  className="rounded-lg border border-[#DCE5F0] bg-[#F4F8FC] px-2.5 py-2 text-xs font-semibold text-[#0F2547] hover:bg-[#EFF6FF] hover:border-[#93C5FD] transition-colors"
                >
                  Student Preview
                </button>
                <button
                  type="button"
                  onClick={() => handlePreviewEnter('Organization')}
                  className="rounded-lg border border-[#DCE5F0] bg-[#F4F8FC] px-2.5 py-2 text-xs font-semibold text-[#0F2547] hover:bg-[#EFF6FF] hover:border-[#93C5FD] transition-colors"
                >
                  Organization Preview
                </button>
              </div>

              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-[#1D4ED8] hover:underline"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                View Supabase Setup Instructions
              </button>
            </div>
          </div>
        </div>
      )}

      <SupabaseSetupModal isOpen={setupOpen} onClose={() => setSetupOpen(false)} />
    </div>
  );
}
