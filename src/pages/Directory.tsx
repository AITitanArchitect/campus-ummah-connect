import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import TopNav from '@/components/TopNav';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import RoleBadge from '@/components/RoleBadge';
import { Search, MapPin, Building2, HandHeart } from 'lucide-react';

interface DirProfile {
  id: string;
  user_id: string;
  display_name: string;
  university: string | null;
  current_location: string | null;
  organization: string | null;
  position: string | null;
  profession: string | null;
  willing_to_help: boolean;
  role: string;
}

export default function Directory() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profiles, setProfiles] = useState<DirProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [helpOnly, setHelpOnly] = useState(false);

  useEffect(() => { fetchProfiles(); }, []);

  const fetchProfiles = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, user_id, display_name, university, current_location, organization, position, profession, willing_to_help, role')
        .order('display_name');
      if (error) throw error;
      setProfiles((data || []) as DirProfile[]);
    } catch (e) {
      console.error(e);
      setLoadError('Could not load members right now. The database may be paused.');
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => profiles.filter(p => {
    const s = search.toLowerCase();
    const matchesSearch = !s ||
      p.display_name.toLowerCase().includes(s) ||
      (p.university || '').toLowerCase().includes(s) ||
      (p.current_location || '').toLowerCase().includes(s) ||
      (p.organization || '').toLowerCase().includes(s) ||
      (p.profession || '').toLowerCase().includes(s);
    const matchesRole = roleFilter === 'all' || p.role === roleFilter;
    const matchesHelp = !helpOnly || p.willing_to_help;
    return matchesSearch && matchesRole && matchesHelp;
  }), [profiles, search, roleFilter, helpOnly]);

  const initials = (n: string) => n.split(' ').map(x => x[0]).join('').slice(0,2).toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold mb-2">Member Directory</h1>
          <p className="text-muted-foreground">Discover students, alumni, leaders and ostadhs in the Ummah.</p>
        </div>

        <div className="flex flex-col md:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input placeholder="Search by name, university, location, organization..." value={search} onChange={(e) => setSearch(e.target.value)} className="pl-9" />
          </div>
          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger className="md:w-48"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All roles</SelectItem>
              <SelectItem value="student">Students</SelectItem>
              <SelectItem value="alumni">Alumni</SelectItem>
              <SelectItem value="leader">Leaders</SelectItem>
              <SelectItem value="ostadh">Ostadh</SelectItem>
            </SelectContent>
          </Select>
          <Button variant={helpOnly ? 'default' : 'outline'} onClick={() => setHelpOnly(v => !v)} className="gap-2">
            <HandHeart className="w-4 h-4" /> Willing to help
          </Button>
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
          </div>
        ) : loadError ? (
          <Card className="border-destructive/40 bg-destructive/5"><CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent></Card>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed border-2"><CardContent className="py-12 text-center text-muted-foreground">No members match these filters.</CardContent></Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(p => (
              <Card key={p.id} className="border-0 shadow-soft hover:shadow-medium transition cursor-pointer" onClick={() => navigate(`/profile/${p.user_id}`)}>
                <CardContent className="p-5 space-y-3">
                  <div className="flex items-start gap-3">
                    <Avatar className="h-12 w-12"><AvatarFallback className="bg-primary text-primary-foreground">{initials(p.display_name)}</AvatarFallback></Avatar>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold truncate">{p.display_name}</p>
                      <div className="flex flex-wrap gap-1 mt-1">
                        <RoleBadge role={p.role} />
                        {p.willing_to_help && <Badge variant="outline" className="gap-1 border-success/40 text-[hsl(var(--success))]"><HandHeart className="w-3 h-3"/>Helping</Badge>}
                      </div>
                    </div>
                  </div>
                  <div className="text-sm text-muted-foreground space-y-1">
                    {(p.position || p.organization) && (
                      <div className="flex items-center gap-2"><Building2 className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{[p.position, p.organization].filter(Boolean).join(' @ ')}</span></div>
                    )}
                    {p.current_location && (
                      <div className="flex items-center gap-2"><MapPin className="w-3.5 h-3.5 shrink-0" /><span className="truncate">{p.current_location}</span></div>
                    )}
                    {p.university && <p className="truncate text-xs">{p.university}</p>}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}