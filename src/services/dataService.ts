import {
  DEMO_OPPORTUNITIES,
  DEMO_ORGANIZATION,
  DEMO_PROFILES,
  DEMO_REVIEWS,
} from '../data/demoOpportunities';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type {
  AcademicStage,
  CareerGoal,
  ContactMessageInput,
  KycDocumentMeta,
  Opportunity,
  OrganizationKycStatus,
  OrganizationProfile,
  ReviewRecord,
  RoadmapStep,
  UserProfile,
  VerificationStatus,
} from '../types';

const STORAGE_KEYS = {
  OPPORTUNITIES: 'sor_preview_opportunities_v1',
  SAVED: 'sor_preview_saved_v1',
  PROFILES: 'sor_preview_profiles_v1',
  ORG: 'sor_preview_org_v1',
  REVIEWS: 'sor_preview_reviews_v1',
  ROADMAP: 'sor_preview_roadmap_v1',
  CONTACT: 'sor_preview_contact_v1',
};

function readStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors in preview mode
  }
}

function getPreviewOpportunities(): Opportunity[] {
  const stored = readStorage<Opportunity[] | null>(STORAGE_KEYS.OPPORTUNITIES, null);
  if (stored && Array.isArray(stored) && stored.length > 0) return stored;
  writeStorage(STORAGE_KEYS.OPPORTUNITIES, DEMO_OPPORTUNITIES);
  return [...DEMO_OPPORTUNITIES];
}

function getPreviewProfiles(): UserProfile[] {
  const stored = readStorage<UserProfile[] | null>(STORAGE_KEYS.PROFILES, null);
  if (stored && Array.isArray(stored) && stored.length > 0) return stored;
  writeStorage(STORAGE_KEYS.PROFILES, DEMO_PROFILES);
  return [...DEMO_PROFILES];
}

function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

// ============================================================================
// OPPORTUNITIES
// ============================================================================

export async function fetchPublishedOpportunities(): Promise<Opportunity[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .eq('verification_status', 'Approved')
      .eq('publication_status', 'Published')
      .order('deadline', { ascending: true });

    if (error) {
      const msg = (error.message || '').toLowerCase();
      if (
        error.code === '42P01' ||
        error.code === 'PGRST205' ||
        msg.includes('could not find the table') ||
        msg.includes('does not exist')
      ) {
        throw new Error(
          'Database tables were not found in Supabase yet. Run supabase/schema.sql and supabase/seed.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error('Unable to load opportunities. Please try again.');
    }
    return (data || []) as Opportunity[];
  }

  return getPreviewOpportunities().filter(
    (item) =>
      item.verification_status === 'Approved' && item.publication_status === 'Published'
  );
}

export async function fetchOpportunityById(
  id: string,
  profile: UserProfile | null
): Promise<Opportunity | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .eq('id', id)
      .maybeSingle();

    if (error) {
      throw new Error('Unable to load opportunity details. Please try again.');
    }
    if (!data) return null;
    const opp = data as Opportunity;
    const isPublic =
      opp.verification_status === 'Approved' && opp.publication_status === 'Published';
    const isOwner = profile && opp.submitted_by === profile.id;
    const isAdmin = profile?.role === 'Admin';
    if (!isPublic && !isOwner && !isAdmin) return null;
    return opp;
  }

  const opp = getPreviewOpportunities().find((item) => item.id === id) || null;
  if (!opp) return null;
  const isPublic =
    opp.verification_status === 'Approved' && opp.publication_status === 'Published';
  const isOwner = profile && opp.submitted_by === profile.id;
  const isAdmin = profile?.role === 'Admin';
  if (!isPublic && !isOwner && !isAdmin) return null;
  return opp;
}

export async function fetchAllOpportunitiesAdmin(): Promise<Opportunity[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Unable to load opportunities for review.');
    }
    return (data || []) as Opportunity[];
  }

  return getPreviewOpportunities().sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );
}

export async function fetchOrganizationSubmissions(userId: string): Promise<Opportunity[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .select('*')
      .eq('submitted_by', userId)
      .order('updated_at', { ascending: false });

    if (error) {
      throw new Error('Unable to load your submitted opportunities.');
    }
    return (data || []) as Opportunity[];
  }

  return getPreviewOpportunities()
    .filter((item) => item.submitted_by === userId)
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
}

export type OpportunitySubmissionInput = Omit<
  Opportunity,
  | 'id'
  | 'verification_status'
  | 'publication_status'
  | 'last_verified'
  | 'created_at'
  | 'updated_at'
  | 'review_notes'
  | 'submitted_by'
  | 'organization_id'
>;

export async function submitOpportunity(
  input: OpportunitySubmissionInput,
  userId: string,
  organizationId?: string | null
): Promise<Opportunity> {
  const now = new Date().toISOString();
  const payload = {
    ...input,
    verification_status: 'Pending Review' as VerificationStatus,
    publication_status: 'Draft' as const,
    submitted_by: userId,
    organization_id: organizationId || null,
    review_notes: '',
    last_verified: null,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .insert(payload)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('Unable to submit opportunity. Please verify all fields and try again.');
    }
    return data as Opportunity;
  }

  const all = getPreviewOpportunities();
  const created: Opportunity = {
    ...payload,
    id: generateId(),
    created_at: now,
    updated_at: now,
  };
  writeStorage(STORAGE_KEYS.OPPORTUNITIES, [created, ...all]);
  return created;
}

export async function updateOpportunitySubmission(
  id: string,
  input: OpportunitySubmissionInput,
  userId: string
): Promise<Opportunity> {
  const now = new Date().toISOString();
  const updates = {
    ...input,
    verification_status: 'Pending Review' as VerificationStatus,
    publication_status: 'Draft' as const,
    updated_at: now,
  };

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .update(updates)
      .eq('id', id)
      .eq('submitted_by', userId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('Unable to update submission. Only pending or correction-requested entries can be edited.');
    }
    return data as Opportunity;
  }

  const all = getPreviewOpportunities();
  const index = all.findIndex((item) => item.id === id && item.submitted_by === userId);
  if (index === -1) {
    throw new Error('Submission not found or access denied.');
  }
  const existing = all[index];
  if (
    existing.verification_status !== 'Pending Review' &&
    existing.verification_status !== 'Needs Correction'
  ) {
    throw new Error('Only submissions in Pending Review or Needs Correction status can be edited.');
  }
  const updated: Opportunity = {
    ...existing,
    ...updates,
  };
  all[index] = updated;
  writeStorage(STORAGE_KEYS.OPPORTUNITIES, all);
  return updated;
}

export async function reviewOpportunityAdmin(
  opportunityId: string,
  decision: ReviewRecord['decision'],
  notes: string,
  adminProfile: UserProfile
): Promise<Opportunity> {
  if (adminProfile.role !== 'Admin') {
    throw new Error('Administrative privileges are required for this action.');
  }

  const now = new Date().toISOString();
  let verification_status: VerificationStatus = 'Pending Review';
  let publication_status: Opportunity['publication_status'] = 'Draft';
  let last_verified: string | null = null;

  switch (decision) {
    case 'Approved':
    case 'Reactivated':
      verification_status = 'Approved';
      publication_status = 'Published';
      last_verified = now;
      break;
    case 'Rejected':
      verification_status = 'Rejected';
      publication_status = 'Unpublished';
      break;
    case 'Needs Correction':
      verification_status = 'Needs Correction';
      publication_status = 'Draft';
      break;
    case 'Suspended':
      verification_status = 'Suspended';
      publication_status = 'Unpublished';
      break;
    case 'Expired':
      verification_status = 'Expired';
      publication_status = 'Unpublished';
      break;
  }

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('opportunities')
      .update({
        verification_status,
        publication_status,
        review_notes: notes.trim(),
        ...(last_verified ? { last_verified } : {}),
      })
      .eq('id', opportunityId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error('Unable to update opportunity status. Please try again.');
    }

    await supabase.from('reviews').insert({
      opportunity_id: opportunityId,
      admin_id: adminProfile.id,
      decision,
      notes: notes.trim(),
    });

    return data as Opportunity;
  }

  const all = getPreviewOpportunities();
  const idx = all.findIndex((item) => item.id === opportunityId);
  if (idx === -1) throw new Error('Opportunity not found.');

  const updated: Opportunity = {
    ...all[idx],
    verification_status,
    publication_status,
    review_notes: notes.trim(),
    last_verified: last_verified ?? all[idx].last_verified,
    updated_at: now,
  };
  all[idx] = updated;
  writeStorage(STORAGE_KEYS.OPPORTUNITIES, all);

  const existingReviews = readStorage<ReviewRecord[]>(STORAGE_KEYS.REVIEWS, DEMO_REVIEWS);
  const newReview: ReviewRecord = {
    id: generateId(),
    opportunity_id: opportunityId,
    admin_id: adminProfile.id,
    admin_name: adminProfile.full_name || 'Admin',
    decision,
    notes: notes.trim(),
    created_at: now,
  };
  writeStorage(STORAGE_KEYS.REVIEWS, [newReview, ...existingReviews]);

  return updated;
}

export async function fetchReviewsForOpportunity(opportunityId: string): Promise<ReviewRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('reviews')
      .select('*')
      .eq('opportunity_id', opportunityId)
      .order('created_at', { ascending: false });

    if (error) return [];
    return (data || []) as ReviewRecord[];
  }

  const reviews = readStorage<ReviewRecord[]>(STORAGE_KEYS.REVIEWS, DEMO_REVIEWS);
  return reviews.filter((r) => r.opportunity_id === opportunityId);
}

// ============================================================================
// SAVED OPPORTUNITIES
// ============================================================================

export async function fetchSavedOpportunityIds(studentId: string): Promise<string[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('saved_opportunities')
      .select('opportunity_id')
      .eq('student_id', studentId);

    if (error) return [];
    return (data || []).map((row) => row.opportunity_id as string);
  }

  const map = readStorage<Record<string, string[]>>(STORAGE_KEYS.SAVED, {
    'user-student-demo': [
      '11111111-1111-4111-8111-111111111101',
      '11111111-1111-4111-8111-111111111104',
    ],
  });
  return Array.from(new Set(map[studentId] || []));
}

export async function toggleSavedOpportunity(
  studentId: string,
  opportunityId: string,
  currentlySaved: boolean
): Promise<boolean> {
  if (isSupabaseConfigured && supabase) {
    if (currentlySaved) {
      const { error } = await supabase
        .from('saved_opportunities')
        .delete()
        .eq('student_id', studentId)
        .eq('opportunity_id', opportunityId);
      if (error) throw new Error('Unable to remove saved opportunity.');
      return false;
    } else {
      const { error } = await supabase
        .from('saved_opportunities')
        .upsert(
          { student_id: studentId, opportunity_id: opportunityId },
          { onConflict: 'student_id,opportunity_id', ignoreDuplicates: true }
        );
      if (error) throw new Error('Unable to save opportunity.');
      return true;
    }
  }

  const map = readStorage<Record<string, string[]>>(STORAGE_KEYS.SAVED, {
    'user-student-demo': [
      '11111111-1111-4111-8111-111111111101',
      '11111111-1111-4111-8111-111111111104',
    ],
  });
  const current = new Set(map[studentId] || []);
  if (currentlySaved) {
    current.delete(opportunityId);
  } else {
    current.add(opportunityId);
  }
  map[studentId] = Array.from(current);
  writeStorage(STORAGE_KEYS.SAVED, map);
  return !currentlySaved;
}

// ============================================================================
// ORGANIZATION PROFILE & KYC VERIFICATION
// ============================================================================

export type KycDocumentKey =
  | 'incorporation'
  | 'pan'
  | 'authorization'
  | 'signatory_id';

export type OrganizationProfileInput = Pick<
  OrganizationProfile,
  | 'name'
  | 'organization_type'
  | 'registration_number'
  | 'year_of_establishment'
  | 'description'
  | 'website'
  | 'logo_url'
  | 'logo_path'
  | 'street_address'
  | 'city'
  | 'state'
  | 'district'
  | 'country'
  | 'pin_code'
  | 'contact_email'
  | 'support_email'
  | 'support_helpline'
  | 'kyc_incorporation_doc'
  | 'kyc_pan_doc'
  | 'kyc_authorization_doc'
  | 'kyc_signatory_id_doc'
  | 'kyc_status'
>;

const MAX_LOGO_BYTES = 2 * 1024 * 1024; // 2 MB
const MAX_KYC_PDF_BYTES = 5 * 1024 * 1024; // 5 MB

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Unable to read selected file.'));
    reader.readAsDataURL(file);
  });
}

async function hasPdfHeader(file: File): Promise<boolean> {
  try {
    const headerBuf = await file.slice(0, 5).arrayBuffer();
    const bytes = new Uint8Array(headerBuf);
    // %PDF- in ASCII: 0x25 0x50 0x44 0x46 0x2D
    return (
      bytes.length >= 5 &&
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46 &&
      bytes[4] === 0x2d
    );
  } catch {
    return false;
  }
}

export function normalizeOrganizationRecord(raw: Partial<OrganizationProfile>): OrganizationProfile {
  const now = new Date().toISOString();
  return {
    id: raw.id || '',
    owner_id: raw.owner_id || '',
    name: raw.name || '',
    organization_type: raw.organization_type || 'NGO / Non-Profit Trust',
    registration_number: raw.registration_number || '',
    year_of_establishment:
      typeof raw.year_of_establishment === 'number' ? raw.year_of_establishment : null,
    description: raw.description || '',
    website: raw.website || '',
    logo_url: raw.logo_url || '',
    logo_path: raw.logo_path || '',
    street_address: raw.street_address || '',
    city: raw.city || '',
    state: raw.state || 'Karnataka',
    district: raw.district || '',
    country: raw.country || 'India',
    pin_code: raw.pin_code || '',
    contact_email: raw.contact_email || '',
    support_email: raw.support_email || '',
    support_helpline: raw.support_helpline || '',
    kyc_incorporation_doc: raw.kyc_incorporation_doc || null,
    kyc_pan_doc: raw.kyc_pan_doc || null,
    kyc_authorization_doc: raw.kyc_authorization_doc || null,
    kyc_signatory_id_doc: raw.kyc_signatory_id_doc || null,
    kyc_status: (raw.kyc_status as OrganizationKycStatus) || (raw.verified ? 'Verified' : 'Incomplete'),
    kyc_review_notes: raw.kyc_review_notes || '',
    verified: Boolean(raw.verified),
    created_at: raw.created_at || now,
    updated_at: raw.updated_at || now,
  };
}

export async function fetchOrganizationProfile(
  ownerId: string
): Promise<OrganizationProfile | null> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .eq('owner_id', ownerId)
      .maybeSingle();

    if (error || !data) return null;
    return normalizeOrganizationRecord(data as Partial<OrganizationProfile>);
  }

  const orgs = readStorage<Record<string, OrganizationProfile>>(STORAGE_KEYS.ORG, {
    'user-org-demo': DEMO_ORGANIZATION,
  });
  return orgs[ownerId] ? normalizeOrganizationRecord(orgs[ownerId]) : null;
}

export async function uploadOrganizationLogo(
  ownerId: string,
  file: File
): Promise<{ logoUrl: string; logoPath: string }> {
  const lowerName = file.name.toLowerCase();
  const validExt = lowerName.endsWith('.png') || lowerName.endsWith('.jpg') || lowerName.endsWith('.jpeg');
  const validMime = file.type === 'image/png' || file.type === 'image/jpeg';

  if (!validExt || !validMime) {
    throw new Error('Organization logo must be a PNG or JPG image (.png, .jpg).');
  }
  if (file.size > MAX_LOGO_BYTES) {
    throw new Error('Organization logo must be 2 MB or smaller.');
  }

  const ext = file.type === 'image/png' ? 'png' : 'jpg';
  const objectPath = `${ownerId}/logo.${ext}`;

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from('organization-logos')
      .upload(objectPath, file, {
        upsert: true,
        contentType: file.type,
      });

    if (error) {
      if ((error.message || '').toLowerCase().includes('bucket not found')) {
        throw new Error(
          'Storage bucket "organization-logos" is not created yet. Re-run the updated supabase/schema.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error(error.message || 'Unable to upload organization logo.');
    }

    const { data: publicData } = supabase.storage
      .from('organization-logos')
      .getPublicUrl(objectPath);

    const cacheBusted = `${publicData.publicUrl}?t=${Date.now()}`;
    return { logoUrl: cacheBusted, logoPath: objectPath };
  }

  const dataUrl = await readFileAsDataUrl(file);
  return { logoUrl: dataUrl, logoPath: objectPath };
}

export async function uploadOrganizationKycDoc(
  ownerId: string,
  docKey: KycDocumentKey,
  file: File
): Promise<KycDocumentMeta> {
  const lowerName = file.name.toLowerCase();
  if (!lowerName.endsWith('.pdf') || file.type !== 'application/pdf') {
    throw new Error('KYC documents must be uploaded in PDF format (.pdf).');
  }
  if (file.size > MAX_KYC_PDF_BYTES) {
    throw new Error('Each KYC PDF document must be 5 MB or smaller.');
  }
  const validPdf = await hasPdfHeader(file);
  if (!validPdf) {
    throw new Error('Selected file does not appear to be a valid PDF document.');
  }

  const objectPath = `${ownerId}/${docKey}.pdf`;
  const uploadedAt = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.storage
      .from('organization-kyc')
      .upload(objectPath, file, {
        upsert: true,
        contentType: 'application/pdf',
      });

    if (error) {
      if ((error.message || '').toLowerCase().includes('bucket not found')) {
        throw new Error(
          'Private storage bucket "organization-kyc" is not created yet. Re-run the updated supabase/schema.sql in your Supabase SQL Editor.'
        );
      }
      throw new Error(error.message || 'Unable to upload KYC PDF document.');
    }

    return {
      path: objectPath,
      name: file.name,
      size: file.size,
      uploaded_at: uploadedAt,
    };
  }

  return {
    path: objectPath,
    name: file.name,
    size: file.size,
    uploaded_at: uploadedAt,
  };
}

export async function getOrganizationKycSignedUrl(doc: KycDocumentMeta): Promise<string | null> {
  if (!doc.path) return null;
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase.storage
      .from('organization-kyc')
      .createSignedUrl(doc.path, 300);
    if (error || !data?.signedUrl) {
      throw new Error('Unable to open KYC document. Verify permissions and try again.');
    }
    return data.signedUrl;
  }
  return null;
}

export async function upsertOrganizationProfile(
  ownerId: string,
  input: OrganizationProfileInput
): Promise<OrganizationProfile> {
  const now = new Date().toISOString();

  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('organizations')
      .upsert(
        {
          owner_id: ownerId,
          ...input,
        },
        { onConflict: 'owner_id' }
      )
      .select('*')
      .single();

    if (error || !data) {
      const msg = (error?.message || '').toLowerCase();
      if (msg.includes('column') && msg.includes('does not exist')) {
        throw new Error(
          'Your Supabase organizations table needs the new KYC columns. Re-run the updated supabase/schema.sql in your Supabase SQL Editor, then save again.'
        );
      }
      throw new Error(error?.message || 'Unable to save organization profile.');
    }
    return normalizeOrganizationRecord(data as Partial<OrganizationProfile>);
  }

  const orgs = readStorage<Record<string, OrganizationProfile>>(STORAGE_KEYS.ORG, {
    'user-org-demo': DEMO_ORGANIZATION,
  });
  const existing = orgs[ownerId];
  const saved: OrganizationProfile = normalizeOrganizationRecord({
    id: existing?.id || generateId(),
    owner_id: ownerId,
    verified: existing?.verified ?? false,
    kyc_review_notes: existing?.kyc_review_notes || '',
    created_at: existing?.created_at || now,
    updated_at: now,
    ...input,
  });
  orgs[ownerId] = saved;
  writeStorage(STORAGE_KEYS.ORG, orgs);
  return saved;
}

export async function fetchAllOrganizationsAdmin(): Promise<OrganizationProfile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('organizations')
      .select('*')
      .order('updated_at', { ascending: false });

    if (error) return [];
    return (data || []).map((row) =>
      normalizeOrganizationRecord(row as Partial<OrganizationProfile>)
    );
  }

  const orgs = readStorage<Record<string, OrganizationProfile>>(STORAGE_KEYS.ORG, {
    'user-org-demo': DEMO_ORGANIZATION,
  });
  return Object.values(orgs).map((o) => normalizeOrganizationRecord(o));
}

export async function reviewOrganizationKycAdmin(
  orgId: string,
  decision: 'Verified' | 'Needs Correction',
  notes: string,
  adminProfile: UserProfile
): Promise<OrganizationProfile> {
  if (adminProfile.role !== 'Admin') {
    throw new Error('Administrative privileges are required for organization KYC review.');
  }

  const verified = decision === 'Verified';
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('organizations')
      .update({
        verified,
        kyc_status: decision,
        kyc_review_notes: notes.trim(),
      })
      .eq('id', orgId)
      .select('*')
      .single();

    if (error || !data) {
      throw new Error(error?.message || 'Unable to update organization verification status.');
    }
    return normalizeOrganizationRecord(data as Partial<OrganizationProfile>);
  }

  const orgs = readStorage<Record<string, OrganizationProfile>>(STORAGE_KEYS.ORG, {
    'user-org-demo': DEMO_ORGANIZATION,
  });
  const entry = Object.entries(orgs).find(([, org]) => org.id === orgId);
  if (!entry) throw new Error('Organization record not found.');
  const [ownerKey, existing] = entry;
  const updated = normalizeOrganizationRecord({
    ...existing,
    verified,
    kyc_status: decision,
    kyc_review_notes: notes.trim(),
    updated_at: new Date().toISOString(),
  });
  orgs[ownerKey] = updated;
  writeStorage(STORAGE_KEYS.ORG, orgs);
  return updated;
}

// ============================================================================
// ROADMAP PROGRESS
// ============================================================================

export async function fetchRoadmapStatuses(
  studentId: string
): Promise<Record<string, RoadmapStep['status']>> {
  if (isSupabaseConfigured && supabase) {
    const { data: roadmap } = await supabase
      .from('roadmaps')
      .select('id')
      .eq('student_id', studentId)
      .maybeSingle();

    if (!roadmap) return {};

    const { data: steps } = await supabase
      .from('roadmap_steps')
      .select('step_key, status')
      .eq('roadmap_id', roadmap.id);

    const record: Record<string, RoadmapStep['status']> = {};
    for (const row of steps || []) {
      record[row.step_key as string] = row.status as RoadmapStep['status'];
    }
    return record;
  }

  const map = readStorage<Record<string, Record<string, RoadmapStep['status']>>>(
    STORAGE_KEYS.ROADMAP,
    {}
  );
  return map[studentId] || {};
}

export async function saveRoadmapStepStatus(
  studentId: string,
  stage: AcademicStage,
  goal: CareerGoal,
  step: RoadmapStep,
  nextStatus: RoadmapStep['status']
): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { data: roadmap, error: rmError } = await supabase
      .from('roadmaps')
      .upsert(
        {
          student_id: studentId,
          current_stage: stage,
          career_goal: goal,
        },
        { onConflict: 'student_id' }
      )
      .select('id')
      .single();

    if (rmError || !roadmap) {
      throw new Error('Unable to save roadmap progress.');
    }

    const { error: stepError } = await supabase.from('roadmap_steps').upsert(
      {
        roadmap_id: roadmap.id,
        step_key: step.step_key,
        title: step.title,
        description: step.description,
        stage_label: step.stage_label,
        status: nextStatus,
        recommended_action: step.recommended_action,
        sort_order: step.sort_order,
      },
      { onConflict: 'roadmap_id,step_key' }
    );

    if (stepError) {
      throw new Error('Unable to update milestone status.');
    }
    return;
  }

  const map = readStorage<Record<string, Record<string, RoadmapStep['status']>>>(
    STORAGE_KEYS.ROADMAP,
    {}
  );
  const userSteps = map[studentId] || {};
  userSteps[step.step_key] = nextStatus;
  map[studentId] = userSteps;
  writeStorage(STORAGE_KEYS.ROADMAP, map);
}

// ============================================================================
// CONTACT MESSAGES
// ============================================================================

export async function submitContactMessage(input: ContactMessageInput): Promise<void> {
  if (isSupabaseConfigured && supabase) {
    const { error } = await supabase.from('contact_messages').insert({
      name: input.name.trim(),
      email: input.email.trim(),
      subject: input.subject.trim(),
      message: input.message.trim(),
    });
    if (error) {
      throw new Error('Unable to submit your message right now. Please try again.');
    }
    return;
  }

  const list = readStorage<Array<ContactMessageInput & { id: string; created_at: string }>>(
    STORAGE_KEYS.CONTACT,
    []
  );
  list.unshift({
    id: generateId(),
    ...input,
    created_at: new Date().toISOString(),
  });
  writeStorage(STORAGE_KEYS.CONTACT, list);
}

export interface ContactMessageRecord extends ContactMessageInput {
  id: string;
  created_at: string;
}

export async function fetchContactMessagesAdmin(): Promise<ContactMessageRecord[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return [];
    }
    return (data || []) as ContactMessageRecord[];
  }

  return readStorage<ContactMessageRecord[]>(STORAGE_KEYS.CONTACT, []);
}

// ============================================================================
// ADMIN USERS & METRICS
// ============================================================================

export async function fetchAllProfilesAdmin(): Promise<UserProfile[]> {
  if (isSupabaseConfigured && supabase) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error('Unable to load user directory.');
    }
    return (data || []) as UserProfile[];
  }

  return getPreviewProfiles();
}

export interface AdminDashboardStats {
  totalOpportunities: number;
  pendingReview: number;
  approved: number;
  rejected: number;
  totalStudents: number;
  totalOrganizations: number;
}

export async function fetchAdminStats(): Promise<AdminDashboardStats> {
  const [opps, profiles] = await Promise.all([
    fetchAllOpportunitiesAdmin(),
    fetchAllProfilesAdmin(),
  ]);

  return {
    totalOpportunities: opps.length,
    pendingReview: opps.filter((o) => o.verification_status === 'Pending Review').length,
    approved: opps.filter((o) => o.verification_status === 'Approved').length,
    rejected: opps.filter((o) => o.verification_status === 'Rejected').length,
    totalStudents: profiles.filter((p) => p.role === 'Student').length,
    totalOrganizations: profiles.filter((p) => p.role === 'Organization').length,
  };
}

export function upsertPreviewProfileRecord(profile: UserProfile): void {
  const profiles = getPreviewProfiles();
  const idx = profiles.findIndex((p) => p.id === profile.id);
  if (idx >= 0) {
    profiles[idx] = profile;
  } else {
    profiles.unshift(profile);
  }
  writeStorage(STORAGE_KEYS.PROFILES, profiles);
}
