import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateGender, translateMarital } from '@/lib/i18n';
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
  const { lang, t } = useLanguage();
  const [memberCount, setMemberCount] = useState(0);
  const [postCount, setPostCount] = useState(0);
  const [loading, setLoading] = useState(true);

  const loadData = useCallback(async () => {
    try {
      const [users, posts] = await Promise.all([
        api.get<UserProfile[]>('/users/'),
        api.get<PostItem[]>('/posts/'),
      ]);
      setMemberCount(users.length);
      setPostCount(posts.length);
    } catch (err) {
      console.error('Error loading dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!authLoading) {
      loadData();
    }
  }, [authLoading, loadData]);

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-8 px-4 space-y-6">
          <Skeleton className="h-12 w-64" />
          <div className="grid md:grid-cols-3 gap-6">
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
            <Skeleton className="h-32" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">
        <div className="mb-8">
          <div className="flex items-center gap-2 sm:gap-3 flex-wrap mb-1">
            <h1 className="text-2xl sm:text-3xl font-display font-bold">
              {user?.display_name
                ? `${t('dashGreeting')}، ${user.display_name.split(' ')[0]}`
                : t('dashGreeting')}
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
              <Badge variant="outline">{translateGender(user.gender, lang)}</Badge>
            )}
            {user?.marital_status && (
              <Badge variant="secondary">{translateMarital(user.marital_status, lang)}</Badge>
            )}
          </div>
          <p className="text-muted-foreground">
            {user ? t('dashWelcomeSub') : t('dashGuestSub')}
          </p>
          {user && !user.marital_status && (
            <div className="mt-4 rounded-xl border border-amber-500/40 bg-amber-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <p className="text-sm text-amber-900 dark:text-amber-200 font-medium">
                {t('dashMaritalPrompt')}
              </p>
              <Button size="sm" variant="outline" onClick={() => navigate('/settings')}>
                {t('dashCompleteProfileBtn')}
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
                <p className="text-sm text-muted-foreground">{t('dashStatDirectory')}</p>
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
                  {user?.college_code ||
                    user?.college_name ||
                    (user?.user_type === 'ustadh'
                      ? user.gender === 'female'
                        ? t('ustadhFemale')
                        : t('ustadhMale')
                      : t('brandName'))}
                </p>
                <p className="text-sm text-muted-foreground">{t('dashStatCollege')}</p>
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
                <p className="text-sm text-muted-foreground">{t('dashStatPosts')}</p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <h2 className="text-xl font-display font-semibold mb-4">{t('dashQuickActions')}</h2>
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
                      <h3 className="font-medium">{t('dashLeaderTitle')}</h3>
                      <p className="text-sm text-muted-foreground">{t('dashLeaderDesc')}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform rtl:rotate-180" />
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
                    <h3 className="font-medium">{t('dashDirTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashDirDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform rtl:rotate-180" />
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
                    <h3 className="font-medium">{t('dashFeedTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashFeedDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform rtl:rotate-180" />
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
                    <h3 className="font-medium">{t('dashProfileTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashProfileDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 text-muted-foreground group-hover:translate-x-1 transition-transform rtl:rotate-180" />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
