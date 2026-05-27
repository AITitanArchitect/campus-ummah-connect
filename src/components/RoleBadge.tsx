import { Badge } from '@/components/ui/badge';
import { GraduationCap, Star, Shield, BookOpen } from 'lucide-react';

type Role = 'student' | 'alumni' | 'leader' | 'ostadh' | string;

const config: Record<string, { label: string; className: string; Icon: any }> = {
  student:   { label: 'Student',  className: 'bg-primary/15 text-primary border-primary/30',         Icon: GraduationCap },
  alumni:    { label: 'Alumni',   className: 'bg-accent/20 text-accent-foreground border-accent/40 [color:hsl(var(--accent))]', Icon: BookOpen },
  leader:    { label: 'Leader',   className: 'bg-secondary text-secondary-foreground border-secondary', Icon: Shield },
  ostadh:    { label: 'Ostadh',   className: 'bg-[hsl(var(--accent))] text-accent-foreground border-transparent', Icon: Star },
};

export default function RoleBadge({ role, className = '' }: { role: Role; className?: string }) {
  const c = config[role] || config.student;
  const Icon = c.Icon;
  return (
    <Badge variant="outline" className={`gap-1 ${c.className} ${className}`}>
      <Icon className="w-3 h-3" />
      {c.label}
    </Badge>
  );
}