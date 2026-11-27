import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, ShieldCheck } from 'lucide-react';
import { VerificationBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchAllOpportunitiesAdmin,
  fetchReviewsForOpportunity,
  reviewOpportunityAdmin,
} from '../services/dataService';
import type { Opportunity, ReviewRecord, VerificationStatus } from '../types';
import { formatDisplayDate, formatINR, isSafeHttpUrl } from '../utils/urlValidation';

const STATUS_TABS: Array<VerificationStatus | 'All'> = [
  'All',
  'Pending Review',
  'Approved',
  'Needs Correction',
  'Rejected',
  'Suspended',
  'Expired',
];

export function AdminOpportunitiesPage() {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [searchParams, setSearchParams] = useSearchParams();

  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [statusFilter, setStatusFilter] = useState<VerificationStatus | 'All'>('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);
  const [reviewHistory, setReviewHistory] = useState<ReviewRecord[]>([]);
  const [reviewNotes, setReviewNotes] = useState('');
  const [actionLoading, setActionLoading] = useState(false);

  const loadOpportunities = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const list = await fetchAllOpportunitiesAdmin();
      setOpportunities(list);
      const inspectId = searchParams.get('inspect');
      if (inspectId) {
        const match = list.find((o) => o.id === inspectId);
        if (match) {
          setSelectedOpp(match);
          setReviewNotes(match.review_notes || '');
        }
      }
    } catch {
      setError('Unable to load opportunities for review.');
    } finally {
      setLoading(false);
    }
  }, [searchParams]);

  useEffect(() => {
    loadOpportunities();
  }, [loadOpportunities]);

  useEffect(() => {
    if (!selectedOpp) return;
    fetchReviewsForOpportunity(selectedOpp.id).then(setReviewHistory);
  }, [selectedOpp]);

  const filtered = useMemo(() => {
    if (statusFilter === 'All') return opportunities;
    return opportunities.filter((o) => o.verification_status === statusFilter);
  }, [opportunities, statusFilter]);

  const handleOpenReview = (opp: Opportunity) => {
    setSelectedOpp(opp);
    setReviewNotes(opp.review_notes || '');
  };

  const handleCloseReview = () => {
    setSelectedOpp(null);
    setReviewNotes('');
    if (searchParams.has('inspect')) {
      setSearchParams({});
    }
  };

  const handleDecision = async (decision: ReviewRecord['decision']) => {
    if (!selectedOpp || !user) return;
    if (
      (decision === 'Rejected' || decision === 'Needs Correction') &&
      reviewNotes.trim().length < 5
    ) {
      showToast('Please add a brief note explaining the reason or requested correction.', 'error');
      return;
    }

    setActionLoading(true);
    try {
      const defaultApproveNote =
        decision === 'Approved' && !reviewNotes.trim()
          ? 'Reviewed against the provided evidence/source.'
          : reviewNotes.trim();

      const updated = await reviewOpportunityAdmin(
        selectedOpp.id,
        decision,
        defaultApproveNote,
        user
      );

      setOpportunities((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(`Opportunity marked as ${decision}.`, 'success');
      if (decision === 'Approved' || decision === 'Rejected') {
        handleCloseReview();
      } else {
        setSelectedOpp(updated);
        const history = await fetchReviewsForOpportunity(updated.id);
        setReviewHistory(history);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to apply review decision.', 'error');
    } finally {
      setActionLoading(false);
    }
  };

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
        <p className="text-sm font-semibold text-[#1D4ED8]">Verification Queue</p>
        <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
          Review &amp; Manage Opportunities
        </h1>
        <p className="mt-1.5 text-sm text-slate-600">
          Inspect provider details, official source links, and eligibility criteria. Approval means
          the record was reviewed against the provided evidence/source.
        </p>
      </div>

      {/* Status Filter Tabs */}
      <div className="mt-6 flex flex-wrap gap-1.5 rounded-xl border border-[#DCE5F0] bg-white p-2">
        {STATUS_TABS.map((tab) => {
          const count =
            tab === 'All'
              ? opportunities.length
              : opportunities.filter((o) => o.verification_status === tab).length;
          return (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-lg px-3 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-[#0F2547] text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-[#0F2547]'
              }`}
            >
              {tab} <span className="ml-1 opacity-75 tabular-nums">({count})</span>
            </button>
          );
        })}
      </div>

      <div className="mt-6">
        {loading ? (
          <LoadingState message="Loading opportunity review queue..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadOpportunities} />
        ) : filtered.length === 0 ? (
          <EmptyState
            title="No opportunities in this category"
            description="Select another verification status tab to view other records."
            actionLabel="Show All"
            onAction={() => setStatusFilter('All')}
          />
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-[#DCE5F0] bg-white">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2EBF5] bg-[#F8FBFF] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="py-3.5 pl-6 pr-4">Title</th>
                  <th className="py-3.5 px-4">Provider</th>
                  <th className="py-3.5 px-4">Type &amp; Stage</th>
                  <th className="py-3.5 px-4">Deadline</th>
                  <th className="py-3.5 px-4">Status</th>
                  <th className="py-3.5 px-4">Visibility</th>
                  <th className="py-3.5 pl-4 pr-6 text-right">Review</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F8]">
                {filtered.map((opp) => (
                  <tr key={opp.id} className="hover:bg-[#F8FBFF]">
                    <td className="py-4 pl-6 pr-4">
                      <p className="font-semibold text-[#0F2547]">{opp.title}</p>
                      {opp.is_demo && (
                        <span className="text-[11px] text-slate-500">Demo Opportunity</span>
                      )}
                    </td>
                    <td className="py-4 px-4 text-slate-600">{opp.provider}</td>
                    <td className="py-4 px-4 text-slate-600">
                      {opp.type} · {opp.academic_stage}
                    </td>
                    <td className="py-4 px-4 text-slate-600 tabular-nums">
                      {formatDisplayDate(opp.deadline)}
                    </td>
                    <td className="py-4 px-4">
                      <VerificationBadge status={opp.verification_status} />
                    </td>
                    <td className="py-4 px-4 text-xs font-medium text-slate-600">
                      {opp.publication_status}
                    </td>
                    <td className="py-4 pl-4 pr-6 text-right">
                      {opp.verification_status === 'Approved' ||
                      opp.verification_status === 'Rejected' ? (
                        <span className="text-xs font-medium text-slate-400">Reviewed</span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handleOpenReview(opp)}
                          className="rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173461] transition-colors whitespace-nowrap"
                        >
                          Inspect &amp; Review
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Detailed Admin Review Modal */}
      <Modal
        isOpen={Boolean(selectedOpp)}
        onClose={handleCloseReview}
        title="Admin Opportunity Review"
        maxWidthClass="max-w-3xl"
      >
        {selectedOpp && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#EDF2F8] pb-4">
              <div>
                <h3 className="font-display text-xl font-bold text-[#0F2547]">
                  {selectedOpp.title}
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  {selectedOpp.provider} · {selectedOpp.type} · {selectedOpp.academic_stage}
                </p>
              </div>
              <VerificationBadge status={selectedOpp.verification_status} />
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div>
                <dt className="text-xs font-semibold text-slate-500">Submission Date</dt>
                <dd className="mt-0.5 text-[#0F2547] tabular-nums">
                  {formatDisplayDate(selectedOpp.created_at)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Application Deadline</dt>
                <dd className="mt-0.5 text-[#0F2547] tabular-nums">
                  {formatDisplayDate(selectedOpp.deadline)}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Minimum Percentage</dt>
                <dd className="mt-0.5 text-[#0F2547] tabular-nums">
                  {selectedOpp.minimum_percentage !== null
                    ? `${selectedOpp.minimum_percentage}%`
                    : 'Not specified'}
                </dd>
              </div>
              <div>
                <dt className="text-xs font-semibold text-slate-500">Income Limit</dt>
                <dd className="mt-0.5 text-[#0F2547] tabular-nums">
                  {formatINR(selectedOpp.income_limit)}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-slate-500">Eligibility Criteria</dt>
                <dd className="mt-1 text-slate-700 leading-relaxed">
                  {selectedOpp.eligibility_criteria || selectedOpp.description}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-slate-500">Official Source URL</dt>
                <dd className="mt-1">
                  {isSafeHttpUrl(selectedOpp.official_source_url) ? (
                    <a
                      href={selectedOpp.official_source_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:underline break-all"
                    >
                      {selectedOpp.official_source_url}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-red-600">Invalid or missing URL</span>
                  )}
                </dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold text-slate-500">Application Link</dt>
                <dd className="mt-1">
                  {isSafeHttpUrl(selectedOpp.application_url) ? (
                    <a
                      href={selectedOpp.application_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[#1D4ED8] hover:underline break-all"
                    >
                      {selectedOpp.application_url}
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="text-red-600">Invalid or missing URL</span>
                  )}
                </dd>
              </div>
            </dl>

            {/* Review Note Input */}
            <div className="rounded-xl border border-[#DCE5F0] bg-[#F4F8FC] p-4 space-y-3">
              <div className="flex items-start gap-2 text-xs text-slate-600">
                <ShieldCheck className="h-4 w-4 text-[#1D4ED8] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  Approval confirms: <strong>&quot;Reviewed against the provided evidence/source.&quot;</strong> It does not represent official government endorsement.
                </span>
              </div>

              <div>
                <label htmlFor="admin-review-notes" className="block text-xs font-semibold text-[#0F2547]">
                  Review Notes / Feedback to Organization
                </label>
                <textarea
                  id="admin-review-notes"
                  rows={3}
                  value={reviewNotes}
                  onChange={(e) => setReviewNotes(e.target.value)}
                  placeholder="Optional for approval; required when requesting correction or rejecting..."
                  className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-sm text-[#0F2547]"
                />
              </div>

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleDecision('Approved')}
                  className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                >
                  Approve &amp; Publish
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleDecision('Needs Correction')}
                  className="rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-amber-700 disabled:opacity-60 transition-colors"
                >
                  Request Correction
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleDecision('Rejected')}
                  className="rounded-lg bg-red-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-red-800 disabled:opacity-60 transition-colors"
                >
                  Reject
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleDecision('Suspended')}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                >
                  Suspend
                </button>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={() => handleDecision('Expired')}
                  className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-60 transition-colors"
                >
                  Mark Expired
                </button>
                {(selectedOpp.verification_status === 'Suspended' ||
                  selectedOpp.verification_status === 'Expired' ||
                  selectedOpp.verification_status === 'Rejected') && (
                  <button
                    type="button"
                    disabled={actionLoading}
                    onClick={() => handleDecision('Reactivated')}
                    className="rounded-lg bg-[#1D4ED8] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors"
                  >
                    Reactivate
                  </button>
                )}
              </div>
            </div>

            {/* Audit History */}
            {reviewHistory.length > 0 && (
              <div>
                <h4 className="text-xs font-bold text-[#0F2547]">Verification Audit Log</h4>
                <ul className="mt-2 divide-y divide-[#EDF2F8] rounded-xl border border-[#E2EBF5] bg-white px-4">
                  {reviewHistory.map((rev) => (
                    <li key={rev.id} className="py-3 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-[#0F2547]">{rev.decision}</span>
                        <span className="text-slate-500 tabular-nums">
                          {formatDisplayDate(rev.created_at)}
                        </span>
                      </div>
                      {rev.notes && <p className="mt-1 text-slate-600">{rev.notes}</p>}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
