import { Badge } from '@/components/ui/badge';
import { useLanguage } from '@/hooks/useLanguage';
import { TranslationKey } from '@/lib/i18n';
import { Award, Crown, GraduationCap, Star, Shield, BookOpen, Lock } from 'lucide-react';

type Role = 'student' | 'alumni' | 'leader' | 'ustadh' | 'ostadh' | 'teacher' | 'admin' | string;

const config: Record<string, { key: TranslationKey; className: string; Icon: React.ComponentType<{ className?: string }> }> = {
  student: { key: 'roleUniStudent', className: 'bg-primary/15 text-primary border-primary/30', Icon: GraduationCap },
  alumni: { key: 'roleAlumni', className: 'bg-amber-600/15 text-amber-900 border-amber-600/35 dark:text-amber-200', Icon: BookOpen },
  leader: { key: 'roleCollegeLeader', className: 'bg-secondary text-secondary-foreground border-secondary', Icon: Shield },
  ustadh: { key: 'ustadhMale', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  ostadh: { key: 'ustadhMale', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  teacher: { key: 'ustadhMale', className: 'bg-amber-500/15 text-amber-700 border-amber-500/30', Icon: Star },
  admin: { key: 'roleAdmin', className: 'bg-destructive/15 text-destructive border-destructive/30', Icon: Lock },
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
  const { t } = useLanguage();

  if (canManageInstitutions && role === 'leader') {
    return (
      <Badge variant="outline" className={`gap-1 bg-primary text-primary-foreground border-primary ${className}`}>
        <Crown className="w-3 h-3" />
        {t('roleChiefLeader')}
      </Badge>
    );
  }

  if (isUniversityLeader && role === 'leader') {
    return (
      <Badge variant="outline" className={`gap-1 bg-emerald-600/15 text-emerald-700 border-emerald-600/30 ${className}`}>
        <Crown className="w-3 h-3" />
        {t('roleUniTopLeader')}
      </Badge>
    );
  }

  const c = config[role] || config.student;
  const Icon = c.Icon;

  let label = t(c.key);
  if (role === 'ustadh' || role === 'ostadh' || role === 'teacher') {
    label = gender === 'female' ? t('ustadhFemale') : t('ustadhMale');
  } else if (role === 'leader') {
    label =
      gender === 'female'
        ? t('roleSisterLeader')
        : gender === 'male'
          ? t('roleBrotherLeader')
          : t('roleCollegeLeader');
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
          {t('roleFormerLeader')}
        </Badge>
      )}
    </>
  );
}
