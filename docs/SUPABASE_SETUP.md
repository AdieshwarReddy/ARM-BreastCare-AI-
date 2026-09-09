# Supabase Setup & Database Configuration

## Overview
This application integrates with **Supabase (PostgreSQL)** for user authentication and persisting patient prediction audit logs. The system is designed with **graceful fallback**: if Supabase environment variables are omitted or not configured, predictions still execute instantly in real-time using FastAPI and local browser state.

---

## 1. Create a Supabase Project
1. Go to [https://supabase.com/](https://supabase.com/) and sign in.
2. Click **New Project** and name it `breast-cancer-ai`.
3. Set your database password and choose a region closest to your users.

---

## 2. Execute SQL Migrations
Navigate to the **SQL Editor** in the Supabase Dashboard, open a **New Query**, and paste the contents of `supabase/schema.sql`:

```sql
-- Create table for storing clinical prediction logs
CREATE TABLE IF NOT EXISTS public.predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    features JSONB NOT NULL,
    prediction VARCHAR(20) NOT NULL,
    confidence NUMERIC(5, 4) NOT NULL,
    risk_level VARCHAR(20) NOT NULL,
    model_name VARCHAR(50) NOT NULL DEFAULT 'ExtraTreesClassifier',
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Enable Row Level Security (RLS)
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;

-- Allow users to read their own prediction history
CREATE POLICY "Users can view own predictions"
    ON public.predictions
    FOR SELECT
    USING (auth.uid() = user_id);

-- Allow authenticated users to insert predictions
CREATE POLICY "Users can insert own predictions"
    ON public.predictions
    FOR INSERT
    WITH CHECK (auth.uid() = user_id);

-- Allow users to delete their own prediction logs
CREATE POLICY "Users can delete own predictions"
    ON public.predictions
    FOR DELETE
    USING (auth.uid() = user_id);

-- Index on user_id and created_at for fast retrieval
CREATE INDEX IF NOT EXISTS idx_predictions_user_id_created_at
    ON public.predictions (user_id, created_at DESC);
```

Click **Run** to execute the query.

---

## 3. Retrieve API Credentials
1. In your Supabase project dashboard, navigate to **Project Settings** -> **API**.
2. Copy the following values:
   - **Project URL** (`https://<project-ref>.supabase.co`)
   - **anon / public key** (`eyJhbGciOi...`)

---

## 4. Configure Environment Variables
Update `frontend/.env`:
```env
VITE_API_URL=http://127.0.0.1:8000
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
```

And in `backend/.env` (optional, for backend service-level synchronization):
```env
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your-supabase-service-key
```
