import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  ArrowLeft, 
  Bell, 
  MessageSquare, 
  Users, 
  Settings, 
  Plus,
  Lock,
  Globe,
  Sparkles
} from 'lucide-react';
import CreateAnnouncementDialog from '@/components/circles/CreateAnnouncementDialog';
import AnnouncementCard from '@/components/circles/AnnouncementCard';
import MembersList from '@/components/circles/MembersList';

interface Circle {
  id: string;
  name: string;
  description: string | null;
  owner_id: string;
  is_private: boolean;
  created_at: string;
}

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

export default function CircleDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [circle, setCircle] = useState<Circle | null>(null);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [createAnnouncementOpen, setCreateAnnouncementOpen] = useState(false);

  useEffect(() => {
    if (!authLoading && !user) {
      navigate('/auth');
    }
  }, [user, authLoading, navigate]);

  useEffect(() => {
    if (user && id) {
      fetchCircleData();
    }
  }, [user, id]);

  const fetchCircleData = async () => {
    if (!id) return;

    try {
      // Fetch circle
      const { data: circleData, error: circleError } = await supabase
        .from('circles')
        .select('*')
        .eq('id', id)
        .single();

      if (circleError) throw circleError;
      setCircle(circleData);

      // Fetch announcements
      const { data: announcementsData } = await supabase
        .from('announcements')
        .select('*')
        .eq('circle_id', id)
        .order('created_at', { ascending: false });

      if (announcementsData) {
        // Fetch author profiles separately
        const authorIds = [...new Set(announcementsData.map(a => a.author_id))];
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, display_name')
          .in('user_id', authorIds);

        const profileMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);
        
        setAnnouncements(announcementsData.map(a => ({
          ...a,
          author_profile: profileMap.get(a.author_id) as { display_name: string } | undefined
        })));
      }
    } catch (error) {
      console.error('Error fetching circle:', error);
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-4xl py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <Skeleton className="h-48 rounded-xl mb-6" />
          <Skeleton className="h-24 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!circle) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <h2 className="text-xl font-semibold mb-2">Circle not found</h2>
          <Button onClick={() => navigate('/dashboard')}>Go to Dashboard</Button>
        </div>
      </div>
    );
  }

  const isOwner = circle.owner_id === user?.id;

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-4xl flex items-center justify-between h-16 px-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/dashboard')}>
              <ArrowLeft className="w-5 h-5" />
            </Button>
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-primary" />
              <span className="font-display font-semibold">{circle.name}</span>
            </div>
          </div>
          
          {isOwner && (
            <Button variant="ghost" size="icon">
              <Settings className="w-5 h-5" />
            </Button>
          )}
        </div>
      </header>

      {/* Main Content */}
      <main className="container max-w-4xl py-8 px-4">
        {/* Circle Header */}
        <Card className="mb-8 border-0 shadow-soft animate-fade-in overflow-hidden">
          <div className="hero-gradient pattern-overlay h-24" />
          <CardContent className="pt-6 pb-6">
            <div className="flex items-start justify-between">
              <div>
                <div className="flex items-center gap-2 mb-2">
                  {circle.is_private ? (
                    <Badge variant="secondary" className="gap-1">
                      <Lock className="w-3 h-3" /> Private
                    </Badge>
                  ) : (
                    <Badge variant="outline" className="gap-1">
                      <Globe className="w-3 h-3" /> Public
                    </Badge>
                  )}
                  {isOwner && <Badge>Owner</Badge>}
                </div>
                <h1 className="text-2xl font-display font-bold mb-2">{circle.name}</h1>
                {circle.description && (
                  <p className="text-muted-foreground">{circle.description}</p>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Tabs */}
        <Tabs defaultValue="announcements" className="animate-fade-in">
          <TabsList className="grid w-full grid-cols-3 mb-6">
            <TabsTrigger value="announcements" className="gap-2">
              <Bell className="w-4 h-4" />
              Announcements
            </TabsTrigger>
            <TabsTrigger value="discussions" className="gap-2">
              <MessageSquare className="w-4 h-4" />
              Discussions
            </TabsTrigger>
            <TabsTrigger value="members" className="gap-2">
              <Users className="w-4 h-4" />
              Members
            </TabsTrigger>
          </TabsList>

          <TabsContent value="announcements">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display font-semibold">Recent Announcements</h2>
              <Button onClick={() => setCreateAnnouncementOpen(true)} size="sm" className="gap-2">
                <Plus className="w-4 h-4" />
                Post
              </Button>
            </div>

            {announcements.length === 0 ? (
              <Card className="border-dashed border-2">
                <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                  <div className="p-4 rounded-full bg-muted mb-4">
                    <Bell className="w-6 h-6 text-muted-foreground" />
                  </div>
                  <h3 className="font-semibold mb-2">No announcements yet</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Be the first to share something with the circle.
                  </p>
                  <Button onClick={() => setCreateAnnouncementOpen(true)} variant="outline" size="sm">
                    Post an announcement
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {announcements.map((announcement, index) => (
                  <AnnouncementCard 
                    key={announcement.id} 
                    announcement={announcement}
                    style={{ animationDelay: `${index * 0.1}s` }}
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="discussions">
            <Card className="border-dashed border-2">
              <CardContent className="flex flex-col items-center justify-center py-12 text-center">
                <div className="p-4 rounded-full bg-muted mb-4">
                  <MessageSquare className="w-6 h-6 text-muted-foreground" />
                </div>
                <h3 className="font-semibold mb-2">Discussions coming soon</h3>
                <p className="text-sm text-muted-foreground">
                  Private, moderated discussions for deeper conversations.
                </p>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="members">
            <MembersList circleId={circle.id} ownerId={circle.owner_id} />
          </TabsContent>
        </Tabs>
      </main>

      <CreateAnnouncementDialog
        open={createAnnouncementOpen}
        onOpenChange={setCreateAnnouncementOpen}
        circleId={circle.id}
        onSuccess={fetchCircleData}
      />
    </div>
  );
}
