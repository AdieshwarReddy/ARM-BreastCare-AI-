-- ==============================================================================
-- BREAST CANCER AI PLATFORM - SUPABASE POSTGRESQL SCHEMA
-- Academic Final-Year Project & Portfolio Demonstration
-- Includes Profiles, Real ML Predictions, Risk Assessments, Medical Files, RLS & Triggers
-- ==============================================================================

-- 1. Create Profiles Table (Linked to Supabase Auth)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT,
  full_name TEXT,
  phone TEXT,
  date_of_birth DATE,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Profiles RLS Policies
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- 2. Create Machine Learning Predictions Table
CREATE TABLE IF NOT EXISTS public.predictions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  input_features JSONB NOT NULL,
  prediction TEXT NOT NULL,                  -- 'Benign' or 'Malignant'
  probability NUMERIC(6, 4) NOT NULL,        -- e.g. 0.9421
  confidence_percent NUMERIC(5, 2) NOT NULL, -- e.g. 94.21
  risk_level TEXT NOT NULL,                  -- 'LOW', 'MODERATE', 'HIGH'
  model_name TEXT NOT NULL,                  -- e.g. 'Logistic Regression' or 'Random Forest'
  model_version TEXT NOT NULL DEFAULT '1.0.0',
  top_features JSONB,                        -- Top contributing features
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for predictions
ALTER TABLE public.predictions ENABLE ROW LEVEL SECURITY;

-- Predictions RLS Policies
CREATE POLICY "Users can view own predictions"
  ON public.predictions FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own predictions"
  ON public.predictions FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own predictions"
  ON public.predictions FOR DELETE
  USING (auth.uid() = user_id);

-- 3. Create Clinical Questionnaire Risk Assessments Table
CREATE TABLE IF NOT EXISTS public.risk_assessments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  answers JSONB NOT NULL,
  risk_score INTEGER NOT NULL,
  risk_level TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for risk assessments
ALTER TABLE public.risk_assessments ENABLE ROW LEVEL SECURITY;

-- Risk Assessments RLS Policies
CREATE POLICY "Users can view own assessments"
  ON public.risk_assessments FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own assessments"
  ON public.risk_assessments FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own assessments"
  ON public.risk_assessments FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Create Medical Files Table (For Scans & Uploads)
CREATE TABLE IF NOT EXISTS public.medical_files (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT NOT NULL,
  file_size INTEGER,
  analysis_result JSONB,
  uploaded_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS for medical files
ALTER TABLE public.medical_files ENABLE ROW LEVEL SECURITY;

-- Medical Files RLS Policies
CREATE POLICY "Users can view own files"
  ON public.medical_files FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can upload own files"
  ON public.medical_files FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own files"
  ON public.medical_files FOR DELETE
  USING (auth.uid() = user_id);

-- 5. Performance Indexes
CREATE INDEX IF NOT EXISTS idx_predictions_user_created ON public.predictions (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_assessments_user_created ON public.risk_assessments (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_medical_files_user_uploaded ON public.medical_files (user_id, uploaded_at DESC);

-- 6. Trigger for New User Signup in Auth
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', '')
  )
  ON CONFLICT (id) DO UPDATE
  SET email = EXCLUDED.email,
      full_name = COALESCE(EXCLUDED.full_name, profiles.full_name),
      updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 7. Storage Bucket Creation (If not existing)
INSERT INTO storage.buckets (id, name, public)
VALUES ('medical-files', 'medical-files', false)
ON CONFLICT (id) DO NOTHING;

-- Storage RLS Policies
CREATE POLICY "Users can upload own medical files"
  ON storage.objects FOR INSERT
  WITH CHECK (
    bucket_id = 'medical-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can view own medical files"
  ON storage.objects FOR SELECT
  USING (
    bucket_id = 'medical-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );

CREATE POLICY "Users can delete own medical files"
  ON storage.objects FOR DELETE
  USING (
    bucket_id = 'medical-files' AND
    auth.uid()::text = (storage.foldername(name))[1]
  );
