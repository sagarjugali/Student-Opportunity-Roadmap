import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Bookmark, CheckCircle2, Compass, Map, User } from 'lucide-react';
import { EligibilityBadge } from '../components/ui/Badges';
import { ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { fetchPublishedOpportunities, fetchSavedOpportunityIds } from '../services/dataService';
import type { Opportunity } from '../types';
import { evaluateEligibility } from '../utils/eligibilityEngine';
import { formatDisplayDate } from '../utils/urlValidation';

export function StudentDashboardPage() {
  const { user } = useAuth();
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [opps, saved] = await Promise.all([
        fetchPublishedOpportunities(),
        fetchSavedOpportunityIds(user.id),
      ]);
      setOpportunities(opps);
      setSavedIds(saved);
    } catch {
      setError('Unable to load your dashboard right now. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const profileCompleteness = useMemo(() => {
    if (!user) return 0;
    const fields = [
      user.full_name,
      user.state,
      user.academic_stage,
      user.stream,
      user.percentage !== null ? String(user.percentage) : '',
      user.category,
      user.gender,
      user.family_income !== null ? String(user.family_income) : '',
      user.career_goal,
    ];
    const filled = fields.filter((val) => val && String(val).trim() !== '').length;
    return Math.round((filled / fields.length) * 100);
  }, [user]);

  const stats = useMemo(() => {
    const evaluated = opportunities.map((opp) => ({
      opp,
      eligibility: evaluateEligibility(opp, user),
    }));
    const eligibleNow = evaluated.filter((e) => e.eligibility.status === 'Currently Eligible');
    const futureOpps = evaluated.filter(
      (e) => e.eligibility.status === 'Potential Future Opportunity'
    );
    const savedList = evaluated.filter((e) => savedIds.includes(e.opp.id));
    return { eligibleNow, futureOpps, savedList };
  }, [opportunities, user, savedIds]);

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <LoadingState message="Loading your student dashboard..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <ErrorState message={error} onRetry={loadDashboard} />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Welcome Banner */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Student Workspace</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2547] sm:text-3xl">
            Welcome back, {user?.full_name || 'Student'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            {user?.academic_stage
              ? `${user.academic_stage}${user.stream ? ` · ${user.stream}` : ''}${
                  user.career_goal ? ` · Goal: ${user.career_goal}` : ''
                }`
              : 'Complete your student profile to unlock accurate rule-based eligibility checks.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
          >
            <Map className="h-4 w-4" aria-hidden="true" />
            View Roadmap
          </Link>
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors"
          >
            <User className="h-4 w-4" aria-hidden="true" />
            Edit Profile
          </Link>
        </div>
      </div>

      {/* Metrics Strip */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Profile Completeness</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F2547] tabular-nums">
            {profileCompleteness}%
          </p>
          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-[#1D4ED8]"
              style={{ width: `${profileCompleteness}%` }}
            />
          </div>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Currently Eligible</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {stats.eligibleNow.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Matched to your profile</p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Future Opportunities</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#1D4ED8] tabular-nums">
            {stats.futureOpps.length}
          </p>
          <p className="mt-1 text-xs text-slate-500">Upcoming academic stages</p>
        </div>

        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Saved Opportunities</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F2547] tabular-nums">
            {stats.savedList.length}
          </p>
          <Link to="/saved" className="mt-1 inline-block text-xs font-semibold text-[#1D4ED8] hover:underline">
            Manage saved list
          </Link>
        </div>
      </div>

      {/* Main Content Split */}
      <div className="mt-8 grid gap-6 lg:grid-cols-2">
        {/* Eligible Now */}
        <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F2547]">
                Currently Eligible Opportunities
              </h2>
            </div>
            <Link
              to="/opportunities"
              className="text-xs font-semibold text-[#1D4ED8] hover:underline"
            >
              Explore All
            </Link>
          </div>

          {stats.eligibleNow.length === 0 ? (
            <div className="mt-5 rounded-xl bg-[#F4F8FC] p-5 text-sm text-slate-600">
              <p>
                No opportunities are marked Currently Eligible yet. Make sure your academic stage,
                percentage, stream, and state are filled in your profile.
              </p>
              <Link
                to="/profile"
                className="mt-3 inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
              >
                Complete Student Profile
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#EDF2F8]">
              {stats.eligibleNow.slice(0, 4).map(({ opp, eligibility }) => (
                <li key={opp.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/opportunities/${opp.id}`}
                        className="font-display text-sm font-bold text-[#0F2547] hover:text-[#1D4ED8]"
                      >
                        {opp.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {opp.type} · {opp.provider} · Deadline {formatDisplayDate(opp.deadline)}
                      </p>
                    </div>
                    <EligibilityBadge status={eligibility.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* Saved Opportunities */}
        <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Bookmark className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F2547]">
                Saved Opportunities
              </h2>
            </div>
            <Link to="/saved" className="text-xs font-semibold text-[#1D4ED8] hover:underline">
              View All Saved
            </Link>
          </div>

          {stats.savedList.length === 0 ? (
            <div className="mt-5 rounded-xl bg-[#F4F8FC] p-5 text-sm text-slate-600">
              <p>You have not bookmarked any opportunities yet.</p>
              <Link
                to="/opportunities"
                className="mt-3 inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline"
              >
                Browse Opportunities
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <ul className="mt-4 divide-y divide-[#EDF2F8]">
              {stats.savedList.slice(0, 4).map(({ opp, eligibility }) => (
                <li key={opp.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <Link
                        to={`/opportunities/${opp.id}`}
                        className="font-display text-sm font-bold text-[#0F2547] hover:text-[#1D4ED8]"
                      >
                        {opp.title}
                      </Link>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {opp.academic_stage} · {opp.state} · Deadline{' '}
                        {formatDisplayDate(opp.deadline)}
                      </p>
                    </div>
                    <EligibilityBadge status={eligibility.status} />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Future Planning Banner */}
      {stats.futureOpps.length > 0 && (
        <section className="mt-6 rounded-2xl border border-[#DBEAFE] bg-[#EFF6FF] p-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <Compass className="h-6 w-6 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-[#0F2547]">
                {stats.futureOpps.length} Potential Future Opportunities Found
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Review upcoming stage scholarships and programs on your roadmap so you can prepare
                requirements ahead of time.
              </p>
            </div>
          </div>
          <Link
            to="/roadmap"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F2547] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173461] transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            Open Roadmap
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </section>
      )}
    </div>
  );
}
