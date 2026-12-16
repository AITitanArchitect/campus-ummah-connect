import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateGender, translateMarital } from '@/lib/i18n';
import { api, CollegeItem, UniversityItem, UserProfile } from '@/lib/api';
import TopNav from '@/components/TopNav';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import RoleBadge from '@/components/RoleBadge';
import { TANZANIA_REGIONS } from '@/lib/tanzaniaRegions';
import {
  Search,
  MapPin,
  Building2,
  LayoutGrid,
  Layers,
  ChevronRight,
  SlidersHorizontal,
  RotateCcw,
  GraduationCap,
} from 'lucide-react';

export default function Directory() {
  const navigate = useNavigate();
  const { loading: authLoading } = useAuth();
  const { lang, t } = useLanguage();
  const [profiles, setProfiles] = useState<UserProfile[]>([]);
  const [universities, setUniversities] = useState<UniversityItem[]>([]);
  const [colleges, setColleges] = useState<CollegeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [universityFilter, setUniversityFilter] = useState<string>('all');
  const [collegeFilter, setCollegeFilter] = useState<string>('all');
  const [stateFilter, setStateFilter] = useState<string>('all');
  const [regionFilter, setRegionFilter] = useState<string>('all');
  const [genderFilter, setGenderFilter] = useState<string>('all');
  const [maritalFilter, setMaritalFilter] = useState<string>('all');
  const [groupByCollege, setGroupByCollege] = useState(false);
  const [showMobileExtraFilters, setShowMobileExtraFilters] = useState(false);

  const fetchDirectory = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const params = new URLSearchParams();
      if (universityFilter !== 'all') params.set('university_id', universityFilter);
      if (collegeFilter !== 'all') params.set('college', collegeFilter);
      if (regionFilter !== 'all') params.set('region', regionFilter);
      if (genderFilter !== 'all') params.set('gender', genderFilter);
      if (maritalFilter !== 'all') params.set('marital_status', maritalFilter);

      if (stateFilter === 'ustadh') params.set('user_type', 'ustadh');
      else if (stateFilter === 'active_uni') params.set('student_status', 'active_uni');
      else if (stateFilter === 'alumni') params.set('student_status', 'alumni');
      else if (stateFilter === 'leader') params.set('student_role', 'leader');
      else if (stateFilter === 'normal') {
        params.set('student_status', 'active_uni');
        params.set('student_role', 'normal');
      }

      const query = params.toString();
      const [userData, uniData, colData] = await Promise.all([
        api.get<UserProfile[]>(`/users/${query ? `?${query}` : ''}`),
        api.get<UniversityItem[]>('/universities/'),
        api.get<CollegeItem[]>('/colleges/'),
      ]);
      setProfiles(userData);
      setUniversities(uniData);
      setColleges(colData);
    } catch (e) {
      console.error(e);
      setLoadError(t('dirLoadError'));
    } finally {
      setLoading(false);
    }
  }, [universityFilter, collegeFilter, regionFilter, genderFilter, maritalFilter, stateFilter, t]);

  useEffect(() => {
    if (!authLoading) {
      fetchDirectory();
    }
  }, [authLoading, fetchDirectory]);

  const visibleColleges = useMemo(
    () =>
      universityFilter === 'all'
        ? colleges
        : colleges.filter((c) => String(c.university) === universityFilter),
    [colleges, universityFilter]
  );

  const filtered = useMemo(
    () =>
      profiles.filter((p) => {
        const s = search.toLowerCase();
        const name = (p.display_name || p.username).toLowerCase();
        return (
          name.includes(s) ||
          (p.university_name || p.university || '').toLowerCase().includes(s) ||
          (p.college_name || '').toLowerCase().includes(s) ||
          (p.college_code || '').toLowerCase().includes(s) ||
          (p.program || '').toLowerCase().includes(s) ||
          (p.region || '').toLowerCase().includes(s) ||
          (p.current_location || '').toLowerCase().includes(s) ||
          (p.organization || '').toLowerCase().includes(s) ||
          (p.profession || '').toLowerCase().includes(s)
        );
      }),
    [profiles, search]
  );

  const groupedByCollege = useMemo(() => {
    const groups = new Map<string, UserProfile[]>();
    filtered.forEach((p) => {
      const label = p.college_name
        ? `${p.university_short_name ? `${p.university_short_name} · ` : ''}${p.college_code ? `${p.college_code} — ` : ''}${p.college_name}`
        : p.user_type === 'ustadh'
          ? t('ustadhAll')
          : t('unassigned');
      const arr = groups.get(label) || [];
      arr.push(p);
      groups.set(label, arr);
    });
    return Array.from(groups.entries());
  }, [filtered, t]);

  const hasActiveFilters =
    Boolean(search) ||
    universityFilter !== 'all' ||
    collegeFilter !== 'all' ||
    stateFilter !== 'all' ||
    genderFilter !== 'all' ||
    regionFilter !== 'all' ||
    maritalFilter !== 'all';

  const extraFilterCount =
    (genderFilter !== 'all' ? 1 : 0) +
    (regionFilter !== 'all' ? 1 : 0) +
    (maritalFilter !== 'all' ? 1 : 0);

  const resetFilters = () => {
    setSearch('');
    setUniversityFilter('all');
    setCollegeFilter('all');
    setStateFilter('all');
    setGenderFilter('all');
    setRegionFilter('all');
    setMaritalFilter('all');
  };

  const initials = (n: string) =>
    (n || 'U')
      .split(' ')
      .filter(Boolean)
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const renderCard = (p: UserProfile) => {
    const name = p.display_name || p.username;
    const isTeacher = p.user_type === 'ustadh';
    const roleImpliesGender =
      p.role === 'leader' || p.role === 'ustadh' || p.role === 'ostadh' || p.role === 'teacher';
    const uniLabel = p.university_short_name || p.university_name || p.university || '';
    const colLabel = p.college_code || p.college_name || '';

    return (
      <Card
        key={p.id}
        className={`h-full border shadow-soft hover:shadow-medium transition-all cursor-pointer group ${
          isTeacher
            ? 'border-amber-500/35 bg-amber-500/[0.02] hover:border-amber-500/60'
            : 'border-border/60 hover:border-primary/35'
        }`}
        onClick={() => navigate(`/profile/${p.id}`)}
      >
        <CardContent className="p-5 h-full flex flex-col justify-between gap-3">
          <div className="space-y-3">
            <div className="flex items-start gap-3">
              <Avatar className="h-12 w-12 shrink-0 border border-border/50">
                <AvatarFallback
                  className={
                    isTeacher
                      ? 'bg-amber-500/20 text-amber-900 dark:text-amber-200 font-semibold'
                      : 'bg-primary text-primary-foreground font-semibold'
                  }
                >
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground group-hover:text-primary transition-colors truncate">
                  {name}
                </p>
                <div className="flex flex-wrap gap-1 mt-1.5">
                  <RoleBadge
                    role={p.role}
                    gender={p.gender}
                    isUniversityLeader={p.is_university_leader}
                    canManageInstitutions={p.can_manage_institutions}
                    isFormerLeader={p.is_former_leader}
                  />
                  {p.gender && !roleImpliesGender && (
                    <Badge variant="outline" className="text-xs">
                      {translateGender(p.gender, lang)}
                    </Badge>
                  )}
                  {p.marital_status && (
                    <Badge variant="secondary" className="text-xs">
                      {translateMarital(p.marital_status, lang)}
                    </Badge>
                  )}
                </div>
              </div>
            </div>

            <div className="text-sm text-muted-foreground space-y-1.5">
              {(p.program || (!isTeacher && colLabel)) && (
                <div className="flex items-center gap-2 text-xs">
                  <GraduationCap className="w-3.5 h-3.5 shrink-0 text-primary/70" />
                  <span className="truncate">
                    {[p.program, p.graduation_year ? String(p.graduation_year) : '']
                      .filter(Boolean)
                      .join(' · ') || colLabel}
                  </span>
                </div>
              )}
              {(p.position || p.organization || p.workplace) && (
                <div className="flex items-center gap-2 text-xs">
                  <Building2 className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {[p.position, p.organization || p.workplace].filter(Boolean).join(' @ ')}
                  </span>
                </div>
              )}
              {(p.region || p.current_location) && (
                <div className="flex items-center gap-2 text-xs">
                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    {[p.region, p.current_location].filter(Boolean).join(' · ')}
                  </span>
                </div>
              )}
            </div>
          </div>

          <div className="pt-2.5 border-t border-border/50 flex items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-1.5 min-w-0 truncate">
              {uniLabel && (
                <Badge variant="outline" className="text-[11px] font-normal px-2 py-0">
                  {uniLabel}
                </Badge>
              )}
              {colLabel && (
                <Badge variant="outline" className="text-[11px] font-normal px-2 py-0 truncate">
                  {colLabel}
                </Badge>
              )}
            </div>
            <span className="inline-flex items-center gap-0.5 text-primary font-medium shrink-0">
              {t('dirViewProfile')}
              <ChevronRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 rtl:group-hover:-translate-x-0.5 transition-transform rtl:rotate-180" />
            </span>
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-5 sm:py-8 px-3 sm:px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold mb-1.5">{t('dirTitle')}</h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl">{t('dirSubtitle')}</p>
          </div>
          <Button
            variant={groupByCollege ? 'default' : 'outline'}
            onClick={() => setGroupByCollege((v) => !v)}
            className="gap-2 self-start sm:self-auto shrink-0"
          >
            {groupByCollege ? <LayoutGrid className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            {groupByCollege ? t('dirFlatGrid') : t('dirGroupByCollege')}
          </Button>
        </div>

        {/* Clean Responsive Filter Card */}
        <Card className="border border-border/60 shadow-soft mb-6">
          <CardContent className="p-3.5 sm:p-4 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-2.5">
              <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-[230px]">
                <Search className="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder={t('dirSearchPlaceholder')}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="ps-9"
                />
              </div>

              <Select
                value={universityFilter}
                onValueChange={(v) => {
                  setUniversityFilter(v);
                  setCollegeFilter('all');
                }}
              >
                <SelectTrigger className="w-full lg:w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('dirAllUniversities')}</SelectItem>
                  {universities.map((u) => (
                    <SelectItem key={u.id} value={String(u.id)}>
                      {u.short_name ? `${u.short_name} — ${u.name}` : u.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select value={collegeFilter} onValueChange={setCollegeFilter}>
                <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('dirAllColleges')}</SelectItem>
                  {visibleColleges.map((c) => (
                    <SelectItem key={c.id} value={String(c.id)}>
                      {c.code ? `${c.code} — ${c.name}` : c.name}
                    </SelectItem>
                  ))}
                  <SelectItem value="none">{t('unassigned')}</SelectItem>
                </SelectContent>
              </Select>

              <Select value={stateFilter} onValueChange={setStateFilter}>
                <SelectTrigger className="w-full lg:w-44"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t('dirAllMembers')}</SelectItem>
                  <SelectItem value="active_uni">{t('dirActiveUniStudents')}</SelectItem>
                  <SelectItem value="normal">{t('dirNormalStudents')}</SelectItem>
                  <SelectItem value="leader">{t('dirStudentLeaders')}</SelectItem>
                  <SelectItem value="alumni">{t('dirAlumniStudents')}</SelectItem>
                  <SelectItem value="ustadh">{t('ustadhAll')}</SelectItem>
                </SelectContent>
              </Select>

              {/* Mobile toggle button for secondary filters */}
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setShowMobileExtraFilters((v) => !v)}
                className="lg:hidden gap-1.5 h-10 sm:col-span-2"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>{showMobileExtraFilters ? t('dirHideFilters') : t('dirMoreFilters')}</span>
                {extraFilterCount > 0 && (
                  <Badge variant="default" className="ms-1 px-1.5 py-0 text-[10px]">
                    {extraFilterCount}
                  </Badge>
                )}
              </Button>
            </div>

            <div
              className={`${
                showMobileExtraFilters ? 'grid' : 'hidden lg:flex'
              } grid-cols-1 sm:grid-cols-3 lg:flex-wrap items-center justify-between gap-2.5 pt-1 lg:pt-0`}
            >
              <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex lg:flex-wrap gap-2.5 sm:col-span-3">
                <Select value={genderFilter} onValueChange={setGenderFilter}>
                  <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('dirAllGenders')}</SelectItem>
                    <SelectItem value="male">{t('dirBrothersMale')}</SelectItem>
                    <SelectItem value="female">{t('dirSistersFemale')}</SelectItem>
                  </SelectContent>
                </Select>

                <Select value={regionFilter} onValueChange={setRegionFilter}>
                  <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('dirAllRegions')}</SelectItem>
                    {TANZANIA_REGIONS.map((r) => (
                      <SelectItem key={r} value={r}>{r}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={maritalFilter} onValueChange={setMaritalFilter}>
                  <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t('dirAllMarital')}</SelectItem>
                    <SelectItem value="single">{t('single')}</SelectItem>
                    <SelectItem value="married">{t('married')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="flex items-center justify-between lg:justify-end gap-3 sm:col-span-3 lg:ms-auto">
                {!loading && (
                  <span className="text-xs text-muted-foreground">
                    {t('dirShowingCount', { count: filtered.length })}
                  </span>
                )}
                {hasActiveFilters && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={resetFilters}
                    className="h-8 text-xs gap-1 text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    {t('dirClearFilters')}
                  </Button>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-44 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              {t('dirNoResults')}
            </CardContent>
          </Card>
        ) : groupByCollege ? (
          <div className="space-y-8">
            {groupedByCollege.map(([groupName, groupMembers]) => (
              <section key={groupName} className="space-y-3">
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-display font-semibold">{groupName}</h2>
                  <Badge variant="secondary">{groupMembers.length}</Badge>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {groupMembers.map(renderCard)}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(renderCard)}
          </div>
        )}
      </main>
    </div>
  );
}
