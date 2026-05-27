import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Sparkles, LayoutDashboard, Users, Compass, Newspaper, Settings as SettingsIcon, LogOut } from 'lucide-react';

const links = [
  { to: '/dashboard', label: 'Dashboard', Icon: LayoutDashboard },
  { to: '/circles',   label: 'Circles',   Icon: Users },
  { to: '/directory', label: 'Directory', Icon: Compass },
  { to: '/feed',      label: 'Feed',      Icon: Newspaper },
];

export default function TopNav() {
  const navigate = useNavigate();
  const location = useLocation();
  const { signOut } = useAuth();

  return (
    <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
      <div className="container max-w-6xl flex items-center justify-between h-16 px-4 gap-4">
        <button onClick={() => navigate('/dashboard')} className="flex items-center gap-2 shrink-0">
          <Sparkles className="w-5 h-5 text-primary" />
          <span className="font-display font-semibold hidden sm:inline">Ummah Connect</span>
        </button>
        <nav className="flex items-center gap-1 overflow-x-auto">
          {links.map(({ to, label, Icon }) => {
            const active = location.pathname === to || location.pathname.startsWith(to + '/');
            return (
              <Button
                key={to}
                variant={active ? 'secondary' : 'ghost'}
                size="sm"
                onClick={() => navigate(to)}
                className="gap-2 shrink-0"
              >
                <Icon className="w-4 h-4" />
                <span className="hidden md:inline">{label}</span>
              </Button>
            );
          })}
        </nav>
        <div className="flex items-center gap-1 shrink-0">
          <Button variant="ghost" size="icon" onClick={() => navigate('/settings')}>
            <SettingsIcon className="w-5 h-5" />
          </Button>
          <Button variant="ghost" size="icon" onClick={async () => { await signOut(); navigate('/'); }}>
            <LogOut className="w-5 h-5" />
          </Button>
        </div>
      </div>
    </header>
  );
}