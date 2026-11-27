export type UserRole = 'Student' | 'Organization' | 'Admin';

export type OpportunityType =
  | 'Scholarship'
  | 'Mentorship'
  | 'Examination'
  | 'Competition'
  | 'Educational Program'
  | 'Internship'
  | 'Other';

export type AcademicStage =
  | 'Class 10'
  | 'Class 11'
  | 'Class 12'
  | 'Undergraduate'
  | 'Postgraduate';

export type LocationScope = 'Karnataka' | 'Other Indian States' | 'India-wide';

export type VerificationStatus =
  | 'Pending Review'
  | 'Approved'
  | 'Rejected'
  | 'Needs Correction'
  | 'Expired'
  | 'Suspended';

export type PublicationStatus = 'Draft' | 'Published' | 'Unpublished';

export type EligibilityStatus =
  | 'Currently Eligible'
  | 'Potential Future Opportunity'
  | 'Currently Not Eligible'
  | 'More Information Needed';

export type CareerGoal =
  | 'Engineering'
  | 'Medicine'
  | 'Law'
  | 'Commerce'
  | 'Arts'
  | 'Science'
  | 'Government Services'
  | 'Other';

export type MilestoneStatus = 'Not Started' | 'In Progress' | 'Completed';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  phone: string;
  state: string;
  district: string;
  academic_stage: AcademicStage | '';
  student_class: string;
  stream: string;
  percentage: number | null;
  category: string;
  gender: string;
  family_income: number | null;
  career_goal: CareerGoal | '';
  preferred_field: string;
  created_at: string;
  updated_at: string;
}

export type OrganizationType =
  | 'NGO / Non-Profit Trust'
  | 'Corporate (CSR)'
  | 'Government Body'
  | 'University / Educational Institution'
  | 'Private Foundation';

export type OrganizationKycStatus =
  | 'Incomplete'
  | 'Pending Verification'
  | 'Verified'
  | 'Needs Correction';

export interface KycDocumentMeta {
  path: string;
  name: string;
  size: number;
  uploaded_at: string;
  preview_data_url?: string;
}

export interface OrganizationProfile {
  id: string;
  owner_id: string;
  name: string;
  organization_type: OrganizationType | string;
  registration_number: string;
  year_of_establishment: number | null;
  description: string;
  website: string;
  logo_url: string;
  logo_path: string;
  street_address: string;
  city: string;
  state: string;
  district: string;
  country: string;
  pin_code: string;
  contact_email: string;
  support_email: string;
  support_helpline: string;
  kyc_incorporation_doc: KycDocumentMeta | null;
  kyc_pan_doc: KycDocumentMeta | null;
  kyc_authorization_doc: KycDocumentMeta | null;
  kyc_signatory_id_doc: KycDocumentMeta | null;
  kyc_status: OrganizationKycStatus;
  kyc_review_notes: string;
  verified: boolean;
  created_at: string;
  updated_at: string;
}

export interface Opportunity {
  id: string;
  title: string;
  type: OpportunityType;
  provider: string;
  description: string;
  detailed_description: string;
  academic_stage: AcademicStage;
  state: LocationScope | string;
  district: string;
  eligibility_criteria: string;
  minimum_percentage: number | null;
  income_limit: number | null;
  category_requirement: string;
  gender_requirement: string;
  stream_requirement: string;
  exam_requirement: string;
  benefits: string;
  deadline: string;
  academic_year: string;
  official_source_url: string;
  application_url: string;
  verification_status: VerificationStatus;
  publication_status: PublicationStatus;
  is_demo: boolean;
  organization_id?: string | null;
  submitted_by?: string | null;
  review_notes?: string;
  last_verified: string | null;
  created_at: string;
  updated_at: string;
}

export interface SavedOpportunity {
  id: string;
  student_id: string;
  opportunity_id: string;
  created_at: string;
}

export interface ReviewRecord {
  id: string;
  opportunity_id: string;
  admin_id: string | null;
  admin_name?: string;
  decision: 'Approved' | 'Rejected' | 'Needs Correction' | 'Suspended' | 'Expired' | 'Reactivated';
  notes: string;
  created_at: string;
}

export interface RoadmapStep {
  id: string;
  step_key: string;
  title: string;
  description: string;
  stage_label: string;
  status: MilestoneStatus;
  recommended_action: string;
  sort_order: number;
}

export interface ContactMessageInput {
  name: string;
  email: string;
  subject: string;
  message: string;
}

export interface EligibilityRuleCheck {
  label: string;
  passed: boolean | 'future' | 'missing';
  explanation: string;
}

export interface EligibilityResult {
  status: EligibilityStatus;
  summary: string;
  reasons: EligibilityRuleCheck[];
  missingFields: string[];
}

export interface OpportunityFilterState {
  search: string;
  type: OpportunityType | 'All';
  academicStage: AcademicStage | 'All';
  location: LocationScope | 'All';
  eligibility: EligibilityStatus | 'All';
  sortBy: 'deadline' | 'recent' | 'relevance';
}
