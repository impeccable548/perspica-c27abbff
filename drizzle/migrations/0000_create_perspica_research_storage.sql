CREATE TABLE public.research_projects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL,
  canonical_url text NOT NULL,
  name text NOT NULL,
  summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT research_projects_user_url_key UNIQUE (user_id, canonical_url),
  CONSTRAINT research_projects_id_user_key UNIQUE (id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_projects TO authenticated;
GRANT ALL ON public.research_projects TO service_role;
ALTER TABLE public.research_projects ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage their own research projects" ON public.research_projects FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.project_sources (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  kind text NOT NULL CHECK (kind IN ('website', 'github', 'other')),
  url text,
  title text NOT NULL,
  status text NOT NULL CHECK (status IN ('available', 'unavailable', 'unchecked')),
  detail text,
  metadata jsonb NOT NULL DEFAULT '{}'::jsonb,
  checked_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_sources_project_owner_fk FOREIGN KEY (project_id, user_id) REFERENCES public.research_projects(id, user_id) ON DELETE CASCADE,
  CONSTRAINT project_sources_project_kind_key UNIQUE (project_id, kind),
  CONSTRAINT project_sources_id_project_owner_key UNIQUE (id, project_id, user_id)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_sources TO authenticated;
GRANT ALL ON public.project_sources TO service_role;
ALTER TABLE public.project_sources ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage sources on their own projects" ON public.project_sources FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.project_evidence (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  source_id uuid NOT NULL,
  user_id uuid NOT NULL,
  external_key text NOT NULL,
  evidence_kind text NOT NULL,
  title text NOT NULL,
  excerpt text NOT NULL,
  source_url text NOT NULL,
  observed_at timestamptz NOT NULL DEFAULT now(),
  published_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT project_evidence_source_owner_fk FOREIGN KEY (source_id, project_id, user_id) REFERENCES public.project_sources(id, project_id, user_id) ON DELETE CASCADE,
  CONSTRAINT project_evidence_source_key UNIQUE (source_id, external_key)
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.project_evidence TO authenticated;
GRANT ALL ON public.project_evidence TO service_role;
ALTER TABLE public.project_evidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage evidence on their own projects" ON public.project_evidence FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TABLE public.research_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id uuid NOT NULL,
  user_id uuid NOT NULL,
  summary text NOT NULL,
  claims jsonb NOT NULL DEFAULT '[]'::jsonb,
  unknowns jsonb NOT NULL DEFAULT '[]'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT research_reports_project_owner_fk FOREIGN KEY (project_id, user_id) REFERENCES public.research_projects(id, user_id) ON DELETE CASCADE
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.research_reports TO authenticated;
GRANT ALL ON public.research_reports TO service_role;
ALTER TABLE public.research_reports ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage reports on their own projects" ON public.research_reports FOR ALL TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE INDEX research_projects_user_updated_idx ON public.research_projects (user_id, updated_at DESC);
CREATE INDEX project_sources_user_project_idx ON public.project_sources (user_id, project_id);
CREATE INDEX project_evidence_user_project_published_idx ON public.project_evidence (user_id, project_id, published_at DESC NULLS LAST);
CREATE INDEX research_reports_user_project_created_idx ON public.research_reports (user_id, project_id, created_at DESC);