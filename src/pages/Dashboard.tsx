import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { 
  Users, 
  Bell, 
  MessageSquare, 
  Plus, 
  LogOut, 
  Settings, 
  BookOpen,
  Sparkles,
  ChevronRight
} from 'lucide-react';
import CreateCircleDialog from '@/components/circles/CreateCircleDialog';
import CircleCard from '@/components/circles/CircleCard';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';

interface Profile {
  id: string;
  display_name: string;
  university: string | null;
  bio: string | null;
  role: 'student' | 'ostadh';
  avatar_url: string | null;
}

interface Circle {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  is_private: boolean;
  created_at: string;
  member_count?: number;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, signOut, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [circles, setCircles] = useState<Circle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [createCircleOpen, setCreateCircleOpen] = useState(false);

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    setLoadError(null);
    try {
      if (user) {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('*')
          .eq('user_id', user.id)
          .single();
        if (profileData) setProfile(profileData as Profile);

        const { data: ownedCircles } = await supabase
          .from('circles')
          .select('*')
          .eq('owner_id', user.id);

        const { data: memberCircles } = await supabase
          .from('circle_memberships')
          .select('circle_id, circles(*)')
          .eq('user_id', user.id)
          .eq('status', 'approved');

        const allCircles = [
          ...(ownedCircles || []),
          ...(memberCircles?.map(m => m.circles).filter(Boolean) || []),
        ];

        const uniqueCircles = allCircles.reduce((acc, circle) => {
          if (circle && !acc.find((c: Circle) => c.id === circle.id)) {
            acc.push(circle);
          }
          return acc;
        }, [] as Circle[]);

        setCircles(uniqueCircles);
      } else {
        const { data: publicCircles, error } = await supabase
          .from('circles')
          .select('*')
          .eq('is_private', false)
          .order('created_at', { ascending: false });
        if (error) throw error;
        setCircles((publicCircles || []) as Circle[]);
      }
    } catch (error) {
      console.error('Error fetching data:', error);
      setLoadError('Could not load data right now. The database may be paused.');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-6xl py-8">
          <div className="flex items-center justify-between mb-8">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-40 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      {/* Main Content */}
      <main className="container max-w-6xl py-8 px-4">
        {/* Welcome Section */}
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center gap-3 mb-2">
            <h1 className="text-3xl font-display font-bold text-foreground">
              {profile?.display_name ? `Assalamu Alaikum, ${profile.display_name.split(' ')[0]}` : 'Assalamu Alaikum'}
            </h1>
            {profile && <RoleBadge role={profile.role} />}
          </div>
          <p className="text-muted-foreground">
            Welcome back to your community. Here's what's happening.
          </p>
        </div>

        {loadError && (
          <Card className="mb-6 border-destructive/40 bg-destructive/5">
            <CardContent className="py-4 text-sm text-destructive">{loadError}</CardContent>
          </Card>
        )}

        {/* Quick Stats */}
        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card className="border-0 shadow-soft animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-primary/10">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{circles.length}</p>
                <p className="text-sm text-muted-foreground">Your Circles</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-accent/20">
                <Bell className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">0</p>
                <p className="text-sm text-muted-foreground">New Announcements</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft animate-fade-in" style={{ animationDelay: '0.3s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-secondary">
                <MessageSquare className="w-6 h-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">0</p>
                <p className="text-sm text-muted-foreground">Active Discussions</p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Circles Section */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-xl font-display font-semibold">Your Circles</h2>
              <p className="text-sm text-muted-foreground">
                Trusted groups for learning and connection
              </p>
            </div>
            <Button onClick={() => setCreateCircleOpen(true)} className="gap-2">
              <Plus className="w-4 h-4" />
              Create Circle
            </Button>
          </div>

          {circles.length === 0 ? (
            <Card className="border-dashed border-2 animate-fade-in">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-4 rounded-full bg-muted mb-4">
                  <Users className="w-8 h-8 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">No circles yet</h3>
                <p className="text-sm text-muted-foreground mb-4 max-w-sm">
                  Circles are trusted groups where you can connect with Ostadh and peers, 
                  share announcements, and have meaningful discussions.
                </p>
                <Button onClick={() => setCreateCircleOpen(true)} variant="outline" className="gap-2">
                  <Plus className="w-4 h-4" />
                  Create your first circle
                </Button>
              </CardContent>
            </Card>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {circles.map((circle, index) => (
                <CircleCard 
                  key={circle.id} 
                  circle={circle} 
                  isOwner={circle.owner_id === user?.id}
                  style={{ animationDelay: `${index * 0.1}s` }}
                />
              ))}
            </div>
          )}
        </div>

        {/* Quick Actions */}
        <div>
          <h2 className="text-xl font-display font-semibold mb-4">Quick Actions</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <Card className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group" 
                  style={{ animationDelay: '0.4s' }}
                  onClick={() => navigate('/settings')}>
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Settings className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium">Complete Your Profile</h3>
                    <p className="text-sm text-muted-foreground">Add your university and bio</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>

            <Card className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group"
                  style={{ animationDelay: '0.5s' }}
                  onClick={() => navigate('/circles')}>
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <BookOpen className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium">Browse Public Circles</h3>
                    <p className="text-sm text-muted-foreground">Find communities to join</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>

      <CreateCircleDialog 
        open={createCircleOpen} 
        onOpenChange={setCreateCircleOpen}
        onSuccess={fetchData}
      />
    </div>
  );
}
