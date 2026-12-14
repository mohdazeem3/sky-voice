-- Sky Voice Languages Admin Dashboard & Leads Schema
-- Run this in your Supabase SQL Editor (Project -> SQL Editor -> New query).

-- 1. Authorized Admin Users Allowlist
-- Only users explicitly inserted into this table (via Supabase SQL Editor / Dashboard)
-- are permitted to read customer lead records. Public registration is never allowed.
CREATE TABLE IF NOT EXISTS public.admin_users (
  user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email text NOT NULL UNIQUE,
  full_name text,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_users ENABLE ROW LEVEL SECURITY;

GRANT SELECT ON public.admin_users TO authenticated;

-- Authenticated users may only read their own admin record (never list other admins)
DROP POLICY IF EXISTS "Admins can read own record" ON public.admin_users;
CREATE POLICY "Admins can read own record"
  ON public.admin_users
  FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 2. Server-side Admin Verification Function
CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.admin_users
    WHERE user_id = auth.uid()
  );
$$;

REVOKE ALL ON FUNCTION public.is_admin() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.is_admin() FROM anon;
GRANT EXECUTE ON FUNCTION public.is_admin() TO authenticated;

-- 3. Customer Leads Table (mirrors the exact 5 fields on the Sky Voice Languages sales page)
CREATE TABLE IF NOT EXISTS public.leads (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 1 AND 200),
  mobile text NOT NULL CHECK (mobile ~ '^[6-9][0-9]{9}$'),
  city text NOT NULL CHECK (char_length(btrim(city)) BETWEEN 1 AND 120),
  profile text NOT NULL CHECK (
    profile IN (
      'Student',
      'Working Professional',
      'Teacher / Educator',
      'Freelancer',
      'Entrepreneur / Business Owner',
      'Job Seeker',
      'Other'
    )
  ),
  challenge text NOT NULL CHECK (char_length(btrim(challenge)) BETWEEN 1 AND 2000),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_leads_created_at_desc ON public.leads (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leads_city ON public.leads (city);
CREATE INDEX IF NOT EXISTS idx_leads_profile ON public.leads (profile);
CREATE INDEX IF NOT EXISTS idx_leads_mobile ON public.leads (mobile);

ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;

GRANT INSERT ON public.leads TO anon, authenticated;
GRANT SELECT ON public.leads TO authenticated;

-- Public sales page can insert validated lead submissions (anon or authenticated),
-- but cannot read, update, or delete any records.
DROP POLICY IF EXISTS "Public can submit leads" ON public.leads;
CREATE POLICY "Public can submit leads"
  ON public.leads
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Only explicitly authorized admins can read customer leads.
DROP POLICY IF EXISTS "Authorized admins can view leads" ON public.leads;
CREATE POLICY "Authorized admins can view leads"
  ON public.leads
  FOR SELECT
  TO authenticated
  USING (public.is_admin());

-- Helper RPC to fetch distinct cities cleanly for filter dropdowns (respects RLS via SECURITY INVOKER)
CREATE OR REPLACE FUNCTION public.get_distinct_lead_cities()
RETURNS TABLE(city text)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT DISTINCT btrim(l.city) AS city
  FROM public.leads l
  WHERE public.is_admin()
  ORDER BY city ASC;
$$;

REVOKE ALL ON FUNCTION public.get_distinct_lead_cities() FROM PUBLIC;
REVOKE ALL ON FUNCTION public.get_distinct_lead_cities() FROM anon;
GRANT EXECUTE ON FUNCTION public.get_distinct_lead_cities() TO authenticated;

-- ============================================================================
-- HOW TO AUTHORIZE YOUR FIRST ADMIN ACCOUNT:
-- 1. In Supabase Dashboard -> Authentication -> Users -> "Add user" (create user with email + password).
--    Disable "Enable signups" under Authentication -> Providers -> Email if you want signup disabled globally.
-- 2. Run the query below replacing the email with your admin user's email:
--
-- INSERT INTO public.admin_users (user_id, email, full_name)
-- SELECT id, email, 'Sky Voice Admin'
-- FROM auth.users
-- WHERE email = 'admin@skyvoicelanguages.com'
-- ON CONFLICT (user_id) DO NOTHING;
-- ============================================================================
