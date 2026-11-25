import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import TopNav from '@/components/TopNav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Search, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';

interface PublicCircle {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  member_count: number;
  is_member: boolean;
}

export default function PublicCircles() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [circles, setCircles] = useState<PublicCircle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [joining, setJoining] = useState<string | null>(null);

  useEffect(() => { fetchCircles(); }, [user]);

  const fetchCircles = async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const { data: circlesData, error } = await supabase
        .from('circles')
        .select('id, name, description, owner_id')
        .eq('is_private', false)
        .order('created_at', { ascending: false });
      if (error) throw error;

      const ids = (circlesData || []).map(c => c.id);
      const counts = new Map<string, number>();
      const myMemberships = new Set<string>();

      if (ids.length) {
        const { data: memberships } = await supabase
          .from('circle_memberships')
          .select('circle_id, user_id, status')
          .in('circle_id', ids)
          .eq('status', 'approved');

        memberships?.forEach(m => {
          counts.set(m.circle_id, (counts.get(m.circle_id) || 0) + 1);
          if (user && m.user_id === user.id) myMemberships.add(m.circle_id);
        });
      }

      setCircles((circlesData || []).map(c => ({
        ...c,
        member_count: counts.get(c.id) || 0,
        is_member: myMemberships.has(c.id) || (!!user && c.owner_id === user.id),
      })));
    } catch (e) {
      console.error(e);
      setLoadError('Could not load circles right now. The database may be paused.');
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (circleId: string) => {
    if (!user) {
      toast.info('Sign-in is currently turned off — joining circles will work once sign-in is re-enabled.');
      return;
    }
    setJoining(circleId);
    try {
      const { error } = await supabase
        .from('circle_memberships')
        .insert({ circle_id: circleId, user_id: user.id, status: 'approved' });
      if (error) throw error;
      toast.success('Joined circle!');
      fetchCircles();
    } catch (e: any) {
      toast.error(e.message || 'Failed to join');
    } finally {
      setJoining(null);
    }
  };

  const filtered = circles.filter(c =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    (c.description || '').toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-8 px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-display font-bold mb-2">Browse Public Circles</h1>
          <p className="text-muted-foreground">Find trusted communities to join.</p>
        </div>

        <div className="relative mb-6">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search circles..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1,2,3].map(i => <Skeleton key={i} className="h-40 rounded-xl" />)}
          </div>
        ) : loadError ? (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              No public circles found. Be the first to create one from your dashboard.
            </CardContent>
          </Card>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map(c => (
              <Card key={c.id} className="border-0 shadow-soft animate-fade-in flex flex-col">
                <CardHeader>
                  <CardTitle className="font-display text-lg">{c.name}</CardTitle>
                  <CardDescription className="line-clamp-2">{c.description || 'No description.'}</CardDescription>
                </CardHeader>
                <CardContent className="mt-auto flex items-center justify-between">
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Users className="w-4 h-4" /> {c.member_count}
                  </div>
                  {c.is_member ? (
                    <Button size="sm" variant="outline" onClick={() => navigate(`/circles/${c.id}`)} className="gap-1">
                      Open <ArrowRight className="w-3 h-3" />
                    </Button>
                  ) : (
                    <Button size="sm" onClick={() => handleJoin(c.id)} disabled={joining === c.id}>
                      {joining === c.id ? 'Joining...' : 'Join'}
                    </Button>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}