import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, Edit3, Plus, Send } from 'lucide-react';
import { VerificationBadge } from '../components/ui/Badges';
import { Modal } from '../components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchOrganizationProfile,
  fetchOrganizationSubmissions,
  submitOpportunity,
  updateOpportunitySubmission,
  type OpportunitySubmissionInput,
} from '../services/dataService';
import type { AcademicStage, Opportunity, OpportunityType } from '../types';
import { formatDisplayDate, isSafeHttpUrl } from '../utils/urlValidation';

const TYPES: OpportunityType[] = [
  'Scholarship',
  'Mentorship',
  'Examination',
  'Competition',
  'Educational Program',
  'Internship',
  'Other',
];

const STAGES: AcademicStage[] = [
  'Class 10',
  'Class 11',
  'Class 12',
  'Undergraduate',
  'Postgraduate',
];

interface SubmissionFormState {
  title: string;
  type: OpportunityType;
  provider: string;
  description: string;
  detailed_description: string;
  academic_stage: AcademicStage;
  state: string;
  district: string;
  eligibility_criteria: string;
  minimum_percentage: string;
  income_limit: string;
  category_requirement: string;
  gender_requirement: string;
  stream_requirement: string;
  exam_requirement: string;
  benefits: string;
  deadline: string;
  academic_year: string;
  official_source_url: string;
  application_url: string;
  is_demo: boolean;
}

const EMPTY_FORM: SubmissionFormState = {
  title: '',
  type: 'Scholarship',
  provider: '',
  description: '',
  detailed_description: '',
  academic_stage: 'Class 12',
  state: 'Karnataka',
  district: '',
  eligibility_criteria: '',
  minimum_percentage: '',
  income_limit: '',
  category_requirement: 'All',
  gender_requirement: 'All',
  stream_requirement: 'All',
  exam_requirement: 'None',
  benefits: '',
  deadline: '2027-02-28',
  academic_year: '2026-27',
  official_source_url: '',
  application_url: '',
  is_demo: false,
};

export function OrganizationSubmissionsPage() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [submissions, setSubmissions] = useState<Opportunity[]>([]);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [defaultProvider, setDefaultProvider] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<SubmissionFormState>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [subs, org] = await Promise.all([
        fetchOrganizationSubmissions(user.id),
        fetchOrganizationProfile(user.id),
      ]);
      setSubmissions(subs);
      setOrgId(org?.id || null);
      setDefaultProvider(org?.name || user.full_name || '');
    } catch {
      setError('Unable to load your submissions. Please try again.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const openNewModal = () => {
    setEditingId(null);
    setForm({
      ...EMPTY_FORM,
      provider: defaultProvider,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (opp: Opportunity) => {
    setEditingId(opp.id);
    setForm({
      title: opp.title,
      type: opp.type,
      provider: opp.provider,
      description: opp.description,
      detailed_description: opp.detailed_description,
      academic_stage: opp.academic_stage,
      state: opp.state,
      district: opp.district,
      eligibility_criteria: opp.eligibility_criteria,
      minimum_percentage:
        opp.minimum_percentage !== null && opp.minimum_percentage !== undefined
          ? String(opp.minimum_percentage)
          : '',
      income_limit:
        opp.income_limit !== null && opp.income_limit !== undefined ? String(opp.income_limit) : '',
      category_requirement: opp.category_requirement || 'All',
      gender_requirement: opp.gender_requirement || 'All',
      stream_requirement: opp.stream_requirement || 'All',
      exam_requirement: opp.exam_requirement || 'None',
      benefits: opp.benefits,
      deadline: opp.deadline.slice(0, 10),
      academic_year: opp.academic_year,
      official_source_url: opp.official_source_url,
      application_url: opp.application_url,
      is_demo: opp.is_demo,
    });
    setFormError(null);
    setModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setFormError(null);

    if (!form.title.trim() || !form.provider.trim() || !form.description.trim()) {
      setFormError('Title, Provider, and Short Description are required.');
      return;
    }
    if (!form.deadline) {
      setFormError('Application deadline is required.');
      return;
    }
    if (!isSafeHttpUrl(form.official_source_url)) {
      setFormError('Official Source URL must be a valid https:// or http:// link.');
      return;
    }
    if (!isSafeHttpUrl(form.application_url)) {
      setFormError('Application URL must be a valid https:// or http:// link.');
      return;
    }

    const minPct = form.minimum_percentage.trim() === '' ? null : Number(form.minimum_percentage);
    if (minPct !== null && (Number.isNaN(minPct) || minPct < 0 || minPct > 100)) {
      setFormError('Minimum percentage must be between 0 and 100.');
      return;
    }

    const incLimit = form.income_limit.trim() === '' ? null : Number(form.income_limit);
    if (incLimit !== null && (Number.isNaN(incLimit) || incLimit < 0)) {
      setFormError('Income limit must be a non-negative number in INR.');
      return;
    }

    const payload: OpportunitySubmissionInput = {
      title: form.title.trim(),
      type: form.type,
      provider: form.provider.trim(),
      description: form.description.trim(),
      detailed_description: form.detailed_description.trim() || form.description.trim(),
      academic_stage: form.academic_stage,
      state: form.state,
      district: form.district.trim(),
      eligibility_criteria: form.eligibility_criteria.trim(),
      minimum_percentage: minPct,
      income_limit: incLimit,
      category_requirement: form.category_requirement.trim() || 'All',
      gender_requirement: form.gender_requirement.trim() || 'All',
      stream_requirement: form.stream_requirement.trim() || 'All',
      exam_requirement: form.exam_requirement.trim() || 'None',
      benefits: form.benefits.trim(),
      deadline: form.deadline,
      academic_year: form.academic_year.trim() || '2026-27',
      official_source_url: form.official_source_url.trim(),
      application_url: form.application_url.trim(),
      is_demo: form.is_demo,
    };

    setSubmitting(true);
    try {
      if (editingId) {
        const updated = await updateOpportunitySubmission(editingId, payload, user.id);
        setSubmissions((prev) => prev.map((item) => (item.id === editingId ? updated : item)));
        showToast('Submission updated and sent for Pending Review.', 'success');
      } else {
        const created = await submitOpportunity(payload, user.id, orgId);
        setSubmissions((prev) => [created, ...prev]);
        showToast('Opportunity submitted for Admin review.', 'success');
      }
      setModalOpen(false);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Unable to submit opportunity.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        to="/organization"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-[#0F2547]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Back to Organization Portal
      </Link>

      <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Organization Submissions</p>
          <h1 className="mt-1 font-display text-3xl font-bold text-[#0F2547]">
            Submitted Opportunities
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            All new and revised submissions enter as Pending Review until an administrator reviews
            the provided source.
          </p>
        </div>

        <button
          type="button"
          onClick={openNewModal}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Submit Opportunity
        </button>
      </div>

      <div className="mt-8">
        {loading ? (
          <LoadingState message="Loading your opportunity submissions..." />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : submissions.length === 0 ? (
          <EmptyState
            title="No opportunities submitted yet"
            description="Submit a scholarship, mentorship, exam, competition, or educational program for admin review."
            actionLabel="Submit First Opportunity"
            onAction={openNewModal}
          />
        ) : (
          <div className="space-y-4">
            {submissions.map((opp) => {
              const canEdit =
                opp.verification_status === 'Pending Review' ||
                opp.verification_status === 'Needs Correction';

              return (
                <article
                  key={opp.id}
                  className="rounded-2xl border border-[#DCE5F0] bg-white p-6"
                >
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span className="font-semibold text-[#1D4ED8]">{opp.type}</span>
                        <span aria-hidden="true">·</span>
                        <span>{opp.academic_stage}</span>
                        <span aria-hidden="true">·</span>
                        <span>{opp.state}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums">
                          Deadline {formatDisplayDate(opp.deadline)}
                        </span>
                      </div>

                      <h2 className="mt-2 font-display text-lg font-bold text-[#0F2547]">
                        {opp.title}
                      </h2>
                      <p className="mt-1 text-sm text-slate-600">{opp.description}</p>

                      {opp.review_notes && (
                        <div className="mt-3 rounded-lg border border-orange-200 bg-orange-50 px-3.5 py-2.5 text-xs text-orange-900">
                          <strong>Reviewer Note: </strong>
                          {opp.review_notes}
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 shrink-0">
                      <VerificationBadge status={opp.verification_status} />
                      <div className="flex items-center gap-2">
                        {canEdit && (
                          <button
                            type="button"
                            onClick={() => openEditModal(opp)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                            Edit
                          </button>
                        )}
                        <Link
                          to={`/opportunities/${opp.id}`}
                          className="rounded-lg border border-[#DCE5F0] bg-[#F4F8FC] px-3.5 py-2 text-xs font-semibold text-[#0F2547] hover:bg-[#EFF6FF] transition-colors"
                        >
                          Preview
                        </Link>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {/* Submit / Edit Opportunity Modal */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'Edit Opportunity Submission' : 'Submit Opportunity for Review'}
        maxWidthClass="max-w-3xl"
      >
        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {formError && (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
            >
              {formError}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label htmlFor="sub-title" className="block text-sm font-medium text-[#0F2547]">
                Opportunity Title
              </label>
              <input
                id="sub-title"
                type="text"
                value={form.title}
                onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-type" className="block text-sm font-medium text-[#0F2547]">
                Opportunity Type
              </label>
              <select
                id="sub-type"
                value={form.type}
                onChange={(e) =>
                  setForm((p) => ({ ...p, type: e.target.value as OpportunityType }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F2547]"
              >
                {TYPES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-provider" className="block text-sm font-medium text-[#0F2547]">
                Provider Name
              </label>
              <input
                id="sub-provider"
                type="text"
                value={form.provider}
                onChange={(e) => setForm((p) => ({ ...p, provider: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-stage" className="block text-sm font-medium text-[#0F2547]">
                Target Academic Stage
              </label>
              <select
                id="sub-stage"
                value={form.academic_stage}
                onChange={(e) =>
                  setForm((p) => ({ ...p, academic_stage: e.target.value as AcademicStage }))
                }
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F2547]"
              >
                {STAGES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="sub-state" className="block text-sm font-medium text-[#0F2547]">
                Location Scope / State
              </label>
              <select
                id="sub-state"
                value={form.state}
                onChange={(e) => setForm((p) => ({ ...p, state: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-sm text-[#0F2547]"
              >
                <option value="Karnataka">Karnataka</option>
                <option value="India-wide">India-wide</option>
                <option value="Other Indian States">Other Indian States</option>
              </select>
            </div>

            <div>
              <label htmlFor="sub-district" className="block text-sm font-medium text-[#0F2547]">
                District (Optional)
              </label>
              <input
                id="sub-district"
                type="text"
                value={form.district}
                onChange={(e) => setForm((p) => ({ ...p, district: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-deadline" className="block text-sm font-medium text-[#0F2547]">
                Application Deadline
              </label>
              <input
                id="sub-deadline"
                type="date"
                value={form.deadline}
                onChange={(e) => setForm((p) => ({ ...p, deadline: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-pct" className="block text-sm font-medium text-[#0F2547]">
                Minimum Percentage (Optional)
              </label>
              <input
                id="sub-pct"
                type="number"
                min="0"
                max="100"
                value={form.minimum_percentage}
                onChange={(e) => setForm((p) => ({ ...p, minimum_percentage: e.target.value }))}
                placeholder="e.g., 75"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-income" className="block text-sm font-medium text-[#0F2547]">
                Annual Income Limit in INR (Optional)
              </label>
              <input
                id="sub-income"
                type="number"
                min="0"
                value={form.income_limit}
                onChange={(e) => setForm((p) => ({ ...p, income_limit: e.target.value }))}
                placeholder="e.g., 500000"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-stream" className="block text-sm font-medium text-[#0F2547]">
                Stream Requirement
              </label>
              <input
                id="sub-stream"
                type="text"
                value={form.stream_requirement}
                onChange={(e) => setForm((p) => ({ ...p, stream_requirement: e.target.value }))}
                placeholder="All, Science, Commerce, Arts"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-cat" className="block text-sm font-medium text-[#0F2547]">
                Category Requirement
              </label>
              <input
                id="sub-cat"
                type="text"
                value={form.category_requirement}
                onChange={(e) => setForm((p) => ({ ...p, category_requirement: e.target.value }))}
                placeholder="All or SC, ST, OBC, EWS"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-gender" className="block text-sm font-medium text-[#0F2547]">
                Gender Requirement
              </label>
              <input
                id="sub-gender"
                type="text"
                value={form.gender_requirement}
                onChange={(e) => setForm((p) => ({ ...p, gender_requirement: e.target.value }))}
                placeholder="All or Female"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-exam" className="block text-sm font-medium text-[#0F2547]">
                Exam Requirement
              </label>
              <input
                id="sub-exam"
                type="text"
                value={form.exam_requirement}
                onChange={(e) => setForm((p) => ({ ...p, exam_requirement: e.target.value }))}
                placeholder="None or KCET / NEET / CLAT"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sub-desc" className="block text-sm font-medium text-[#0F2547]">
                Short Description
              </label>
              <textarea
                id="sub-desc"
                rows={2}
                value={form.description}
                onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sub-criteria" className="block text-sm font-medium text-[#0F2547]">
                Eligibility Criteria Summary
              </label>
              <textarea
                id="sub-criteria"
                rows={2}
                value={form.eligibility_criteria}
                onChange={(e) => setForm((p) => ({ ...p, eligibility_criteria: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div className="sm:col-span-2">
              <label htmlFor="sub-benefits" className="block text-sm font-medium text-[#0F2547]">
                Benefits
              </label>
              <textarea
                id="sub-benefits"
                rows={2}
                value={form.benefits}
                onChange={(e) => setForm((p) => ({ ...p, benefits: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-source" className="block text-sm font-medium text-[#0F2547]">
                Official Source URL
              </label>
              <input
                id="sub-source"
                type="url"
                value={form.official_source_url}
                onChange={(e) => setForm((p) => ({ ...p, official_source_url: e.target.value }))}
                placeholder="https://example.org/official-notice"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>

            <div>
              <label htmlFor="sub-apply" className="block text-sm font-medium text-[#0F2547]">
                Application URL
              </label>
              <input
                id="sub-apply"
                type="url"
                value={form.application_url}
                onChange={(e) => setForm((p) => ({ ...p, application_url: e.target.value }))}
                placeholder="https://example.org/apply"
                className="mt-1 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2 text-sm text-[#0F2547]"
              />
            </div>
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input
              type="checkbox"
              checked={form.is_demo}
              onChange={(e) => setForm((p) => ({ ...p, is_demo: e.target.checked }))}
              className="h-4 w-4 rounded border-slate-300 text-[#1D4ED8]"
            />
            Mark as Demo Opportunity (recommended for test records)
          </label>

          <div className="flex items-center justify-end gap-3 border-t border-[#EDF2F8] pt-4">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="rounded-lg border border-[#CBD5E1] px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-2 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? 'Submitting...' : editingId ? 'Save & Resubmit' : 'Submit for Review'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
