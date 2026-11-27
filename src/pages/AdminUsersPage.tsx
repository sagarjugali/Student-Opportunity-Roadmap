import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { fetchAllProfilesAdmin } from '../services/dataService';
import type { UserProfile, UserRole } from '../types';
import { formatDisplayDate } from '../utils/urlValidation';

export function AdminUsersPage() {
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [roleFilter, setRoleFilter] = useState<UserRole | 'All'>('All');
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAllProfilesAdmin();
      setProfiles(data);
    } catch {
      setError('Unable to load user directory.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return profiles.filter((p) => {
      if (roleFilter !== 'All' && p.role !== roleFilter) return false;
      if (q) {
        const text = `${p.full_name} ${p.email} ${p.state} ${p.academic_stage} ${p.role}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });
  }, [profiles, roleFilter, search]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/admin"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2547]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Admin Overview
      </Link>

      <div className="mt-4">
        <p className="text-sm font-semibold text-[#1D4ED8]">User Directory</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
          Registered Accounts
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          View registered Student, Organization, and Admin accounts. Role elevation is protected by
          database-level security policies.
        </p>
      </div>

      {/* Filters */}
      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#DCE5F0] bg-white p-4">
        <div className="relative flex-1 max-w-md">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, email, or state..."
            className="w-full rounded-lg border border-[#CBD5E1] py-2 pl-9 pr-3 text-sm text-[#0F2547]"
          />
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(['All', 'Student', 'Organization', 'Admin'] as const).map((role) => (
            <button
              key={role}
              type="button"
              onClick={() => setRoleFilter(role)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors ${
                roleFilter === role
                  ? 'bg-[#0F2547] text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {role}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingState message="Loading user accounts..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadUsers} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No matching accounts found"
            description="Try clearing your search term or switching the role filter."
            actionLabel="Reset Filters"
            onAction={() => {
              setSearch('');
              setRoleFilter('All');
            }}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#DCE5F0] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2EBF5] bg-[#F8FBFF] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Name</th>
                  <th className="py-3.5 px-4">Email</th>
                  <th className="py-3.5 px-4">Role</th>
                  <th className="py-3.5 px-4">Stage / Goal</th>
                  <th className="py-3.5 px-4">Location</th>
                  <th className="py-3.5 pl-4 pr-6">Joined</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F8]">
                {filtered.map((profile) => (
                  <tr key={profile.id} className="hover:bg-[#F8FBFF]">
                    <td className="py-3.5 pl-6 pr-4 font-semibold text-[#0F2547]">
                      {profile.full_name || 'Unnamed User'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">{profile.email}</td>
                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-flex rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                          profile.role === 'Admin'
                            ? 'bg-[#0F2547] text-white'
                            : profile.role === 'Organization'
                              ? 'bg-blue-50 text-[#1D4ED8] border border-blue-200'
                              : 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {profile.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {profile.role === 'Student'
                        ? [profile.academic_stage, profile.career_goal].filter(Boolean).join(' · ') ||
                          'Profile incomplete'
                        : '—'}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {[profile.district, profile.state].filter(Boolean).join(', ') || '—'}
                    </td>
                    <td className="py-3.5 pl-4 pr-6 text-slate-600 tabular-nums">
                      {formatDisplayDate(profile.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
