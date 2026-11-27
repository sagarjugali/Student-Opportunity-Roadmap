import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Clock,
  ExternalLink,
  FileCheck2,
  FileText,
  Image as ImageIcon,
  MapPin,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { ErrorState, LoadingState } from './ui/StateComponents';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import {
  fetchOrganizationProfile,
  getOrganizationKycSignedUrl,
  uploadOrganizationKycDoc,
  uploadOrganizationLogo,
  upsertOrganizationProfile,
  type KycDocumentKey,
} from '../services/dataService';
import type {
  KycDocumentMeta,
  OrganizationKycStatus,
  OrganizationProfile,
  OrganizationType,
} from '../types';

const ORGANIZATION_TYPES: OrganizationType[] = [
  'NGO / Non-Profit Trust',
  'Corporate (CSR)',
  'Government Body',
  'University / Educational Institution',
  'Private Foundation',
];

const KYC_DOC_SLOTS: Array<{
  key: KycDocumentKey;
  title: string;
  description: string;
}> = [
  {
    key: 'incorporation',
    title: 'Certificate of Incorporation / Trust Registration Certificate',
    description: 'Official legal registration document proving the organization is formally registered.',
  },
  {
    key: 'pan',
    title: 'Organization PAN Card / Tax ID Document',
    description: 'Issued tax identification document matching the organization legal name.',
  },
  {
    key: 'authorization',
    title: 'Authorization Letter / Board Resolution',
    description:
      'Signed letter on the organization letterhead authorizing the primary user to manage scholarships on their behalf.',
  },
  {
    key: 'signatory_id',
    title: "Authorized Signatory's Govt. ID",
    description: 'Aadhaar, Passport, or Driving License of the person managing this account.',
  },
];

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function isSafeLogoSrc(src: string): boolean {
  if (!src) return false;
  if (src.startsWith('https://') || src.startsWith('http://')) return true;
  if (src.startsWith('data:image/png;base64,') || src.startsWith('data:image/jpeg;base64,')) {
    return true;
  }
  return false;
}

function extractRootDomain(hostname: string): string {
  const clean = hostname.toLowerCase().replace(/^www\./, '').trim();
  const parts = clean.split('.').filter(Boolean);
  if (parts.length <= 2) return clean;
  // Handle common 2-level TLDs like .co.in, .org.in, .ac.in, .edu.in, .gov.in
  const lastTwo = parts.slice(-2).join('.');
  if (['co.in', 'org.in', 'ac.in', 'edu.in', 'gov.in', 'nic.in', 'org.uk', 'co.uk'].includes(lastTwo)) {
    return parts.slice(-3).join('.');
  }
  return parts.slice(-2).join('.');
}

function checkWebsiteMatchesAdminEmail(websiteUrl: string, adminEmail: string): {
  validHttps: boolean;
  domainMatch: boolean;
  websiteHost: string;
  emailDomain: string;
} {
  const emailDomain = (adminEmail.split('@')[1] || '').toLowerCase().trim();
  try {
    const parsed = new URL(websiteUrl.trim());
    const validHttps = parsed.protocol === 'https:' && Boolean(parsed.hostname.includes('.'));
    const websiteHost = parsed.hostname.toLowerCase().replace(/^www\./, '');
    const domainMatch =
      validHttps &&
      Boolean(emailDomain) &&
      extractRootDomain(websiteHost) === extractRootDomain(emailDomain);
    return { validHttps, domainMatch, websiteHost, emailDomain };
  } catch {
    return { validHttps: false, domainMatch: false, websiteHost: '', emailDomain };
  }
}

export function OrganizationProfileForm() {
  const { user, isPreviewMode } = useAuth();
  const { showToast } = useToast();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Legal Identity
  const [name, setName] = useState('');
  const [organizationType, setOrganizationType] = useState<string>('NGO / Non-Profit Trust');
  const [registrationNumber, setRegistrationNumber] = useState('');
  const [yearOfEstablishment, setYearOfEstablishment] = useState('');
  const [website, setWebsite] = useState('');
  const [logoUrl, setLogoUrl] = useState('');
  const [logoPath, setLogoPath] = useState('');
  const [description, setDescription] = useState('');

  // Address & Communication
  const [streetAddress, setStreetAddress] = useState('');
  const [city, setCity] = useState('');
  const [stateProvince, setStateProvince] = useState('Karnataka');
  const [country, setCountry] = useState('India');
  const [pinCode, setPinCode] = useState('');
  const [supportEmail, setSupportEmail] = useState('');
  const [supportHelpline, setSupportHelpline] = useState('');

  // KYC Uploads
  const [kycDocs, setKycDocs] = useState<Record<KycDocumentKey, KycDocumentMeta | null>>({
    incorporation: null,
    pan: null,
    authorization: null,
    signatory_id: null,
  });
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingDoc, setUploadingDoc] = useState<KycDocumentKey | null>(null);
  const [signedLinks, setSignedLinks] = useState<Partial<Record<KycDocumentKey, string>>>({});
  const [loadingLinkKey, setLoadingLinkKey] = useState<KycDocumentKey | null>(null);

  // Verification status from server
  const [kycStatus, setKycStatus] = useState<OrganizationKycStatus>('Incomplete');
  const [verified, setVerified] = useState(false);
  const [kycReviewNotes, setKycReviewNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const applyRecord = useCallback((org: OrganizationProfile) => {
    setName(org.name || '');
    setOrganizationType(org.organization_type || 'NGO / Non-Profit Trust');
    setRegistrationNumber(org.registration_number || '');
    setYearOfEstablishment(
      org.year_of_establishment !== null && org.year_of_establishment !== undefined
        ? String(org.year_of_establishment)
        : ''
    );
    setWebsite(org.website || '');
    setLogoUrl(org.logo_url || '');
    setLogoPath(org.logo_path || '');
    setDescription(org.description || '');
    setStreetAddress(org.street_address || '');
    setCity(org.city || org.district || '');
    setStateProvince(org.state || 'Karnataka');
    setCountry(org.country || 'India');
    setPinCode(org.pin_code || '');
    setSupportEmail(org.support_email || org.contact_email || '');
    setSupportHelpline(org.support_helpline || '');
    setKycDocs({
      incorporation: org.kyc_incorporation_doc || null,
      pan: org.kyc_pan_doc || null,
      authorization: org.kyc_authorization_doc || null,
      signatory_id: org.kyc_signatory_id_doc || null,
    });
    setKycStatus(org.kyc_status || (org.verified ? 'Verified' : 'Incomplete'));
    setVerified(Boolean(org.verified));
    setKycReviewNotes(org.kyc_review_notes || '');
  }, []);

  const loadOrganization = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setLoadError(null);
    try {
      const org = await fetchOrganizationProfile(user.id);
      if (org) {
        applyRecord(org);
      }
    } catch {
      setLoadError('Unable to load your organization profile right now.');
    } finally {
      setLoading(false);
    }
  }, [user, applyRecord]);

  useEffect(() => {
    loadOrganization();
  }, [loadOrganization]);

  const domainCheck = useMemo(
    () => checkWebsiteMatchesAdminEmail(website, user?.email || ''),
    [website, user?.email]
  );

  const uploadedDocsCount = useMemo(
    () => Object.values(kycDocs).filter(Boolean).length,
    [kycDocs]
  );

  const handleLogoChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setErrors((prev) => {
      const next = { ...prev };
      delete next.logo;
      return next;
    });

    setUploadingLogo(true);
    try {
      const result = await uploadOrganizationLogo(user.id, file);
      setLogoUrl(result.logoUrl);
      setLogoPath(result.logoPath);
      showToast('Organization logo uploaded. Click Save Organization Profile to finalize.', 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload organization logo.';
      setErrors((prev) => ({ ...prev, logo: msg }));
      showToast(msg, 'error');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleKycDocUpload = async (
    docKey: KycDocumentKey,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !user) return;

    setErrors((prev) => {
      const next = { ...prev };
      delete next[`kyc_${docKey}`];
      return next;
    });

    setUploadingDoc(docKey);
    try {
      const meta = await uploadOrganizationKycDoc(user.id, docKey, file);
      setKycDocs((prev) => ({ ...prev, [docKey]: meta }));
      setSignedLinks((prev) => {
        const next = { ...prev };
        delete next[docKey];
        return next;
      });
      showToast(`${file.name} uploaded. Save your profile to submit for Admin review.`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Unable to upload PDF document.';
      setErrors((prev) => ({ ...prev, [`kyc_${docKey}`]: msg }));
      showToast(msg, 'error');
    } finally {
      setUploadingDoc(null);
    }
  };

  const handlePrepareSignedLink = async (docKey: KycDocumentKey) => {
    const doc = kycDocs[docKey];
    if (!doc) return;
    if (isPreviewMode) {
      showToast('PDF preview links are enabled when connected to Supabase Storage.', 'info');
      return;
    }
    setLoadingLinkKey(docKey);
    try {
      const url = await getOrganizationKycSignedUrl(doc);
      if (url) {
        setSignedLinks((prev) => ({ ...prev, [docKey]: url }));
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to generate secure link.', 'error');
    } finally {
      setLoadingLinkKey(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    const nextErrors: Record<string, string> = {};
    const currentYear = new Date().getFullYear();

    if (!name.trim()) {
      nextErrors.name = 'Full registered legal organization name is required.';
    }
    if (!registrationNumber.trim()) {
      nextErrors.registrationNumber =
        'Registration / License Number (Trust Deed, Society Reg., CIN, or EIN) is required.';
    }

    let parsedYear: number | null = null;
    if (!yearOfEstablishment.trim()) {
      nextErrors.yearOfEstablishment = 'Enter the 4-digit year of establishment.';
    } else if (!/^\d{4}$/.test(yearOfEstablishment.trim())) {
      nextErrors.yearOfEstablishment = 'Enter a valid 4-digit year (e.g., 2012).';
    } else {
      const yr = Number(yearOfEstablishment.trim());
      if (yr < 1800 || yr > currentYear) {
        nextErrors.yearOfEstablishment = `Year must be between 1800 and ${currentYear}.`;
      } else {
        parsedYear = yr;
      }
    }

    if (!website.trim()) {
      nextErrors.website = 'Official website URL starting with https:// is required.';
    } else if (!domainCheck.validHttps) {
      nextErrors.website = 'Enter a valid https:// website URL (e.g., https://infosysfoundation.org).';
    }

    if (!streetAddress.trim()) {
      nextErrors.streetAddress = 'Registered street address is required.';
    }
    if (!city.trim()) {
      nextErrors.city = 'City is required.';
    }
    if (!stateProvince.trim()) {
      nextErrors.stateProvince = 'State / Province is required.';
    }
    if (!country.trim()) {
      nextErrors.country = 'Country is required.';
    }
    if (!pinCode.trim() || !/^[A-Za-z0-9\s-]{4,12}$/.test(pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid PIN / ZIP code.';
    }

    if (!supportEmail.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(supportEmail.trim())) {
      nextErrors.supportEmail = 'Enter a valid public support email address for student queries.';
    }
    if (!supportHelpline.trim() || supportHelpline.trim().length < 7) {
      nextErrors.supportHelpline = 'Enter an official support landline or toll-free helpline number.';
    }

    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast('Please review the highlighted fields before saving.', 'error');
      return;
    }

    const allKycUploaded =
      Boolean(kycDocs.incorporation) &&
      Boolean(kycDocs.pan) &&
      Boolean(kycDocs.authorization) &&
      Boolean(kycDocs.signatory_id);

    const nextKycStatus: OrganizationKycStatus = verified
      ? 'Verified'
      : allKycUploaded
        ? 'Pending Verification'
        : 'Incomplete';

    setSaving(true);
    try {
      const saved = await upsertOrganizationProfile(user.id, {
        name: name.trim(),
        organization_type: organizationType,
        registration_number: registrationNumber.trim(),
        year_of_establishment: parsedYear,
        description: description.trim(),
        website: website.trim(),
        logo_url: logoUrl,
        logo_path: logoPath,
        street_address: streetAddress.trim(),
        city: city.trim(),
        state: stateProvince.trim(),
        district: city.trim(),
        country: country.trim(),
        pin_code: pinCode.trim(),
        contact_email: supportEmail.trim(),
        support_email: supportEmail.trim(),
        support_helpline: supportHelpline.trim(),
        kyc_incorporation_doc: kycDocs.incorporation,
        kyc_pan_doc: kycDocs.pan,
        kyc_authorization_doc: kycDocs.authorization,
        kyc_signatory_id_doc: kycDocs.signatory_id,
        kyc_status: nextKycStatus,
      });
      applyRecord(saved);
      showToast(
        allKycUploaded
          ? 'Organization profile & KYC documents saved and submitted for Admin verification.'
          : 'Organization profile saved. Upload all 4 KYC PDF documents to complete Admin verification.',
        'success'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Unable to save organization profile.',
        'error'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <LoadingState message="Loading organization profile & KYC records..." />;
  }

  if (loadError) {
    return <ErrorState message={loadError} onRetry={loadOrganization} />;
  }

  const statusMeta =
    kycStatus === 'Verified'
      ? {
          bg: 'border-emerald-200 bg-emerald-50 text-emerald-900',
          icon: <CheckCircle2 className="h-5 w-5 text-emerald-700 shrink-0" aria-hidden="true" />,
          label: 'Verified Scholarship Provider',
          detail: 'Your organization identity and KYC documents have been approved by platform administrators.',
        }
      : kycStatus === 'Pending Verification'
        ? {
            bg: 'border-amber-200 bg-amber-50 text-amber-900',
            icon: <Clock className="h-5 w-5 text-amber-700 shrink-0" aria-hidden="true" />,
            label: 'Pending Admin KYC Verification',
            detail:
              'All 4 KYC documents are uploaded. Our admin team is reviewing your legal identity before full account activation.',
          }
        : kycStatus === 'Needs Correction'
          ? {
              bg: 'border-orange-200 bg-orange-50 text-orange-900',
              icon: <AlertCircle className="h-5 w-5 text-orange-700 shrink-0" aria-hidden="true" />,
              label: 'KYC Verification Needs Correction',
              detail:
                kycReviewNotes ||
                'Please update your legal details or re-upload clear PDF documents and save again.',
            }
          : {
              bg: 'border-blue-200 bg-[#EFF6FF] text-[#0F2547]',
              icon: <ShieldCheck className="h-5 w-5 text-[#1D4ED8] shrink-0" aria-hidden="true" />,
              label: 'Complete Profile & KYC for Admin Activation',
              detail: `Uploaded ${uploadedDocsCount} of 4 required KYC PDF documents. Complete legal identity, address, and KYC uploads for manual Admin verification.`,
            };

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-8">
      {/* Verification Status Banner */}
      <div className={`rounded-2xl border p-5 flex items-start gap-3.5 ${statusMeta.bg}`}>
        {statusMeta.icon}
        <div className="flex-1 min-w-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-bold">{statusMeta.label}</h2>
            <span className="font-mono text-xs font-semibold tabular-nums">
              KYC: {uploadedDocsCount}/4 PDFs
            </span>
          </div>
          <p className="mt-1 text-xs leading-relaxed opacity-90">{statusMeta.detail}</p>
        </div>
      </div>

      {/* Section 1: Organization Profile & Legal Identity */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3 border-b border-[#EDF2F8] pb-5">
          <div className="rounded-xl bg-[#EFF6FF] p-2.5 text-[#1D4ED8]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Organization Profile &amp; Legal Identity
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Establish your organization&apos;s official identity so administrators can verify you
              as a legitimate scholarship provider.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div>
            <label htmlFor="org-legal-name" className="block text-sm font-medium text-[#0F2547]">
              Organization Name <span className="text-red-600">*</span>
            </label>
            <input
              id="org-legal-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Tata Trusts, Infosys Foundation"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            <p className="mt-1 text-xs text-slate-500">Full registered legal name.</p>
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div>
            <label htmlFor="org-legal-type" className="block text-sm font-medium text-[#0F2547]">
              Organization Type <span className="text-red-600">*</span>
            </label>
            <select
              id="org-legal-type"
              value={organizationType}
              onChange={(e) => setOrganizationType(e.target.value)}
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-sm text-[#0F2547]"
            >
              {ORGANIZATION_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="org-reg-no" className="block text-sm font-medium text-[#0F2547]">
              Registration / License Number <span className="text-red-600">*</span>
            </label>
            <input
              id="org-reg-no"
              type="text"
              value={registrationNumber}
              onChange={(e) => setRegistrationNumber(e.target.value)}
              placeholder="Trust Deed No., Society Reg. No., CIN, or 501(c)(3) EIN"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] font-mono placeholder:font-sans placeholder:text-slate-400"
            />
            <p className="mt-1 text-xs text-slate-500">Official government registration ID.</p>
            {errors.registrationNumber && (
              <p className="mt-1 text-xs text-red-600">{errors.registrationNumber}</p>
            )}
          </div>

          <div>
            <label htmlFor="org-year" className="block text-sm font-medium text-[#0F2547]">
              Year of Establishment <span className="text-red-600">*</span>
            </label>
            <input
              id="org-year"
              type="text"
              inputMode="numeric"
              maxLength={4}
              value={yearOfEstablishment}
              onChange={(e) => setYearOfEstablishment(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="e.g., 2012"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] tabular-nums placeholder:text-slate-400"
            />
            <p className="mt-1 text-xs text-slate-500">4-digit founding year.</p>
            {errors.yearOfEstablishment && (
              <p className="mt-1 text-xs text-red-600">{errors.yearOfEstablishment}</p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="org-website" className="block text-sm font-medium text-[#0F2547]">
              Official Website URL <span className="text-red-600">*</span>
            </label>
            <input
              id="org-website"
              type="url"
              value={website}
              onChange={(e) => setWebsite(e.target.value)}
              placeholder="https://organization.org"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            {website.trim() && domainCheck.validHttps && (
              <p
                className={`mt-1.5 inline-flex items-center gap-1.5 text-xs font-medium ${
                  domainCheck.domainMatch ? 'text-emerald-700' : 'text-amber-700'
                }`}
              >
                {domainCheck.domainMatch ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    Website domain ({domainCheck.websiteHost}) matches administrator email domain (
                    {domainCheck.emailDomain}).
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    Website domain ({domainCheck.websiteHost}) differs from login email domain (
                    {domainCheck.emailDomain || 'unknown'}). Admin will verify ownership via your
                    Authorization Letter.
                  </>
                )}
              </p>
            )}
            {errors.website && <p className="mt-1 text-xs text-red-600">{errors.website}</p>}
          </div>

          {/* Organization Logo Upload */}
          <div className="sm:col-span-2">
            <span className="block text-sm font-medium text-[#0F2547]">Organization Logo</span>
            <p className="mt-0.5 text-xs text-slate-500">
              Upload a PNG or JPG image (max 2 MB) to display alongside your verified scholarship
              listings.
            </p>
            <div className="mt-3 flex flex-col gap-4 rounded-xl border border-[#E2EBF5] bg-[#F8FBFF] p-4 sm:flex-row sm:items-center">
              <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#DCE5F0] bg-white">
                {isSafeLogoSrc(logoUrl) ? (
                  <img
                    src={logoUrl}
                    alt={`${name || 'Organization'} logo`}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <ImageIcon className="h-6 w-6 text-slate-400" aria-hidden="true" />
                )}
              </div>

              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2.5">
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-[#CBD5E1] bg-white px-3.5 py-2 text-xs font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors">
                    <Upload className="h-3.5 w-3.5 text-[#1D4ED8]" aria-hidden="true" />
                    {uploadingLogo
                      ? 'Uploading...'
                      : logoUrl
                        ? 'Replace Logo (.png / .jpg)'
                        : 'Upload Logo (.png / .jpg)'}
                    <input
                      type="file"
                      accept=".png,.jpg,.jpeg,image/png,image/jpeg"
                      disabled={uploadingLogo}
                      onChange={handleLogoChange}
                      className="sr-only"
                    />
                  </label>

                  {logoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setLogoUrl('');
                        setLogoPath('');
                      }}
                      className="inline-flex items-center gap-1 rounded-lg px-2.5 py-2 text-xs font-medium text-red-700 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Remove
                    </button>
                  )}
                </div>
                {errors.logo && <p className="mt-1.5 text-xs text-red-600">{errors.logo}</p>}
              </div>
            </div>
          </div>

          <div className="sm:col-span-2">
            <label htmlFor="org-about" className="block text-sm font-medium text-[#0F2547]">
              About the Organization
            </label>
            <textarea
              id="org-about"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Briefly describe your scholarship mission, focus areas, and student support programs..."
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
          </div>
        </div>
      </section>

      {/* Section 2: Address & Communication Details */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3 border-b border-[#EDF2F8] pb-5">
          <div className="rounded-xl bg-[#EFF6FF] p-2.5 text-[#1D4ED8]">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              Address &amp; Communication Details
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Registered office address and student-facing helpdesk contact details.
            </p>
          </div>
        </div>

        <div className="mt-6 grid gap-5 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label htmlFor="org-street" className="block text-sm font-medium text-[#0F2547]">
              Registered Office Street Address <span className="text-red-600">*</span>
            </label>
            <input
              id="org-street"
              type="text"
              value={streetAddress}
              onChange={(e) => setStreetAddress(e.target.value)}
              placeholder="Building / Floor, Street Name, Area / Locality"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            {errors.streetAddress && (
              <p className="mt-1 text-xs text-red-600">{errors.streetAddress}</p>
            )}
          </div>

          <div>
            <label htmlFor="org-city" className="block text-sm font-medium text-[#0F2547]">
              City <span className="text-red-600">*</span>
            </label>
            <input
              id="org-city"
              type="text"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="e.g., Bengaluru, Mumbai, New Delhi"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            {errors.city && <p className="mt-1 text-xs text-red-600">{errors.city}</p>}
          </div>

          <div>
            <label htmlFor="org-state" className="block text-sm font-medium text-[#0F2547]">
              State / Province <span className="text-red-600">*</span>
            </label>
            <input
              id="org-state"
              type="text"
              value={stateProvince}
              onChange={(e) => setStateProvince(e.target.value)}
              placeholder="e.g., Karnataka"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            {errors.stateProvince && (
              <p className="mt-1 text-xs text-red-600">{errors.stateProvince}</p>
            )}
          </div>

          <div>
            <label htmlFor="org-country" className="block text-sm font-medium text-[#0F2547]">
              Country <span className="text-red-600">*</span>
            </label>
            <input
              id="org-country"
              type="text"
              value={country}
              onChange={(e) => setCountry(e.target.value)}
              placeholder="e.g., India"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            {errors.country && <p className="mt-1 text-xs text-red-600">{errors.country}</p>}
          </div>

          <div>
            <label htmlFor="org-pin" className="block text-sm font-medium text-[#0F2547]">
              PIN / ZIP Code <span className="text-red-600">*</span>
            </label>
            <input
              id="org-pin"
              type="text"
              value={pinCode}
              onChange={(e) => setPinCode(e.target.value)}
              placeholder="e.g., 560001"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] tabular-nums placeholder:text-slate-400"
            />
            {errors.pinCode && <p className="mt-1 text-xs text-red-600">{errors.pinCode}</p>}
          </div>

          <div>
            <label htmlFor="org-support-email" className="block text-sm font-medium text-[#0F2547]">
              Public Support Email ID <span className="text-red-600">*</span>
            </label>
            <input
              id="org-support-email"
              type="email"
              value={supportEmail}
              onChange={(e) => setSupportEmail(e.target.value)}
              placeholder="scholarships@organization.org"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            <p className="mt-1 text-xs text-slate-500">
              Helpdesk email shown to students (separate from your login email:{' '}
              <span className="font-medium text-slate-700">{user?.email}</span>).
            </p>
            {errors.supportEmail && (
              <p className="mt-1 text-xs text-red-600">{errors.supportEmail}</p>
            )}
          </div>

          <div>
            <label htmlFor="org-helpline" className="block text-sm font-medium text-[#0F2547]">
              Support Helpline Number <span className="text-red-600">*</span>
            </label>
            <input
              id="org-helpline"
              type="tel"
              value={supportHelpline}
              onChange={(e) => setSupportHelpline(e.target.value)}
              placeholder="e.g., 1800-XXX-XXXX or +91 80 2222 0000"
              className="mt-1.5 w-full rounded-lg border border-[#CBD5E1] px-3.5 py-2.5 text-sm text-[#0F2547] placeholder:text-slate-400"
            />
            <p className="mt-1 text-xs text-slate-500">
              Official landline or toll-free number for student queries.
            </p>
            {errors.supportHelpline && (
              <p className="mt-1 text-xs text-red-600">{errors.supportHelpline}</p>
            )}
          </div>
        </div>
      </section>

      {/* Section 3: KYC Document Uploads (For Admin Approval) */}
      <section className="rounded-2xl border border-[#DCE5F0] bg-white p-6 sm:p-8">
        <div className="flex items-start gap-3 border-b border-[#EDF2F8] pb-5">
          <div className="rounded-xl bg-[#EFF6FF] p-2.5 text-[#1D4ED8]">
            <FileText className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-display text-lg font-bold text-[#0F2547]">
              KYC Document Uploads (For Admin Approval)
            </h2>
            <p className="mt-0.5 text-sm text-slate-600">
              Upload all 4 verification documents in <strong>.pdf</strong> format (max{' '}
              <strong>5 MB</strong> each). Documents are stored privately and visible only to your
              account and platform administrators for manual verification.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          {KYC_DOC_SLOTS.map((slot) => {
            const doc = kycDocs[slot.key];
            const isUploading = uploadingDoc === slot.key;
            const docError = errors[`kyc_${slot.key}`];
            const signedUrl = signedLinks[slot.key];

            return (
              <div
                key={slot.key}
                className={`rounded-xl border p-4 transition-colors ${
                  doc
                    ? 'border-emerald-200 bg-emerald-50/40'
                    : 'border-[#DCE5F0] bg-[#F8FBFF]'
                }`}
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    {doc ? (
                      <FileCheck2
                        className="h-5 w-5 text-emerald-700 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    ) : (
                      <FileText
                        className="h-5 w-5 text-slate-400 shrink-0 mt-0.5"
                        aria-hidden="true"
                      />
                    )}
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#0F2547]">{slot.title}</p>
                      <p className="mt-0.5 text-xs text-slate-600">{slot.description}</p>
                      {doc ? (
                        <p className="mt-1.5 text-xs font-medium text-emerald-800 truncate">
                          Uploaded: {doc.name} ({formatBytes(doc.size)})
                        </p>
                      ) : (
                        <p className="mt-1.5 text-xs text-slate-500">
                          Not uploaded yet · PDF only, max 5 MB
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    {doc && !isPreviewMode && (
                      signedUrl ? (
                        <a
                          href={signedUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-300 bg-white px-3 py-2 text-xs font-semibold text-emerald-800 hover:bg-emerald-50 transition-colors"
                        >
                          Open PDF
                          <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => handlePrepareSignedLink(slot.key)}
                          disabled={loadingLinkKey === slot.key}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-3 py-2 text-xs font-semibold text-[#0F2547] hover:bg-slate-50 transition-colors"
                        >
                          {loadingLinkKey === slot.key ? 'Preparing...' : 'View PDF'}
                        </button>
                      )
                    )}

                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#0F2547] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#173461] transition-colors">
                      <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                      {isUploading ? 'Uploading...' : doc ? 'Replace PDF' : 'Upload PDF'}
                      <input
                        type="file"
                        accept=".pdf,application/pdf"
                        disabled={isUploading}
                        onChange={(e) => handleKycDocUpload(slot.key, e)}
                        className="sr-only"
                      />
                    </label>
                  </div>
                </div>

                {docError && <p className="mt-2 text-xs text-red-600">{docError}</p>}
              </div>
            );
          })}
        </div>
      </section>

      {/* Submit Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[#DCE5F0] bg-white p-5">
        <p className="text-xs text-slate-600">
          {uploadedDocsCount === 4
            ? 'All 4 KYC PDFs are attached. Saving will submit your profile for Admin verification.'
            : `You can save your progress now and upload the remaining ${4 - uploadedDocsCount} KYC document(s) before requesting activation.`}
        </p>
        <button
          type="submit"
          disabled={saving || uploadingLogo || uploadingDoc !== null}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1D4ED8] px-6 py-3 text-sm font-semibold text-white hover:bg-[#1E40AF] disabled:opacity-60 transition-colors shrink-0"
        >
          <Save className="h-4 w-4" aria-hidden="true" />
          {saving ? 'Saving Organization Profile...' : 'Save Organization Profile'}
        </button>
      </div>
    </form>
  );
}
