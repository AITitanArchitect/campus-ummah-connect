import { Badge } from '@/components/ui/badge';
import { Award, Crown, GraduationCap, Star, Shield, BookOpen, Lock } from 'lucide-react';

type Role = 'student' | 'alumni' | 'leader' | 'ustadh' | 'ostadh' | 'teacher' | 'admin' | string;

const config: Record<string, { label: string; className: string; Icon: React.ComponentType<{ className?: string }> }> = {
  student: { label: 'Uni Student', className: 'bg-primary/15 text-primary border-primary/30', Icon: GraduationCap },
  alumni: { label: 'Alumni Student', className: 'bg-amber-600/15 text-amber-900 border-amber-600/35 dark:text-amber-200', Icon: BookOpen },
  leader: { label: 'College Leader', className: 'bg-secondary text-secondary-foreground border-secondary', Icon: Shield },
  ustadh: { label: 'Ustadh', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  ostadh: { label: 'Ustadh', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  teacher: { label: 'Ustadh', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  admin: { label: 'Admin', className: 'bg-destructive/15 text-destructive border-destructive/30', Icon: Lock },
};

export default function RoleBadge({
  role,
  gender,
  isUniversityLeader,
  canManageInstitutions,
  isFormerLeader,
  className = '',
}: {
  role: Role;
  gender?: 'male' | 'female' | null;
  isUniversityLeader?: boolean;
  canManageInstitutions?: boolean;
  isFormerLeader?: boolean;
  className?: string;
}) {
  if (canManageInstitutions && role === 'leader') {
    return (
      <Badge variant="outline" className={`gap-1 bg-primary text-primary-foreground border-primary ${className}`}>
        <Crown className="w-3 h-3" />
        Chief Leader (CIVE)
      </Badge>
    );
  }

  if (isUniversityLeader && role === 'leader') {
    return (
      <Badge variant="outline" className={`gap-1 bg-emerald-600/15 text-emerald-700 border-emerald-600/30 ${className}`}>
        <Crown className="w-3 h-3" />
        University Top Leader
      </Badge>
    );
  }

  const c = config[role] || config.student;
  const Icon = c.Icon;

  let label = c.label;
  if (role === 'ustadh' || role === 'ostadh' || role === 'teacher') {
    label = gender === 'female' ? 'Ustadhat' : 'Ustadh';
  } else if (role === 'leader') {
    label = gender === 'female' ? 'Sister College Leader' : gender === 'male' ? 'Brother College Leader' : 'College Leader';
  }

  return (
    <>
      <Badge variant="outline" className={`gap-1 ${c.className} ${className}`}>
        <Icon className="w-3 h-3" />
        {label}
      </Badge>
      {isFormerLeader && (
        <Badge variant="outline" className="gap-1 bg-amber-500/10 text-amber-800 border-amber-500/30">
          <Award className="w-3 h-3" />
          Former Leader
        </Badge>
      )}
    </>
  );
}
