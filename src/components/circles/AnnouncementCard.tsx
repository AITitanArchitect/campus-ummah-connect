import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { formatDistanceToNow } from 'date-fns';

interface Announcement {
  id: string;
  title: string;
  content: string;
  author_id: string;
  created_at: string;
  author_profile?: {
    display_name: string;
  };
}

interface AnnouncementCardProps {
  announcement: Announcement;
  style?: React.CSSProperties;
}

export default function AnnouncementCard({ announcement, style }: AnnouncementCardProps) {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  const authorName = announcement.author_profile?.display_name || 'Unknown';

  return (
    <Card className="border-0 shadow-soft animate-fade-in" style={style}>
      <CardContent className="p-6">
        <div className="flex items-start gap-4">
          <Avatar className="h-10 w-10">
            <AvatarFallback className="bg-primary/10 text-primary text-sm">
              {getInitials(authorName)}
            </AvatarFallback>
          </Avatar>
          
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1">
              <span className="font-medium text-foreground">{authorName}</span>
              <span className="text-muted-foreground text-sm">
                · {formatDistanceToNow(new Date(announcement.created_at), { addSuffix: true })}
              </span>
            </div>
            
            <h3 className="font-display font-semibold text-lg mb-2">{announcement.title}</h3>
            
            <p className="text-muted-foreground whitespace-pre-wrap">{announcement.content}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
