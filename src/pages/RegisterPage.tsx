import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Building2, GraduationCap, UserPlus } from 'lucide-react';
import { BrandLogo } from '../components/BrandLogo';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import { supabaseConfigWarning } from '../lib/supabase';

interface RegisterErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  // Public registration strictly permits Student (default) or Organization — NEVER Admin
  const [role, setRole] = useState<'Student' | 'Organization'>('Student');
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [confirmationSent, setConfirmationSent] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const validate = (): RegisterErrors => {
    const next: RegisterErrors = {};
    if (!fullName.trim() || fullName.trim().length < 2) {
      next.fullName = 'Please enter your full name.';
    }
    if (!email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      next.email = 'Please enter a valid email address.';
    }
    if (password.length < 6) {
      next.password = 'Password must be at least 6 characters long.';
    }
    if (password !== confirmPassword) {
      next.confirmPassword = 'Passwords do not match.';
    }
    return next;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    const validation = validate();
    setErrors(validation);
    if (Object.keys(validation).length > 0) return;

    setSubmitting(true);
    const result = await register({
      fullName,
      email,
      password,
      role,
    });
    setSubmitting(false);

    if (result.error) {
      setServerError(result.error);
      return;
    }

    if (result.needsEmailConfirmation) {
      setConfirmationSent(true);
      showToast('Account created. Please check your email to confirm sign-up.', 'info');
      return;
    }

    showToast('Account created successfully.', 'success');
    const assignedRole = result.role || role;
    const target =
      assignedRole === 'Admin'
        ? '/admin'
        : assignedRole === 'Organization'
          ? '/organization'
          : '/profile';
    navigate(target, { replace: true });
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-12 sm:py-16">
      <div className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex flex-col items-center text-center">
          <BrandLogo className="h-11 w-11" />
          <h1 className="mt-4 font-display text-2xl font-bold text-[#0F2547]">
            Create your account
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Choose Student or Organization to get started.
          </p>
        </div>

        {confirmationSent ? (
          <div className="mt-8 rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-center">
            <h2 className="text-base font-bold text-emerald-900">Check your inbox</h2>
            <p className="mt-2 text-sm text-emerald-800">
              We sent a verification link to <strong>{email}</strong>. Confirm your email address,
              then sign in to complete your profile.
            </p>
            <Link
              to="/login"
              className="mt-4 inline-block rounded-lg bg-[#0F2547] px-5 py-2.5 text-sm font-medium text-white hover:bg-[#173461]"
            >
              Go to Login
            </Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="mt-7 space-y-5">
            {supabaseConfigWarning && (
              <div
                role="alert"
                className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900"
              >
                {supabaseConfigWarning}
              </div>
            )}
            {serverError && (
              <div
                role="alert"
                className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
              >
                {serverError}
              </div>
            )}

            {/* Account Role Onboarding Selector */}
            <div>
              <span className="block text-sm font-medium text-[#0F2547]">Account Role</span>
              <div className="mt-2 grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setRole('Student')}
                  aria-pressed={role === 'Student'}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                    role === 'Student'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                      : 'border-[#DCE5F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <GraduationCap
                    className={`h-5 w-5 ${role === 'Student' ? 'text-[#1D4ED8]' : 'text-slate-500'}`}
                    aria-hidden="true"
                  />
                  <span className="mt-2 text-sm font-semibold text-[#0F2547]">Student</span>
                  <span className="mt-0.5 text-xs text-slate-600">
                    Check eligibility &amp; roadmap
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setRole('Organization')}
                  aria-pressed={role === 'Organization'}
                  className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-colors ${
                    role === 'Organization'
                      ? 'border-[#1D4ED8] bg-[#EFF6FF]'
                      : 'border-[#DCE5F0] bg-white hover:bg-slate-50'
                  }`}
                >
                  <Building2
                    className={`h-5 w-5 ${
                      role === 'Organization' ? 'text-[#1D4ED8]' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="mt-2 text-sm font-semibold text-[#0F2547]">Organization</span>
                  <span className="mt-0.5 text-xs text-slate-600">
                    Submit opportunities for review
                  </span>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="reg-name" className="block text-sm font-medium text-[#0F2547]">
                Full Name
              </label>
              <input
                id="reg-name"
                type="text"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
              />
              {errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName}</p>}
            </div>

            <div>
              <label htmlFor="reg-email" className="block text-sm font-medium text-[#0F2547]">
                Email Address
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
              />
              {errors.email && <p className="mt-1 text-xs text-red-600">{errors.email}</p>}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="reg-password" className="block text-sm font-medium text-[#0F2547]">
                  Password
                </label>
                <input
                  id="reg-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Min. 6 characters"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
                />
                {errors.password && <p className="mt-1 text-xs text-red-600">{errors.password}</p>}
              </div>

              <div>
                <label htmlFor="reg-confirm" className="block text-sm font-medium text-[#0F2547]">
                  Confirm Password
                </label>
                <input
                  id="reg-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Repeat password"
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400 focus:border-[#1D4ED8]"
                />
                {errors.confirmPassword && (
                  <p className="mt-1 text-xs text-red-600">{errors.confirmPassword}</p>
                )}
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
            >
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Creating Account...' : `Register as ${role}`}
            </button>
          </form>
        )}

        <p className="mt-6 text-center text-sm text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#1D4ED8] hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
