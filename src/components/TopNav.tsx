import { useNavigate, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import {
  Sparkles,
  LayoutDashboard,
  Compass,
  Newspaper,
  ShieldCheck,
  Settings as SettingsIcon,
  LogIn,
  LogOut,
  Languages,
} from 'lucide-react';

export default function TopNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { user, signOut } = useAuth();
  const { t, toggleLang } = useLanguage();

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
    navigate('/auth');
  };

  return (
    <header className="border-b bg-card/80 backdrop-blur-sm sticky top-0 z-50">
      <div className="container max-w-6xl flex items-center justify-between h-14 sm:h-16 px-3 sm:px-4 gap-2 sm:gap-4">
        <button
          onClick={() => navigate('/dashboard')}
          className="flex items-center gap-2 shrink-0"
        >
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-display font-semibold text-sm sm:text-base">{t('brandName')}</span>
        </button>

        {/* Desktop navigation */}
        <nav className="hidden md:flex items-center gap-1">
          {links.map(({ to, label, Icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + '/');
            return (
              <Button
                key={to}
                variant={active ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => navigate(to)}
                className="gap-1.5 shrink-0 px-3"
              >
                <Icon className="w-4 h-4" />
                <span>{label}</span>
              </Button>
            );
          })}
        </nav>

        <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
          <Button
            variant="outline"
            size="sm"
            onClick={toggleLang}
            className="gap-1 px-2 sm:px-2.5 h-8 text-xs font-medium"
            aria-label="Switch language"
          >
            <Languages className="w-3.5 h-3.5" />
            <span>{t('switchLangLabel')}</span>
          </Button>
          <Button
            variant={location.pathname === '/settings' ? 'secondary' : 'ghost'}
            size="icon"
            aria-label={t('navProfileSettings')}
            onClick={() => navigate('/settings')}
          >
            <SettingsIcon className="w-5 h-5" />
          </Button>
          {user ? (
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="gap-1.5 px-2 sm:px-3">
              <LogOut className="w-4 h-4" />
              <span className="text-xs sm:text-sm">{t('signOut')}</span>
            </Button>
          ) : (
            <Button size="sm" onClick={() => navigate('/auth')} className="gap-1.5 px-2.5 sm:px-3">
              <LogIn className="w-4 h-4" />
              <span className="text-xs sm:text-sm">{t('signIn')}</span>
            </Button>
          )}
        </div>
      </div>

      {/* Mobile top bar navigation row (always visible, no hamburger) */}
      <nav className="md:hidden border-t bg-card/60 px-2 py-1.5 flex flex-wrap items-center justify-around gap-1">
        {links.map(({ to, mobileLabel, Icon }) => {
          const active = location.pathname === to || location.pathname.startsWith(to + '/');
          return (
            <Button
              key={to}
              variant={active ? 'secondary' : 'ghost'}
              size="sm"
              onClick={() => navigate(to)}
              className="gap-1.5 px-2.5 h-8 text-xs flex-1 min-w-[72px]"
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span>{mobileLabel}</span>
            </Button>
          );
        })}
      </nav>
    </header>
  );
}
