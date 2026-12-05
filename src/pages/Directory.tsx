import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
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
import { Search, MapPin, Building2, LayoutGrid, Layers } from 'lucide-react';

export default function Directory() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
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
      setLoadError('Could not load members right now.');
    } finally {
      setLoading(false);
    }
  }, [universityFilter, collegeFilter, regionFilter, genderFilter, maritalFilter, stateFilter]);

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
        const matchesSearch =
          !s ||
          name.includes(s) ||
          (p.university_name || '').toLowerCase().includes(s) ||
          (p.college_name || '').toLowerCase().includes(s) ||
          (p.college_code || '').toLowerCase().includes(s) ||
          (p.region || '').toLowerCase().includes(s) ||
          (p.current_location || '').toLowerCase().includes(s) ||
          (p.organization || '').toLowerCase().includes(s) ||
          (p.profession || '').toLowerCase().includes(s);
        return matchesSearch;
      }),
    [profiles, search]
  );

  const groupedByCollege = useMemo(() => {
    const groups = new Map<string, UserProfile[]>();
    filtered.forEach((p) => {
      const uniTag = p.university_short_name || p.university_name;
      const label =
        p.user_type === 'ustadh'
          ? `Teachers (Ustadh / Ustadhat)${uniTag ? ` — ${uniTag}` : ''}`
          : p.college_name
            ? `${p.college_code ? `${p.college_code} — ` : ''}${p.college_name}${uniTag ? ` (${uniTag})` : ''}`
            : `Unassigned College${uniTag ? ` (${uniTag})` : ''}`;
      const arr = groups.get(label) || [];
      arr.push(p);
      groups.set(label, arr);
    });
    return Array.from(groups.entries());
  }, [filtered]);

  const initials = (n: string) =>
    n
      .split(' ')
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const renderCard = (p: UserProfile) => {
    const name = p.display_name || p.username;
    return (
      <Card
        key={p.id}
        className="border-0 shadow-soft hover:shadow-medium transition cursor-pointer"
        onClick={() => navigate(`/profile/${p.id}`)}
      >
        <CardContent className="p-5 space-y-3">
          <div className="flex items-start gap-3">
            <Avatar className="h-12 w-12">
              <AvatarFallback className="bg-primary text-primary-foreground">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 min-w-0">
              <p className="font-semibold truncate">{name}</p>
              <div className="flex flex-wrap gap-1 mt-1">
                <RoleBadge
                  role={p.role}
                  gender={p.gender}
                  isUniversityLeader={p.is_university_leader}
                  canManageInstitutions={p.can_manage_institutions}
                  isFormerLeader={p.is_former_leader}
                />
                {p.college_name && (
                  <Badge variant="outline" className="text-xs">
                    {p.college_code || p.college_name}
                  </Badge>
                )}
                {p.gender && (
                  <Badge variant="outline" className="text-xs">
                    {p.gender === 'male' ? 'Brother' : 'Sister'}
                  </Badge>
                )}
                {p.marital_status && (
                  <Badge variant="secondary" className="text-xs capitalize">
                    {p.marital_status}
                  </Badge>
                )}
              </div>
            </div>
          </div>
          <div className="text-sm text-muted-foreground space-y-1">
            {(p.position || p.organization) && (
              <div className="flex items-center gap-2">
                <Building2 className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {[p.position, p.organization].filter(Boolean).join(' @ ')}
                </span>
              </div>
            )}
            {(p.region || p.current_location) && (
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                <span className="truncate">
                  {[p.region, p.current_location].filter(Boolean).join(' · ')}
                </span>
              </div>
            )}
            {(p.program || p.university_name) && (
              <p className="truncate text-xs">
                {[p.program, p.university_short_name || p.university_name].filter(Boolean).join(' · ')}
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    );
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-5 sm:py-8 px-3 sm:px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6 sm:mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold mb-2">Member Directory</h1>
            <p className="text-sm sm:text-base text-muted-foreground">
              Browse all members across universities, regions, and colleges. Opposite-gender contact info is private and requires approval from the member&apos;s same-gender College Leader.
            </p>
          </div>
          <Button
            variant={groupByCollege ? 'default' : 'outline'}
            onClick={() => setGroupByCollege((v) => !v)}
            className="gap-2 self-start sm:self-auto"
          >
            {groupByCollege ? <LayoutGrid className="w-4 h-4" /> : <Layers className="w-4 h-4" />}
            {groupByCollege ? 'Flat Grid' : 'Group by College'}
          </Button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:flex lg:flex-wrap gap-3 mb-6">
          <div className="relative sm:col-span-2 lg:flex-1 lg:min-w-[220px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search by name, university, college, location..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select
            value={universityFilter}
            onValueChange={(v) => {
              setUniversityFilter(v);
              setCollegeFilter('all');
            }}
          >
            <SelectTrigger className="w-full lg:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Universities</SelectItem>
              {universities.map((u) => (
                <SelectItem key={u.id} value={String(u.id)}>
                  {u.short_name ? `${u.short_name} — ${u.name}` : u.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={collegeFilter} onValueChange={setCollegeFilter}>
            <SelectTrigger className="w-full lg:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Colleges</SelectItem>
              {visibleColleges.map((c) => (
                <SelectItem key={c.id} value={String(c.id)}>
                  {c.code ? `${c.code} — ${c.name}` : c.name}
                </SelectItem>
              ))}
              <SelectItem value="none">Unassigned</SelectItem>
            </SelectContent>
          </Select>

          <Select value={stateFilter} onValueChange={setStateFilter}>
            <SelectTrigger className="w-full lg:w-44"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Members</SelectItem>
              <SelectItem value="active_uni">Active Uni Students</SelectItem>
              <SelectItem value="normal">Normal Students</SelectItem>
              <SelectItem value="leader">Student Leaders</SelectItem>
              <SelectItem value="alumni">Alumni Students</SelectItem>
              <SelectItem value="ustadh">Ustadh / Ustadhat</SelectItem>
            </SelectContent>
          </Select>

          <Select value={genderFilter} onValueChange={setGenderFilter}>
            <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Genders</SelectItem>
              <SelectItem value="male">Brothers (Male)</SelectItem>
              <SelectItem value="female">Sisters (Female)</SelectItem>
            </SelectContent>
          </Select>

          <Select value={regionFilter} onValueChange={setRegionFilter}>
            <SelectTrigger className="w-full lg:w-40"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Regions</SelectItem>
              {TANZANIA_REGIONS.map((r) => (
                <SelectItem key={r} value={r}>{r}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={maritalFilter} onValueChange={setMaritalFilter}>
            <SelectTrigger className="w-full lg:w-36"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Marital</SelectItem>
              <SelectItem value="single">Single</SelectItem>
              <SelectItem value="married">Married</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <Skeleton key={i} className="h-36 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              No members match these filters.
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
