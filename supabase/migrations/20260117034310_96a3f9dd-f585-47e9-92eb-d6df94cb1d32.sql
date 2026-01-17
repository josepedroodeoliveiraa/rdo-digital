-- Create projects table (RDOs)
CREATE TABLE public.projects (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  client TEXT NOT NULL,
  location_address TEXT,
  location_city TEXT,
  location_state TEXT,
  location_latitude NUMERIC,
  location_longitude NUMERIC,
  order_id TEXT,
  contract_object TEXT,
  start_date DATE NOT NULL,
  end_date DATE NOT NULL,
  work_type TEXT NOT NULL CHECK (work_type IN ('own_team', 'outsourced')),
  supervisor_id UUID,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'execution', 'finishing', 'completed')),
  equipment_installed TEXT[] DEFAULT '{}',
  equipment_removed TEXT[] DEFAULT '{}',
  validation_status TEXT CHECK (validation_status IN ('approved', 'rejected', 'pending_review')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create daily_records table with unique constraint on (project_id, record_date)
CREATE TABLE public.daily_records (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  project_id UUID NOT NULL REFERENCES public.projects(id) ON DELETE CASCADE,
  record_date DATE NOT NULL, -- YYYY-MM-DD format, never null
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'draft', 'finalized')),
  check_in_time TEXT,
  check_in_location_address TEXT,
  check_in_location_city TEXT,
  check_in_location_state TEXT,
  check_in_photo TEXT,
  check_out_time TEXT,
  check_out_location_address TEXT,
  check_out_location_city TEXT,
  check_out_location_state TEXT,
  team_present JSONB DEFAULT '[]',
  services_description TEXT,
  materials_used TEXT[] DEFAULT '{}',
  epi_checklist JSONB DEFAULT '[]',
  epi_photos JSONB DEFAULT '[]',
  service_photos JSONB DEFAULT '[]',
  observations TEXT,
  signature TEXT,
  signed_at TIMESTAMP WITH TIME ZONE,
  is_finalized BOOLEAN NOT NULL DEFAULT false,
  created_by UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  
  -- UNIQUE constraint: Only one daily record per project per date
  CONSTRAINT unique_project_date UNIQUE (project_id, record_date)
);

-- Create index for faster lookups
CREATE INDEX idx_daily_records_project_id ON public.daily_records(project_id);
CREATE INDEX idx_daily_records_record_date ON public.daily_records(record_date);
CREATE INDEX idx_daily_records_project_date ON public.daily_records(project_id, record_date);

-- Enable RLS on both tables
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.daily_records ENABLE ROW LEVEL SECURITY;

-- Projects policies - allow public read for now (no auth yet)
CREATE POLICY "Allow public read projects"
  ON public.projects FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert projects"
  ON public.projects FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update projects"
  ON public.projects FOR UPDATE
  USING (true);

-- Daily records policies - allow public read/write for now (no auth yet)
CREATE POLICY "Allow public read daily_records"
  ON public.daily_records FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert daily_records"
  ON public.daily_records FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update daily_records"
  ON public.daily_records FOR UPDATE
  USING (true);

CREATE POLICY "Allow public delete daily_records"
  ON public.daily_records FOR DELETE
  USING (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_projects_updated_at
  BEFORE UPDATE ON public.projects
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_daily_records_updated_at
  BEFORE UPDATE ON public.daily_records
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();