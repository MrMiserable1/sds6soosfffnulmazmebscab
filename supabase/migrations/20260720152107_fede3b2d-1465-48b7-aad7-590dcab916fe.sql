
-- Roles
CREATE TYPE public.app_role AS ENUM ('admin');

CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid() = user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role);
$$;

-- Tracks
CREATE TABLE public.tracks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text NOT NULL UNIQUE,
  title text NOT NULL,
  artist text NOT NULL,
  category text NOT NULL DEFAULT 'general',
  description text,
  lyrics text,
  cover_url text,
  audio_url text,
  audio_url_128 text,
  year int,
  album text,
  published boolean NOT NULL DEFAULT true,
  plays_count int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX tracks_category_idx ON public.tracks(category);
CREATE INDEX tracks_created_at_idx ON public.tracks(created_at DESC);

GRANT SELECT ON public.tracks TO anon;
GRANT SELECT, INSERT, UPDATE, DELETE ON public.tracks TO authenticated;
GRANT ALL ON public.tracks TO service_role;
ALTER TABLE public.tracks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public can view published tracks" ON public.tracks FOR SELECT TO anon USING (published = true);
CREATE POLICY "Authenticated can view all tracks" ON public.tracks FOR SELECT TO authenticated USING (true);
CREATE POLICY "Admins can insert tracks" ON public.tracks FOR INSERT TO authenticated WITH CHECK (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update tracks" ON public.tracks FOR UPDATE TO authenticated USING (public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete tracks" ON public.tracks FOR DELETE TO authenticated USING (public.has_role(auth.uid(), 'admin'));

CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path = public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END; $$;
CREATE TRIGGER trg_tracks_updated_at BEFORE UPDATE ON public.tracks FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- Storage RLS for buckets (buckets themselves created via tool)
CREATE POLICY "Public read audio" ON storage.objects FOR SELECT TO anon, authenticated USING (bucket_id IN ('audio','covers'));
CREATE POLICY "Admins upload audio" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id IN ('audio','covers') AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins update audio" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id IN ('audio','covers') AND public.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins delete audio" ON storage.objects FOR DELETE TO authenticated USING (bucket_id IN ('audio','covers') AND public.has_role(auth.uid(), 'admin'));
