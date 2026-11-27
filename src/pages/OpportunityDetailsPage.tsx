import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Bookmark,
  Calendar,
  CheckCircle2,
  Compass,
  ExternalLink,
  HelpCircle,
  Info,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import { EligibilityBadge, VerificationBadge } from '../components/ui/Badges';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchOpportunityById,
  fetchSavedOpportunityIds,
  toggleSavedOpportunity,
} from '../services/dataService';
import type { Opportunity } from '../types';
import { evaluateEligibility } from '../utils/eligibilityEngine';
import { formatDisplayDate, formatINR, isSafeHttpUrl } from '../utils/urlValidation';

export function OpportunityDetailsPage() {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [opportunity, setOpportunity] = useState<Opportunity | null>(null);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const loadDetails = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [opp, savedIds] = await Promise.all([
        fetchOpportunityById(id, user),
        user ? fetchSavedOpportunityIds(user.id) : Promise.resolve([]),
      ]);
      setOpportunity(opp);
      setIsSaved(savedIds.includes(id));
    } catch {
      setError('Unable to load opportunity details. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [id, user]);

  useEffect(() => {
    loadDetails();
  }, [loadDetails]);

  const handleToggleSave = async () => {
    if (!opportunity) return;
    if (!user) {
      showToast('Sign in to save opportunities to your dashboard.', 'info');
      navigate('/login', { state: { from: `/opportunities/${opportunity.id}` } });
      return;
    }

    setSaving(true);
    try {
      const next = await toggleSavedOpportunity(user.id, opportunity.id, isSaved);
      setIsSaved(next);
      showToast(
        next ? 'Opportunity saved to your list.' : 'Removed from saved opportunities.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update saved status.', 'error');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <LoadingState message="Loading opportunity details..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <ErrorState title="Unable to load opportunity" message={error} onRetry={loadDetails} />
      </div>
    );
  }

  if (!opportunity) {
    return (
      <div className="mx-auto max-w-5xl px-4 py-12">
        <EmptyState
          title="Opportunity not found"
          description="This opportunity may no longer be published or the link is incorrect."
          actionLabel="Back to Opportunities"
          onAction={() => navigate('/opportunities')}
        />
      </div>
    );
  }

  const eligibility = evaluateEligibility(opportunity, user?.role === 'Student' ? user : null);
  const safeOfficialUrl = isSafeHttpUrl(opportunity.official_source_url)
    ? opportunity.official_source_url
    : null;
  const safeApplicationUrl = isSafeHttpUrl(opportunity.application_url)
    ? opportunity.application_url
    : null;

  const locationDisplay = opportunity.district
    ? `${opportunity.district}, ${opportunity.state}`
    : opportunity.state;

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/opportunities"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2547] transition-colors"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Opportunities
      </Link>

      {/* Main Header Card */}
      <div className="mt-5 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-slate-500">
          <div className="flex flex-wrap items-center gap-2 font-medium">
            <span className="text-[#1D4ED8] font-semibold">{opportunity.type}</span>
            <span aria-hidden="true">·</span>
            <span>{opportunity.academic_stage}</span>
            <span aria-hidden="true">·</span>
            <span>{locationDisplay}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">Academic Year {opportunity.academic_year}</span>
          </div>
          {opportunity.is_demo && (
            <span className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-xs font-medium text-slate-600">
              Demo Opportunity
            </span>
          )}
        </div>

        <h1 className="mt-3 font-display text-2xl font-bold tracking-tight text-[#0F2547] sm:text-3xl">
          {opportunity.title}
        </h1>
        <p className="mt-1.5 text-base font-medium text-slate-600">{opportunity.provider}</p>

        <div className="mt-5 flex flex-wrap items-center gap-4 border-y border-[#EDF2F8] py-4">
          <EligibilityBadge status={eligibility.status} />
          <VerificationBadge status={opportunity.verification_status} />
          <div className="flex items-center gap-1.5 text-sm text-slate-600 tabular-nums">
            <Calendar className="h-4 w-4 text-slate-400" aria-hidden="true" />
            <span>
              Deadline: <strong className="text-[#0F2547]">{formatDisplayDate(opportunity.deadline)}</strong>
            </span>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="mt-6 flex flex-wrap items-center gap-3">
          {safeApplicationUrl ? (
            <a
              href={safeApplicationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
            >
              Apply Now
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>
          ) : (
            <span className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-500">
              Application link unavailable
            </span>
          )}

          <button
            type="button"
            disabled={saving}
            onClick={handleToggleSave}
            className={`inline-flex items-center gap-2 rounded-lg border px-5 py-3 text-sm font-semibold transition-colors ${
              isSaved
                ? 'border-[#1D4ED8] bg-[#EFF6FF] text-[#1D4ED8] hover:bg-[#DBEAFE]'
                : 'border-[#CBD5E1] bg-white text-[#0F2547] hover:bg-slate-50'
            }`}
          >
            <Bookmark className={`h-4 w-4 ${isSaved ? 'fill-[#1D4ED8]' : ''}`} aria-hidden="true" />
            {isSaved ? 'Saved Opportunity' : 'Save Opportunity'}
          </button>
        </div>

        {opportunity.is_demo && (
          <p className="mt-4 text-xs text-slate-500">
            Note: This is a clearly marked Demo Opportunity for testing discovery, eligibility rules,
            and roadmap planning. Links point to illustrative example.org URLs and do not represent
            an official government portal.
          </p>
        )}
      </div>

      {/* Rule-Based Eligibility Analysis Section */}
      <section className="mt-6 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-bold text-[#0F2547]">
              Rule-Based Eligibility Evaluation
            </h2>
            <p className="mt-1 text-sm text-slate-600">{eligibility.summary}</p>
          </div>
          {!user ? (
            <Link
              to="/login"
              className="text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Sign in to evaluate your profile
            </Link>
          ) : user.role === 'Student' && eligibility.missingFields.length > 0 ? (
            <Link
              to="/profile"
              className="text-sm font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
            >
              Complete Profile
            </Link>
          ) : null}
        </div>

        <ul className="mt-5 divide-y divide-[#EDF2F8] border-t border-[#EDF2F8]">
          {eligibility.reasons.map((rule) => (
            <li key={rule.label} className="flex items-start gap-3 py-3.5 text-sm">
              {rule.passed === true && (
                <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {rule.passed === 'future' && (
                <Compass className="h-5 w-5 text-blue-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {rule.passed === false && (
                <XCircle className="h-5 w-5 text-red-600 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              {rule.passed === 'missing' && (
                <HelpCircle className="h-5 w-5 text-slate-500 shrink-0 mt-0.5" aria-hidden="true" />
              )}
              <div>
                <p className="font-semibold text-[#0F2547]">{rule.label}</p>
                <p className="mt-0.5 text-slate-600">{rule.explanation}</p>
              </div>
            </li>
          ))}
        </ul>

        {/* Mandatory Disclaimer */}
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-[#DBEAFE] bg-[#EFF6FF] p-4 text-sm text-[#0F2547]">
          <Info className="h-5 w-5 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
          <p>
            Eligibility information is provided for guidance and should always be confirmed using
            the official source before applying.
          </p>
        </div>
      </section>

      {/* Full Specification & Criteria Grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-12">
        <div className="lg:col-span-7 space-y-6">
          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2547]">Description</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">{opportunity.description}</p>
            {opportunity.detailed_description && (
              <p className="mt-3 text-sm leading-relaxed text-slate-600">
                {opportunity.detailed_description}
              </p>
            )}
          </section>

          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Eligibility Criteria Summary
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {opportunity.eligibility_criteria || 'Refer to structured requirements and official source.'}
            </p>
          </section>

          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2547]">Benefits</h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {opportunity.benefits || 'Details available on official provider announcement.'}
            </p>
          </section>
        </div>

        <div className="lg:col-span-5 space-y-6">
          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Structured Requirements
            </h2>
            <dl className="mt-4 divide-y divide-[#EDF2F8] text-sm">
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Academic Stage</dt>
                <dd className="font-semibold text-[#0F2547] text-right">
                  {opportunity.academic_stage}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Academic Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right tabular-nums">
                  {opportunity.minimum_percentage !== null
                    ? `Minimum ${opportunity.minimum_percentage}%`
                    : 'No minimum percentage'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Income Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right tabular-nums">
                  {opportunity.income_limit !== null
                    ? `Up to ${formatINR(opportunity.income_limit)} / year`
                    : 'No income limit'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Category Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right">
                  {opportunity.category_requirement || 'All'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Gender Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right">
                  {opportunity.gender_requirement || 'All'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Stream Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right">
                  {opportunity.stream_requirement || 'All'}
                </dd>
              </div>
              <div className="py-3 flex justify-between gap-4">
                <dt className="text-slate-500">Exam Requirements</dt>
                <dd className="font-semibold text-[#0F2547] text-right">
                  {opportunity.exam_requirement || 'None'}
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
              <h2 className="font-display text-lg font-bold text-[#0F2547]">
                Source &amp; Verification
              </h2>
            </div>

            <dl className="mt-4 space-y-3 text-sm">
              <div>
                <dt className="text-xs font-medium text-slate-500">Verification Status</dt>
                <dd className="mt-1">
                  <VerificationBadge status={opportunity.verification_status} />
                  {opportunity.verification_status === 'Approved' && (
                    <p className="mt-1 text-xs text-slate-500">
                      Reviewed against the provided evidence/source.
                    </p>
                  )}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Last Verified Date</dt>
                <dd className="mt-0.5 font-medium text-[#0F2547] tabular-nums">
                  {opportunity.last_verified
                    ? formatDisplayDate(opportunity.last_verified)
                    : 'Not yet verified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-medium text-slate-500">Official Source</dt>
                <dd className="mt-1">
                  {safeOfficialUrl ? (
                    <a
                      href={safeOfficialUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 font-medium text-[#1D4ED8] hover:underline break-all"
                    >
                      {safeOfficialUrl}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-slate-500">
                      <AlertCircle className="h-4 w-4" aria-hidden="true" />
                      No verified URL listed
                    </span>
                  )}
                </dd>
              </div>
            </dl>
          </section>
        </div>
      </div>
    </div>
  );
}
