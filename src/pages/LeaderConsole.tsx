import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateGender, translateMarital } from '@/lib/i18n';
import {
  api,
  CollegeItem,
  ContactRequestItem,
  downloadBatchTemplate,
  UniversityItem,
  uploadBatchFile,
  UserProfile,
} from '@/lib/api';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import {
  Building2,
  Check,
  Crown,
  Download,
  FileSpreadsheet,
  GraduationCap,
  Landmark,
  Phone,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  UserPlus,
  Users,
  X,
} from 'lucide-react';

export default function LeaderConsole() {
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { lang, t } = useLanguage();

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
  const [submittingMember, setSubmittingMember] = useState(false);

  // Add College form state
  const [collegeUniId, setCollegeUniId] = useState<string>('');
  const [collegeName, setCollegeName] = useState('');
  const [collegeCode, setCollegeCode] = useState('');
  const [collegeDesc, setCollegeDesc] = useState('');
  const [submittingCollege, setSubmittingCollege] = useState(false);

  // Add University form state (Chief Leader from CIVE / Admin)
  const [uniName, setUniName] = useState('');
  const [uniShort, setUniShort] = useState('');
  const [uniCity, setUniCity] = useState('');
  const [submittingUni, setSubmittingUni] = useState(false);

  // Handover on graduation state
  const [successorId, setSuccessorId] = useState<string>('');
  const [handingOver, setHandingOver] = useState(false);

  // Batch Excel upload state
  const [batchFile, setBatchFile] = useState<File | null>(null);
  const [uploadingBatch, setUploadingBatch] = useState(false);
  const [batchResult, setBatchResult] = useState<{
    created_count: number;
    error_count: number;
    created: { row: number; display_name: string; email: string; role: string }[];
    errors: { row: number; email: string; error: string }[];
  } | null>(null);

  const isChief = !!user?.can_manage_institutions;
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
    }
  }, [isMaleLeaderSelectingFemale, userType, studentStatus, studentRole]);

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
    if (!collegeName.trim()) return;
    setSubmittingCollege(true);
    try {
      await api.post('/colleges/', {
        university: collegeUniId ? Number(collegeUniId) : user?.university_id,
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
    if (!uniName.trim()) return;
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

  const handleMemberPatch = async (memberId: string, patch: Record<string, unknown>) => {
    try {
      await api.patch(`/leader/members/${memberId}/`, patch);
      toast.success('Member updated');
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Update failed');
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

  const handleBatchUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!batchFile) {
      toast.error('Please select an Excel (.xlsx) or CSV file first.');
      return;
    }
    setUploadingBatch(true);
    setBatchResult(null);
    try {
      const data = await uploadBatchFile(batchFile);
      setBatchResult(data);
      toast.success(`Added ${data.created_count} member(s)${data.error_count ? ` (${data.error_count} skipped)` : ''}`);
      setBatchFile(null);
      await loadData();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Batch upload failed');
    } finally {
      setUploadingBatch(false);
    }
  };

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
          <Card className="border-0 shadow-soft text-center">
            <CardContent className="py-10 space-y-4">
              <ShieldCheck className="w-10 h-10 text-muted-foreground mx-auto" />
              <h2 className="text-xl font-display font-bold">{t('lcAccessRestricted')}</h2>
              <p className="text-sm text-muted-foreground">{t('lcOnlyLeaders')}</p>
              <Button onClick={() => navigate(user ? '/dashboard' : '/auth')}>
                {user ? t('lcBackToDash') : t('signIn')}
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const students = members.filter((m) => m.user_type === 'student');
  const ustadhs = members.filter((m) => m.user_type === 'ustadh');
  const scopedColleges = universityId
    ? colleges.filter((c) => String(c.university) === universityId)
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

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-5 sm:py-8 px-3 sm:px-4 space-y-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-6 h-6 text-primary shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-display font-bold">{t('lcTitle')}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-2 mt-2">
            <Badge variant="outline" className="gap-1">
              <Landmark className="w-3.5 h-3.5 shrink-0" />
              {user.university_name || t('dirAllUniversities')}
            </Badge>
            {user.college_name && (
              <Badge variant="outline" className="gap-1">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                {user.college_code ? `${user.college_code} — ${user.college_name}` : user.college_name}
              </Badge>
            )}
            <Badge variant="secondary" className="whitespace-normal text-start h-auto py-1">
              {tierDescription}
            </Badge>
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <Card className="border-0 shadow-soft">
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
          <Card className="border-0 shadow-soft">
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
          <Card className="border-0 shadow-soft">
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

        <Tabs defaultValue="onboard" className="space-y-6">
          <TabsList className="flex flex-wrap w-full h-auto justify-start gap-1.5 p-1.5">
            <TabsTrigger value="onboard" className="gap-1.5 text-xs sm:text-sm">
              <UserPlus className="w-4 h-4 shrink-0" />{' '}
              {t('lcTabOnboard', { students: studentTerm, teachers: teacherTerm })}
            </TabsTrigger>
            <TabsTrigger value="batch" className="gap-1.5 text-xs sm:text-sm">
              <FileSpreadsheet className="w-4 h-4 shrink-0" /> {t('lcTabBatch')}
            </TabsTrigger>
            <TabsTrigger value="colleges" className="gap-1.5 text-xs sm:text-sm">
              <Building2 className="w-4 h-4 shrink-0" /> {t('lcTabColleges')}
            </TabsTrigger>
            <TabsTrigger value="manage" className="gap-1.5 text-xs sm:text-sm">
              <Users className="w-4 h-4 shrink-0" /> {t('lcTabManage')}
            </TabsTrigger>
            <TabsTrigger value="contacts" className="gap-1.5 text-xs sm:text-sm">
              <Phone className="w-4 h-4 shrink-0" /> {t('lcTabContacts')}
              {contactRequests.filter((r) => r.status === 'pending').length > 0 && (
                <Badge variant="secondary" className="ms-1">
                  {contactRequests.filter((r) => r.status === 'pending').length}
                </Badge>
              )}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="onboard">
            <Card className="border-0 shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">
                  {t('lcRegTitle', { term: userType === 'ustadh' ? teacherTerm : studentTerm })}
                </CardTitle>
                <CardDescription>
                  {isChief
                    ? 'As Chief Leader (UDOM → CIVE), you can register members across universities and appoint ONE Male College Leader as Top University Leader per university.'
                    : isUniTop
                      ? `As University Top Leader of ${user.university_name}, you can add both Male & Female College Leaders, Students, and Ustadh/Ustadhat across all colleges in your university.`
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
                    <div className="rounded-lg border bg-amber-500/10 border-amber-500/30 p-3 text-xs text-amber-900 dark:text-amber-200">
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
                        {t('lcCollegeLabel')} {isCollegeScoped ? t('lcScopedTag') : ''}
                      </Label>
                      <Select
                        value={collegeId}
                        onValueChange={setCollegeId}
                        disabled={isCollegeScoped}
                      >
                        <SelectTrigger><SelectValue placeholder={t('lcSelectCollege')} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">{t('unassigned')}</SelectItem>
                          {scopedColleges.map((c) => (
                            <SelectItem key={c.id} value={String(c.id)}>
                              {c.name} {c.code ? `(${c.code})` : ''}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {isChief && userType === 'student' && studentStatus === 'active_uni' && studentRole === 'leader' && (
                    <div className="flex items-center justify-between rounded-lg border bg-emerald-500/5 border-emerald-600/20 p-4">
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
                        onChange={(e) => setDisplayName(e.target.value)}
                        placeholder={t('lcFullName')}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('lcEmail')}</Label>
                      <Input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="member@university.edu"
                        required
                      />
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
                        />
                      </div>
                    )}
                  </div>

                  <p className="text-xs text-muted-foreground">{t('lcTempPwdNote')}</p>

                  <Button type="submit" disabled={submittingMember} className="gap-2">
                    <UserPlus className="w-4 h-4" />
                    {submittingMember
                      ? t('lcRegistering')
                      : t('lcAddBtn', { term: userType === 'ustadh' ? teacherTerm : studentTerm })}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="batch" className="space-y-6">
            <Card className="border-0 shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">{t('lcBatchTitle')}</CardTitle>
                <CardDescription>{t('lcBatchDesc')}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="rounded-lg border bg-muted/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <p className="font-medium text-sm">{t('lcBatchStep1')}</p>
                    <p className="text-xs text-muted-foreground">{t('lcBatchStep1Desc')}</p>
                  </div>
                  <Button type="button" variant="outline" onClick={handleDownloadTemplate} className="gap-2 shrink-0">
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
                      onChange={(e) => setBatchFile(e.target.files?.[0] || null)}
                    />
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
                      <div className="rounded-lg border border-destructive/30 bg-destructive/5 p-3 space-y-1.5 text-xs">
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
          </TabsContent>

          <TabsContent value="colleges" className="space-y-6">
            {isChief && (
              <Card className="border-0 shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display">{t('lcAddUniTitle')}</CardTitle>
                  <CardDescription>{t('lcAddUniDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleCreateUniversity} className="grid sm:grid-cols-4 gap-3 items-end">
                    <div className="space-y-2 sm:col-span-2">
                      <Label>{t('lcUniName')}</Label>
                      <Input
                        value={uniName}
                        onChange={(e) => setUniName(e.target.value)}
                        placeholder={t('lcUniName')}
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('lcShortName')}</Label>
                      <Input
                        value={uniShort}
                        onChange={(e) => setUniShort(e.target.value)}
                        placeholder="UDSM"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>{t('lcCity')}</Label>
                      <Input
                        value={uniCity}
                        onChange={(e) => setUniCity(e.target.value)}
                        placeholder="Dar es Salaam"
                      />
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
                <Card key={u.id} className="border-0 shadow-soft">
                  <CardContent className="p-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-display font-semibold">{u.name}</span>
                      {u.short_name && <Badge variant="outline">{u.short_name}</Badge>}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {u.city ? `${u.city} · ` : ''}{u.college_count} {t('lcColleges')} · {u.member_count} {t('students')}
                    </p>
                    <div className="pt-1">
                      <Badge variant={u.university_leader_name ? 'default' : 'secondary'} className="text-xs gap-1">
                        <Crown className="w-3 h-3" />
                        {t('lcTopUniLeader')}: {u.university_leader_name || t('lcNotAssignedYet')}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            {canManageColleges && (
              <Card className="border-0 shadow-soft">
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
                      <Select
                        value={collegeUniId}
                        onValueChange={setCollegeUniId}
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
                    <div className="grid sm:grid-cols-3 gap-4">
                      <div className="space-y-2 sm:col-span-2">
                        <Label>{t('lcCollegeName')}</Label>
                        <Input
                          value={collegeName}
                          onChange={(e) => setCollegeName(e.target.value)}
                          placeholder={t('lcCollegeName')}
                          required
                        />
                      </div>
                      <div className="space-y-2">
                        <Label>{t('lcShortCode')}</Label>
                        <Input
                          value={collegeCode}
                          onChange={(e) => setCollegeCode(e.target.value)}
                          placeholder="CoICT"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>{t('lcDescOpt')}</Label>
                      <Textarea
                        value={collegeDesc}
                        onChange={(e) => setCollegeDesc(e.target.value)}
                        rows={2}
                        placeholder={t('lcDescOpt')}
                      />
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
                <Card key={col.id} className="border-0 shadow-soft">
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
                          {t('lcFemaleLeaderStatus', { s: col.has_female_leader ? t('lcAssigned') : t('lcNeeded') })}
                        </Badge>
                      </div>
                    </div>
                    {canManageColleges && (
                      <Button
                        size="icon"
                        variant="ghost"
                        className="text-destructive"
                        onClick={() => handleDeleteCollege(col.id)}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          <TabsContent value="manage" className="space-y-6">
            {user.user_type === 'student' && user.student_status === 'active_uni' && (
              <Card className="border-primary/20 shadow-soft">
                <CardHeader>
                  <CardTitle className="font-display text-lg">{t('lcHandoverTitle')}</CardTitle>
                  <CardDescription>{t('lcHandoverDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handleHandover} className="flex flex-col sm:flex-row gap-3 items-end">
                    <div className="space-y-2 flex-1 w-full">
                      <Label>{t('lcSelectSuccessor')}</Label>
                      <Select value={successorId} onValueChange={setSuccessorId}>
                        <SelectTrigger><SelectValue placeholder={t('lcChooseEligible')} /></SelectTrigger>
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

            <h2 className="text-xl font-display font-semibold">
              {t('lcScopedMembersHeading', { n: students.length, term: studentTerm })}
            </h2>
            <div className="space-y-3">
              {students.length === 0 ? (
                <Card className="border-dashed border-2">
                  <CardContent className="py-8 text-center text-muted-foreground text-sm">
                    {t('lcNoStudentsScope')}
                  </CardContent>
                </Card>
              ) : (
                students.map((s) => (
                  <Card key={s.id} className="border-0 shadow-soft">
                    <CardContent className="p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">{s.display_name || s.username}</span>
                          <RoleBadge
                            role={s.role}
                            gender={s.gender}
                            isUniversityLeader={s.is_university_leader}
                            canManageInstitutions={s.can_manage_institutions}
                          />
                          {s.university_name && (
                            <Badge variant="outline">{s.university_short_name || s.university_name}</Badge>
                          )}
                          {s.college_name && (
                            <Badge variant="outline">{s.college_code || s.college_name}</Badge>
                          )}
                          <Badge variant="secondary">
                            {translateGender(s.gender, lang)}
                            {s.marital_status ? ` · ${translateMarital(s.marital_status, lang)}` : ''}
                          </Badge>
                        </div>
                        <p className="text-xs text-muted-foreground">{s.email}</p>
                      </div>

                      <div className="flex flex-wrap gap-2 items-center">
                        <Select
                          value={s.student_status || 'active_uni'}
                          onValueChange={(v) => handleMemberPatch(s.id, { student_status: v })}
                        >
                          <SelectTrigger className="w-full sm:w-36 h-9 text-xs"><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="active_uni">{t('lcActiveUniShort')}</SelectItem>
                            <SelectItem value="alumni">{t('lcAlumniShort')}</SelectItem>
                          </SelectContent>
                        </Select>

                        {s.student_status === 'active_uni' && (
                          <Select
                            value={s.student_role || 'normal'}
                            onValueChange={(v) => handleMemberPatch(s.id, { student_role: v })}
                          >
                            <SelectTrigger className="w-full sm:w-36 h-9 text-xs"><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="normal">{t('lcNormalStudent')}</SelectItem>
                              <SelectItem value="leader">{t('lcCollegeLeader')}</SelectItem>
                            </SelectContent>
                          </Select>
                        )}

                        {isChief &&
                          s.student_status === 'active_uni' &&
                          s.student_role === 'leader' &&
                          s.gender === 'male' &&
                          s.college && (
                            <Button
                              size="sm"
                              variant={s.is_university_leader ? 'secondary' : 'outline'}
                              className="h-9 text-xs gap-1"
                              onClick={() =>
                                handleMemberPatch(s.id, {
                                  is_university_leader: !s.is_university_leader,
                                })
                              }
                            >
                              <Crown className="w-3.5 h-3.5" />
                              {s.is_university_leader ? t('lcRevokeUniTop') : t('lcMakeUniTop')}
                            </Button>
                          )}
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>

          <TabsContent value="contacts" className="space-y-4">
            <Card className="border-0 shadow-soft">
              <CardHeader>
                <CardTitle className="font-display">{t('lcContactsTitle')}</CardTitle>
                <CardDescription>{t('lcContactsDesc', { term: studentTerm })}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {contactRequests.length === 0 ? (
                  <p className="text-sm text-muted-foreground py-6 text-center">
                    {t('lcNoContacts')}
                  </p>
                ) : (
                  contactRequests.map((req) => (
                    <div
                      key={req.id}
                      className="rounded-lg border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-semibold">{req.requester_name}</span>
                          <Badge variant="outline" className="text-xs">
                            {translateGender(req.requester_gender, lang)}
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
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}
