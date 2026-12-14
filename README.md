# Sky Voice Languages — Admin Dashboard

Separate React + Supabase administrative dashboard for managing **AIRAS Eligibility Test** customer leads.

This application is intentionally isolated from the public sales page (`../SkyVoice Languages - Sales Page - Sales Page (1).html`).

## Setup & Security

### 1. Apply the Supabase Schema & RLS Policies
1. Open your Supabase project's **SQL Editor**.
2. Execute `../supabase/migrations/001_initial_schema.sql`.
3. In **Authentication -> Providers -> Email**, disable public signups (**Enable signups = OFF**) so no public admin registration is possible.

### 2. Create & Authorize an Admin User
1. In **Authentication -> Users**, click **Add user** and create an email/password account.
2. Authorize that user in SQL Editor:
   ```sql
   INSERT INTO public.admin_users (user_id, email, full_name)
   SELECT id, email, 'Sky Voice Admin'
   FROM auth.users
   WHERE email = 'admin@skyvoicelanguages.com'
   ON CONFLICT (user_id) DO NOTHING;
   ```
   Any user not listed in `public.admin_users` is blocked by PostgreSQL Row Level Security (`public.is_admin()`) and signed out automatically.

### 3. Configure Environment Variables
Copy `.env.example` to `.env` inside `admin-dashboard/`:
```bash
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```
> **Security Note:** Only use the public `anon` key here. Never place `service_role` keys in client-side code or `.env` files shipped to Vite.

### 4. Run Locally / Build
```bash
npm install
npm run dev
npm run build
```
