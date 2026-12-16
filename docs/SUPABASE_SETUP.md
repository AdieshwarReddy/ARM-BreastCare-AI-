# SUPABASE_SETUP.md — Optional Cloud Auth & RLS Setup

ARM BreastCare AI works out of the box in **anonymous demo mode** using local SQLite (`backend/predictions.db`) without Supabase credentials. Configure Supabase only if you want optional persistent user accounts across sessions.

## 1. Schema & Privacy Design (`supabase/schema.sql`)
- **`public.profiles`**: Stores minimal non-clinical profile (`id`, `email`, `full_name`) linked to `auth.users(id)`. No phone numbers, dates of birth, or medical documents are collected.
- **`public.predictions`**: Stores non-identifiable WDBC research experiments (`user_id`, `input_features`, `prediction`, `probability`, `model_name`, `model_version`, `top_features`, `notes`).
- **Row Level Security (RLS):** Enabled on both tables with strict `auth.uid() = user_id` (and `auth.uid() = id` on `profiles`) for `SELECT`, `INSERT`, `UPDATE`, and `DELETE`.

## 2. Applying the Migration
1. Create a free Supabase project at [supabase.com](https://supabase.com/).
2. Open **SQL Editor** -> paste `supabase/schema.sql` -> click **Run**.

## 3. Environment Variables
Set only the **anon public key** in `frontend/.env` (never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser):
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-public-anon-key
```

## 4. Verifying RLS With Two Accounts
1. Register Account A and Account B in `/auth` (confirm email if enabled).
2. Run a WDBC research classification while signed in as Account A.
3. Sign in as Account B and verify `/history` displays zero records from Account A (`auth.uid() = user_id` blocks cross-user reads/deletes).
