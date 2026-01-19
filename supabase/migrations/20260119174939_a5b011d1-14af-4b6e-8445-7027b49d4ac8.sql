-- Create app_role enum for role-based access control
CREATE TYPE public.app_role AS ENUM ('leader', 'supervisor', 'manager', 'third_party');

-- Create profiles table linked to auth.users
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  avatar TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles to prevent privilege escalation)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Create function to get user's primary role
CREATE OR REPLACE FUNCTION public.get_user_role(_user_id UUID)
RETURNS app_role
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT role
  FROM public.user_roles
  WHERE user_id = _user_id
  ORDER BY 
    CASE role 
      WHEN 'manager' THEN 1 
      WHEN 'supervisor' THEN 2 
      WHEN 'leader' THEN 3 
      WHEN 'third_party' THEN 4 
    END
  LIMIT 1
$$;

-- Profiles RLS policies
CREATE POLICY "Users can read all profiles"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- User roles RLS policies (read-only for users, admins manage via backend)
CREATE POLICY "Users can read own roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Managers can read all roles"
  ON public.user_roles FOR SELECT
  TO authenticated
  USING (public.has_role(auth.uid(), 'manager'));

-- Drop existing permissive policies on projects
DROP POLICY IF EXISTS "Allow public read projects" ON public.projects;
DROP POLICY IF EXISTS "Allow public insert projects" ON public.projects;
DROP POLICY IF EXISTS "Allow public update projects" ON public.projects;

-- Create proper RLS policies for projects
CREATE POLICY "Authenticated users can read projects"
  ON public.projects FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Supervisors and managers can create projects"
  ON public.projects FOR INSERT
  TO authenticated
  WITH CHECK (
    public.has_role(auth.uid(), 'supervisor') OR 
    public.has_role(auth.uid(), 'manager')
  );

CREATE POLICY "Assigned supervisors and managers can update projects"
  ON public.projects FOR UPDATE
  TO authenticated
  USING (
    supervisor_id = auth.uid() OR 
    public.has_role(auth.uid(), 'manager')
  );

CREATE POLICY "Only managers can delete projects"
  ON public.projects FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'manager'));

-- Drop existing permissive policies on daily_records
DROP POLICY IF EXISTS "Allow public read daily_records" ON public.daily_records;
DROP POLICY IF EXISTS "Allow public insert daily_records" ON public.daily_records;
DROP POLICY IF EXISTS "Allow public update daily_records" ON public.daily_records;
DROP POLICY IF EXISTS "Allow public delete daily_records" ON public.daily_records;

-- Create proper RLS policies for daily_records
CREATE POLICY "Authenticated users can read daily_records"
  ON public.daily_records FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create daily_records"
  ON public.daily_records FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() IS NOT NULL AND
    created_by = auth.uid()
  );

CREATE POLICY "Creators can update own non-finalized records"
  ON public.daily_records FOR UPDATE
  TO authenticated
  USING (
    created_by = auth.uid() AND is_finalized = false
  );

CREATE POLICY "Managers can update any records"
  ON public.daily_records FOR UPDATE
  TO authenticated
  USING (public.has_role(auth.uid(), 'manager'));

CREATE POLICY "Only managers can delete daily_records"
  ON public.daily_records FOR DELETE
  TO authenticated
  USING (public.has_role(auth.uid(), 'manager'));

-- Create trigger to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, name, email)
  VALUES (
    NEW.id, 
    COALESCE(NEW.raw_user_meta_data->>'name', NEW.email),
    NEW.email
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Add trigger to update updated_at on profiles
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();