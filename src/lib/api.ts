import * as XLSX from 'xlsx';
import { isSupabaseConfigured, supabase, SUPABASE_ANON_KEY, SUPABASE_URL } from './supabase';

export interface UniversityItem {
  id: number;
  name: string;
  short_name: string;
  city: string;
  country: string;
  college_count: number;
  member_count: number;
  university_leader_id: string | null;
  university_leader_name: string | null;
}

export interface CollegeItem {
  id: number;
  university: number | null;
  university_name: string | null;
  university_short_name: string | null;
  name: string;
  code: string;
  description: string;
  created_by: string | null;
  created_at: string;
  student_count: number;
  active_uni_count: number;
  alumni_count: number;
  has_male_leader: boolean;
  has_female_leader: boolean;
}

export interface UserProfile {
  id: string;
  username: string;
  display_name: string;
  email?: string | null;
  user_type: 'student' | 'ustadh' | 'admin';
  student_status: 'active_uni' | 'alumni' | null;
  student_role: 'normal' | 'leader' | null;
  is_leader: boolean;
  is_admin: boolean;
  can_manage_institutions: boolean;
  is_university_leader: boolean;
  was_leader: boolean;
  is_former_leader: boolean;
  must_change_password?: boolean;
  role: 'student' | 'alumni' | 'leader' | 'ustadh' | 'teacher' | 'admin' | string;
  university_id: number | null;
  university_name: string | null;
  university_short_name: string | null;
  college: number | null;
  college_name: string | null;
  college_code: string | null;
  gender: 'male' | 'female' | null;
  marital_status: 'single' | 'married' | '';
  university: string | null;
  program: string | null;
  current_status: string;
  workplace: string | null;
  bio: string;
  region: string;
  current_location: string;
  organization: string;
  position: string;
  profession: string;
  graduation_year: number | null;
  contact_visible: boolean;
  phone_number: string | null;
  whatsapp: string | null;
  address?: string | null;
  contact_request_status?: 'pending' | 'approved' | 'rejected' | null;
}

export interface ContactRequestItem {
  id: number;
  requester: string;
  requester_name: string;
  requester_gender: 'male' | 'female' | null;
  requester_role: string;
  requester_college: string | null;
  requester_university: string | null;
  target: string;
  target_name: string;
  target_gender: 'male' | 'female' | null;
  target_college: string | null;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  reviewed_by: string | null;
  reviewed_by_name: string | null;
  reviewer_note: string;
  created_at: string;
  updated_at: string;
}

export interface PostItem {
  id: number;
  author_id: string;
  author?: {
    id: string;
    display_name: string;
    role: string;
    gender: 'male' | 'female' | null;
    marital_status: 'single' | 'married' | '';
    is_university_leader?: boolean;
    can_manage_institutions?: boolean;
    is_former_leader?: boolean;
  };
  category: string;
  title: string;
  body: string;
  location: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  comment_count: number;
}

export interface BatchUploadResult {
  created_count: number;
  error_count: number;
  created: { row: number; display_name: string; email: string; role: string }[];
  errors: { row: number; email: string; error: string }[];
}

function assertConfigured() {
  if (!isSupabaseConfigured) {
    throw new Error(
      'Supabase is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in .env.'
    );
  }
}

function throwIfError(err: { message?: string } | null, fallback = 'Request failed') {
  if (err) {
    throw new Error(err.message || fallback);
  }
}

export function stripHtmlTags(value: unknown): string {
  if (typeof value !== 'string') return '';
  return value.replace(/<[^>]*>/g, '').trim();
}

export function hasHtmlTags(value: string): boolean {
  return /<[^>]*>/.test(value);
}

function humanizeUsername(username?: string | null): string {
  if (!username) return '';
  return stripHtmlTags(username)
    .split(/[._-]+/)
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function sanitizeProfile<T extends UserProfile | null>(profile: T): T {
  if (!profile || typeof profile !== 'object') return profile;
  const cleanName = stripHtmlTags(profile.display_name);
  return {
    ...profile,
    display_name: cleanName || humanizeUsername(profile.username) || profile.username,
    bio: stripHtmlTags(profile.bio),
    program: profile.program ? stripHtmlTags(profile.program) : profile.program,
    university: profile.university ? stripHtmlTags(profile.university) : profile.university,
    workplace: profile.workplace ? stripHtmlTags(profile.workplace) : profile.workplace,
    current_location: stripHtmlTags(profile.current_location),
    organization: stripHtmlTags(profile.organization),
    position: stripHtmlTags(profile.position),
    profession: stripHtmlTags(profile.profession),
  };
}

function sanitizePost(post: PostItem): PostItem {
  return {
    ...post,
    title: stripHtmlTags(post.title),
    body: stripHtmlTags(post.body),
    location: stripHtmlTags(post.location),
    author: post.author
      ? {
          ...post.author,
          display_name: stripHtmlTags(post.author.display_name) || 'Member',
        }
      : post.author,
  };
}

async function getAuthHeaders(extra: Record<string, string> = {}): Promise<Record<string, string>> {
  assertConfigured();
  const {
    data: { session },
  } = await supabase.auth.getSession();
  const headers: Record<string, string> = {
    apikey: SUPABASE_ANON_KEY,
    ...extra,
  };
  if (session?.access_token) {
    headers.Authorization = `Bearer ${session.access_token}`;
  }
  return headers;
}

export async function invokeEdgeJson<T>(
  fnName: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; isFormData?: boolean } = {}
): Promise<T> {
  const isFormData = Boolean(options.isFormData);
  const headers = await getAuthHeaders(isFormData ? {} : { 'Content-Type': 'application/json' });
  const res = await fetch(`${SUPABASE_URL}/functions/v1/${fnName}`, {
    method: options.method || 'POST',
    headers,
    body:
      options.body === undefined
        ? undefined
        : isFormData
          ? (options.body as BodyInit)
          : JSON.stringify(options.body),
  });

  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const msg =
      (data && (data.detail || data.message || data.error)) ||
      `Request failed (${res.status})`;
    throw new Error(String(msg));
  }
  return data as T;
}

export function downloadBatchTemplate(leader?: UserProfile | null): void {
  const sampleUni = leader?.university_short_name || leader?.university_name || 'UDOM';
  const sampleCol = leader?.college_code || leader?.college_name || 'CIVE';
  const sampleGender = leader?.gender || 'male';

  const wb = XLSX.utils.book_new();
  const membersSheet = XLSX.utils.aoa_to_sheet([
    [
      'display_name',
      'email',
      'gender',
      'university',
      'college',
      'program',
      'user_type',
      'student_status',
      'student_role',
      'region',
    ],
    [
      'Ali Hassan',
      'ali.hassan@student.udom.ac.tz',
      sampleGender,
      sampleUni,
      sampleCol,
      'BSc Computer Science',
      'student',
      'active_uni',
      'normal',
      'Dodoma',
    ],
  ]);

  const instructionsSheet = XLSX.utils.aoa_to_sheet([
    ['Column', 'Required?', 'Allowed Values / Notes'],
    ['display_name', 'Yes', 'Full name (UPPERCASE last name padded with @ to 6 chars is the temp password, e.g. SALUM@)'],
    ['email', 'Yes', 'Unique email address'],
    ['gender', 'Yes', 'male or female (must match your leader scope)'],
    ['university', 'Optional', 'University name or short name (e.g. UDOM). Defaults to your university.'],
    ['college', 'Optional', 'College name or code (e.g. CIVE). Defaults to your college if scoped.'],
    ['program', 'Optional', 'e.g. BSc Software Engineering'],
    ['user_type', 'Optional', 'student (default) or ustadh'],
    ['student_status', 'Optional', 'active_uni (default) or alumni'],
    ['student_role', 'Optional', 'normal (default) or leader'],
    ['region', 'Optional', 'Tanzania region (e.g. Dodoma, Dar es Salaam)'],
    [
      'Note',
      'System',
      "Default password is generated automatically as the CAPITAL CASE of the user's last name. Marital status is filled by the user in Settings.",
    ],
  ]);

  XLSX.utils.book_append_sheet(wb, membersSheet, 'Members');
  XLSX.utils.book_append_sheet(wb, instructionsSheet, 'Instructions');
  XLSX.writeFile(wb, 'campus_ummah_batch_template.xlsx');
}

export async function uploadBatchFile(file: File): Promise<BatchUploadResult> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  const wb = XLSX.read(bytes, { type: 'array' });
  const sheetName = wb.SheetNames[0];
  if (!sheetName) {
    throw new Error('The uploaded file contains no sheets.');
  }
  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(wb.Sheets[sheetName], {
    defval: '',
  });
  if (!rows.length) {
    throw new Error('The uploaded file contains no data rows.');
  }
  return invokeEdgeJson<BatchUploadResult>('leader-batch-upload', {
    method: 'POST',
    body: { rows },
  });
}

export async function changeOwnPassword(newPassword: string): Promise<void> {
  assertConfigured();
  const { error: authErr } = await supabase.auth.updateUser({ password: newPassword });
  throwIfError(authErr, 'Failed to update password.');
  await supabase.rpc('clear_must_change_password').then(() => undefined, () => undefined);
}

export async function requestPasswordReset(identifier: string): Promise<void> {
  assertConfigured();
  let email = identifier.trim();
  if (!email.includes('@')) {
    const { data: resolvedEmail, error: resolveErr } = await supabase.rpc('resolve_login_email', {
      p_identifier: email,
    });
    if (resolveErr || !resolvedEmail) {
      // Do not leak whether a username exists; resolve silently if missing
      return;
    }
    email = resolvedEmail;
  }
  const redirectTo = `${window.location.origin}/reset-password`;
  const { error } = await supabase.auth.resetPasswordForEmail(email, { redirectTo });
  throwIfError(error, 'Could not send password reset email.');
}

function parseQuery(path: string): { route: string; params: URLSearchParams } {
  const [rawRoute, rawQs] = path.split('?');
  const route = rawRoute.startsWith('/') ? rawRoute : `/${rawRoute}`;
  return { route, params: new URLSearchParams(rawQs || '') };
}

export const api = {
  async get<T>(path: string): Promise<T> {
    assertConfigured();
    const { route, params } = parseQuery(path);

    if (route === '/me/') {
      const { data, error } = await supabase.rpc('get_my_profile');
      throwIfError(error);
      return sanitizeProfile(data as UserProfile | null) as T;
    }

    if (route === '/universities/') {
      const { data, error } = await supabase.rpc('get_universities');
      throwIfError(error);
      return (data || []) as T;
    }

    if (route === '/colleges/') {
      const uniIdParam = params.get('university_id');
      const { data, error } = await supabase.rpc('get_colleges', {
        p_university_id: uniIdParam ? Number(uniIdParam) : null,
      });
      throwIfError(error);
      return (data || []) as T;
    }

    if (route === '/users/') {
      const filters: Record<string, string> = {};
      params.forEach((value, key) => {
        filters[key] = value;
      });
      const { data, error } = await supabase.rpc('get_directory_users', {
        p_filters: filters,
      });
      throwIfError(error);
      const list = Array.isArray(data) ? data.map((u) => sanitizeProfile(u as UserProfile)) : [];
      return list as T;
    }

    if (route.startsWith('/users/')) {
      const userId = route.replace(/^\/users\//, '').replace(/\/$/, '');
      const { data, error } = await supabase.rpc('get_public_profile', {
        p_user_id: userId,
      });
      throwIfError(error);
      if (data && typeof data === 'object') {
        const cleaned = sanitizeProfile(data as UserProfile) as UserProfile & { posts?: PostItem[] };
        if (Array.isArray(cleaned.posts)) {
          cleaned.posts = cleaned.posts.map(sanitizePost);
        }
        return cleaned as T;
      }
      return data as T;
    }

    if (route === '/posts/') {
      const category = params.get('category') || 'all';
      const { data, error } = await supabase.rpc('get_posts', {
        p_category: category,
      });
      throwIfError(error);
      const list = Array.isArray(data) ? data.map((p) => sanitizePost(p as PostItem)) : [];
      return list as T;
    }

    if (route === '/contact-requests/') {
      const box = params.get('box') || 'review';
      const { data, error } = await supabase.rpc('get_contact_requests', {
        p_box: box,
      });
      throwIfError(error);
      return (data || []) as T;
    }

    throw new Error(`Unsupported GET route: ${route}`);
  },

  async post<T>(path: string, body?: Record<string, unknown>): Promise<T> {
    assertConfigured();
    const { route } = parseQuery(path);
    const payload = body || {};

    if (route === '/universities/') {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('universities')
        .insert({
          name: String(payload.name || '').trim(),
          short_name: String(payload.short_name || '').trim(),
          city: String(payload.city || '').trim(),
          country: String(payload.country || '').trim(),
          created_by: user?.id ?? null,
        })
        .select('*')
        .single();
      throwIfError(error);
      return data as T;
    }

    if (route === '/colleges/') {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      const { data, error } = await supabase
        .from('colleges')
        .insert({
          university_id: payload.university ? Number(payload.university) : null,
          name: String(payload.name || '').trim(),
          code: String(payload.code || '').trim(),
          description: String(payload.description || '').trim(),
          created_by: user?.id ?? null,
        })
        .select('*')
        .single();
      throwIfError(error);
      return data as T;
    }

    if (route === '/posts/') {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) throw new Error('Please sign in to publish a post.');
      const { data, error } = await supabase
        .from('posts')
        .insert({
          author_id: user.id,
          category: String(payload.category || 'general_help'),
          title: String(payload.title || '').trim(),
          body: String(payload.body || '').trim(),
          location: String(payload.location || '').trim(),
        })
        .select('*')
        .single();
      throwIfError(error);
      return data as T;
    }

    if (route === '/contact-requests/') {
      const { data, error } = await supabase.rpc('create_contact_request', {
        p_target_id: String(payload.target_id),
        p_reason: String(payload.reason || ''),
      });
      throwIfError(error);
      return data as T;
    }

    const decisionMatch = route.match(/^\/contact-requests\/(\d+)\/decision\/$/);
    if (decisionMatch) {
      const { data, error } = await supabase.rpc('review_contact_request', {
        p_request_id: Number(decisionMatch[1]),
        p_status: String(payload.status || ''),
        p_note: String(payload.reviewer_note || ''),
      });
      throwIfError(error);
      return data as T;
    }

    if (route === '/leader/register-member/' || route === '/leader/register-student/') {
      return invokeEdgeJson<T>('leader-register-member', { method: 'POST', body: payload });
    }

    if (route === '/leader/handover/') {
      const { data, error } = await supabase.rpc('leader_handover', {
        p_successor_id: String(payload.successor_id),
      });
      throwIfError(error);
      return data as T;
    }

    throw new Error(`Unsupported POST route: ${route}`);
  },

  async patch<T>(path: string, body?: Record<string, unknown>): Promise<T> {
    assertConfigured();
    const { route } = parseQuery(path);
    const payload = body || {};

    if (route === '/me/') {
      const { data, error } = await supabase.rpc('update_my_profile', {
        p_payload: payload,
      });
      throwIfError(error);
      return data as T;
    }

    const memberMatch = route.match(/^\/leader\/members\/([^/]+)\/$/);
    if (memberMatch) {
      const { data, error } = await supabase.rpc('leader_update_member', {
        p_target_id: memberMatch[1],
        p_patch: payload,
      });
      throwIfError(error);
      return data as T;
    }

    throw new Error(`Unsupported PATCH route: ${route}`);
  },

  async delete<T>(path: string): Promise<T> {
    assertConfigured();
    const { route } = parseQuery(path);

    const colMatch = route.match(/^\/colleges\/(\d+)\/$/);
    if (colMatch) {
      const { error } = await supabase.from('colleges').delete().eq('id', Number(colMatch[1]));
      throwIfError(error);
      return undefined as T;
    }

    const postMatch = route.match(/^\/posts\/(\d+)\/$/);
    if (postMatch) {
      const { error } = await supabase.from('posts').delete().eq('id', Number(postMatch[1]));
      throwIfError(error);
      return undefined as T;
    }

    throw new Error(`Unsupported DELETE route: ${route}`);
  },
};
