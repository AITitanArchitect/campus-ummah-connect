import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { api, PostItem, UserProfile } from '@/lib/api';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import {
  Users,
  Building2,
  Newspaper,
  Settings,
  Compass,
  ShieldCheck,
  ChevronRight,
} from 'lucide-react';
import TopNav from '@/components/TopNav';
import RoleBadge from '@/components/RoleBadge';

export default function Dashboard() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [memberCount, setMemberCount] = useState(0);
  const [postCount, setPostCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const [usersData, postsData] = await Promise.all([
        api.get<UserProfile[]>('/users/'),
        api.get<PostItem[]>('/posts/'),
      ]);
      setMemberCount(usersData.length);
      setPostCount(postsData.length);
    } catch (error) {
      console.error('Error loading dashboard stats:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      fetchData();
    }
  }, [authLoading, fetchData]);

  if (loading || authLoading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-8">
          <div className="flex items-center justify-between mb-8">
            <Skeleton className="h-10 w-48" />
            <Skeleton className="h-10 w-24" />
          </div>
          <div className="grid md:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container max-w-6xl py-8 px-4">
        <div className="mb-8 animate-fade-in">
          <div className="flex items-center gap-3 mb-2 flex-wrap">
            <h1 className="text-3xl font-display font-bold text-foreground">
              {user?.display_name
                ? `Assalamu Alaikum, ${user.display_name.split(' ')[0]}`
                : 'Assalamu Alaikum'}
            </h1>
            {user && (
              <RoleBadge
                role={user.role}
                gender={user.gender}
                isUniversityLeader={user.is_university_leader}
                canManageInstitutions={user.can_manage_institutions}
                isFormerLeader={user.is_former_leader}
              />
            )}
            {user?.university_name && (
              <Badge variant="outline">{user.university_short_name || user.university_name}</Badge>
            )}
            {user?.college_name && (
              <Badge variant="outline">{user.college_code || user.college_name}</Badge>
            )}
            {user?.gender && (
              <Badge variant="outline">
                {user.gender === 'male' ? 'Brother' : 'Sister'}
              </Badge>
            )}
            {user?.marital_status && (
              <Badge variant="secondary" className="capitalize">
                {user.marital_status}
              </Badge>
            )}
          </div>
          <p className="text-muted-foreground">
            {user
              ? 'Welcome back to your campus Muslim community network.'
              : 'Sign in with your leader-issued credentials to connect with your college peers and Ustadh/Ustadhat.'}
          </p>
          {user && !user.marital_status && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-amber-900 dark:text-amber-200">
                <strong>Action required:</strong> Please complete your <strong>Marital Status</strong> in your profile settings.
              </p>
              <Button size="sm" variant="outline" onClick={() => navigate('/settings')}>
                Complete Profile
              </Button>
            </div>
          )}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 mb-8">
          <Card className="border-0 shadow-soft animate-fade-in">
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-primary/10">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{memberCount}</p>
                <p className="text-sm text-muted-foreground">Directory Network</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft animate-fade-in" style={{ animationDelay: '0.1s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-accent/20">
                <Building2 className="w-6 h-6 text-accent" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">
                  {user?.college_code || user?.college_name || (user?.user_type === 'ustadh' ? 'Ustadh' : 'Campus')}
                </p>
                <p className="text-sm text-muted-foreground">College / Division</p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-0 shadow-soft animate-fade-in" style={{ animationDelay: '0.2s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-secondary">
                <Newspaper className="w-6 h-6 text-secondary-foreground" />
              </div>
              <div>
                <p className="text-2xl font-display font-bold">{postCount}</p>
                <p className="text-sm text-muted-foreground">Community Feed Posts</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-display font-semibold mb-4">Quick Actions</h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {user?.is_leader && (
              <Card
                className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group border-primary/20"
                onClick={() => navigate('/leader')}
              >
                <CardContent className="flex items-center justify-between p-6">
                  <div className="flex items-center gap-4">
                    <div className="p-3 rounded-xl bg-primary/10">
                      <ShieldCheck className="w-5 h-5 text-primary" />
                    </div>
                    <div>
                      <h3 className="font-medium">Leader Console</h3>
                      <p className="text-sm text-muted-foreground">Add members, colleges &amp; handover</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                </CardContent>
              </Card>
            )}

            <Card
              className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group"
              onClick={() => navigate('/directory')}
            >
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Compass className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium">Member Directory</h3>
                    <p className="text-sm text-muted-foreground">Browse peers by College &amp; Alumni</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group"
              onClick={() => navigate('/feed')}
            >
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Newspaper className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium">Community Feed</h3>
                    <p className="text-sm text-muted-foreground">Jobs, support &amp; announcements</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer hover:shadow-medium transition-shadow animate-fade-in group"
              onClick={() => navigate('/settings')}
            >
              <CardContent className="flex items-center justify-between p-6">
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-xl bg-muted">
                    <Settings className="w-5 h-5 text-muted-foreground" />
                  </div>
                  <div>
                    <h3 className="font-medium">Complete Your Profile</h3>
                    <p className="text-sm text-muted-foreground">Update marital status, college &amp; bio</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
