-- Create enum for user roles
CREATE TYPE public.user_role AS ENUM ('student', 'ostadh');

-- Create enum for membership status
CREATE TYPE public.membership_status AS ENUM ('pending', 'approved');

-- Create profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL UNIQUE,
  display_name TEXT NOT NULL,
  university TEXT,
  bio TEXT,
  role user_role NOT NULL DEFAULT 'student',
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create user_roles table (separate from profiles for security)
CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role user_role NOT NULL,
  granted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  granted_by UUID REFERENCES auth.users(id),
  UNIQUE(user_id, role)
);

-- Create circles table
CREATE TABLE public.circles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  description TEXT,
  owner_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  is_private BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create circle_memberships table
CREATE TABLE public.circle_memberships (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  status membership_status NOT NULL DEFAULT 'pending',
  invited_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(circle_id, user_id)
);

-- Create announcements table
CREATE TABLE public.announcements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create discussions table
CREATE TABLE public.discussions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  circle_id UUID REFERENCES public.circles(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  title TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create discussion_messages table
CREATE TABLE public.discussion_messages (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  discussion_id UUID REFERENCES public.discussions(id) ON DELETE CASCADE NOT NULL,
  author_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.circle_memberships ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.discussion_messages ENABLE ROW LEVEL SECURITY;

-- Helper function: Check if user is an approved circle member
CREATE OR REPLACE FUNCTION public.is_circle_member(_circle_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.circle_memberships
    WHERE circle_id = _circle_id
      AND user_id = auth.uid()
      AND status = 'approved'
  ) OR EXISTS (
    SELECT 1 FROM public.circles
    WHERE id = _circle_id
      AND owner_id = auth.uid()
  )
$$;

-- Helper function: Check if user is circle owner
CREATE OR REPLACE FUNCTION public.is_circle_owner(_circle_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.circles
    WHERE id = _circle_id
      AND owner_id = auth.uid()
  )
$$;

-- Helper function: Check if user has a specific role
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role user_role)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id
      AND role = _role
  )
$$;

-- Profiles RLS policies
CREATE POLICY "Anyone can view profiles"
ON public.profiles FOR SELECT
TO authenticated
USING (true);

CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- User roles RLS policies
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (user_id = auth.uid());

-- Circles RLS policies
CREATE POLICY "Members can view circles"
ON public.circles FOR SELECT
TO authenticated
USING (
  owner_id = auth.uid() OR
  public.is_circle_member(id) OR
  NOT is_private
);

CREATE POLICY "Authenticated users can create circles"
ON public.circles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = owner_id);

CREATE POLICY "Owners can update circles"
ON public.circles FOR UPDATE
TO authenticated
USING (auth.uid() = owner_id);

CREATE POLICY "Owners can delete circles"
ON public.circles FOR DELETE
TO authenticated
USING (auth.uid() = owner_id);

-- Circle memberships RLS policies
CREATE POLICY "Users can view memberships in their circles"
ON public.circle_memberships FOR SELECT
TO authenticated
USING (
  user_id = auth.uid() OR
  public.is_circle_owner(circle_id) OR
  public.is_circle_member(circle_id)
);

CREATE POLICY "Owners can invite members"
ON public.circle_memberships FOR INSERT
TO authenticated
WITH CHECK (
  public.is_circle_owner(circle_id) OR
  (invited_by = auth.uid() AND public.is_circle_member(circle_id))
);

CREATE POLICY "Users can update their own membership or owners can manage"
ON public.circle_memberships FOR UPDATE
TO authenticated
USING (
  user_id = auth.uid() OR
  public.is_circle_owner(circle_id)
);

CREATE POLICY "Users can leave or owners can remove"
ON public.circle_memberships FOR DELETE
TO authenticated
USING (
  user_id = auth.uid() OR
  public.is_circle_owner(circle_id)
);

-- Announcements RLS policies
CREATE POLICY "Circle members can view announcements"
ON public.announcements FOR SELECT
TO authenticated
USING (public.is_circle_member(circle_id));

CREATE POLICY "Circle members can create announcements"
ON public.announcements FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id AND
  public.is_circle_member(circle_id)
);

CREATE POLICY "Authors can update announcements"
ON public.announcements FOR UPDATE
TO authenticated
USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete announcements"
ON public.announcements FOR DELETE
TO authenticated
USING (auth.uid() = author_id);

-- Discussions RLS policies
CREATE POLICY "Circle members can view discussions"
ON public.discussions FOR SELECT
TO authenticated
USING (public.is_circle_member(circle_id));

CREATE POLICY "Circle members can create discussions"
ON public.discussions FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id AND
  public.is_circle_member(circle_id)
);

CREATE POLICY "Authors can update discussions"
ON public.discussions FOR UPDATE
TO authenticated
USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete discussions"
ON public.discussions FOR DELETE
TO authenticated
USING (auth.uid() = author_id);

-- Discussion messages RLS policies
CREATE POLICY "Circle members can view messages"
ON public.discussion_messages FOR SELECT
TO authenticated
USING (
  EXISTS (
    SELECT 1 FROM public.discussions d
    WHERE d.id = discussion_id
      AND public.is_circle_member(d.circle_id)
  )
);

CREATE POLICY "Circle members can create messages"
ON public.discussion_messages FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = author_id AND
  EXISTS (
    SELECT 1 FROM public.discussions d
    WHERE d.id = discussion_id
      AND public.is_circle_member(d.circle_id)
  )
);

CREATE POLICY "Authors can update messages"
ON public.discussion_messages FOR UPDATE
TO authenticated
USING (auth.uid() = author_id);

CREATE POLICY "Authors can delete messages"
ON public.discussion_messages FOR DELETE
TO authenticated
USING (auth.uid() = author_id);

-- Create updated_at trigger function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Add triggers for updated_at
CREATE TRIGGER update_profiles_updated_at
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_circles_updated_at
  BEFORE UPDATE ON public.circles
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

CREATE TRIGGER update_announcements_updated_at
  BEFORE UPDATE ON public.announcements
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Function to auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, display_name)
  VALUES (NEW.id, COALESCE(NEW.raw_user_meta_data->>'display_name', split_part(NEW.email, '@', 1)));
  
  -- Assign default student role
  INSERT INTO public.user_roles (user_id, role)
  VALUES (NEW.id, 'student');
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Trigger to auto-create profile on signup
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();