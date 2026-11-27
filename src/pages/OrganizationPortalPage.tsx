import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  Clock,
  FileCheck2,
  FilePlus2,
  Globe,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
} from 'lucide-react';
import { ErrorState, LoadingState } from '../components/ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import {
  fetchOrganizationProfile,
  fetchOrganizationSubmissions,
} from '../services/dataService';
import type { Opportunity, OrganizationProfile } from '../types';
import { isSafeHttpUrl } from '../utils/urlValidation';

export function OrganizationPortalPage() {
  const { user } = useAuth();

  const [org, setOrg] = useState<OrganizationProfile | null>(null);
  const [submissions, setSubmissions] = useState<Opportunity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadOrgData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError(null);
    try {
      const [orgProfile, subs] = await Promise.all([
        fetchOrganizationProfile(user.id),
        fetchOrganizationSubmissions(user.id),
      ]);
      setOrg(orgProfile);
      setSubmissions(subs);
    } catch {
      setError('Unable to load organization portal data.');
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadOrgData();
  }, [loadOrgData]);

  if (loading) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <LoadingState message="Loading organization portal..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-12">
        <ErrorState message={error} onRetry={loadOrgData} />
      </div>
    );
  }

  const pendingCount = submissions.filter((s) => s.verification_status === 'Pending Review').length;
  const approvedCount = submissions.filter((s) => s.verification_status === 'Approved').length;
  const correctionCount = submissions.filter(
    (s) => s.verification_status === 'Needs Correction'
  ).length;

  const uploadedKycCount = org
    ? [
        org.kyc_incorporation_doc,
        org.kyc_pan_doc,
        org.kyc_authorization_doc,
        org.kyc_signatory_id_doc,
      ].filter(Boolean).length
    : 0;

  const fullAddress = org
    ? [org.street_address, org.city || org.district, org.state, org.country, org.pin_code]
        .filter(Boolean)
        .join(', ')
    : '';

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="flex flex-col gap-4 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-sm font-semibold text-[#1D4ED8]">Organization Portal</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0F2547] sm:text-3xl">
            {org?.name || 'Complete Your Organization Profile & KYC'}
          </h1>
          <p className="mt-1.5 text-sm text-slate-600">
            Verify your legal identity, upload KYC documents, and submit opportunities for
            administrative source review before publication.
          </p>
        </div>

        <div className="flex flex-wrap gap-3 self-start md:self-auto">
          <Link
            to="/profile"
            className="inline-flex items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-4 py-3 text-sm font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors whitespace-nowrap"
          >
            <ShieldCheck className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
            Profile &amp; KYC
          </Link>
          <Link
            to="/organization/submissions"
            className="inline-flex items-center gap-2 rounded-lg bg-[#1D4ED8] px-5 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] transition-colors whitespace-nowrap"
          >
            <FilePlus2 className="h-4 w-4" aria-hidden="true" />
            Manage &amp; Submit Opportunities
          </Link>
        </div>
      </div>

      {/* Submission Metrics */}
      <div className="mt-6 grid gap-4 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Total Submissions</p>
          <p className="mt-2 font-mono text-2xl font-bold text-[#0F2547] tabular-nums">
            {submissions.length}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Pending Review</p>
          <p className="mt-2 font-mono text-2xl font-bold text-amber-700 tabular-nums">
            {pendingCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Approved &amp; Published</p>
          <p className="mt-2 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {approvedCount}
          </p>
        </div>
        <div className="rounded-2xl border border-[#DCE5F0] bg-white p-5">
          <p className="text-xs font-semibold text-slate-500">Needs Correction</p>
          <p className="mt-2 font-mono text-2xl font-bold text-orange-700 tabular-nums">
            {correctionCount}
          </p>
        </div>
      </div>

      {/* Organization Identity Summary + Guidelines */}
      <div className="mt-8 grid gap-6 lg:grid-cols-12">
        <section className="lg:col-span-8 rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#EDF2F8] pb-5">
            <div className="flex items-center gap-3">
              {org?.logo_url &&
              (org.logo_url.startsWith('https://') ||
                org.logo_url.startsWith('http://') ||
                org.logo_url.startsWith('data:image/png;base64,') ||
                org.logo_url.startsWith('data:image/jpeg;base64,')) ? (
                <img
                  src={org.logo_url}
                  alt={`${org.name} logo`}
                  className="h-12 w-12 rounded-xl border border-[#DCE5F0] bg-white object-contain p-1"
                />
              ) : (
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-[#EFF6FF] text-[#1D4ED8]">
                  <Building2 className="h-6 w-6" aria-hidden="true" />
                </div>
              )}
              <div>
                <h2 className="font-display text-lg font-bold text-[#0F2547]">
                  Organization Identity &amp; KYC Summary
                </h2>
                <p className="text-xs text-slate-500">
                  {org?.organization_type || 'Not configured yet'}
                  {org?.year_of_establishment ? ` · Est. ${org.year_of_establishment}` : ''}
                </p>
              </div>
            </div>

            <span
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1 text-xs font-semibold ${
                org?.verified
                  ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                  : org?.kyc_status === 'Pending Verification'
                    ? 'bg-amber-50 text-amber-800 border border-amber-200'
                    : 'bg-slate-100 text-slate-700 border border-slate-200'
              }`}
            >
              {org?.verified ? (
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Clock className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              {org?.verified ? 'Verified Organization' : org?.kyc_status || 'KYC Incomplete'}
            </span>
          </div>

          {!org ? (
            <div className="mt-6 rounded-xl border border-[#DCE5F0] bg-[#F8FBFF] p-5">
              <p className="text-sm font-semibold text-[#0F2547]">
                Organization profile has not been completed yet
              </p>
              <p className="mt-1.5 text-sm text-slate-600">
                Add your legal name, registration number, official website, registered office
                address, student helpdesk details, and 4 KYC PDF documents so platform
                administrators can verify your account.
              </p>
              <Link
                to="/profile"
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#0F2547] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173461] transition-colors"
              >
                Complete Organization Profile &amp; KYC
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          ) : (
            <div className="mt-6 space-y-5">
              <div className="grid gap-4 sm:grid-cols-2 text-sm">
                <div className="rounded-xl border border-[#EDF2F8] bg-[#F8FBFF] p-4">
                  <p className="text-xs font-semibold text-slate-500">Registration / License ID</p>
                  <p className="mt-1 font-mono text-sm font-semibold text-[#0F2547]">
                    {org.registration_number || 'Not provided'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#EDF2F8] bg-[#F8FBFF] p-4">
                  <p className="text-xs font-semibold text-slate-500">KYC Documents Uploaded</p>
                  <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-sm font-semibold text-[#0F2547]">
                    <FileCheck2 className="h-4 w-4 text-[#1D4ED8]" aria-hidden="true" />
                    {uploadedKycCount} / 4 PDFs
                  </p>
                </div>

                <div className="rounded-xl border border-[#EDF2F8] p-4">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    Public Support Email
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F2547] break-all">
                    {org.support_email || org.contact_email || 'Not provided'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#EDF2F8] p-4">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    Support Helpline
                  </p>
                  <p className="mt-1 text-sm font-medium text-[#0F2547]">
                    {org.support_helpline || 'Not provided'}
                  </p>
                </div>

                <div className="rounded-xl border border-[#EDF2F8] p-4">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    Official Website
                  </p>
                  {org.website && isSafeHttpUrl(org.website) ? (
                    <a
                      href={org.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-block text-sm font-medium text-[#1D4ED8] hover:underline break-all"
                    >
                      {org.website}
                    </a>
                  ) : (
                    <p className="mt-1 text-sm text-slate-500">Not provided</p>
                  )}
                </div>

                <div className="rounded-xl border border-[#EDF2F8] p-4">
                  <p className="text-xs font-semibold text-slate-500 flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    Registered Office
                  </p>
                  <p className="mt-1 text-sm text-[#0F2547]">{fullAddress || 'Not provided'}</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EDF2F8] pt-5">
                <p className="text-xs text-slate-600">
                  Keep your registration ID, student support contacts, and KYC PDFs up to date.
                </p>
                <Link
                  to="/profile"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#0F2547] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#173461] transition-colors"
                >
                  Edit Organization Profile &amp; KYC
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </section>

        <aside className="lg:col-span-4 space-y-5">
          <div className="rounded-2xl border border-[#DCE5F0] bg-white p-6">
            <h2 className="font-display text-base font-bold text-[#0F2547]">
              Review Workflow Guidelines
            </h2>
            <ul className="mt-3 space-y-2.5 text-sm text-slate-600">
              <li>1. Complete your Organization Profile &amp; upload all 4 KYC PDF documents.</li>
              <li>2. Platform admins verify your legal identity before full account activation.</li>
              <li>3. New opportunity submissions enter as Pending Review (Draft).</li>
              <li>
                4. Only Admin-approved listings become visible to students on the Opportunities
                directory.
              </li>
            </ul>
            <Link
              to="/organization/submissions"
              className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-[#1D4ED8] hover:underline"
            >
              Go to Submissions
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
