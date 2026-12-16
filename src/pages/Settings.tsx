import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { api, changeOwnPassword, CollegeItem, hasHtmlTags } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { LockKeyhole, Save } from 'lucide-react';
import { z } from 'zod';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TANZANIA_REGIONS } from '@/lib/tanzaniaRegions';

const phoneRegex = /^[+\d][\d\s\-()]{6,24}$/;
const noHtml = (v?: string) => !v || !hasHtmlTags(v);

const profileSchema = z.object({
  displayName: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100)
    .refine(noHtml, 'HTML tags are not allowed'),
  university: z.string().trim().max(100).refine(noHtml, 'HTML tags are not allowed').optional(),
  program: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  bio: z
    .string()
    .trim()
    .max(500, 'Bio must be 500 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
  current_location: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  organization: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  workplace: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  position: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
  profession: z.string().trim().max(120).refine(noHtml, 'HTML tags are not allowed').optional(),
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
    .refine((v) => !v || phoneRegex.test(v), 'Enter a valid phone number (e.g. +255 700 000 000)'),
  whatsapp: z
    .string()
    .trim()
    .optional()
    .refine((v) => !v || phoneRegex.test(v), 'Enter a valid WhatsApp number (e.g. +255 700 000 000)'),
});

export default function Settings() {
  const navigate = useNavigate();
  const { user, loading: authLoading, refreshUser } = useAuth();
  const { t } = useLanguage();
  const [saving, setSaving] = useState(false);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);

  const [displayName, setDisplayName] = useState('');
  const [university, setUniversity] = useState('');
  const [program, setProgram] = useState('');
  const [bio, setBio] = useState('');
  const [collegeId, setCollegeId] = useState<string>('none');
  const [gender, setGender] = useState<string>('');
  const [maritalStatus, setMaritalStatus] = useState<string>('');
  const [currentStatus, setCurrentStatus] = useState<string>('none');
  const [workplace, setWorkplace] = useState('');
  const [region, setRegion] = useState('');
  const [currentLocation, setCurrentLocation] = useState('');
  const [organization, setOrganization] = useState('');
  const [position, setPosition] = useState('');
  const [profession, setProfession] = useState('');
  const [graduationYear, setGraduationYear] = useState<string>('');
  const [contactVisible, setContactVisible] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Change password state
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [pwdErrors, setPwdErrors] = useState<{ newPassword?: string; confirmPassword?: string }>({});
  const [savingPwd, setSavingPwd] = useState(false);

  useEffect(() => {
    api.get<CollegeItem[]>('/colleges/').then(setColleges).catch(() => setColleges([]));
  }, []);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || user.username || '');
      setUniversity(user.university_name || user.university || '');
      setProgram(user.program || '');
      setBio(user.bio || '');
      setCollegeId(user.college ? String(user.college) : 'none');
      setGender(user.gender || '');
      setMaritalStatus(user.marital_status || '');
      setCurrentStatus(user.current_status || 'none');
      setWorkplace(user.workplace || '');
      setRegion(user.region || '');
      setCurrentLocation(user.current_location || '');
      setOrganization(user.organization || '');
      setPosition(user.position || '');
      setProfession(user.profession || '');
      setGraduationYear(user.graduation_year ? String(user.graduation_year) : '');
      setContactVisible(!!user.contact_visible);
      setPhone(user.phone_number || '');
      setWhatsapp(user.whatsapp || '');
    }
  }, [user]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    const parsed = profileSchema.safeParse({
      displayName,
      university,
      program,
      bio,
      current_location: currentLocation,
      organization,
      workplace,
      position,
      profession,
      graduationYear,
      phone,
      whatsapp,
    });

    const nextErrors: Record<string, string> = {};
    if (!parsed.success) {
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrors[key]) nextErrors[key] = err.message;
      });
    }
    if (maritalStatus !== 'single' && maritalStatus !== 'married') {
      nextErrors.marital_status = t('setMaritalErr');
    }
    if (currentStatus === 'employed' && !workplace.trim()) {
      nextErrors.workplace = t('setWorkplaceReqErr');
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      if (nextErrors.marital_status) {
        toast.error(t('setMaritalToastErr'));
      }
      return;
    }
    setErrors({});

    if (!user) {
      toast.info(t('feedSignInToast'));
      navigate('/');
      return;
    }

    setSaving(true);

    try {
      const isNormalStudent = user.user_type === 'student' && !user.is_leader && !user.is_admin;
      const payload: Record<string, unknown> = {
        display_name: displayName.trim(),
        bio: bio.trim(),
        marital_status: maritalStatus,
        current_status: currentStatus === 'none' ? '' : currentStatus,
        workplace: workplace.trim(),
        region: region === 'none' ? '' : region,
        current_location: currentLocation.trim(),
        organization: organization.trim(),
        position: position.trim(),
        profession: profession.trim(),
        graduation_year: graduationYear ? parseInt(graduationYear, 10) : null,
        contact_visible: contactVisible,
        phone_number: phone.trim(),
        whatsapp: whatsapp.trim(),
      };
      if (user.user_type === 'student') {
        payload.program = program.trim();
      }
      if (!isNormalStudent) {
        payload.university = university.trim();
        if (user.user_type === 'student') {
          payload.college = collegeId === 'none' ? null : Number(collegeId);
        }
      }
      if (!user.gender && gender) {
        payload.gender = gender;
      }

      await api.patch('/me/', payload);
      await refreshUser();
      toast.success(t('setUpdatedToast'));
    } catch (error: unknown) {
      toast.error(error instanceof Error ? error.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    const nextErrs: { newPassword?: string; confirmPassword?: string } = {};
    if (newPassword.length < 6) {
      nextErrs.newPassword = t('pwdMinErr');
    }
    if (newPassword !== confirmPassword) {
      nextErrs.confirmPassword = t('pwdMatchErr');
    }
    if (Object.keys(nextErrs).length > 0) {
      setPwdErrors(nextErrs);
      return;
    }
    setPwdErrors({});
    setSavingPwd(true);
    try {
      await changeOwnPassword(newPassword);
      setNewPassword('');
      setConfirmPassword('');
      await refreshUser();
      toast.success(t('pwdUpdatedToast'));
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Failed to update password');
    } finally {
      setSavingPwd(false);
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4 space-y-4">
          <Skeleton className="h-10 w-48" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  const isLockedStudent = Boolean(user && user.user_type === 'student' && !user.is_leader && !user.is_admin);
  const lockedCollegeDisplay = user?.college_name
    ? user.college_code
      ? `${user.college_code} — ${user.college_name}`
      : user.college_name
    : t('unassigned');
  const userInitials = (user?.display_name || user?.username || 'U')
    .split(' ')
    .filter(Boolean)
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4 space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-display font-bold mb-1.5">{t('setTitle')}</h1>
          <p className="text-sm sm:text-base text-muted-foreground">{t('setSubtitle')}</p>
        </div>

        {!user ? (
          <Card className="border border-border/60 shadow-soft">
            <CardContent className="py-10 text-center space-y-4">
              <p className="text-muted-foreground">{t('profSignInToView')}</p>
              <Button onClick={() => navigate('/')}>{t('signIn')}</Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid lg:grid-cols-[320px_minmax(0,1fr)] gap-6 items-start">
            {/* Left/Start column: Account Summary + Security Card */}
            <div className="space-y-6 lg:sticky lg:top-20">
              <Card className="border border-border/60 shadow-soft animate-fade-in">
                <CardContent className="p-5 space-y-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="h-12 w-12 shrink-0 border border-border/60">
                      <AvatarFallback className="bg-primary text-primary-foreground font-semibold">
                        {userInitials}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{user.display_name || user.username}</p>
                      {user.email && (
                        <p className="text-xs text-muted-foreground truncate">{user.email}</p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 flex-wrap pt-2 border-t border-border/50">
                    <RoleBadge
                      role={user.role}
                      gender={user.gender}
                      isUniversityLeader={user.is_university_leader}
                      canManageInstitutions={user.can_manage_institutions}
                      isFormerLeader={user.is_former_leader}
                    />
                    {user.university_name && (
                      <Badge variant="outline">{user.university_short_name || user.university_name}</Badge>
                    )}
                    {user.college_name && (
                      <Badge variant="outline">{user.college_code || user.college_name}</Badge>
                    )}
                    {user.student_status && (
                      <Badge variant="secondary">
                        {user.student_status === 'active_uni' ? t('lcActiveStudent') : t('lcAlumniStudent')}
                      </Badge>
                    )}
                  </div>
                </CardContent>
              </Card>

              <Card className="border border-border/60 shadow-soft animate-fade-in">
                <CardHeader className="pb-3">
                  <CardTitle className="font-display flex items-center gap-2 text-base">
                    <LockKeyhole className="w-4 h-4 text-primary shrink-0" />
                    {t('setSecurityTitle')}
                  </CardTitle>
                  <CardDescription className="text-xs">{t('setSecurityDesc')}</CardDescription>
                </CardHeader>
                <CardContent>
                  <form onSubmit={handlePasswordChange} className="space-y-3.5">
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-new-pwd">{t('pwdNewLabel')}</Label>
                      <Input
                        id="settings-new-pwd"
                        type="password"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        placeholder={t('pwdNewPlaceholder')}
                        className={pwdErrors.newPassword ? 'border-destructive' : ''}
                      />
                      {pwdErrors.newPassword && (
                        <p className="text-xs text-destructive">{pwdErrors.newPassword}</p>
                      )}
                    </div>
                    <div className="space-y-1.5">
                      <Label htmlFor="settings-confirm-pwd">{t('pwdConfirmLabel')}</Label>
                      <Input
                        id="settings-confirm-pwd"
                        type="password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder={t('pwdConfirmPlaceholder')}
                        className={pwdErrors.confirmPassword ? 'border-destructive' : ''}
                      />
                      {pwdErrors.confirmPassword && (
                        <p className="text-xs text-destructive">{pwdErrors.confirmPassword}</p>
                      )}
                    </div>
                    <Button type="submit" variant="outline" className="w-full" disabled={savingPwd}>
                      {savingPwd ? t('pwdSavingBtn') : t('pwdSaveBtn')}
                    </Button>
                  </form>
                </CardContent>
              </Card>
            </div>

            {/* Right/Main column: Profile Information Form */}
            <Card className="border border-border/60 shadow-soft animate-fade-in min-w-0">
              <CardHeader>
                <CardTitle className="font-display text-xl">{t('setSectionTitle')}</CardTitle>
                <CardDescription>{t('setSectionDesc')}</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleSave} className="space-y-6">
                  <div className="space-y-2">
                    <Label htmlFor="displayName">{t('setDisplayName')}</Label>
                    <Input
                      id="displayName"
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={t('setDisplayName')}
                      className={errors.displayName ? 'border-destructive' : ''}
                    />
                    {errors.displayName && (
                      <p className="text-xs text-destructive">{errors.displayName}</p>
                    )}
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4 items-start">
                    <div className="space-y-2">
                      <Label>
                        {t('setGender')} {user.gender ? t('setLocked') : ''}
                      </Label>
                      <Select value={gender} onValueChange={setGender} disabled={!!user.gender}>
                        <SelectTrigger><SelectValue placeholder={t('setSelectGender')} /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="male">{t('setMaleOpt')}</SelectItem>
                          <SelectItem value="female">{t('setFemaleOpt')}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>
                        {t('setMaritalStatus')} <span className="text-destructive">*</span>
                      </Label>
                      <Select
                        value={maritalStatus}
                        onValueChange={(v) => {
                          setMaritalStatus(v);
                          setErrors((prev) => ({ ...prev, marital_status: '' }));
                        }}
                      >
                        <SelectTrigger className={errors.marital_status ? 'border-destructive' : ''}>
                          <SelectValue placeholder={t('setMaritalPlaceholder')} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="single">{t('single')}</SelectItem>
                          <SelectItem value="married">{t('married')}</SelectItem>
                        </SelectContent>
                      </Select>
                      {errors.marital_status && (
                        <p className="text-xs text-destructive">{errors.marital_status}</p>
                      )}
                    </div>
                  </div>

                  {user.user_type === 'student' && (
                    <div className="space-y-2">
                      <Label>
                        {t('setCollegeCategory')} {isLockedStudent ? t('setLockedByLeader') : ''}
                      </Label>
                      {isLockedStudent ? (
                        <Input value={lockedCollegeDisplay} disabled />
                      ) : (
                        <Select value={collegeId} onValueChange={setCollegeId}>
                          <SelectTrigger><SelectValue placeholder={t('setSelectCollege')} /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">{t('unassigned')}</SelectItem>
                            {colleges.map((c) => (
                              <SelectItem key={c.id} value={String(c.id)}>
                                {c.name} {c.code ? `(${c.code})` : ''}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    </div>
                  )}

                  <div
                    className={
                      user.user_type === 'student'
                        ? 'grid sm:grid-cols-2 gap-4 items-end'
                        : 'grid gap-4'
                    }
                  >
                    <div className="space-y-2">
                      <Label htmlFor="university">
                        {t('setUniversity')} {isLockedStudent ? t('setLockedByLeader') : ''}
                      </Label>
                      <Input
                        id="university"
                        value={university}
                        onChange={(e) => setUniversity(e.target.value)}
                        placeholder={t('setUniPlaceholder')}
                        disabled={isLockedStudent}
                      />
                    </div>
                    {user.user_type === 'student' && (
                      <div className="space-y-2">
                        <Label htmlFor="program">{t('setProgram')}</Label>
                        <Input
                          id="program"
                          value={program}
                          onChange={(e) => setProgram(e.target.value)}
                          placeholder={t('setProgramPlaceholder')}
                          className={errors.program ? 'border-destructive' : ''}
                        />
                        {errors.program && (
                          <p className="text-xs text-destructive">{errors.program}</p>
                        )}
                      </div>
                    )}
                  </div>

                <div className="space-y-2">
                  <Label htmlFor="bio">{t('setBio')}</Label>
                  <Textarea
                    id="bio"
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    placeholder={t('setBioPlaceholder')}
                    rows={4}
                    maxLength={500}
                    className={errors.bio ? 'border-destructive' : ''}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{t('setCharsCount', { count: bio.length })}</span>
                    {errors.bio && <span className="text-destructive">{errors.bio}</span>}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('setCurrentStatus')}</Label>
                    <Select
                      value={currentStatus || 'none'}
                      onValueChange={(v) => {
                        setCurrentStatus(v);
                        if (v !== 'employed') {
                          setErrors((prev) => ({ ...prev, workplace: '' }));
                        }
                      }}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('notSpecified')}</SelectItem>
                        <SelectItem value="studying">{t('setStatusStudying')}</SelectItem>
                        <SelectItem value="employed">{t('setStatusEmployed')}</SelectItem>
                        <SelectItem value="self_employed">{t('setStatusSelfEmployed')}</SelectItem>
                        <SelectItem value="seeking">{t('setStatusSeeking')}</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="workplace">
                      {t('setWorkplace')}
                      {currentStatus === 'employed' && <span className="text-destructive"> *</span>}
                    </Label>
                    <Input
                      id="workplace"
                      value={workplace}
                      onChange={(e) => {
                        setWorkplace(e.target.value);
                        if (errors.workplace) setErrors((prev) => ({ ...prev, workplace: '' }));
                      }}
                      placeholder={t('setWorkplacePlaceholder')}
                      className={errors.workplace ? 'border-destructive' : ''}
                    />
                    {errors.workplace && (
                      <p className="text-xs text-destructive">{errors.workplace}</p>
                    )}
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>{t('setRegion')}</Label>
                    <Select
                      value={region || 'none'}
                      onValueChange={(v) => setRegion(v === 'none' ? '' : v)}
                    >
                      <SelectTrigger><SelectValue placeholder={t('setRegionPlaceholder')} /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">{t('notSpecified')}</SelectItem>
                        {TANZANIA_REGIONS.map((r) => (
                          <SelectItem key={r} value={r}>{r}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="current_location">{t('setAreaLocation')}</Label>
                    <Input
                      id="current_location"
                      value={currentLocation}
                      onChange={(e) => setCurrentLocation(e.target.value)}
                      placeholder={t('setAreaPlaceholder')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="graduation_year">{t('setGradYear')}</Label>
                    <Input
                      id="graduation_year"
                      type="number"
                      min={1960}
                      max={2040}
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2025"
                      className={errors.graduationYear ? 'border-destructive' : ''}
                    />
                    {errors.graduationYear && (
                      <p className="text-xs text-destructive">{errors.graduationYear}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="organization">{t('setOrg')}</Label>
                    <Input
                      id="organization"
                      value={organization}
                      onChange={(e) => setOrganization(e.target.value)}
                      placeholder={t('setOrgPlaceholder')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="position">{t('setPosition')}</Label>
                    <Input
                      id="position"
                      value={position}
                      onChange={(e) => setPosition(e.target.value)}
                      placeholder={t('setPositionPlaceholder')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="profession">{t('setProfession')}</Label>
                    <Input
                      id="profession"
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      placeholder={t('setProfessionPlaceholder')}
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
                  <div className="flex items-center justify-between gap-4">
                    <div>
                      <Label className="text-base">{t('setContactVisTitle')}</Label>
                      <p className="text-sm text-muted-foreground">{t('setContactVisDesc')}</p>
                    </div>
                    <Switch checked={contactVisible} onCheckedChange={setContactVisible} />
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="phone">{t('setPhone')}</Label>
                    <Input
                      id="phone"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+255 700 000 000"
                      className={errors.phone ? 'border-destructive' : ''}
                    />
                    {errors.phone && (
                      <p className="text-xs text-destructive">{errors.phone}</p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">{t('setWhatsapp')}</Label>
                    <Input
                      id="whatsapp"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+255 700 000 000"
                      className={errors.whatsapp ? 'border-destructive' : ''}
                    />
                    {errors.whatsapp && (
                      <p className="text-xs text-destructive">{errors.whatsapp}</p>
                    )}
                  </div>
                </div>

                <div className="pt-2">
                  <Button type="submit" disabled={saving} className="gap-2">
                    <Save className="w-4 h-4" />
                    {saving ? t('saving') : t('saveChanges')}
                  </Button>
                </div>
              </form>
              </CardContent>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
}
