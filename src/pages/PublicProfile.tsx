import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import TopNav from '@/components/TopNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import RoleBadge from '@/components/RoleBadge';
import { MapPin, Building2, GraduationCap, Phone, MessageSquare, HandHeart } from 'lucide-react';

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => { if (!authLoading && !user) navigate('/auth'); }, [user, authLoading, navigate]);

  useEffect(() => {
    if (!userId) return;
    (async () => {
      const [{ data: p }, { data: ps }] = await Promise.all([
        supabase.from('profiles').select('*').eq('user_id', userId).maybeSingle(),
        supabase.from('posts').select('*').eq('author_id', userId).eq('is_active', true).order('created_at', { ascending: false }).limit(20),
      ]);
      setProfile(p); setPosts(ps || []); setLoading(false);
    })();
  }, [userId]);

  if (loading) return <div className="min-h-screen bg-background"><TopNav /><div className="container max-w-3xl py-8"><Skeleton className="h-64 rounded-xl"/></div></div>;
  if (!profile) return <div className="min-h-screen bg-background"><TopNav /><div className="container max-w-3xl py-8">Profile not found.</div></div>;

  const initials = profile.display_name.split(' ').map((x: string) => x[0]).join('').slice(0,2).toUpperCase();

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-3xl py-8 px-4 space-y-6">
        <Card className="border-0 shadow-soft">
          <CardContent className="p-6 flex flex-col sm:flex-row gap-6">
            <Avatar className="h-24 w-24 mx-auto sm:mx-0"><AvatarFallback className="bg-primary text-primary-foreground text-2xl">{initials}</AvatarFallback></Avatar>
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <h1 className="text-2xl font-display font-bold">{profile.display_name}</h1>
                <RoleBadge role={profile.role} />
                {profile.willing_to_help && <Badge variant="outline" className="gap-1 border-success/40 text-[hsl(var(--success))]"><HandHeart className="w-3 h-3"/>Willing to help</Badge>}
              </div>
              {profile.bio && <p className="text-muted-foreground">{profile.bio}</p>}
              <div className="text-sm text-muted-foreground space-y-1 pt-2">
                {(profile.position || profile.organization) && <p className="flex items-center gap-2 justify-center sm:justify-start"><Building2 className="w-4 h-4"/>{[profile.position, profile.organization].filter(Boolean).join(' @ ')}</p>}
                {profile.current_location && <p className="flex items-center gap-2 justify-center sm:justify-start"><MapPin className="w-4 h-4"/>{profile.current_location}</p>}
                {profile.university && <p className="flex items-center gap-2 justify-center sm:justify-start"><GraduationCap className="w-4 h-4"/>{profile.university}{profile.graduation_year ? ` · ${profile.graduation_year}` : ''}</p>}
                {profile.profession && <p>Profession: {profile.profession}</p>}
              </div>
              {profile.contact_visible && (profile.phone || profile.whatsapp) && (
                <div className="flex gap-2 pt-3 justify-center sm:justify-start">
                  {profile.phone && <a href={`tel:${profile.phone}`} className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border hover:bg-muted"><Phone className="w-4 h-4"/>{profile.phone}</a>}
                  {profile.whatsapp && <a href={`https://wa.me/${profile.whatsapp.replace(/\D/g,'')}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border hover:bg-muted"><MessageSquare className="w-4 h-4"/>WhatsApp</a>}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-xl font-display font-semibold mb-3">Recent Posts</h2>
          {posts.length === 0 ? (
            <Card className="border-dashed border-2"><CardContent className="py-8 text-center text-muted-foreground text-sm">No posts yet.</CardContent></Card>
          ) : (
            <div className="space-y-3">
              {posts.map(p => (
                <Card key={p.id} className="border-0 shadow-soft">
                  <CardHeader className="pb-2"><CardTitle className="text-base font-display">{p.title}</CardTitle></CardHeader>
                  <CardContent className="text-sm text-foreground/90 whitespace-pre-wrap">{p.body}</CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}