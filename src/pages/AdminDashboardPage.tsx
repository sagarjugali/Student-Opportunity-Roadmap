import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  ExternalLink,
  FileText,
  Mail,
  ShieldCheck,
  Users,
} from 'lucide-react';
import { VerificationBadge } from '../components/ui/Badges';
import { ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchAdminStats,
  fetchAllOpportunitiesAdmin,
  fetchAllOrganizationsAdmin,
  fetchContactMessagesAdmin,
  getOrganizationKycSignedUrl,
  reviewOrganizationKycAdmin,
  type AdminDashboardStats,
  type ContactMessageRecord,
} from '../services/dataService';
import type { KycDocumentMeta, Opportunity, OrganizationProfile } from '../types';
import { formatDisplayDate, isSafeHttpUrl } from '../utils/urlValidation';

export function AdminDashboardPage() {
  const { user, isPreviewMode } = useAuth();
  const { showToast } = useToast();

  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [pendingList, setPendingList] = useState<Opportunity[]>([]);
  const [organizations, setOrganizations] = useState<OrganizationProfile[]>([]);
  const [messages, setMessages] = useState<ContactMessageRecord[]>([]);
  const [orgNotes, setOrgNotes] = useState<Record<string, string>>({});
  const [orgActionId, setOrgActionId] = useState<string | null>(null);
  const [signedDocUrls, setSignedDocUrls] = useState<Record<string, string>>({});
  const [loadingDocId, setLoadingDocId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAdminOverview = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [dashboardStats, allOpps, allOrgs, contactMessages] = await Promise.all([
        fetchAdminStats(),
        fetchAllOpportunitiesAdmin(),
        fetchAllOrganizationsAdmin(),
        fetchContactMessagesAdmin(),
      ]);
      setStats(dashboardStats);
      setPendingList(
        allOpps.filter(
          (o) =>
            o.verification_status === 'Pending Review' ||
            o.verification_status === 'Needs Correction'
        )
      );
      setOrganizations(allOrgs);
      setMessages(contactMessages);
    } catch {
      setError('Unable to load admin dashboard statistics.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAdminOverview();
  }, [loadAdminOverview]);

  const handleOpenKycDoc = async (key: string, doc: KycDocumentMeta) => {
    if (isPreviewMode) {
      showToast('Signed PDF links are available when connected to Supabase Storage.', 'info');
      return;
    }
    setLoadingDocId(key);
    try {
      const url = await getOrganizationKycSignedUrl(doc);
      if (url) {
        setSignedDocUrls((prev) => ({ ...prev, [key]: url }));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate PDF link.', 'error');
    } finally {
      setLoadingDocId(null);
    }
  };

  const handleReviewOrg = async (
    org: OrganizationProfile,
    decision: 'Verified' | 'Needs Correction'
  ) => {
    if (!user) return;
    setOrgActionId(org.id);
    try {
      const updated = await reviewOrganizationKycAdmin(
        org.id,
        decision,
        orgNotes[org.id] || org.kyc_review_notes || '',
        user
      );
      setOrganizations((prev) => prev.map((item) => (item.id === updated.id ? updated : item)));
      showToast(
        decision === 'Verified'
          ? `${org.name} verified successfully.`
          : `Requested KYC correction from ${org.name}.`,
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update organization status.', 'error');
    } finally {
      setOrgActionId(null);
    }
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <LoadingState message="Loading admin dashboard..." />
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-12">
        <ErrorState message={error || 'Unable to load statistics.'} onRetry={loadAdminOverview} />
      </div>
    );
  }

  const statCards = [
    { label: 'Total Opportunities', value: stats.totalOpportunities, accent: 'text-[#0F2547]' },
    { label: 'Pending Review', value: stats.pendingReview, accent: 'text-amber-700' },
    { label: 'Approved', value: stats.approved, accent: 'text-emerald-700' },
    { label: 'Rejected', value: stats.rejected, accent: 'text-red-700' },
    { label: 'Total Students', value: stats.totalStudents, accent: 'text-[#1D4ED8]' },
    { label: 'Total Organizations', value: stats.totalOrganizations, accent: 'text-[#0F2547]' },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Administration</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2547] sm:text-3xl">
            Admin Verification Dashboard
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Verify scholarship provider KYC documents and review submitted opportunities against
            source documentation before publishing them to students.
          </p>
        </div>

        <div className="flex flex-wrap gap-3">
          <Link
            to="/admin/opportunities"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors"
          >
            <ClipboardCheck className="h-4 w-4" aria-hidden="true" />
            Review Opportunities
          </Link>
          <Link
            to="/admin/users"
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-2.5 text-sm font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors"
          >
            <Users className="h-4 w-4" aria-hidden="true" />
            View Users
          </Link>
        </div>
      </div>

      {/* 6 Required Statistics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
        {statCards.map((card) => (
          <div key={card.label} className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
            <p className="text-xs font-semibold text-slate-500">{card.label}</p>
            <p className={`mt-2 font-mono text-2xl font-bold tabular-nums ${card.accent}`}>
              {card.value}
            </p>
          </div>
        ))}
      </div>

      {/* Pending Opportunity Queue Preview */}
      <section className="mt-8 rounded-2xl border border-[#DCE5F0] bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Opportunities Awaiting Action
            </h2>
          </div>
          <Link
            to="/admin/opportunities"
            className="inline-flex items-center gap-1 text-sm font-semibold text-[#1D4ED8] hover:underline"
          >
            Open Full Review Queue
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>

        {pendingList.length === 0 ? (
          <p className="mt-5 text-sm text-slate-600">
            All submitted opportunities have been reviewed.
          </p>
        ) : (
          <div className="mt-5 overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[#E2EBF5] text-xs font-semibold text-slate-500">
                <tr>
                  <th className="py-3 pr-4">Opportunity</th>
                  <th className="py-3 px-4">Provider</th>
                  <th className="py-3 px-4">Stage &amp; Location</th>
                  <th className="py-3 px-4">Submitted</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 pl-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDF2F8]">
                {pendingList.map((opp) => (
                  <tr key={opp.id} className="hover:bg-[#F8FBFF]">
                    <td className="py-3.5 pr-4 font-semibold text-[#0F2547]">{opp.title}</td>
                    <td className="py-3.5 px-4 text-slate-600">{opp.provider}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {opp.academic_stage} · {opp.state}
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                      {formatDisplayDate(opp.created_at)}
                    </td>
                    <td className="py-3.5 px-4">
                      <VerificationBadge status={opp.verification_status} />
                    </td>
                    <td className="py-3.5 pl-4 text-right">
                      <Link
                        to={`/admin/opportunities?inspect=${opp.id}`}
                        className="font-semibold text-[#1D4ED8] hover:underline whitespace-nowrap"
                      >
                        Review
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Organization KYC Verification Queue */}
      <section className="mt-6 rounded-2xl border border-[#DCE5F0] bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Building2 className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Organization Profiles &amp; KYC Verification
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            {organizations.length} organization{organizations.length === 1 ? '' : 's'}
          </span>
        </div>

        {organizations.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No organization profiles have been submitted yet.
          </p>
        ) : (
          <div className="mt-5 space-y-4">
            {organizations.map((org) => {
              const docEntries: Array<{
                id: string;
                label: string;
                doc: KycDocumentMeta | null;
              }> = [
                {
                  id: `${org.id}-inc`,
                  label: 'Incorporation / Trust Cert.',
                  doc: org.kyc_incorporation_doc,
                },
                { id: `${org.id}-pan`, label: 'PAN / Tax ID', doc: org.kyc_pan_doc },
                {
                  id: `${org.id}-auth`,
                  label: 'Authorization Letter',
                  doc: org.kyc_authorization_doc,
                },
                {
                  id: `${org.id}-sig`,
                  label: 'Signatory Govt. ID',
                  doc: org.kyc_signatory_id_doc,
                },
              ];

              return (
                <div
                  key={org.id}
                  className="rounded-xl border border-[#DCE5F0] bg-[#F8FBFF] p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-[#0F2547]">
                          {org.name}
                        </h3>
                        <span
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                            org.verified
                              ? 'bg-emerald-100 text-emerald-800'
                              : org.kyc_status === 'Pending Verification'
                                ? 'bg-amber-100 text-amber-800'
                                : org.kyc_status === 'Needs Correction'
                                  ? 'bg-orange-100 text-orange-800'
                                  : 'bg-slate-200 text-slate-700'
                          }`}
                        >
                          {org.verified && <CheckCircle2 className="h-3 w-3" aria-hidden="true" />}
                          {org.verified ? 'Verified' : org.kyc_status}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        {org.organization_type}
                        {org.registration_number ? ` · Reg. ID: ${org.registration_number}` : ''}
                        {org.year_of_establishment ? ` · Est. ${org.year_of_establishment}` : ''}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        Support: {org.support_email || org.contact_email || '—'} · Helpline:{' '}
                        {org.support_helpline || '—'}
                        {org.website && isSafeHttpUrl(org.website) && (
                          <>
                            {' · '}
                            <a
                              href={org.website}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="font-medium text-[#1D4ED8] hover:underline"
                            >
                              {org.website}
                            </a>
                          </>
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Uploaded KYC PDFs */}
                  <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                    {docEntries.map((entry) => {
                      const signedUrl = signedDocUrls[entry.id];
                      return (
                        <div
                          key={entry.id}
                          className="rounded-lg border border-[#DCE5F0] bg-white p-3 text-xs"
                        >
                          <p className="font-semibold text-[#0F2547] flex items-center gap-1.5">
                            <FileText className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                            {entry.label}
                          </p>
                          {entry.doc ? (
                            <div className="mt-2 flex items-center justify-between gap-2">
                              <span className="truncate text-emerald-700 font-medium">
                                {entry.doc.name}
                              </span>
                              {signedUrl ? (
                                <a
                                  href={signedUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 font-semibold text-[#1D4ED8] hover:underline shrink-0"
                                >
                                  Open
                                  <ExternalLink className="h-3 w-3" aria-hidden="true" />
                                </a>
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => handleOpenKycDoc(entry.id, entry.doc!)}
                                  disabled={loadingDocId === entry.id}
                                  className="font-semibold text-[#1D4ED8] hover:underline shrink-0"
                                >
                                  {loadingDocId === entry.id ? '...' : 'View'}
                                </button>
                              )}
                            </div>
                          ) : (
                            <p className="mt-1.5 text-slate-400">Not uploaded</p>
                          )}
                        </div>
                      );
                    })}
                  </div>

                  {/* Admin KYC Decision Controls */}
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <input
                      type="text"
                      value={orgNotes[org.id] ?? org.kyc_review_notes ?? ''}
                      onChange={(e) =>
                        setOrgNotes((prev) => ({ ...prev, [org.id]: e.target.value }))
                      }
                      placeholder="Optional KYC verification notes for the organization..."
                      className="flex-1 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs text-[#0F2547]"
                    />
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={orgActionId === org.id}
                        onClick={() => handleReviewOrg(org, 'Verified')}
                        className="rounded-lg bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-emerald-800 disabled:opacity-60 transition-colors"
                      >
                        Approve &amp; Verify
                      </button>
                      <button
                        type="button"
                        disabled={orgActionId === org.id}
                        onClick={() => handleReviewOrg(org, 'Needs Correction')}
                        className="rounded-lg border border-orange-300 bg-white px-3.5 py-2 text-xs font-semibold text-orange-800 hover:bg-orange-50 disabled:opacity-60 transition-colors"
                      >
                        Request Correction
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Contact Messages Inbox */}
      <section className="mt-6 rounded-2xl border border-[#DCE5F0] bg-white p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Mail className="h-5 w-5 text-[#1D4ED8]" aria-hidden="true" />
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Contact Messages
            </h2>
          </div>
          <span className="font-mono text-xs font-semibold text-slate-500 tabular-nums">
            {messages.length} total
          </span>
        </div>

        {messages.length === 0 ? (
          <p className="mt-4 text-sm text-slate-600">
            No contact messages have been submitted yet.
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[#EDF2F8]">
            {messages.map((msg) => (
              <li key={msg.id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-semibold text-sm text-[#0F2547]">{msg.subject}</p>
                  <span className="text-xs text-slate-500 tabular-nums">
                    {formatDisplayDate(msg.created_at)}
                  </span>
                </div>
                <p className="mt-0.5 text-xs text-slate-500">
                  From {msg.name} ({msg.email})
                </p>
                <p className="mt-2 text-sm text-slate-700 leading-relaxed whitespace-pre-line">
                  {msg.message}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
