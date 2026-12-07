import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { api, CollegeItem } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { z } from 'zod';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { TANZANIA_REGIONS } from '@/lib/tanzaniaRegions';

const profileSchema = z.object({
  displayName: z.string().trim().min(2, 'Name must be at least 2 characters').max(100),
  university: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(500).optional(),
  current_location: z.string().trim().max(120).optional(),
  organization: z.string().trim().max(120).optional(),
  position: z.string().trim().max(120).optional(),
  profession: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  whatsapp: z.string().trim().max(40).optional(),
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

  useEffect(() => {
    api.get<CollegeItem[]>('/colleges/').then(setColleges).catch(() => setColleges([]));
  }, []);

  useEffect(() => {
    if (user) {
      setDisplayName(user.display_name || user.username || '');
      setUniversity(user.university || '');
      setProgram(user.program || '');
      setBio(user.bio || '');
      setCollegeId(user.college ? String(user.college) : 'none');
      setGender(user.gender || '');
      setMaritalStatus(user.marital_status || '');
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

    try {
      profileSchema.parse({
        displayName,
        university,
        bio,
        current_location: currentLocation,
        organization,
        position,
        profession,
        phone,
        whatsapp,
      });
      if (maritalStatus !== 'single' && maritalStatus !== 'married') {
        setErrors({ marital_status: t('setMaritalErr') });
        toast.error(t('setMaritalToastErr'));
        return;
      }
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string, string> = {};
        error.errors.forEach((err) => {
          newErrors[String(err.path[0])] = err.message;
        });
        setErrors(newErrors);
        return;
      }
    }

    if (!user) {
      toast.info(t('feedSignInToast'));
      navigate('/auth');
      return;
    }

    setSaving(true);

    try {
      const isNormalStudent = user.user_type === 'student' && !user.is_leader;
      const payload: Record<string, unknown> = {
        display_name: displayName.trim(),
        program: program.trim(),
        bio: bio.trim(),
        marital_status: maritalStatus,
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

  if (authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-2xl py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container max-w-2xl py-6 sm:py-8 px-3 sm:px-4">
        <Card className="border-0 shadow-soft animate-fade-in">
          <CardHeader>
            <CardTitle className="font-display">{t('setTitle')}</CardTitle>
            <CardDescription>{t('setSectionDesc')}</CardDescription>
          </CardHeader>
          <CardContent>
            {!user ? (
              <div className="py-6 text-center space-y-4">
                <p className="text-muted-foreground">{t('profSignInToView')}</p>
                <Button onClick={() => navigate('/auth')}>{t('signIn')}</Button>
              </div>
            ) : (
              <form onSubmit={handleSave} className="space-y-6">
                <div className="rounded-lg border bg-muted/30 p-3.5 flex items-center justify-between flex-wrap gap-2">
                  <div className="flex items-center gap-2 flex-wrap">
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
                    {user.student_status && (
                      <Badge variant="secondary">
                        {user.student_status === 'active_uni' ? t('lcActiveStudent') : t('lcAlumniStudent')}
                      </Badge>
                    )}
                  </div>
                </div>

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
                    <p className="text-sm text-destructive">{errors.displayName}</p>
                  )}
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>
                      {t('setGender')} {user.gender ? t('setLocked') : ''}
                    </Label>
                    <Select
                      value={gender}
                      onValueChange={setGender}
                      disabled={!!user.gender}
                    >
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
                      <SelectTrigger><SelectValue placeholder={t('setMaritalPlaceholder')} /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="single">{t('single')}</SelectItem>
                        <SelectItem value="married">{t('married')}</SelectItem>
                      </SelectContent>
                    </Select>
                    {errors.marital_status && (
                      <p className="text-sm text-destructive">{errors.marital_status}</p>
                    )}
                  </div>
                </div>

                {user.user_type === 'student' && (
                  <div className="space-y-2">
                    <Label>
                      {t('setCollegeCategory')} {!user.is_leader ? t('setLockedByLeader') : ''}
                    </Label>
                    <Select
                      value={collegeId}
                      onValueChange={setCollegeId}
                      disabled={!user.is_leader}
                    >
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
                  </div>
                )}

                <div className={user.user_type === 'student' ? 'grid sm:grid-cols-2 gap-4' : 'grid gap-4'}>
                  <div className="space-y-2">
                    <Label htmlFor="university">
                      {t('setUniversity')} {user.user_type === 'student' && !user.is_leader ? t('setLockedByLeader') : ''}
                    </Label>
                    <Input
                      id="university"
                      value={university}
                      onChange={(e) => setUniversity(e.target.value)}
                      placeholder={t('setUniPlaceholder')}
                      disabled={user.user_type === 'student' && !user.is_leader}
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
                      />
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
                  />
                  <p className="text-sm text-muted-foreground">
                    {t('setCharsCount', { count: bio.length })}
                  </p>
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
                      value={graduationYear}
                      onChange={(e) => setGraduationYear(e.target.value)}
                      placeholder="2025"
                    />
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
                  <div className="space-y-2 sm:col-span-2">
                    <Label htmlFor="profession">{t('setProfession')}</Label>
                    <Input
                      id="profession"
                      value={profession}
                      onChange={(e) => setProfession(e.target.value)}
                      placeholder={t('setProfessionPlaceholder')}
                    />
                  </div>
                </div>

                <div className="space-y-3 rounded-lg border p-4">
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
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whatsapp">{t('setWhatsapp')}</Label>
                    <Input
                      id="whatsapp"
                      value={whatsapp}
                      onChange={(e) => setWhatsapp(e.target.value)}
                      placeholder="+255 700 000 000"
                    />
                  </div>
                </div>

                <div className="pt-4">
                  <Button type="submit" disabled={saving} className="gap-2">
                    <Save className="w-4 h-4" />
                    {saving ? t('saving') : t('saveChanges')}
                  </Button>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
