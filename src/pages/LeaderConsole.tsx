import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateMarital } from '@/lib/i18n';
import {
  api,
  CollegeItem,
  ContactRequestItem,
  downloadBatchTemplate,
  hasHtmlTags,
  UniversityItem,
  uploadBatchFile,
  UserProfile,
} from '@/lib/api';
import { TANZANIA_REGIONS } from '@/lib/tanzaniaRegions';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { z } from 'zod';
import {
  Building2,
  Check,
  Crown,
  Download,
  FileSpreadsheet,
  GraduationCap,
  KeyRound,
  Landmark,
  Pencil,
  Phone,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

type ConsoleSection = 'onboard' | 'batch' | 'colleges' | 'manage' | 'contacts';
type ManageFilter = 'all' | 'active_uni' | 'leader' | 'alumni' | 'ustadh';

const phoneRegex = /^[+\d][\d\s\-()]{6,24}$/;
const noHtml = (v?: string) => !v || !hasHtmlTags(v);

function computeAutoTempPassword(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '';
  const last = parts[parts.length - 1].replace(/[^A-Za-z0-9\u0600-\u06FF]/g, '').toUpperCase();
  if (!last) return '';
  return last.length < 6 ? last.padEnd(6, '@') : last;
}

const registerMemberSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Full name must be at least 2 characters')
    .max(100, 'Full name is too long')
    .refine(noHtml, 'HTML tags are not allowed')
    .refine((v) => computeAutoTempPassword(v).length >= 2, 'Enter a valid name so a last-name password can be generated'),
  email: z.string().trim().email('Enter a valid email address').max(255),
  program: z
    .string()
    .trim()
    .max(120, 'Program must be 120 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
});

const universitySchema = z.object({
  uniName: z
    .string()
    .trim()
    .min(3, 'University name must be at least 3 characters')
    .max(120)
    .refine(noHtml, 'HTML tags are not allowed'),
  uniShort: z
    .string()
    .trim()
    .max(24, 'Short name must be 24 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
  uniCity: z
    .string()
    .trim()
    .max(80, 'City must be 80 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
});

const collegeSchema = z.object({
  collegeUniId: z.string().min(1, 'Please select a university'),
  collegeName: z
    .string()
    .trim()
    .min(2, 'College name must be at least 2 characters')
    .max(120)
    .refine(noHtml, 'HTML tags are not allowed'),
  collegeCode: z
    .string()
    .trim()
    .max(24, 'Short code must be 24 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
  collegeDesc: z
    .string()
    .trim()
    .max(400, 'Description must be 400 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
});

const editMemberSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100)
    .refine(noHtml, 'HTML tags are not allowed'),
  program: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  graduationYear: z
    .string()
    .trim()
    .optional()
    .refine(
      (v) => !v || (/^\d{4}$/.test(v) && Number(v) >= 1960 && Number(v) <= 2040),
      'Enter a valid 4-digit year (1960–2040)'
    ),
  phone: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || phoneRegex.test(v), 'Enter a valid phone number'),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || phoneRegex.test(v), 'Enter a valid WhatsApp number'),
});

export default function LeaderConsole() {
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { lang, t } = useLanguage();

  const [activeSection, setActiveSection] = useState<ConsoleSection>('onboard');

  const [universities, setUniversities] = useState<UniversityItem[]>([]);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [members, setMembers] = useState<UserProfile[]>([]);
  const [contactRequests, setContactRequests] = useState<ContactRequestItem[]>([]);
  const [loading, setLoading] = useState(true);

  // Add Member form state
  const [userType, setUserType] = useState<'student' | 'ustadh'>('student');
  const [studentStatus, setStudentStatus] = useState<'active_uni' | 'alumni'>('active_uni');
  const [studentRole, setStudentRole] = useState<'normal' | 'leader'>('normal');
  const [appointUniLeader, setAppointUniLeader] = useState(false);
  const [universityId, setUniversityId] = useState<string>('');
  const [collegeId, setCollegeId] = useState<string>('none');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [gender, setGender] = useState<'male' | 'female'>('male');
  const [program, setProgram] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [submittingMember, setSubmittingMember] = useState(false);

  // Add College form state
  const [collegeUniId, setCollegeUniId] = useState<string>('');
  const [collegeName, setCollegeName] = useState('');
  const [collegeCode, setCollegeCode] = useState('');
  const [collegeDesc, setCollegeDesc] = useState('');
  const [collegeErrors, setCollegeErrors] = useState<Record<string, string>>({});
  const [submittingCollege, setSubmittingCollege] = useState(false);

  // Add University form state
  const [uniName, setUniName] = useState('');
  const [uniShort, setUniShort] = useState('');
  const [uniCity, setUniCity] = useState('');
  const [uniErrors, setUniErrors] = useState<Record<string, string>>({});
  const [submittingUni, setSubmittingUni] = useState(false);

  // Handover on graduation state
  const [successorId, setSuccessorId] = useState<string>('');
  const [handingOver, setHandingOver] = useState(false);

  // Batch Excel upload state
  const [batchFile, setBatchFile] = useState<File | null>(null);
  const [batchError, setBatchError] = useState<string>('');
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [batchResult, setBatchResult] = useState<{
    created_count: number;
    error_count: number;
    created: { row: number; display_name: string; email: string; role: string }[];
    errors: { row: number; email: string; error: string }[];
  } | null>(null);

  // Manage Members filter & Edit Dialog state
  const [memberSearch, setMemberSearch] = useState('');
  const [manageFilter, setManageFilter] = useState<ManageFilter>('all');
  const [editingMember, setEditingMember] = useState<UserProfile | null>(null);
  const [editName, setEditName] = useState('');
  const [editUniId, setEditUniId] = useState('');
  const [editCollegeId, setEditCollegeId] = useState('none');
  const [editStatus, setEditStatus] = useState<'active_uni' | 'alumni'>('active_uni');
  const [editRole, setEditRole] = useState<'normal' | 'leader'>('normal');
  const [editIsUniTop, setEditIsUniTop] = useState(false);
  const [editProgram, setEditProgram] = useState('');
  const [editRegion, setEditRegion] = useState('none');
  const [editGradYear, setEditGradYear] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editWhatsapp, setEditWhatsapp] = useState('');
  const [editErrors, setEditErrors] = useState<Record<string, string>>({});
  const [savingEdit, setSavingEdit] = useState(false);

  const isChief = !!user?.can_manage_institutions || !!user?.is_admin;
  const isUniTop = !!user?.is_university_leader;
  const canManageColleges = isChief || isUniTop;
  const isCollegeScoped = !!user && !isChief && !isUniTop && !!user.college;
  const isGenderScoped = !!user && !isChief && !isUniTop && user.gender === 'female';
  const isMaleLeaderSelectingFemale =
    !!user && !user.is_admin && user.gender === 'male' && gender === 'female';

  useEffect(() => {
    if (isMaleLeaderSelectingFemale) {
      if (userType !== 'student') setUserType('student');
      if (studentStatus !== 'active_uni') setStudentStatus('active_uni');
      if (studentRole !== 'leader') setStudentRole('leader');
      if (isCollegeScoped && user?.college && collegeId !== String(user.college)) {
        setCollegeId(String(user.college));
      }
    }
  }, [isMaleLeaderSelectingFemale, userType, studentStatus, studentRole, isCollegeScoped, user, collegeId]);

  useEffect(() => {
    if (userType === 'ustadh' && program) {
      setProgram('');
    }
  }, [userType, program]);

  const canAssignUniLeader =
    isChief &&
    userType === 'student' &&
    studentStatus === 'active_uni' &&
    studentRole === 'leader' &&
    gender === 'male' &&
    collegeId !== 'none';

  useEffect(() => {
    if (!canAssignUniLeader && appointUniLeader) {
      setAppointUniLeader(false);
    }
  }, [canAssignUniLeader, appointUniLeader]);

  const loadData = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    try {
      const memberUrl = '/users/?leader_scope=true';
      const [uniData, colData, userData, reqData] = await Promise.all([
        api.get<UniversityItem[]>('/universities/'),
        api.get<CollegeItem[]>(
          !isChief && user.university_id ? `/colleges/?university_id=${user.university_id}` : '/colleges/'
        ),
        api.get<UserProfile[]>(memberUrl),
        api.get<ContactRequestItem[]>('/contact-requests/?box=review').catch(() => [] as ContactRequestItem[]),
      ]);
      setUniversities(uniData);
      setColleges(colData);
      setMembers(userData);
      setContactRequests(reqData);

      if (!isChief) {
        if (user.university_id) {
          setUniversityId(String(user.university_id));
          setCollegeUniId(String(user.university_id));
        }
        if (isCollegeScoped && user.college) setCollegeId(String(user.college));
        if (isGenderScoped && user.gender) setGender(user.gender);
      } else {
        if (user.university_id && !universityId) setUniversityId(String(user.university_id));
        else if (uniData.length && !universityId) setUniversityId(String(uniData[0].id));
        if (user.university_id && !collegeUniId) setCollegeUniId(String(user.university_id));
        else if (uniData.length && !collegeUniId) setCollegeUniId(String(uniData[0].id));
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to load leader data');
    } finally {
      setLoading(false);
    }
  }, [user, isChief, isCollegeScoped, isGenderScoped, universityId, collegeUniId]);

  useEffect(() => {
    if (!authLoading) {
      if (!user || !user.is_leader) {
        setLoading(false);
        return;
      }
      loadData();
    }
  }, [authLoading, user, loadData]);

  const handleRegisterMember = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = registerMemberSchema.safeParse({
      displayName,
      email,
      program: userType === 'student' ? program : '',
    });

    const nextErrs: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrs[key]) nextErrs[key] = err.message;
      });
    }
    if (!universityId) {
      nextErrs.universityId = 'Please select a university';
    }
    const effectiveRole = userType === 'student' && studentStatus === 'active_uni' ? studentRole : 'normal';
    if ((effectiveRole === 'leader' || isMaleLeaderSelectingFemale) && collegeId === 'none') {
      nextErrs.collegeId = 'A College Leader must be assigned to a specific college';
    }

    if (Object.keys(nextErrs).length > 0) {
      setRegErrors(nextErrs);
      return;
    }
    setRegErrors({});

    setSubmittingMember(true);
    try {
      const payload: Record<string, unknown> = {
        display_name: displayName.trim(),
        email: email.trim(),
        user_type: userType,
        gender: isGenderScoped && user?.gender ? user.gender : gender,
        program: userType === 'student' ? program.trim() : '',
        university_ref: universityId ? Number(universityId) : null,
        college: collegeId !== 'none' ? Number(collegeId) : null,
      };
      if (userType === 'student') {
        payload.student_status = studentStatus;
        payload.student_role = studentStatus === 'active_uni' ? studentRole : 'normal';
        if (canAssignUniLeader) {
          payload.is_university_leader = appointUniLeader;
        }
      }

      const res = await api.post<{ message: string }>('/leader/register-member/', payload);
      toast.success(res.message || 'Member added successfully!');
      setDisplayName('');
      setEmail('');
      setProgram('');
      setAppointUniLeader(false);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not add member');
    } finally {
      setSubmittingMember(false);
    }
  };

  const handleCreateCollege = async (e: React.FormEvent) => {
    e.preventDefault();
    const effectiveUni = collegeUniId || (user?.university_id ? String(user.university_id) : '');
    const parsed = collegeSchema.safeParse({
      collegeUniId: effectiveUni,
      collegeName,
      collegeCode,
      collegeDesc,
    });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrs[key]) nextErrs[key] = err.message;
      });
      setCollegeErrors(nextErrs);
      return;
    }
    setCollegeErrors({});
    setSubmittingCollege(true);
    try {
      await api.post('/colleges/', {
        university: Number(effectiveUni),
        name: collegeName.trim(),
        code: collegeCode.trim(),
        description: collegeDesc.trim(),
      });
      toast.success('College category added!');
      setCollegeName('');
      setCollegeCode('');
      setCollegeDesc('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create college');
    } finally {
      setSubmittingCollege(false);
    }
  };

  const handleCreateUniversity = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = universitySchema.safeParse({ uniName, uniShort, uniCity });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrs[key]) nextErrs[key] = err.message;
      });
      setUniErrors(nextErrs);
      return;
    }
    setUniErrors({});
    setSubmittingUni(true);
    try {
      await api.post('/universities/', {
        name: uniName.trim(),
        short_name: uniShort.trim(),
        city: uniCity.trim(),
      });
      toast.success('University added!');
      setUniName('');
      setUniShort('');
      setUniCity('');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not create university');
    } finally {
      setSubmittingUni(false);
    }
  };

  const handleDeleteCollege = async (id: number) => {
    if (!confirm('Delete this college category? Students in it will become unassigned.')) return;
    try {
      await api.delete(`/colleges/${id}/`);
      toast.success('College category removed');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to delete college');
    }
  };

  const openEditMember = (m: UserProfile) => {
    setEditingMember(m);
    setEditName(m.display_name || m.username || '');
    setEditUniId(m.university_id ? String(m.university_id) : user?.university_id ? String(user.university_id) : '');
    setEditCollegeId(m.college ? String(m.college) : 'none');
    setEditStatus((m.student_status as 'active_uni' | 'alumni') || 'active_uni');
    setEditRole((m.student_role as 'normal' | 'leader') || 'normal');
    setEditIsUniTop(Boolean(m.is_university_leader));
    setEditProgram(m.program || '');
    setEditRegion(m.region || 'none');
    setEditGradYear(m.graduation_year ? String(m.graduation_year) : '');
    setEditPhone(m.phone_number || '');
    setEditWhatsapp(m.whatsapp || '');
    setEditErrors({});
  };

  const handleSaveMemberEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMember) return;

    const parsed = editMemberSchema.safeParse({
      displayName: editName,
      program: editingMember.user_type === 'student' ? editProgram : '',
      graduationYear: editGradYear,
      phone: editPhone,
      whatsapp: editWhatsapp,
    });

    const nextErrs: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrs[key]) nextErrs[key] = err.message;
      });
    }
    if (
      editingMember.user_type === 'student' &&
      editStatus === 'active_uni' &&
      editRole === 'leader' &&
      editCollegeId === 'none'
    ) {
      nextErrs.college = 'A College Leader must have an assigned college';
    }
    if (Object.keys(nextErrs).length > 0) {
      setEditErrors(nextErrs);
      return;
    }
    setEditErrors({});

    setSavingEdit(true);
    try {
      const patch: Record<string, unknown> = {};
      const trimmedName = editName.trim();
      if (trimmedName !== (editingMember.display_name || '')) {
        patch.display_name = trimmedName;
      }

      if (isChief && editUniId) {
        const nextUniNum = Number(editUniId);
        if (nextUniNum !== editingMember.university_id) {
          patch.university_id = nextUniNum;
        }
      }

      if (canManageColleges) {
        const nextCol = editCollegeId === 'none' ? null : Number(editCollegeId);
        if (nextCol !== (editingMember.college ?? null)) {
          patch.college = nextCol;
        }
      }

      if (editingMember.user_type === 'student') {
        if (editStatus !== (editingMember.student_status || 'active_uni')) {
          patch.student_status = editStatus;
        }
        const effectiveRole = editStatus === 'active_uni' ? editRole : 'normal';
        if (effectiveRole !== (editingMember.student_role || 'normal')) {
          patch.student_role = effectiveRole;
        }
        if (
          isChief &&
          editingMember.gender === 'male' &&
          editIsUniTop !== Boolean(editingMember.is_university_leader)
        ) {
          patch.is_university_leader =
            editStatus === 'active_uni' && effectiveRole === 'leader' ? editIsUniTop : false;
        }
        if (editProgram.trim() !== (editingMember.program || '')) {
          patch.program = editProgram.trim();
        }
        const nextGrad = editGradYear ? parseInt(editGradYear, 10) : null;
        if (nextGrad !== (editingMember.graduation_year ?? null)) {
          patch.graduation_year = nextGrad;
        }
      }

      const nextRegion = editRegion === 'none' ? '' : editRegion;
      if (nextRegion !== (editingMember.region || '')) {
        patch.region = nextRegion;
      }
      if (editPhone.trim() !== (editingMember.phone_number || '')) {
        patch.phone_number = editPhone.trim();
      }
      if (editWhatsapp.trim() !== (editingMember.whatsapp || '')) {
        patch.whatsapp = editWhatsapp.trim();
      }

      if (Object.keys(patch).length === 0) {
        setEditingMember(null);
        return;
      }

      await api.patch(`/leader/members/${editingMember.id}/`, patch);
      toast.success('Member updated successfully');
      setEditingMember(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!successorId) return;
    if (
      !confirm(
        'Are you sure? You will hand over your leadership role to this student and graduate to Alumni (Former Leader).'
      )
    ) {
      return;
    }
    setHandingOver(true);
    try {
      const res = await api.post<{ message: string }>('/leader/handover/', {
        successor_id: successorId,
      });
      toast.success(res.message);
      await refreshUser();
      navigate('/dashboard');
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Handover failed');
    } finally {
      setHandingOver(false);
    }
  };

  const handleContactDecision = async (reqId: number, status: 'approved' | 'rejected') => {
    try {
      await api.post(`/contact-requests/${reqId}/decision/`, { status });
      toast.success(`Contact request ${status}`);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Action failed');
    }
  };

  const handleDownloadTemplate = () => {
    try {
      downloadBatchTemplate(user);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Download failed');
    }
  };

  const handleBatchFileChange = (file: File | null) => {
    setBatchError('');
    if (!file) {
      setBatchFile(null);
      return;
    }
    const lower = file.name.toLowerCase();
    if (!lower.endsWith('.xlsx') && !lower.endsWith('.csv')) {
      setBatchError('Only .xlsx or .csv files are supported.');
      setBatchFile(null);
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setBatchError('File size must be 5 MB or smaller.');
      setBatchFile(null);
      return;
    }
    setBatchFile(file);
  };

  const handleBatchUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchFile) {
      setBatchError('Please select an Excel (.xlsx) or CSV file first.');
      return;
    }
    setBatchError('');
    setUploadingBatch(true);
    setBatchResult(null);
    try {
      const data = await uploadBatchFile(batchFile);
      setBatchResult(data);
      toast.success(
        `Added ${data.created_count} member(s)${data.error_count ? ` (${data.error_count} skipped)` : ''}`
      );
      setBatchFile(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Batch upload failed');
    } finally {
      setUploadingBatch(false);
    }
  };

  const students = useMemo(() => members.filter((m) => m.user_type === 'student'), [members]);
  const ustadhs = useMemo(() => members.filter((m) => m.user_type === 'ustadh'), [members]);

  const filteredManagedMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (manageFilter === 'ustadh' && m.user_type !== 'ustadh') return false;
      if (manageFilter === 'active_uni' && (m.user_type !== 'student' || m.student_status !== 'active_uni'))
        return false;
      if (
        manageFilter === 'leader' &&
        (m.user_type !== 'student' || m.student_status !== 'active_uni' || m.student_role !== 'leader')
      )
        return false;
      if (manageFilter === 'alumni' && (m.user_type !== 'student' || m.student_status !== 'alumni'))
        return false;

      if (!q) return true;
      return (
        (m.display_name || '').toLowerCase().includes(q) ||
        (m.username || '').toLowerCase().includes(q) ||
        (m.email || '').toLowerCase().includes(q) ||
        (m.college_name || '').toLowerCase().includes(q) ||
        (m.college_code || '').toLowerCase().includes(q) ||
        (m.university_name || '').toLowerCase().includes(q) ||
        (m.program || '').toLowerCase().includes(q)
      );
    });
  }, [members, manageFilter, memberSearch]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-8 space-y-4">
          <Skeleton className="h-10 w-64" />
          <Skeleton className="h-72 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!user || !user.is_leader) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <main className="container max-w-xl py-16 px-4">
          <Card className="border border-border/60 shadow-soft text-center">
            <CardContent className="py-10 space-y-4">
              <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto" />
              <h2 className="text-xl font-display font-bold">{t('lcAccessRestricted')}</h2>
              <p className="text-sm text-muted-foreground">{t('lcOnlyLeaders')}</p>
              <Button onClick={() => navigate(user ? '/dashboard' : '/')}>{user ? t('lcBackToDash') : t('signIn')}</Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const scopedColleges = universityId
    ? colleges.filter((c) => String(c.university) === universityId)
    : colleges;

  const editScopedColleges = editUniId
    ? colleges.filter((c) => String(c.university) === editUniId)
    : colleges;

  const teacherTerm =
    isChief || isUniTop
      ? t('ustadhAll')
      : user.gender === 'female'
        ? t('ustadhGroupFemale')
        : t('ustadhGroupMale');
  const studentTerm =
    isChief || isUniTop
      ? t('students')
      : user.gender === 'female'
        ? t('sisters')
        : t('brothers');

  const tierDescription = isChief
    ? `${t('roleChiefLeader')} · ${user.university_short_name || 'UDOM'}`
    : isUniTop
      ? `${t('roleUniTopLeader')} (${user.university_short_name || user.university_name})`
      : `${user.gender === 'female' ? t('roleSisterLeader') : t('roleBrotherLeader')} (${user.college_code || user.college_name})`;

  const pendingContactsCount = contactRequests.filter((r) => r.status === 'pending').length;
  const tempPwdPreview = computeAutoTempPassword(displayName);

  const navItems: {
    id: ConsoleSection;
    label: string;
    Icon: React.ComponentType<{ className?: string }>;
    badge?: number;
    badgeTone?: 'default' | 'secondary';
  }[] = [
    {
      id: 'onboard',
      label: t('lcTabOnboard', { students: studentTerm, teachers: teacherTerm }),
      Icon: UserPlus,
    },
    {
      id: 'batch',
      label: t('lcTabBatch'),
      Icon: FileSpreadsheet,
    },
    {
      id: 'colleges',
      label: t('lcTabColleges'),
      Icon: Building2,
      badge: colleges.length,
      badgeTone: 'secondary',
    },
    {
      id: 'manage',
      label: t('lcTabManage'),
      Icon: Users,
      badge: members.length,
      badgeTone: 'secondary',
    },
    {
      id: 'contacts',
      label: t('lcTabContacts'),
      Icon: Phone,
      badge: pendingContactsCount > 0 ? pendingContactsCount : undefined,
      badgeTone: 'default',
    },
  ];

  const initials = (name: string) =>
    (name || 'U')
      .split(' ')
      .filter(Boolean)
      .map((w) => w[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4 space-y-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 mb-1.5">
              <ShieldCheck className="w-6 h-6 text-primary shrink-0" />
              <h1 className="text-2xl sm:text-3xl font-display font-bold">{t('lcTitle')}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="outline" className="gap-1 bg-card">
                <Landmark className="w-3.5 h-3.5 shrink-0 text-primary" />
                {user.university_name || t('dirAllUniversities')}
              </Badge>
              {user.college_name && (
                <Badge variant="outline" className="gap-1 bg-card">
                  <Building2 className="w-3.5 h-3.5 shrink-0 text-primary" />
                  {user.college_code ? `${user.college_code} — ${user.college_name}` : user.college_name}
                </Badge>
              )}
              <Badge variant="secondary" className="whitespace-normal text-start h-auto py-1">
                {tierDescription}
              </Badge>
            </div>
          </div>
        </div>

        {/* Summary Stat Cards */}
        <div className="grid sm:grid-cols-3 gap-4">
          <Card
            onClick={() => {
              setManageFilter('all');
              setActiveSection('manage');
            }}
            className="border border-border/60 shadow-soft hover:shadow-medium transition-shadow cursor-pointer"
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-primary/10">
                <GraduationCap className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{students.length}</p>
                <p className="text-xs text-muted-foreground">
                  {t('lcScopedStudents', { term: studentTerm })}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card
            onClick={() => {
              setManageFilter('ustadh');
              setActiveSection('manage');
            }}
            className="border border-amber-500/30 bg-amber-500/[0.03] shadow-soft hover:shadow-medium transition-shadow cursor-pointer"
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-amber-500/15">
                <Users className="w-6 h-6 text-amber-700" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{ustadhs.length}</p>
                <p className="text-xs text-muted-foreground">
                  {t('lcScopedTeachers', { term: teacherTerm })}
                </p>
              </div>
            </CardContent>
          </Card>
          <Card
            onClick={() => setActiveSection('colleges')}
            className="border border-border/60 shadow-soft hover:shadow-medium transition-shadow cursor-pointer"
          >
            <CardContent className="p-5 flex items-center gap-4">
              <div className="p-3 rounded-xl bg-secondary">
                <Building2 className="w-6 h-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{colleges.length}</p>
                <p className="text-xs text-muted-foreground">{t('lcColleges')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Option 1 Layout: Mobile Pill Bar + Desktop Vertical Side Rail */}
        <div className="grid lg:grid-cols-[248px_minmax(0,1fr)] gap-6 items-start">
          {/* Mobile / Tablet horizontal nav */}
          <div className="lg:hidden flex overflow-x-auto gap-1.5 pb-1 -mx-1 px-1">
            {navItems.map(({ id, label, Icon, badge, badgeTone }) => {
              const active = activeSection === id;
              return (
                <Button
                  key={id}
                  type="button"
                  size="sm"
                  variant={active ? 'default' : 'outline'}
                  onClick={() => setActiveSection(id)}
                  className="gap-1.5 shrink-0 text-xs h-9 rounded-xl"
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{label}</span>
                  {badge !== undefined && (
                    <Badge
                      variant={active ? 'secondary' : badgeTone || 'secondary'}
                      className="ms-0.5 px-1.5 py-0 text-[10px]"
                    >
                      {badge}
                    </Badge>
                  )}
                </Button>
              );
            })}
          </div>

          {/* Desktop sticky vertical side rail */}
          <aside className="hidden lg:block sticky top-20">
            <Card className="border border-border/60 shadow-soft">
              <CardContent className="p-2 space-y-1">
                {navItems.map(({ id, label, Icon, badge, badgeTone }) => {
                  const active = activeSection === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setActiveSection(id)}
                      className={`w-full flex items-center justify-between gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium transition-all text-start ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon className="w-4 h-4 shrink-0" />
                        <span className="truncate">{label}</span>
                      </span>
                      {badge !== undefined && (
                        <Badge
                          variant={active ? 'secondary' : badgeTone || 'secondary'}
                          className="shrink-0 text-[11px] px-1.5 py-0"
                        >
                          {badge}
                        </Badge>
                      )}
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </aside>

          {/* Active Section Content */}
          <div className="space-y-6 min-w-0">
            {activeSection === 'onboard' && (
              <Card className="border border-border/60 shadow-soft animate-fade-in">
                <CardHeader>
                  <CardTitle className="font-display">
                    {t('lcRegTitle', { term: userType === 'ustadh' ? teacherTerm : studentTerm })}
                  </CardTitle>
                  <CardDescription>
                    {isChief
                      ? 'As Chief Leader (UDOM → CIVE), you can register members across universities and appoint ONE Male College Leader as Top University Leader per university.'
                      : isUniTop
                        ? `As University Top Leader of ${user.university_name}, you can add Male Leaders, appoint Female College Leaders, and add Male Students & Ustadh across colleges in your university.`
                        : user.gender === 'male'
                          ? `Scoped to ${user.university_name} → ${user.college_name}: add Male Students & Ustadh, or appoint your college's Female College Leader.`
                          : `Scoped strictly to ${user.university_name} → ${user.college_name} (${studentTerm} & ${teacherTerm} only).`}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleRegisterMember} className="space-y-4">
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="space-y-2">
                        <Label>{t('lcUserType')}</Label>
                        <Select
                          value={userType}
                          onValueChange={(v) => setUserType(v as 'student' | 'ustadh')}
                          disabled={isMaleLeaderSelectingFemale}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="student">{t('student')}</SelectItem>
                            <SelectItem value="ustadh">{teacherTerm}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      {userType === 'student' && (
                        <>
                          <div className="space-y-2">
                            <Label>{t('lcStudentState')}</Label>
                            <Select
                              value={studentStatus}
                              onValueChange={(v) => setStudentStatus(v as 'active_uni' | 'alumni')}
                              disabled={isMaleLeaderSelectingFemale}
                            >
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="active_uni">{t('lcActiveStudent')}</SelectItem>
                                <SelectItem value="alumni">{t('lcAlumniStudent')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>

                          <div className="space-y-2">
                            <Label>{t('lcStudentRole')}</Label>
                            <Select
                              value={studentStatus === 'alumni' ? 'normal' : studentRole}
                              onValueChange={(v) => setStudentRole(v as 'normal' | 'leader')}
                              disabled={studentStatus === 'alumni' || isMaleLeaderSelectingFemale}
                            >
                              <SelectTrigger><SelectValue /></SelectTrigger>
                              <SelectContent>
                                <SelectItem value="normal">{t('lcNormalStudent')}</SelectItem>
                                <SelectItem value="leader">{t('lcCollegeLeader')}</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                        </>
                      )}
                    </div>

                    {isMaleLeaderSelectingFemale && (
                      <div className="rounded-xl border bg-amber-500/10 border-amber-500/30 p-3.5 text-xs text-amber-900 dark:text-amber-200">
                        {t('lcMaleFemaleNotice')}
                      </div>
                    )}

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>
                          {t('lcUniLabel')} {!isChief ? t('lcScopedTag') : ''}
                        </Label>
                        <Select
                          value={universityId}
                          onValueChange={(v) => {
                            setUniversityId(v);
                            setCollegeId('none');
                            setRegErrors((prev) => ({ ...prev, universityId: '' }));
                          }}
                          disabled={!isChief}
                        >
                          <SelectTrigger className={regErrors.universityId ? 'border-destructive' : ''}>
                            <SelectValue placeholder={t('lcSelectUni')} />
                          </SelectTrigger>
                          <SelectContent>
                            {universities.map((u) => (
                              <SelectItem key={u.id} value={String(u.id)}>
                                {u.name} {u.short_name ? `(${u.short_name})` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {regErrors.universityId && (
                          <p className="text-xs text-destructive">{regErrors.universityId}</p>
                        )}
                      </div>

                      <div className="space-y-2">
                        <Label>
                          {t('lcCollegeLabel')} {isCollegeScoped ? t('lcScopedTag') : ''}
                        </Label>
                        <Select
                          value={collegeId}
                          onValueChange={(v) => {
                            setCollegeId(v);
                            setRegErrors((prev) => ({ ...prev, collegeId: '' }));
                          }}
                          disabled={isCollegeScoped}
                        >
                          <SelectTrigger className={regErrors.collegeId ? 'border-destructive' : ''}>
                            <SelectValue placeholder={t('lcSelectCollege')} />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t('unassigned')}</SelectItem>
                            {scopedColleges.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.name} {c.code ? `(${c.code})` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                        {regErrors.collegeId && (
                          <p className="text-xs text-destructive">{regErrors.collegeId}</p>
                        )}
                      </div>
                    </div>

                    {isChief &&
                      userType === 'student' &&
                      studentStatus === 'active_uni' &&
                      studentRole === 'leader' && (
                        <div className="flex items-center justify-between rounded-xl border bg-emerald-500/5 border-emerald-600/20 p-4">
                          <div className="space-y-0.5 pe-4">
                            <Label className="text-base flex items-center gap-1.5">
                              <Crown className="w-4 h-4 text-emerald-700" />
                              {t('lcGrantUniTop')}
                            </Label>
                            <p className="text-xs text-muted-foreground">{t('lcGrantUniTopDesc')}</p>
                          </div>
                          <Switch
                            checked={appointUniLeader}
                            onCheckedChange={setAppointUniLeader}
                            disabled={!canAssignUniLeader}
                          />
                        </div>
                      )}

                    <div className="grid sm:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label>{t('lcFullName')}</Label>
                        <Input
                          value={displayName}
                          onChange={(e) => {
                            setDisplayName(e.target.value);
                            if (regErrors.displayName) setRegErrors((p) => ({ ...p, displayName: '' }));
                          }}
                          placeholder="e.g. Ali Hassan"
                          className={regErrors.displayName ? 'border-destructive' : ''}
                        />
                        {regErrors.displayName && (
                          <p className="text-xs text-destructive">{regErrors.displayName}</p>
                        )}
                      </div>
                      <div className="space-y-2">
                        <Label>{t('lcEmail')}</Label>
                        <Input
                          type="email"
                          value={email}
                          onChange={(e) => {
                            setEmail(e.target.value);
                            if (regErrors.email) setRegErrors((p) => ({ ...p, email: '' }));
                          }}
                          placeholder="member@university.edu"
                          className={regErrors.email ? 'border-destructive' : ''}
                        />
                        {regErrors.email && (
                          <p className="text-xs text-destructive">{regErrors.email}</p>
                        )}
                      </div>
                    </div>

                    <div className={userType === 'student' ? 'grid sm:grid-cols-2 gap-4' : 'grid gap-4'}>
                      <div className="space-y-2">
                        <Label>
                          {t('lcGenderLabel')} {isGenderScoped ? t('lcScopedTag') : ''}
                        </Label>
                        <Select
                          value={gender}
                          onValueChange={(v) => setGender(v as 'male' | 'female')}
                          disabled={isGenderScoped}
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="male">{t('lcMaleLabel')}</SelectItem>
                            <SelectItem value="female">{t('lcFemaleLabel')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      {userType === 'student' && (
                        <div className="space-y-2">
                          <Label>{t('lcProgramOpt')}</Label>
                          <Input
                            value={program}
                            onChange={(e) => setProgram(e.target.value)}
                            placeholder={t('setProgramPlaceholder')}
                            className={regErrors.program ? 'border-destructive' : ''}
                          />
                          {regErrors.program && (
                            <p className="text-xs text-destructive">{regErrors.program}</p>
                          )}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-border/60 bg-muted/30 p-3 space-y-1">
                      {tempPwdPreview && (
                        <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
                          <KeyRound className="w-3.5 h-3.5 text-primary shrink-0" />
                          <span>
                            {t('lcTempPwdPreview', { pwd: '' })}
                            <code className="px-1.5 py-0.5 rounded bg-primary/10 text-primary font-mono font-semibold">
                              {tempPwdPreview}
                            </code>
                          </span>
                        </p>
                      )}
                      <p className="text-xs text-muted-foreground">{t('lcTempPwdNote')}</p>
                    </div>

                    <Button type="submit" disabled={submittingMember} className="gap-2">
                      <UserPlus className="w-4 h-4" />
                      {submittingMember
                        ? t('lcRegistering')
                        : t('lcAddBtn', { term: userType === 'ustadh' ? teacherTerm : studentTerm })}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            )}

            {activeSection === 'batch' && (
              <Card className="border border-border/60 shadow-soft animate-fade-in">
                <CardHeader>
                  <CardTitle className="font-display">{t('lcBatchTitle')}</CardTitle>
                  <CardDescription>{t('lcBatchDesc')}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  <div className="rounded-xl border border-border/60 bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <p className="font-medium text-sm">{t('lcBatchStep1')}</p>
                      <p className="text-xs text-muted-foreground">{t('lcBatchStep1Desc')}</p>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={handleDownloadTemplate}
                      className="gap-2 shrink-0"
                    >
                      <Download className="w-4 h-4" /> {t('lcBatchDownloadBtn')}
                    </Button>
                  </div>

                  <form onSubmit={handleBatchUpload} className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="batch-excel-file">{t('lcBatchStep2')}</Label>
                      <Input
                        id="batch-excel-file"
                        type="file"
                        accept=".xlsx,.csv"
                        onChange={(e) => handleBatchFileChange(e.target.files?.[0] || null)}
                        className={batchError ? 'border-destructive' : ''}
                      />
                      {batchError && <p className="text-xs text-destructive">{batchError}</p>}
                    </div>
                    <Button type="submit" disabled={!batchFile || uploadingBatch} className="gap-2">
                      <Upload className="w-4 h-4" />
                      {uploadingBatch ? t('lcBatchUploading') : t('lcBatchUploadBtn')}
                    </Button>
                  </form>

                  {batchResult && (
                    <div className="space-y-3 pt-2">
                      <div className="flex gap-2 flex-wrap">
                        <Badge variant="default">Created: {batchResult.created_count}</Badge>
                        <Badge variant={batchResult.error_count > 0 ? 'destructive' : 'secondary'}>
                          Skipped / Errors: {batchResult.error_count}
                        </Badge>
                      </div>
                      {batchResult.errors.length > 0 && (
                        <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 space-y-1.5 text-xs">
                          {batchResult.errors.map((err, i) => (
                            <p key={i} className="text-destructive">
                              <strong>Row {err.row}</strong> ({err.email || 'no email'}): {err.error}
                            </p>
                          ))}
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {activeSection === 'colleges' && (
              <div className="space-y-6 animate-fade-in">
                {isChief && (
                  <Card className="border border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="font-display">{t('lcAddUniTitle')}</CardTitle>
                      <CardDescription>{t('lcAddUniDesc')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateUniversity} className="grid sm:grid-cols-4 gap-3 items-start">
                        <div className="space-y-2 sm:col-span-2">
                          <Label>{t('lcUniName')}</Label>
                          <Input
                            value={uniName}
                            onChange={(e) => setUniName(e.target.value)}
                            placeholder={t('lcUniName')}
                            className={uniErrors.uniName ? 'border-destructive' : ''}
                          />
                          {uniErrors.uniName && (
                            <p className="text-xs text-destructive">{uniErrors.uniName}</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>{t('lcShortName')}</Label>
                          <Input
                            value={uniShort}
                            onChange={(e) => setUniShort(e.target.value)}
                            placeholder="UDSM"
                            className={uniErrors.uniShort ? 'border-destructive' : ''}
                          />
                          {uniErrors.uniShort && (
                            <p className="text-xs text-destructive">{uniErrors.uniShort}</p>
                          )}
                        </div>
                        <div className="space-y-2">
                          <Label>{t('lcCity')}</Label>
                          <Input
                            value={uniCity}
                            onChange={(e) => setUniCity(e.target.value)}
                            placeholder="Dar es Salaam"
                            className={uniErrors.uniCity ? 'border-destructive' : ''}
                          />
                          {uniErrors.uniCity && (
                            <p className="text-xs text-destructive">{uniErrors.uniCity}</p>
                          )}
                        </div>
                        <Button type="submit" disabled={submittingUni} className="gap-2 sm:col-span-4 w-fit">
                          <Plus className="w-4 h-4" />
                          {submittingUni ? t('lcAdding') : t('lcAddUniBtn')}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  {universities.map((u) => (
                    <Card key={u.id} className="border border-border/60 shadow-soft">
                      <CardContent className="p-4 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-display font-semibold">{u.name}</span>
                          {u.short_name && <Badge variant="outline">{u.short_name}</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {u.city ? `${u.city} · ` : ''}
                          {u.college_count} {t('lcColleges')} · {u.member_count} {t('students')}
                        </p>
                        <div className="pt-1">
                          <Badge
                            variant={u.university_leader_name ? 'default' : 'secondary'}
                            className="text-xs gap-1"
                          >
                            <Crown className="w-3 h-3" />
                            {t('lcTopUniLeader')}: {u.university_leader_name || t('lcNotAssignedYet')}
                          </Badge>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>

                {canManageColleges && (
                  <Card className="border border-border/60 shadow-soft">
                    <CardHeader>
                      <CardTitle className="font-display">{t('lcAddCollegeTitle')}</CardTitle>
                      <CardDescription>{t('lcAddCollegeDesc')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleCreateCollege} className="space-y-4">
                        <div className="space-y-2">
                          <Label>
                            {t('lcUniLabel')} {!isChief ? t('lcScopedTag') : ''}
                          </Label>
                          <Select value={collegeUniId} onValueChange={setCollegeUniId} disabled={!isChief}>
                            <SelectTrigger className={collegeErrors.collegeUniId ? 'border-destructive' : ''}>
                              <SelectValue placeholder={t('lcSelectUni')} />
                            </SelectTrigger>
                            <SelectContent>
                              {universities.map((u) => (
                                <SelectItem key={u.id} value={String(u.id)}>
                                  {u.name} {u.short_name ? `(${u.short_name})` : ''}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                          {collegeErrors.collegeUniId && (
                            <p className="text-xs text-destructive">{collegeErrors.collegeUniId}</p>
                          )}
                        </div>
                        <div className="grid sm:grid-cols-3 gap-4">
                          <div className="space-y-2 sm:col-span-2">
                            <Label>{t('lcCollegeName')}</Label>
                            <Input
                              value={collegeName}
                              onChange={(e) => setCollegeName(e.target.value)}
                              placeholder={t('lcCollegeName')}
                              className={collegeErrors.collegeName ? 'border-destructive' : ''}
                            />
                            {collegeErrors.collegeName && (
                              <p className="text-xs text-destructive">{collegeErrors.collegeName}</p>
                            )}
                          </div>
                          <div className="space-y-2">
                            <Label>{t('lcShortCode')}</Label>
                            <Input
                              value={collegeCode}
                              onChange={(e) => setCollegeCode(e.target.value)}
                              placeholder="CoICT"
                              className={collegeErrors.collegeCode ? 'border-destructive' : ''}
                            />
                            {collegeErrors.collegeCode && (
                              <p className="text-xs text-destructive">{collegeErrors.collegeCode}</p>
                            )}
                          </div>
                        </div>
                        <div className="space-y-2">
                          <Label>{t('lcDescOpt')}</Label>
                          <Textarea
                            value={collegeDesc}
                            onChange={(e) => setCollegeDesc(e.target.value)}
                            rows={2}
                            placeholder={t('lcDescOpt')}
                            className={collegeErrors.collegeDesc ? 'border-destructive' : ''}
                          />
                          {collegeErrors.collegeDesc && (
                            <p className="text-xs text-destructive">{collegeErrors.collegeDesc}</p>
                          )}
                        </div>
                        <Button type="submit" disabled={submittingCollege} className="gap-2">
                          <Plus className="w-4 h-4" />
                          {submittingCollege ? t('lcAdding') : t('lcAddCollegeBtn')}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}

                <div className="grid md:grid-cols-2 gap-4">
                  {colleges.map((col) => (
                    <Card key={col.id} className="border border-border/60 shadow-soft">
                      <CardContent className="p-5 flex items-start justify-between gap-4">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-display font-semibold">{col.name}</h3>
                            {col.code && <Badge variant="outline">{col.code}</Badge>}
                          </div>
                          {col.university_name && (
                            <p className="text-xs text-muted-foreground">{col.university_name}</p>
                          )}
                          <div className="flex flex-wrap gap-1.5 pt-2 text-xs">
                            <Badge variant="secondary">{t('lcActiveUniCount', { n: col.active_uni_count })}</Badge>
                            <Badge variant="secondary">{t('lcAlumniCount', { n: col.alumni_count })}</Badge>
                            <Badge variant={col.has_male_leader ? 'default' : 'outline'}>
                              {t('lcMaleLeaderStatus', { s: col.has_male_leader ? t('lcAssigned') : t('lcNeeded') })}
                            </Badge>
                            <Badge variant={col.has_female_leader ? 'default' : 'outline'}>
                              {t('lcFemaleLeaderStatus', {
                                s: col.has_female_leader ? t('lcAssigned') : t('lcNeeded'),
                              })}
                            </Badge>
                          </div>
                        </div>
                        {canManageColleges && (
                          <Button
                            size="icon"
                            variant="ghost"
                            className="text-destructive shrink-0"
                            onClick={() => handleDeleteCollege(col.id)}
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        )}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {activeSection === 'manage' && (
              <div className="space-y-6 animate-fade-in">
                {user.user_type === 'student' && user.student_status === 'active_uni' && (
                  <Card className="border border-primary/25 bg-primary/[0.02] shadow-soft">
                    <CardHeader>
                      <CardTitle className="font-display text-lg">{t('lcHandoverTitle')}</CardTitle>
                      <CardDescription>{t('lcHandoverDesc')}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <form onSubmit={handleHandover} className="flex flex-col sm:flex-row gap-3 items-end">
                        <div className="space-y-2 flex-1 w-full">
                          <Label>{t('lcSelectSuccessor')}</Label>
                          <Select value={successorId} onValueChange={setSuccessorId}>
                            <SelectTrigger>
                              <SelectValue placeholder={t('lcChooseEligible')} />
                            </SelectTrigger>
                            <SelectContent>
                              {students
                                .filter(
                                  (s) =>
                                    s.id !== user.id &&
                                    s.student_status === 'active_uni' &&
                                    s.gender === user.gender &&
                                    (!user.university_id || s.university_id === user.university_id) &&
                                    (!user.college || s.college === user.college)
                                )
                                .map((s) => (
                                  <SelectItem key={s.id} value={String(s.id)}>
                                    {s.display_name || s.username} ({s.email})
                                  </SelectItem>
                                ))}
                            </SelectContent>
                          </Select>
                        </div>
                        <Button type="submit" disabled={!successorId || handingOver}>
                          {handingOver ? t('lcTransferring') : t('lcHandoverBtn')}
                        </Button>
                      </form>
                    </CardContent>
                  </Card>
                )}

                <div className="space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <h2 className="text-xl font-display font-semibold">
                      {t('lcManageAllHeading', { n: filteredManagedMembers.length })}
                    </h2>
                    <div className="relative w-full sm:w-72">
                      <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                      <Input
                        value={memberSearch}
                        onChange={(e) => setMemberSearch(e.target.value)}
                        placeholder={t('lcSearchMembers')}
                        className="ps-9 h-9 text-sm"
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {(
                      [
                        { id: 'all', label: `${t('feedAll')} (${members.length})` },
                        {
                          id: 'active_uni',
                          label: `${t('lcActiveUniShort')} (${students.filter((s) => s.student_status === 'active_uni').length})`,
                        },
                        {
                          id: 'leader',
                          label: `${t('lcCollegeLeader')} (${students.filter((s) => s.student_status === 'active_uni' && s.student_role === 'leader').length})`,
                        },
                        {
                          id: 'alumni',
                          label: `${t('lcAlumniShort')} (${students.filter((s) => s.student_status === 'alumni').length})`,
                        },
                        {
                          id: 'ustadh',
                          label: `${teacherTerm} (${ustadhs.length})`,
                        },
                      ] as { id: ManageFilter; label: string }[]
                    ).map((pill) => (
                      <Button
                        key={pill.id}
                        type="button"
                        size="sm"
                        variant={manageFilter === pill.id ? 'default' : 'outline'}
                        onClick={() => setManageFilter(pill.id)}
                        className="h-8 text-xs rounded-lg"
                      >
                        {pill.label}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  {filteredManagedMembers.length === 0 ? (
                    <Card className="border-dashed border-2">
                      <CardContent className="py-10 text-center text-muted-foreground text-sm">
                        {t('lcNoMembersScope')}
                      </CardContent>
                    </Card>
                  ) : (
                    filteredManagedMembers.map((m) => {
                      const isTeacher = m.user_type === 'ustadh';
                      const name = m.display_name || m.username;
                      return (
                        <Card
                          key={m.id}
                          className={`border shadow-soft transition-shadow hover:shadow-medium ${
                            isTeacher ? 'border-amber-500/35 bg-amber-500/[0.02]' : 'border-border/60'
                          }`}
                        >
                          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div className="flex items-start gap-3 min-w-0">
                              <Avatar className="h-10 w-10 shrink-0">
                                <AvatarFallback
                                  className={
                                    isTeacher
                                      ? 'bg-amber-500/20 text-amber-900 dark:text-amber-200 font-semibold text-xs'
                                      : 'bg-primary text-primary-foreground font-semibold text-xs'
                                  }
                                >
                                  {initials(name)}
                                </AvatarFallback>
                              </Avatar>
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <button
                                    type="button"
                                    onClick={() => navigate(`/profile/${m.id}`)}
                                    className="font-semibold hover:underline text-start truncate"
                                  >
                                    {name}
                                  </button>
                                  <RoleBadge
                                    role={m.role}
                                    gender={m.gender}
                                    isUniversityLeader={m.is_university_leader}
                                    canManageInstitutions={m.can_manage_institutions}
                                    isFormerLeader={m.is_former_leader}
                                  />
                                  {m.university_name && (
                                    <Badge variant="outline" className="text-xs">
                                      {m.university_short_name || m.university_name}
                                    </Badge>
                                  )}
                                  {m.college_name && (
                                    <Badge variant="outline" className="text-xs">
                                      {m.college_code || m.college_name}
                                    </Badge>
                                  )}
                                  {m.marital_status && (
                                    <Badge variant="secondary" className="text-xs">
                                      {translateMarital(m.marital_status, lang)}
                                    </Badge>
                                  )}
                                </div>
                                <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-muted-foreground">
                                  {m.email && <span>{m.email}</span>}
                                  {m.program && <span>· {m.program}</span>}
                                  {m.phone_number && <span>· {m.phone_number}</span>}
                                </div>
                              </div>
                            </div>

                            <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                              <Button
                                type="button"
                                size="sm"
                                variant="outline"
                                className="h-8 text-xs gap-1.5"
                                onClick={() => openEditMember(m)}
                              >
                                <Pencil className="w-3.5 h-3.5" />
                                {t('lcEditMember')}
                              </Button>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            {activeSection === 'contacts' && (
              <Card className="border border-border/60 shadow-soft animate-fade-in">
                <CardHeader>
                  <CardTitle className="font-display">{t('lcContactsTitle')}</CardTitle>
                  <CardDescription>{t('lcContactsDesc', { term: studentTerm })}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  {contactRequests.length === 0 ? (
                    <p className="text-sm text-muted-foreground py-6 text-center">{t('lcNoContacts')}</p>
                  ) : (
                    contactRequests.map((req) => (
                      <div
                        key={req.id}
                        className="rounded-xl border border-border/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold">{req.requester_name}</span>
                            <Badge variant="outline" className="text-xs">
                              {req.requester_gender === 'female' ? t('sister') : t('brother')}
                            </Badge>
                            <span className="text-xs text-muted-foreground">{t('lcRequestedContactFor')}</span>
                            <span className="font-semibold">{req.target_name}</span>
                            <Badge
                              variant={
                                req.status === 'approved'
                                  ? 'default'
                                  : req.status === 'rejected'
                                    ? 'destructive'
                                    : 'secondary'
                              }
                              className="capitalize text-xs"
                            >
                              {req.status}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {t('lcReason')}: {req.reason}
                          </p>
                          {req.requester_university && (
                            <p className="text-xs text-muted-foreground">
                              {req.requester_university}
                              {req.requester_college ? ` · ${req.requester_college}` : ''}
                            </p>
                          )}
                        </div>
                        {req.status === 'pending' && (
                          <div className="flex gap-2 shrink-0">
                            <Button
                              size="sm"
                              variant="outline"
                              className="gap-1"
                              onClick={() => handleContactDecision(req.id, 'approved')}
                            >
                              <Check className="w-4 h-4" /> {t('lcApprove')}
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive gap-1"
                              onClick={() => handleContactDecision(req.id, 'rejected')}
                            >
                              <X className="w-4 h-4" /> {t('lcReject')}
                            </Button>
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </main>

      {/* Edit Member Modal (Debug #2) */}
      <Dialog open={Boolean(editingMember)} onOpenChange={(open) => !open && setEditingMember(null)}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="font-display">{t('lcEditMemberTitle')}</DialogTitle>
            <DialogDescription>{t('lcEditMemberDesc')}</DialogDescription>
          </DialogHeader>
          {editingMember && (
            <form onSubmit={handleSaveMemberEdit} className="space-y-4">
              <div className="space-y-2">
                <Label>{t('lcFullName')}</Label>
                <Input
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className={editErrors.displayName ? 'border-destructive' : ''}
                />
                {editErrors.displayName && (
                  <p className="text-xs text-destructive">{editErrors.displayName}</p>
                )}
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>
                    {t('lcUniLabel')} {!isChief ? t('lcScopedTag') : ''}
                  </Label>
                  <Select
                    value={editUniId}
                    onValueChange={(v) => {
                      setEditUniId(v);
                      setEditCollegeId('none');
                    }}
                    disabled={!isChief}
                  >
                    <SelectTrigger><SelectValue placeholder={t('lcSelectUni')} /></SelectTrigger>
                    <SelectContent>
                      {universities.map((u) => (
                        <SelectItem key={u.id} value={String(u.id)}>
                          {u.name} {u.short_name ? `(${u.short_name})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>
                    {t('lcCollegeLabel')} {!canManageColleges ? t('lcScopedTag') : ''}
                  </Label>
                  <Select
                    value={editCollegeId}
                    onValueChange={setEditCollegeId}
                    disabled={!canManageColleges}
                  >
                    <SelectTrigger className={editErrors.college ? 'border-destructive' : ''}>
                      <SelectValue placeholder={t('lcSelectCollege')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t('unassigned')}</SelectItem>
                      {editScopedColleges.map((c) => (
                        <SelectItem key={c.id} value={String(c.id)}>
                          {c.name} {c.code ? `(${c.code})` : ''}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {editErrors.college && (
                    <p className="text-xs text-destructive">{editErrors.college}</p>
                  )}
                </div>
              </div>

              {editingMember.user_type === 'student' && (
                <>
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t('lcStudentState')}</Label>
                      <Select
                        value={editStatus}
                        onValueChange={(v) => setEditStatus(v as 'active_uni' | 'alumni')}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active_uni">{t('lcActiveStudent')}</SelectItem>
                          <SelectItem value="alumni">{t('lcAlumniStudent')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label>{t('lcStudentRole')}</Label>
                      <Select
                        value={editStatus === 'alumni' ? 'normal' : editRole}
                        onValueChange={(v) => setEditRole(v as 'normal' | 'leader')}
                        disabled={editStatus === 'alumni'}
                      >
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="normal">{t('lcNormalStudent')}</SelectItem>
                          <SelectItem value="leader">{t('lcCollegeLeader')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {isChief &&
                    editingMember.gender === 'male' &&
                    editStatus === 'active_uni' &&
                    editRole === 'leader' &&
                    editCollegeId !== 'none' && (
                      <div className="flex items-center justify-between rounded-xl border bg-emerald-500/5 border-emerald-600/20 p-3.5">
                        <div className="space-y-0.5 pe-3">
                          <Label className="text-sm flex items-center gap-1.5">
                            <Crown className="w-4 h-4 text-emerald-700" />
                            {t('lcGrantUniTop')}
                          </Label>
                          <p className="text-xs text-muted-foreground">{t('lcGrantUniTopDesc')}</p>
                        </div>
                        <Switch checked={editIsUniTop} onCheckedChange={setEditIsUniTop} />
                      </div>
                    )}

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>{t('setProgram')}</Label>
                      <Input
                        value={editProgram}
                        onChange={(e) => setEditProgram(e.target.value)}
                        placeholder={t('setProgramPlaceholder')}
                        className={editErrors.program ? 'border-destructive' : ''}
                      />
                      {editErrors.program && (
                        <p className="text-xs text-destructive">{editErrors.program}</p>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Label>{t('setGradYear')}</Label>
                      <Input
                        type="number"
                        min={1960}
                        max={2040}
                        value={editGradYear}
                        onChange={(e) => setEditGradYear(e.target.value)}
                        placeholder="2025"
                        className={editErrors.graduationYear ? 'border-destructive' : ''}
                      />
                      {editErrors.graduationYear && (
                        <p className="text-xs text-destructive">{editErrors.graduationYear}</p>
                      )}
                    </div>
                  </div>
                </>
              )}

              <div className="space-y-2">
                <Label>{t('setRegion')}</Label>
                <Select value={editRegion} onValueChange={setEditRegion}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">{t('notSpecified')}</SelectItem>
                    {TANZANIA_REGIONS.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>{t('setPhone')}</Label>
                  <Input
                    value={editPhone}
                    onChange={(e) => setEditPhone(e.target.value)}
                    placeholder="+255 700 000 000"
                    className={editErrors.phone ? 'border-destructive' : ''}
                  />
                  {editErrors.phone && (
                    <p className="text-xs text-destructive">{editErrors.phone}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{t('setWhatsapp')}</Label>
                  <Input
                    value={editWhatsapp}
                    onChange={(e) => setEditWhatsapp(e.target.value)}
                    placeholder="+255 700 000 000"
                    className={editErrors.whatsapp ? 'border-destructive' : ''}
                  />
                  {editErrors.whatsapp && (
                    <p className="text-xs text-destructive">{editErrors.whatsapp}</p>
                  )}
                </div>
              </div>

              <DialogFooter className="gap-2">
                <Button type="button" variant="outline" onClick={() => setEditingMember(null)}>
                  {t('cancel')}
                </Button>
                <Button type="submit" disabled={savingEdit}>
                  {savingEdit ? t('saving') : t('saveChanges')}
                </Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
