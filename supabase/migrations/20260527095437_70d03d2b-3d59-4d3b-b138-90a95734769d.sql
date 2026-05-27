
-- Extend user_role enum
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'alumni';
ALTER TYPE public.user_role ADD VALUE IF NOT EXISTS 'leader';
