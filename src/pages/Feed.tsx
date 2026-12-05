import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { api, PostItem } from '@/lib/api';
import TopNav from '@/components/TopNav';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import RoleBadge from '@/components/RoleBadge';
import { Plus, MapPin, MessageCircle, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const CATEGORIES: { value: string; label: string; tone: string }[] = [
  { value: 'job_offer', label: 'Job Offer', tone: 'bg-green-500/15 text-green-800 border-green-500/40 dark:text-green-200' },
  { value: 'job_seek', label: 'Looking for Work', tone: 'bg-primary/15 text-primary border-primary/40' },
  { value: 'marriage_support', label: 'Marriage Support', tone: 'bg-rose-500/15 text-rose-800 border-rose-500/40 dark:text-rose-200' },
  { value: 'masjid_contribution', label: 'Masjid Contribution', tone: 'bg-amber-500/20 text-amber-900 border-amber-500/50 dark:text-amber-200' },
  { value: 'mentorship', label: 'Mentorship', tone: 'bg-secondary text-secondary-foreground border-secondary' },
  { value: 'general_help', label: 'General Help', tone: 'bg-slate-500/15 text-slate-800 border-slate-500/35 dark:text-slate-200' },
  { value: 'announcement', label: 'Announcement', tone: 'bg-indigo-500/15 text-indigo-800 border-indigo-500/35 dark:text-indigo-200' },
];

export default function Feed() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<string>('general_help');
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.get<PostItem[]>('/posts/');
      setPosts(data);
    } catch (e) {
      console.error(e);
      setLoadError('Could not load posts right now.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info('Please sign in to publish a post.');
      navigate('/auth');
      return;
    }
    if (title.trim().length < 3) return toast.error('Title too short');
    if (body.trim().length < 10) return toast.error('Please add more detail');
    setSubmitting(true);
    try {
      await api.post('/posts/', {
        category,
        title: title.trim(),
        body: body.trim(),
        location: location.trim(),
      });
      toast.success('Post published');
      setTitle('');
      setBody('');
      setLocation('');
      setCategory('general_help');
      setCreateOpen(false);
      fetchPosts();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Failed to post');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('Delete this post?')) return;
    try {
      await api.delete(`/posts/${id}/`);
      toast.success('Deleted');
      fetchPosts();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const filtered = useMemo(
    () => (filter === 'all' ? posts : posts.filter((p) => p.category === filter)),
    [posts, filter]
  );

  const initials = (n?: string) =>
    (n || 'U')
      .split(' ')
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  const catCfg = (v: string) => CATEGORIES.find((c) => c.value === v) || CATEGORIES[5];

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-3xl py-5 sm:py-8 px-3 sm:px-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-3 sm:gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold mb-1">Community Feed</h1>
            <p className="text-muted-foreground text-sm">
              Help requests, job posts, marriage support, contributions and announcements.
            </p>
          </div>
          <Dialog open={createOpen} onOpenChange={setCreateOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 self-start sm:self-auto">
                <Plus className="w-4 h-4" /> New Post
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display">Create a post</DialogTitle>
                <DialogDescription>Share help, jobs, or contributions with the community.</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Category</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORIES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Title</Label>
                  <Input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    maxLength={120}
                    placeholder="Short, clear title"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Details</Label>
                  <Textarea
                    value={body}
                    onChange={(e) => setBody(e.target.value)}
                    maxLength={2000}
                    rows={5}
                    placeholder="Describe what you need or offer..."
                  />
                </div>
                <div className="space-y-2">
                  <Label>Location (optional)</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="City, Country"
                    maxLength={120}
                  />
                </div>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? 'Posting...' : 'Publish'}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="flex flex-wrap gap-2 pb-2 mb-4">
          <Button size="sm" variant={filter === 'all' ? 'default' : 'outline'} onClick={() => setFilter('all')}>
            All
          </Button>
          {CATEGORIES.map((c) => (
            <Button
              key={c.value}
              size="sm"
              variant={filter === c.value ? 'default' : 'outline'}
              onClick={() => setFilter(c.value)}
              className="shrink-0"
            >
              {c.label}
            </Button>
          ))}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-32 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <Card className="border-destructive/40 bg-destructive/5">
            <CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent>
          </Card>
        ) : filtered.length === 0 ? (
          <Card className="border-dashed border-2">
            <CardContent className="py-12 text-center text-muted-foreground">
              No posts yet. Be the first to share something.
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-3">
            {filtered.map((p) => {
              const cat = catCfg(p.category);
              return (
                <Card key={p.id} className="border-0 shadow-soft animate-fade-in">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <button
                        onClick={() => navigate(`/profile/${p.author_id}`)}
                        className="flex items-center gap-3 text-left"
                      >
                        <Avatar className="h-10 w-10">
                          <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                            {initials(p.author?.display_name)}
                          </AvatarFallback>
                        </Avatar>
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-medium">{p.author?.display_name || 'Unknown'}</span>
                            {p.author?.role && (
                              <RoleBadge
                                role={p.author.role}
                                gender={p.author.gender}
                                isUniversityLeader={p.author.is_university_leader}
                                canManageInstitutions={p.author.can_manage_institutions}
                                isFormerLeader={p.author.is_former_leader}
                              />
                            )}
                            {p.author?.marital_status && (
                              <Badge variant="secondary" className="text-xs capitalize">
                                {p.author.marital_status}
                              </Badge>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(p.created_at), { addSuffix: true })}
                          </p>
                        </div>
                      </button>
                      <Badge variant="outline" className={`shrink-0 whitespace-nowrap ${cat.tone}`}>{cat.label}</Badge>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <h3 className="font-display font-semibold text-lg">{p.title}</h3>
                    <p className="text-sm whitespace-pre-wrap text-foreground/90">{p.body}</p>
                    <div className="flex items-center justify-between pt-2 text-sm text-muted-foreground">
                      <div className="flex items-center gap-3">
                        {p.location && (
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5" />{p.location}
                          </span>
                        )}
                        <span className="flex items-center gap-1">
                          <MessageCircle className="w-3.5 h-3.5" />{p.comment_count}
                        </span>
                      </div>
                      {(p.author_id === user?.id ||
                        user?.is_leader ||
                        user?.user_type === 'ustadh') && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDelete(p.id)}
                          className="text-destructive gap-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />Delete
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
