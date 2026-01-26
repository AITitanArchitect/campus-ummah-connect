import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Users, Lock, Globe, ChevronRight } from 'lucide-react';

interface Circle {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  is_private: boolean;
  created_at: string;
  member_count?: number;
}

interface CircleCardProps {
  circle: Circle;
  isOwner: boolean;
  style?: React.CSSProperties;
}

export default function CircleCard({ circle, isOwner, style }: CircleCardProps) {
  const navigate = useNavigate();

  return (
    <Card 
      className="cursor-pointer hover:shadow-medium transition-all duration-200 animate-fade-in group border-0 shadow-soft"
      style={style}
      onClick={() => navigate(`/circles/${circle.id}`)}
    >
      <CardContent className="p-6">
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-2">
            {circle.is_private ? (
              <Lock className="w-4 h-4 text-muted-foreground" />
            ) : (
              <Globe className="w-4 h-4 text-muted-foreground" />
            )}
            {isOwner && (
              <Badge variant="secondary" className="text-xs">Owner</Badge>
            )}
          </div>
          <ChevronRight className="w-5 h-5 text-muted-foreground opacity-0 group-hover:opacity-100 group-hover:translate-x-1 transition-all" />
        </div>

        <h3 className="font-display font-semibold text-lg mb-2 text-foreground group-hover:text-primary transition-colors">
          {circle.name}
        </h3>

        {circle.description && (
          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
            {circle.description}
          </p>
        )}

        <div className="flex items-center gap-2 text-muted-foreground">
          <Users className="w-4 h-4" />
          <span className="text-sm">{circle.member_count || 1} member{(circle.member_count || 1) !== 1 ? 's' : ''}</span>
        </div>
      </CardContent>
    </Card>
  );
}
