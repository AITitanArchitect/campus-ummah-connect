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
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
            <Skeleton className="h-32 rounded-xl" />
          </div>
        </div>
      </div>
    );
  }

  const comma = lang === 'ar' ? '، ' : ', ';
  const roleImpliesGender =
    user?.role === 'leader' ||
    user?.role === 'ustadh' ||
    user?.role === 'ostadh' ||
    user?.role === 'teacher';

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">
        <div className="mb-8">
          <div className="flex items-center gap-2 sm:gap-2.5 flex-wrap mb-1.5">
            <h1 className="text-2xl sm:text-3xl font-display font-bold">
              {user?.display_name
                ? `${t('dashGreeting')}${comma}${user.display_name.split(' ')[0]}`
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
              <Badge variant="outline" className="bg-card">
                {user.university_short_name || user.university_name}
              </Badge>
            )}
            {user?.college_name && (
              <Badge variant="outline" className="bg-card">
                {user.college_code || user.college_name}
              </Badge>
            )}
            {user?.gender && !roleImpliesGender && (
              <Badge variant="outline" className="bg-card">
                {translateGender(user.gender, lang)}
              </Badge>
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
          <Card
            onClick={() => navigate('/directory')}
            className="border border-border/60 shadow-soft hover:shadow-medium transition-shadow cursor-pointer animate-fade-in"
          >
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

          <Card className="border border-border/60 shadow-soft animate-fade-in" style={{ animationDelay: '0.08s' }}>
            <CardContent className="flex items-center gap-4 p-6">
              <div className="p-3 rounded-xl bg-accent/20">
                <Building2 className="w-6 h-6 text-amber-700 dark:text-accent" />
              </div>
              <div className="min-w-0">
                <p className="text-2xl font-display font-bold truncate">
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

          <Card
            onClick={() => navigate('/feed')}
            className="border border-border/60 shadow-soft hover:shadow-medium transition-shadow cursor-pointer animate-fade-in"
            style={{ animationDelay: '0.16s' }}
          >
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
                className="cursor-pointer border border-primary/25 bg-primary/[0.02] shadow-soft hover:shadow-medium hover:border-primary/45 transition-all animate-fade-in group"
                onClick={() => navigate('/leader')}
              >
                <CardContent className="flex items-center justify-between p-6 gap-3">
                  <div className="flex items-center gap-4 min-w-0">
                    <div className="p-3 rounded-xl bg-primary/10 shrink-0">
                      <ShieldCheck className="w-5 h-5 text-primary" />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-medium truncate">{t('dashLeaderTitle')}</h3>
                      <p className="text-sm text-muted-foreground">{t('dashLeaderDesc')}</p>
                    </div>
                  </div>
                  <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180" />
                </CardContent>
              </Card>
            )}

            <Card
              className="cursor-pointer border border-border/60 shadow-soft hover:shadow-medium hover:border-primary/30 transition-all animate-fade-in group"
              onClick={() => navigate('/directory')}
            >
              <CardContent className="flex items-center justify-between p-6 gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="p-3 rounded-xl bg-muted shrink-0 group-hover:bg-primary/10 transition-colors">
                    <Compass className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium truncate">{t('dashDirTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashDirDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180" />
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer border border-border/60 shadow-soft hover:shadow-medium hover:border-primary/30 transition-all animate-fade-in group"
              onClick={() => navigate('/feed')}
            >
              <CardContent className="flex items-center justify-between p-6 gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="p-3 rounded-xl bg-muted shrink-0 group-hover:bg-primary/10 transition-colors">
                    <Newspaper className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium truncate">{t('dashFeedTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashFeedDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180" />
              </CardContent>
            </Card>

            <Card
              className="cursor-pointer border border-border/60 shadow-soft hover:shadow-medium hover:border-primary/30 transition-all animate-fade-in group"
              onClick={() => navigate('/settings')}
            >
              <CardContent className="flex items-center justify-between p-6 gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="p-3 rounded-xl bg-muted shrink-0 group-hover:bg-primary/10 transition-colors">
                    <Settings className="w-5 h-5 text-muted-foreground group-hover:text-primary transition-colors" />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-medium truncate">{t('dashProfileTitle')}</h3>
                    <p className="text-sm text-muted-foreground">{t('dashProfileDesc')}</p>
                  </div>
                </div>
                <ChevronRight className="w-5 h-5 shrink-0 text-muted-foreground group-hover:translate-x-1 rtl:group-hover:-translate-x-1 transition-transform rtl:rotate-180" />
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
