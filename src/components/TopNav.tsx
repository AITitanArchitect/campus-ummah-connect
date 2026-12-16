import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateGender, translateMarital } from '@/lib/i18n';
import RoleBadge from '@/components/RoleBadge';
import logoImg from '@/assets/logo.png';
import {
  LayoutDashboard,
  Compass,
  Newspaper,
  ShieldCheck,
  Settings as SettingsIcon,
  LogIn,
  LogOut,
  User as UserIcon,
  ChevronDown,
} from 'lucide-react';

export default function TopNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { lang, isRtl, setLang, t } = useLanguage();

  const baseLinks = [
    { to: '/dashboard', label: t('navDashboard'), mobileLabel: t('navDashboard'), Icon: LayoutDashboard },
    { to: '/directory', label: t('navDirectory'), mobileLabel: t('navDirectory'), Icon: Compass },
    { to: '/feed', label: t('navFeed'), mobileLabel: t('navFeed'), Icon: Newspaper },
  ];

  const links = user?.is_leader
    ? [...baseLinks, { to: '/leader', label: t('navLeaderConsole'), mobileLabel: t('navLeaderMobile'), Icon: ShieldCheck }]
    : baseLinks;

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
  };

  const displayName = user?.display_name || user?.username || '';
  const firstName = displayName.split(' ')[0] || displayName;
  const initials = (displayName || 'U')
    .split(' ')
    .filter(Boolean)
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  const orgTag = user?.college_code || user?.university_short_name || '';
  const roleImpliesGender =
    user?.role === 'leader' ||
    user?.role === 'ustadh' ||
    user?.role === 'ostadh' ||
    user?.role === 'teacher';

  return (
    <header
      dir="ltr"
      className="border-b border-border/70 bg-card/90 backdrop-blur-md sticky top-0 z-50 shadow-sm"
    >
      <div className="container max-w-6xl flex items-center justify-between h-14 sm:h-16 px-3 sm:px-4 gap-2 sm:gap-4">
        <button
          onClick={() => navigate(user ? '/dashboard' : '/')}
          className="flex items-center gap-2.5 shrink-0 group text-left"
        >
          <img
            src={logoImg}
            alt={t('brandName')}
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-contain shrink-0 transition-transform group-hover:scale-105"
          />
          <div dir={isRtl ? 'rtl' : 'ltr'} className="leading-tight">
            <span className="font-display font-bold text-sm sm:text-base block text-foreground">
              {t('brandName')}
            </span>
            <span className="hidden lg:block text-[11px] text-muted-foreground">
              {t('brandSubtitle')}
            </span>
          </div>
        </button>

        {/* Desktop navigation — keeps tab order stable while rendering active labels cleanly */}
        <nav className="hidden md:flex items-center gap-1 bg-muted/50 p-1 rounded-xl border border-border/50">
          {links.map(({ to, label, Icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + '/');
            return (
              <Button
                key={to}
                variant="ghost"
                size="sm"
                onClick={() => navigate(to)}
                className={`gap-1.5 shrink-0 px-3.5 h-8 rounded-lg transition-all ${
                  active
                    ? 'bg-primary text-primary-foreground shadow-sm hover:bg-primary/95 hover:text-primary-foreground font-medium'
                    : 'text-muted-foreground hover:text-foreground hover:bg-background/70'
                }`}
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </Button>
            );
          })}
        </nav>

        {/* Fixed right-hand control group — never shifts sides when switching EN <-> AR */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center rounded-xl border border-border/70 bg-muted/50 p-0.5 h-8 sm:h-9"
          >
            <button
              type="button"
              onClick={() => setLang('en')}
              className={`px-2.5 h-full rounded-[9px] text-xs font-semibold transition-all ${
                lang === 'en'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLang('ar')}
              className={`px-2.5 h-full rounded-[9px] text-xs font-arabic font-semibold transition-all ${
                lang === 'ar'
                  ? 'bg-primary text-primary-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              عربي
            </button>
          </div>

          {user ? (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <button
                  type="button"
                  className="flex items-center gap-2 rounded-full sm:rounded-xl border border-border/70 bg-background/70 hover:bg-muted/70 p-1 sm:pl-1.5 sm:pr-2.5 sm:py-1 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  aria-label={t('navProfileSettings')}
                >
                  <Avatar className="h-7 w-7 sm:h-8 sm:w-8 border border-primary/20">
                    <AvatarFallback className="bg-primary text-primary-foreground text-xs font-semibold">
                      {initials}
                    </AvatarFallback>
                  </Avatar>
                  <div className="hidden sm:flex flex-col items-start leading-none text-left max-w-[130px]">
                    <span className="text-xs font-semibold text-foreground truncate w-full">
                      {firstName}
                    </span>
                    {orgTag && (
                      <span className="text-[10px] text-muted-foreground truncate w-full mt-0.5">
                        {orgTag}
                      </span>
                    )}
                  </div>
                  <ChevronDown className="w-3.5 h-3.5 text-muted-foreground hidden sm:block shrink-0" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                dir={isRtl ? 'rtl' : 'ltr'}
                className="w-72 p-2"
              >
                <DropdownMenuLabel className="font-normal space-y-2 pb-2">
                  <div>
                    <p className="text-sm font-semibold leading-none truncate">{displayName}</p>
                    {user.email && (
                      <p className="text-xs text-muted-foreground truncate mt-1">{user.email}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1 pt-0.5">
                    <RoleBadge
                      role={user.role}
                      gender={user.gender}
                      isUniversityLeader={user.is_university_leader}
                      canManageInstitutions={user.can_manage_institutions}
                      isFormerLeader={user.is_former_leader}
                    />
                    {user.university_name && (
                      <Badge variant="outline" className="text-[11px]">
                        {user.university_short_name || user.university_name}
                      </Badge>
                    )}
                    {user.college_name && (
                      <Badge variant="outline" className="text-[11px]">
                        {user.college_code || user.college_name}
                      </Badge>
                    )}
                    {user.gender && !roleImpliesGender && (
                      <Badge variant="outline" className="text-[11px]">
                        {translateGender(user.gender, lang)}
                      </Badge>
                    )}
                    {user.marital_status && (
                      <Badge variant="secondary" className="text-[11px]">
                        {translateMarital(user.marital_status, lang)}
                      </Badge>
                    )}
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={() => navigate(`/profile/${user.id}`)}
                  className="gap-2 cursor-pointer"
                >
                  <UserIcon className="w-4 h-4 text-muted-foreground" />
                  <span>{t('navViewMyProfile')}</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={() => navigate('/settings')}
                  className="gap-2 cursor-pointer"
                >
                  <SettingsIcon className="w-4 h-4 text-muted-foreground" />
                  <span>{t('navProfileSettings')}</span>
                </DropdownMenuItem>
                {user.is_leader && (
                  <DropdownMenuItem
                    onClick={() => navigate('/leader')}
                    className="gap-2 cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 text-primary" />
                    <span>{t('navLeaderConsole')}</span>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem
                  onClick={handleSignOut}
                  className="gap-2 cursor-pointer text-destructive focus:text-destructive"
                >
                  <LogOut className="w-4 h-4" />
                  <span>{t('signOut')}</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          ) : (
            <Button size="sm" onClick={() => navigate('/')} className="gap-1.5 px-3 h-8 sm:h-9">
              <LogIn className="w-4 h-4" />
              <span className="text-xs sm:text-sm">{t('signIn')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile top bar navigation row (always visible, no hamburger — SRD FR7) */}
      <nav className="md:hidden border-t border-border/60 bg-card/70 px-2 py-1.5 flex flex-wrap items-center justify-around gap-1">
        {links.map(({ to, mobileLabel, Icon }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/');
          return (
            <Button
              key={to}
              variant={active ? 'default' : 'ghost'}
              size="sm"
              onClick={() => navigate(to)}
              className={`gap-1.5 px-2.5 h-8 text-xs flex-1 min-w-[70px] rounded-lg ${
                active ? 'shadow-sm' : 'text-muted-foreground'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">{mobileLabel}</span>
            </Button>
          );
        })}
      </nav>
    </header>
  );
}
