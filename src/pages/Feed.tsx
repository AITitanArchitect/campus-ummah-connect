import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateCategory, translateMarital } from '@/lib/i18n';
import { api, hasHtmlTags, PostItem } from '@/lib/api';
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
import { Plus, MapPin, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { ar as arLocale, enUS } from 'date-fns/locale';
import { z } from 'zod';

const CATEGORY_TONES: { value: string; tone: string }[] = [
  { value: 'job_offer', tone: 'bg-green-500/15 text-green-800 border-green-500/40 dark:text-green-200' },
  { value: 'job_seek', tone: 'bg-primary/15 text-primary border-primary/40' },
  { value: 'marriage_support', tone: 'bg-rose-500/15 text-rose-800 border-rose-500/40 dark:text-rose-200' },
  { value: 'masjid_contribution', tone: 'bg-amber-500/20 text-amber-900 border-amber-500/50 dark:text-amber-200' },
  { value: 'mentorship', tone: 'bg-secondary text-secondary-foreground border-secondary' },
  { value: 'general_help', tone: 'bg-slate-500/15 text-slate-800 border-slate-500/35 dark:text-slate-200' },
  { value: 'announcement', tone: 'bg-indigo-500/15 text-indigo-800 border-indigo-500/35 dark:text-indigo-200' },
];

const noHtml = (v?: string) => !v || !hasHtmlTags(v);

const postSchema = z.object({
  title: z
    .string()
    .trim()
    .min(3, 'Title must be at least 3 characters')
    .max(120, 'Title must be 120 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed'),
  body: z
    .string()
    .trim()
    .min(10, 'Details must be at least 10 characters')
    .max(2000, 'Details must be 2,000 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed'),
  location: z
    .string()
    .trim()
    .max(120, 'Location must be 120 characters or fewer')
    .refine(noHtml, 'HTML tags are not allowed')
    .optional(),
});

export default function Feed() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [posts, setPosts] = useState<PostItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [filter, setFilter] = useState<string>('all');
  const [createOpen, setCreateOpen] = useState(false);
  const [expandedPosts, setExpandedPosts] = useState<Record<number, boolean>>({});

  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [location, setLocation] = useState('');
  const [category, setCategory] = useState<string>('general_help');
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const fetchPosts = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const data = await api.get<PostItem[]>('/posts/');
      setPosts(data);
    } catch (e) {
      console.error(e);
      setLoadError(t('feedLoadError'));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      toast.info(t('feedSignInToast'));
      navigate('/');
      return;
    }
    const parsed = postSchema.safeParse({ title, body, location });
    if (!parsed.success) {
      const nextErrs: Record<string, string> = {};
      parsed.error.errors.forEach((err) => {
        const key = String(err.path[0]);
        if (!nextErrs[key]) nextErrs[key] = err.message;
      });
      setFormErrors(nextErrs);
      return;
    }
    setFormErrors({});
    setSubmitting(true);
    try {
      await api.post('/posts/', {
        category,
        title: title.trim(),
        body: body.trim(),
        location: location.trim(),
      });
      toast.success(t('feedCreatedToast'));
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
    if (!confirm(t('feedDeleteConfirm'))) return;
    try {
      await api.delete(`/posts/${id}/`);
      toast.success(t('feedDeletedToast'));
      fetchPosts();
    } catch (e: unknown) {
      toast.error(e instanceof Error ? e.message : 'Delete failed');
    }
  };

  const filtered = useMemo(
    () => (filter === 'all' ? posts : posts.filter((p) => p.category === filter)),
    [posts, filter]
  );

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: posts.length };
    for (const c of CATEGORY_TONES) {
      counts[c.value] = posts.filter((p) => p.category === c.value).length;
    }
    return counts;
  }, [posts]);

  const initials = (n?: string) =>
    (n || 'U')
      .split(' ')
      .filter(Boolean)
      .map((x) => x[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();

  const catCfg = (v: string) => CATEGORY_TONES.find((c) => c.value === v) || CATEGORY_TONES[5];

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-6 gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-display font-bold mb-1.5">{t('feedTitle')}</h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-3xl">{t('feedSubtitle')}</p>
          </div>
          <Dialog
            open={createOpen}
            onOpenChange={(open) => {
              setCreateOpen(open);
              if (!open) setFormErrors({});
            }}
          >
            <DialogTrigger asChild>
              <Button className="gap-2 self-start sm:self-auto shrink-0">
                <Plus className="w-4 h-4" /> {t('feedNewPost')}
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle className="font-display">{t('feedCreateTitle')}</DialogTitle>
                <DialogDescription>{t('feedCreateDesc')}</DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>{t('feedCategory')}</Label>
                  <Select value={category} onValueChange={setCategory}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {CATEGORY_TONES.map((c) => (
                        <SelectItem key={c.value} value={c.value}>
                          {translateCategory(c.value, lang)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>{t('feedPostTitle')}</Label>
                  <Input
                    value={title}
                    onChange={(e) => {
                      setTitle(e.target.value);
                      if (formErrors.title) setFormErrors((p) => ({ ...p, title: '' }));
                    }}
                    maxLength={120}
                    placeholder={t('feedTitlePlaceholder')}
                    className={formErrors.title ? 'border-destructive' : ''}
                  />
                  {formErrors.title && (
                    <p className="text-xs text-destructive">{formErrors.title}</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>{t('feedDetails')}</Label>
                  <Textarea
                    value={body}
                    onChange={(e) => {
                      setBody(e.target.value);
                      if (formErrors.body) setFormErrors((p) => ({ ...p, body: '' }));
                    }}
                    maxLength={2000}
                    rows={5}
                    placeholder={t('feedDetailsPlaceholder')}
                    className={formErrors.body ? 'border-destructive' : ''}
                  />
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>{body.length}/2000</span>
                    {formErrors.body && <span className="text-destructive">{formErrors.body}</span>}
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>{t('feedLocation')}</Label>
                  <Input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder={t('feedLocationPlaceholder')}
                    maxLength={120}
                    className={formErrors.location ? 'border-destructive' : ''}
                  />
                  {formErrors.location && (
                    <p className="text-xs text-destructive">{formErrors.location}</p>
                  )}
                </div>
                <Button type="submit" disabled={submitting} className="w-full">
                  {submitting ? t('feedPublishing') : t('feedPublish')}
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>

        <div className="grid lg:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
          {/* Mobile horizontal category pills */}
          <div className="lg:hidden flex flex-wrap gap-1.5 pb-1">
            <Button
              size="sm"
              variant={filter === 'all' ? 'default' : 'outline'}
              onClick={() => setFilter('all')}
              className="rounded-lg h-8 text-xs"
            >
              {t('feedAll')}
            </Button>
            {CATEGORY_TONES.map((c) => (
              <Button
                key={c.value}
                size="sm"
                variant={filter === c.value ? 'default' : 'outline'}
                onClick={() => setFilter(c.value)}
                className="shrink-0 rounded-lg h-8 text-xs"
              >
                {translateCategory(c.value, lang)}
              </Button>
            ))}
          </div>

          {/* Desktop sticky category rail aligned to max-w-6xl */}
          <aside className="hidden lg:block sticky top-20">
            <Card className="border border-border/60 shadow-soft">
              <CardContent className="p-2 space-y-1">
                {[
                  { value: 'all', label: t('feedAll') },
                  ...CATEGORY_TONES.map((c) => ({
                    value: c.value,
                    label: translateCategory(c.value, lang),
                  })),
                ].map((item) => {
                  const active = filter === item.value;
                  const count = categoryCounts[item.value] ?? 0;
                  return (
                    <button
                      key={item.value}
                      type="button"
                      onClick={() => setFilter(item.value)}
                      className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-sm font-medium transition-all text-start ${
                        active
                          ? 'bg-primary text-primary-foreground shadow-sm'
                          : 'text-muted-foreground hover:text-foreground hover:bg-muted/70'
                      }`}
                    >
                      <span className="truncate">{item.label}</span>
                      <Badge
                        variant={active ? 'secondary' : 'outline'}
                        className="shrink-0 text-[11px] px-1.5 py-0"
                      >
                        {count}
                      </Badge>
                    </button>
                  );
                })}
              </CardContent>
            </Card>
          </aside>

          {/* Feed stream */}
          <div className="min-w-0">
            {loading ? (
              <div className="space-y-3">
                {[1, 2, 3].map((i) => (
                  <Skeleton key={i} className="h-36 rounded-xl" />
                ))}
              </div>
            ) : loadError ? (
              <Card className="border-destructive/40 bg-destructive/5">
                <CardContent className="py-8 text-center text-sm text-destructive">{loadError}</CardContent>
              </Card>
            ) : filtered.length === 0 ? (
              <Card className="border-dashed border-2">
                <CardContent className="py-12 text-center text-muted-foreground">
                  {t('feedEmpty')}
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {filtered.map((p) => {
                  const cat = catCfg(p.category);
                  const isLong = p.body.length > 320 || p.body.split('\n').length > 5;
                  const isExpanded = Boolean(expandedPosts[p.id]);

                  return (
                    <Card key={p.id} className="border border-border/60 shadow-soft animate-fade-in">
                      <CardHeader className="pb-3 space-y-2.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                          <Badge variant="outline" className={`whitespace-nowrap text-xs ${cat.tone}`}>
                            {translateCategory(p.category, lang)}
                          </Badge>
                          <span className="text-xs text-muted-foreground">
                            {formatDistanceToNow(new Date(p.created_at), {
                              addSuffix: true,
                              locale: lang === 'ar' ? arLocale : enUS,
                            })}
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={() => navigate(`/profile/${p.author_id}`)}
                          className="flex items-center gap-3 text-start group w-fit"
                        >
                          <Avatar className="h-10 w-10 shrink-0 border border-border/50">
                            <AvatarFallback className="bg-primary text-primary-foreground text-sm font-semibold">
                              {initials(p.author?.display_name)}
                            </AvatarFallback>
                          </Avatar>
                          <div>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              <span className="font-medium group-hover:text-primary transition-colors">
                                {p.author?.display_name || 'Unknown'}
                              </span>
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
                                <Badge variant="secondary" className="text-xs">
                                  {translateMarital(p.author.marital_status, lang)}
                                </Badge>
                              )}
                            </div>
                          </div>
                        </button>
                      </CardHeader>

                      <CardContent className="space-y-3">
                        <h3 className="font-display font-semibold text-lg leading-snug">{p.title}</h3>
                        <div>
                          <p
                            className={`text-sm whitespace-pre-wrap text-foreground/90 leading-relaxed ${
                              isLong && !isExpanded ? 'line-clamp-5' : ''
                            }`}
                          >
                            {p.body}
                          </p>
                          {isLong && (
                            <button
                              type="button"
                              onClick={() =>
                                setExpandedPosts((prev) => ({ ...prev, [p.id]: !isExpanded }))
                              }
                              className="mt-1 text-xs font-medium text-primary hover:underline"
                            >
                              {isExpanded ? t('feedShowLess') : t('feedReadMore')}
                            </button>
                          )}
                        </div>

                        {(p.location ||
                          p.author_id === user?.id ||
                          user?.is_leader ||
                          user?.is_admin ||
                          user?.user_type === 'ustadh') && (
                          <div className="flex items-center justify-between pt-2.5 border-t border-border/50 text-sm text-muted-foreground">
                            <div className="flex items-center gap-3">
                              {p.location && (
                                <span className="flex items-center gap-1 text-xs">
                                  <MapPin className="w-3.5 h-3.5 shrink-0" />
                                  {p.location}
                                </span>
                              )}
                            </div>
                            {(p.author_id === user?.id ||
                              user?.is_leader ||
                              user?.is_admin ||
                              user?.user_type === 'ustadh') && (
                              <Button
                                size="sm"
                                variant="ghost"
                                onClick={() => handleDelete(p.id)}
                                className="text-destructive hover:text-destructive gap-1 h-8 text-xs"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                {t('deleteLabel')}
                              </Button>
                            )}
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
