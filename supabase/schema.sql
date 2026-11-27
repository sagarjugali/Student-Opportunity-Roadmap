-- ============================================================================
-- Student Opportunity Roadmap — Supabase PostgreSQL Schema & RLS Policies
-- Run this file inside the Supabase SQL Editor (Project -> SQL Editor -> New Query)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ----------------------------------------------------------------------------
-- 1. PROFILES TABLE (extends auth.users, never stores passwords)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL DEFAULT '',
  email TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'Student' CHECK (role IN ('Student', 'Organization', 'Admin')),
  phone TEXT DEFAULT '',
  state TEXT DEFAULT 'Karnataka',
  district TEXT DEFAULT '',
  academic_stage TEXT DEFAULT '' CHECK (
    academic_stage IN ('', 'Class 10', 'Class 11', 'Class 12', 'Undergraduate', 'Postgraduate')
  ),
  student_class TEXT DEFAULT '',
  stream TEXT DEFAULT '',
  percentage NUMERIC(5,2) CHECK (percentage IS NULL OR (percentage >= 0 AND percentage <= 100)),
  category TEXT DEFAULT '',
  gender TEXT DEFAULT '',
  family_income NUMERIC(12,2) CHECK (family_income IS NULL OR family_income >= 0),
  career_goal TEXT DEFAULT '',
  preferred_field TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 2. ORGANIZATIONS TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.organizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  organization_type TEXT NOT NULL DEFAULT 'NGO / Non-Profit Trust',
  registration_number TEXT DEFAULT '',
  year_of_establishment INTEGER CHECK (
    year_of_establishment IS NULL OR (year_of_establishment >= 1800 AND year_of_establishment <= 2100)
  ),
  description TEXT DEFAULT '',
  website TEXT DEFAULT '',
  logo_url TEXT DEFAULT '',
  logo_path TEXT DEFAULT '',
  street_address TEXT DEFAULT '',
  city TEXT DEFAULT '',
  state TEXT DEFAULT 'Karnataka',
  district TEXT DEFAULT '',
  country TEXT DEFAULT 'India',
  pin_code TEXT DEFAULT '',
  contact_email TEXT NOT NULL DEFAULT '',
  support_email TEXT DEFAULT '',
  support_helpline TEXT DEFAULT '',
  kyc_incorporation_doc JSONB,
  kyc_pan_doc JSONB,
  kyc_authorization_doc JSONB,
  kyc_signatory_id_doc JSONB,
  kyc_status TEXT NOT NULL DEFAULT 'Incomplete' CHECK (
    kyc_status IN ('Incomplete', 'Pending Verification', 'Verified', 'Needs Correction')
  ),
  kyc_review_notes TEXT DEFAULT '',
  verified BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe idempotent column additions for existing databases
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS registration_number TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS year_of_establishment INTEGER;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS logo_path TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS street_address TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS city TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS country TEXT DEFAULT 'India';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS pin_code TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS support_email TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS support_helpline TEXT DEFAULT '';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_incorporation_doc JSONB;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_pan_doc JSONB;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_authorization_doc JSONB;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_signatory_id_doc JSONB;
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_status TEXT NOT NULL DEFAULT 'Incomplete';
ALTER TABLE public.organizations ADD COLUMN IF NOT EXISTS kyc_review_notes TEXT DEFAULT '';

-- ----------------------------------------------------------------------------
-- 3. OPPORTUNITIES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  title TEXT NOT NULL,
  type TEXT NOT NULL CHECK (
    type IN ('Scholarship', 'Mentorship', 'Examination', 'Competition', 'Educational Program', 'Internship', 'Other')
  ),
  provider TEXT NOT NULL,
  description TEXT NOT NULL,
  detailed_description TEXT NOT NULL DEFAULT '',
  academic_stage TEXT NOT NULL CHECK (
    academic_stage IN ('Class 10', 'Class 11', 'Class 12', 'Undergraduate', 'Postgraduate')
  ),
  state TEXT NOT NULL DEFAULT 'Karnataka',
  district TEXT DEFAULT '',
  eligibility_criteria TEXT NOT NULL DEFAULT '',
  minimum_percentage NUMERIC(5,2) CHECK (minimum_percentage IS NULL OR (minimum_percentage >= 0 AND minimum_percentage <= 100)),
  income_limit NUMERIC(12,2) CHECK (income_limit IS NULL OR income_limit >= 0),
  category_requirement TEXT DEFAULT 'All',
  gender_requirement TEXT DEFAULT 'All',
  stream_requirement TEXT DEFAULT 'All',
  exam_requirement TEXT DEFAULT 'None',
  benefits TEXT NOT NULL DEFAULT '',
  deadline DATE NOT NULL,
  academic_year TEXT NOT NULL DEFAULT '2026-27',
  official_source_url TEXT NOT NULL,
  application_url TEXT NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'Pending Review' CHECK (
    verification_status IN ('Pending Review', 'Approved', 'Rejected', 'Needs Correction', 'Expired', 'Suspended')
  ),
  publication_status TEXT NOT NULL DEFAULT 'Draft' CHECK (
    publication_status IN ('Draft', 'Published', 'Unpublished')
  ),
  is_demo BOOLEAN NOT NULL DEFAULT FALSE,
  organization_id UUID REFERENCES public.organizations(id) ON DELETE SET NULL,
  submitted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_notes TEXT DEFAULT '',
  last_verified TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 4. SAVED OPPORTUNITIES TABLE (prevents duplicate saves)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.saved_opportunities (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_student_saved_opportunity UNIQUE (student_id, opportunity_id)
);

-- ----------------------------------------------------------------------------
-- 5. REVIEWS TABLE (Admin verification audit log)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  opportunity_id UUID NOT NULL REFERENCES public.opportunities(id) ON DELETE CASCADE,
  admin_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  decision TEXT NOT NULL CHECK (
    decision IN ('Approved', 'Rejected', 'Needs Correction', 'Suspended', 'Expired', 'Reactivated')
  ),
  notes TEXT DEFAULT '',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- 6. ROADMAPS & ROADMAP STEPS TABLES
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.roadmaps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id UUID NOT NULL UNIQUE REFERENCES public.profiles(id) ON DELETE CASCADE,
  current_stage TEXT NOT NULL DEFAULT 'Class 10',
  career_goal TEXT NOT NULL DEFAULT 'Engineering',
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.roadmap_steps (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  roadmap_id UUID NOT NULL REFERENCES public.roadmaps(id) ON DELETE CASCADE,
  step_key TEXT NOT NULL,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  stage_label TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'Not Started' CHECK (
    status IN ('Not Started', 'In Progress', 'Completed')
  ),
  recommended_action TEXT NOT NULL DEFAULT '',
  sort_order INTEGER NOT NULL DEFAULT 0,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT unique_roadmap_step_key UNIQUE (roadmap_id, step_key)
);

-- ----------------------------------------------------------------------------
-- 7. CONTACT MESSAGES TABLE
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.contact_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  subject TEXT NOT NULL,
  message TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ----------------------------------------------------------------------------
-- INDEXES FOR PERFORMANCE
-- ----------------------------------------------------------------------------
CREATE INDEX IF NOT EXISTS idx_opportunities_public_lookup
  ON public.opportunities (verification_status, publication_status, deadline);
CREATE INDEX IF NOT EXISTS idx_opportunities_submitted_by
  ON public.opportunities (submitted_by);
CREATE INDEX IF NOT EXISTS idx_saved_opportunities_student
  ON public.saved_opportunities (student_id);
CREATE INDEX IF NOT EXISTS idx_reviews_opportunity
  ON public.reviews (opportunity_id);

-- ----------------------------------------------------------------------------
-- UPDATED_AT & SECURITY TRIGGERS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_profiles_updated_at ON public.profiles;
CREATE TRIGGER trg_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_organizations_updated_at ON public.organizations;
CREATE TRIGGER trg_organizations_updated_at
  BEFORE UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_opportunities_updated_at ON public.opportunities;
CREATE TRIGGER trg_opportunities_updated_at
  BEFORE UPDATE ON public.opportunities
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

DROP TRIGGER IF EXISTS trg_roadmaps_updated_at ON public.roadmaps;
CREATE TRIGGER trg_roadmaps_updated_at
  BEFORE UPDATE ON public.roadmaps
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Helper: check if current authenticated user is Admin (SECURITY DEFINER avoids RLS recursion)
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'Admin'
  );
$$;

-- Trigger: auto-create profile on Supabase Auth signup (never permits public self-registration as Admin;
-- only the designated platform admin email receives Admin role on the server)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  requested_role TEXT;
  safe_role TEXT;
BEGIN
  IF LOWER(COALESCE(NEW.email, '')) = 'srujands87@gmail.com' THEN
    safe_role := 'Admin';
  ELSE
    requested_role := COALESCE(NEW.raw_user_meta_data->>'role', 'Student');
    IF requested_role IN ('Student', 'Organization') THEN
      safe_role := requested_role;
    ELSE
      safe_role := 'Student';
    END IF;
  END IF;

  INSERT INTO public.profiles (id, full_name, email, role)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    NEW.email,
    safe_role
  )
  ON CONFLICT (id) DO NOTHING;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Trigger: prevent non-admin API users from escalating their own role
CREATE OR REPLACE FUNCTION public.prevent_role_escalation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF NEW.role IS DISTINCT FROM OLD.role THEN
    -- Allow direct Supabase SQL Editor / service_role administration
    IF jwt_role = '' OR jwt_role = 'service_role' THEN
      RETURN NEW;
    END IF;
    IF NOT public.is_admin() THEN
      RAISE EXCEPTION 'Only administrators may modify user roles.';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_role_escalation ON public.profiles;
CREATE TRIGGER trg_prevent_role_escalation
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW EXECUTE FUNCTION public.prevent_role_escalation();

-- Backfill profiles for any auth.users created before schema.sql was executed
INSERT INTO public.profiles (id, full_name, email, role)
SELECT
  u.id,
  COALESCE(u.raw_user_meta_data->>'full_name', ''),
  COALESCE(u.email, ''),
  CASE
    WHEN LOWER(COALESCE(u.email, '')) = 'srujands87@gmail.com' THEN 'Admin'
    WHEN COALESCE(u.raw_user_meta_data->>'role', 'Student') IN ('Student', 'Organization')
      THEN COALESCE(u.raw_user_meta_data->>'role', 'Student')
    ELSE 'Student'
  END
FROM auth.users u
ON CONFLICT (id) DO NOTHING;

-- Ensure designated platform admin account always holds the Admin role (and revoke previous admin email)
UPDATE public.profiles
SET role = 'Student'
WHERE LOWER(email) = 'vinayviju1336@gmail.com' AND role = 'Admin';

UPDATE public.profiles
SET role = 'Admin'
WHERE LOWER(email) = 'srujands87@gmail.com' AND role <> 'Admin';

-- Trigger: prevent organizations from self-approving KYC or setting verified = TRUE
CREATE OR REPLACE FUNCTION public.prevent_org_self_verification()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  jwt_role TEXT := COALESCE(current_setting('request.jwt.claim.role', true), '');
BEGIN
  IF jwt_role = '' OR jwt_role = 'service_role' OR public.is_admin() THEN
    RETURN NEW;
  END IF;

  IF TG_OP = 'INSERT' THEN
    NEW.verified := FALSE;
    IF NEW.kyc_status = 'Verified' THEN
      NEW.kyc_status := 'Pending Verification';
    END IF;
    NEW.kyc_review_notes := '';
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.verified := OLD.verified;
    NEW.kyc_review_notes := OLD.kyc_review_notes;
    IF NEW.kyc_status = 'Verified' AND OLD.kyc_status <> 'Verified' THEN
      NEW.kyc_status := 'Pending Verification';
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_prevent_org_self_verification ON public.organizations;
CREATE TRIGGER trg_prevent_org_self_verification
  BEFORE INSERT OR UPDATE ON public.organizations
  FOR EACH ROW EXECUTE FUNCTION public.prevent_org_self_verification();

-- ----------------------------------------------------------------------------
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ----------------------------------------------------------------------------
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.organizations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.saved_opportunities ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmaps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roadmap_steps ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

-- PROFILES: Students/Orgs see & edit only their own profile; Admins see all
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id OR public.is_admin());

DROP POLICY IF EXISTS "Users can insert own non-admin profile" ON public.profiles;
CREATE POLICY "Users can insert own non-admin profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id AND role IN ('Student', 'Organization'));

DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id OR public.is_admin())
  WITH CHECK (auth.uid() = id OR public.is_admin());

-- ORGANIZATIONS: Owner manages own org; Admins see & manage all
DROP POLICY IF EXISTS "Organizations visible to owner and admins" ON public.organizations;
CREATE POLICY "Organizations visible to owner and admins"
  ON public.organizations FOR SELECT
  USING (auth.uid() = owner_id OR public.is_admin());

DROP POLICY IF EXISTS "Organization users can create own org" ON public.organizations;
CREATE POLICY "Organization users can create own org"
  ON public.organizations FOR INSERT
  WITH CHECK (
    auth.uid() = owner_id
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role = 'Organization')
  );

DROP POLICY IF EXISTS "Organization owners can update own org" ON public.organizations;
CREATE POLICY "Organization owners can update own org"
  ON public.organizations FOR UPDATE
  USING (auth.uid() = owner_id OR public.is_admin())
  WITH CHECK (auth.uid() = owner_id OR public.is_admin());

-- OPPORTUNITIES:
-- Public & Students see ONLY Approved + Published
-- Organizations see their own submissions
-- Admins see everything
DROP POLICY IF EXISTS "Approved published opportunities are public" ON public.opportunities;
CREATE POLICY "Approved published opportunities are public"
  ON public.opportunities FOR SELECT
  USING (
    (verification_status = 'Approved' AND publication_status = 'Published')
    OR submitted_by = auth.uid()
    OR public.is_admin()
  );

-- Organizations can submit ONLY as Pending Review + Draft (cannot self-publish)
DROP POLICY IF EXISTS "Organizations can submit pending opportunities" ON public.opportunities;
CREATE POLICY "Organizations can submit pending opportunities"
  ON public.opportunities FOR INSERT
  WITH CHECK (
    submitted_by = auth.uid()
    AND verification_status = 'Pending Review'
    AND publication_status = 'Draft'
    AND EXISTS (SELECT 1 FROM public.profiles WHERE id = auth.uid() AND role IN ('Organization', 'Admin'))
  );

-- Organizations can update their own Pending Review or Needs Correction submissions (resetting to Pending Review + Draft)
DROP POLICY IF EXISTS "Organizations can edit own pending or correction submissions" ON public.opportunities;
CREATE POLICY "Organizations can edit own pending or correction submissions"
  ON public.opportunities FOR UPDATE
  USING (
    (submitted_by = auth.uid() AND verification_status IN ('Pending Review', 'Needs Correction'))
    OR public.is_admin()
  )
  WITH CHECK (
    public.is_admin()
    OR (
      submitted_by = auth.uid()
      AND verification_status = 'Pending Review'
      AND publication_status = 'Draft'
    )
  );

-- SAVED OPPORTUNITIES: Students manage only their own saved items
DROP POLICY IF EXISTS "Students view own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Students view own saved opportunities"
  ON public.saved_opportunities FOR SELECT
  USING (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students save opportunities" ON public.saved_opportunities;
CREATE POLICY "Students save opportunities"
  ON public.saved_opportunities FOR INSERT
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students remove own saved opportunities" ON public.saved_opportunities;
CREATE POLICY "Students remove own saved opportunities"
  ON public.saved_opportunities FOR DELETE
  USING (auth.uid() = student_id);

-- REVIEWS: Admins write reviews; Admins and submitting organization can view reviews for their opportunities
DROP POLICY IF EXISTS "Admins and submitters can view reviews" ON public.reviews;
CREATE POLICY "Admins and submitters can view reviews"
  ON public.reviews FOR SELECT
  USING (
    public.is_admin()
    OR EXISTS (
      SELECT 1 FROM public.opportunities o
      WHERE o.id = reviews.opportunity_id AND o.submitted_by = auth.uid()
    )
  );

DROP POLICY IF EXISTS "Only admins can create reviews" ON public.reviews;
CREATE POLICY "Only admins can create reviews"
  ON public.reviews FOR INSERT
  WITH CHECK (public.is_admin());

-- ROADMAPS & ROADMAP STEPS: Students manage only their own roadmap
DROP POLICY IF EXISTS "Students manage own roadmap" ON public.roadmaps;
CREATE POLICY "Students manage own roadmap"
  ON public.roadmaps FOR ALL
  USING (auth.uid() = student_id)
  WITH CHECK (auth.uid() = student_id);

DROP POLICY IF EXISTS "Students manage own roadmap steps" ON public.roadmap_steps;
CREATE POLICY "Students manage own roadmap steps"
  ON public.roadmap_steps FOR ALL
  USING (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_steps.roadmap_id AND r.student_id = auth.uid())
  )
  WITH CHECK (
    EXISTS (SELECT 1 FROM public.roadmaps r WHERE r.id = roadmap_steps.roadmap_id AND r.student_id = auth.uid())
  );

-- CONTACT MESSAGES: Anyone can submit; only Admins can read
DROP POLICY IF EXISTS "Anyone can submit contact messages" ON public.contact_messages;
CREATE POLICY "Anyone can submit contact messages"
  ON public.contact_messages FOR INSERT
  WITH CHECK (TRUE);

DROP POLICY IF EXISTS "Only admins can read contact messages" ON public.contact_messages;
CREATE POLICY "Only admins can read contact messages"
  ON public.contact_messages FOR SELECT
  USING (public.is_admin());

-- ----------------------------------------------------------------------------
-- TABLE & FUNCTION PRIVILEGES (Required alongside RLS policies in Supabase)
-- ----------------------------------------------------------------------------
GRANT USAGE ON SCHEMA public TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.is_admin() TO anon, authenticated, service_role;

-- Profiles: authenticated users only (RLS restricts rows to own profile or Admin)
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;

-- Organizations: authenticated users only (RLS restricts rows to owner or Admin)
GRANT SELECT, INSERT, UPDATE ON TABLE public.organizations TO authenticated;

-- Opportunities: public read of Approved+Published via anon; authenticated read/submit/review via RLS
GRANT SELECT ON TABLE public.opportunities TO anon;
GRANT SELECT, INSERT, UPDATE ON TABLE public.opportunities TO authenticated;

-- Saved Opportunities: authenticated students manage own bookmarks via RLS
GRANT SELECT, INSERT, DELETE ON TABLE public.saved_opportunities TO authenticated;

-- Reviews: authenticated admins create & admins/submitters view via RLS
GRANT SELECT, INSERT ON TABLE public.reviews TO authenticated;

-- Roadmaps & Steps: authenticated students manage own roadmap via RLS
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.roadmaps TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON TABLE public.roadmap_steps TO authenticated;

-- Contact Messages: public/authenticated submit; only Admins read via RLS
GRANT INSERT ON TABLE public.contact_messages TO anon;
GRANT SELECT, INSERT ON TABLE public.contact_messages TO authenticated;

-- Service role full administrative access
GRANT ALL ON ALL TABLES IN SCHEMA public TO service_role;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO anon, authenticated, service_role;

-- ----------------------------------------------------------------------------
-- SUPABASE STORAGE BUCKETS & POLICIES (Logos + Private KYC PDFs)
-- ----------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('organization-logos', 'organization-logos', TRUE, 2097152, ARRAY['image/png', 'image/jpeg']),
  ('organization-kyc', 'organization-kyc', FALSE, 5242880, ARRAY['application/pdf'])
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- Public read for organization logos (displayed on approved scholarship listings)
DROP POLICY IF EXISTS "Public can view organization logos" ON storage.objects;
CREATE POLICY "Public can view organization logos"
  ON storage.objects FOR SELECT
  USING (bucket_id = 'organization-logos');

-- Organizations manage only their own logo folder (<auth.uid()>/...)
DROP POLICY IF EXISTS "Organizations upload own logo" ON storage.objects;
CREATE POLICY "Organizations upload own logo"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'organization-logos'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Organizations update own logo" ON storage.objects;
CREATE POLICY "Organizations update own logo"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'organization-logos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Organizations delete own logo" ON storage.objects;
CREATE POLICY "Organizations delete own logo"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'organization-logos'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Private KYC PDFs: ONLY the owning organization and Admins can view; only owner can upload/replace
DROP POLICY IF EXISTS "Owners and admins read KYC documents" ON storage.objects;
CREATE POLICY "Owners and admins read KYC documents"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'organization-kyc'
    AND (
      (storage.foldername(name))[1] = auth.uid()::text
      OR public.is_admin()
    )
  );

DROP POLICY IF EXISTS "Organizations upload own KYC documents" ON storage.objects;
CREATE POLICY "Organizations upload own KYC documents"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'organization-kyc'
    AND auth.role() = 'authenticated'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Organizations update own KYC documents" ON storage.objects;
CREATE POLICY "Organizations update own KYC documents"
  ON storage.objects FOR UPDATE
  USING (
    bucket_id = 'organization-kyc'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Organizations delete own KYC documents" ON storage.objects;
CREATE POLICY "Organizations delete own KYC documents"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'organization-kyc'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- Refresh PostgREST API schema cache immediately
NOTIFY pgrst, 'reload schema';
