import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, hasHtmlTags, PostItem, UserProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
import { useLanguage } from '@/hooks/useLanguage';
import { translateGender, translateMarital } from '@/lib/i18n';
import TopNav from '@/components/TopNav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import RoleBadge from '@/components/RoleBadge';
import { MapPin, Building2, GraduationCap, Phone, MessageSquare, Mail, Lock, ShieldCheck } from 'lucide-react';
import { toast } from 'sonner';

interface PublicProfileResponse extends UserProfile {
  posts: PostItem[];
}

export default function PublicProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { lang, t } = useLanguage();
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [requestOpen, setRequestOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await api.get<PublicProfileResponse>(`/users/${userId}/`);
      setProfile(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t('profNotFound'));
    } finally {
      setLoading(false);
    }
  }, [userId, t]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleRequestContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (reason.trim().length < 5) {
      setReasonError(t('profReqMinErr'));
      return;
    }
    if (hasHtmlTags(reason)) {
      setReasonError('HTML tags are not allowed.');
      return;
    }
    setReasonError('');
    setSubmittingReq(true);
    try {
      await api.post('/contact-requests/', {
        target_id: profile.id,
        reason: reason.trim(),
      });
      toast.success(t('profReqSentToast'));
      setReason('');
      setRequestOpen(false);
      fetchProfile();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Could not submit request.');
    } finally {
      setSubmittingReq(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">{errorMsg || t('profNotFound')}</div>
      </div>
    );
  }

  const displayName = profile.display_name || profile.username;
  const initials = (displayName || 'U')
    .split(' ')
    .filter(Boolean)
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isTeacher = profile.user_type === 'ustadh';
  const roleImpliesGender =
    profile.role === 'leader' ||
    profile.role === 'ustadh' ||
    profile.role === 'ostadh' ||
    profile.role === 'teacher';
  const isOppositeGender =
    !!user && !!user.gender && !!profile.gender && user.gender !== profile.gender;
  const hasVisibleContact = !!(profile.phone_number || profile.whatsapp || profile.email);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-6xl py-6 sm:py-8 px-3 sm:px-4">
        <div className="grid lg:grid-cols-[360px_minmax(0,1fr)] gap-6 items-start">
          {/* Left/Start column: Profile Identity, Details & Contact */}
          <Card
            className={`border shadow-soft lg:sticky lg:top-20 ${
              isTeacher ? 'border-amber-500/35 bg-amber-500/[0.025]' : 'border-border/60'
            }`}
          >
            <CardContent className="p-6 space-y-5">
              <div className="flex flex-col items-center text-center space-y-3">
                <Avatar className="h-20 w-20 shrink-0 border border-border/60">
                  <AvatarFallback
                    className={
                      isTeacher
                        ? 'bg-amber-500/20 text-amber-900 dark:text-amber-200 text-xl font-semibold'
                        : 'bg-primary text-primary-foreground text-xl font-semibold'
                    }
                  >
                    {initials}
                  </AvatarFallback>
                </Avatar>
                <div className="space-y-1.5 w-full">
                  <h1 className="text-2xl font-display font-bold leading-tight">{displayName}</h1>
                  <div className="flex items-center gap-1.5 flex-wrap justify-center">
                    <RoleBadge
                      role={profile.role}
                      gender={profile.gender}
                      isUniversityLeader={profile.is_university_leader}
                      canManageInstitutions={profile.can_manage_institutions}
                      isFormerLeader={profile.is_former_leader}
                    />
                    {profile.gender && !roleImpliesGender && (
                      <Badge variant="outline">{translateGender(profile.gender, lang)}</Badge>
                    )}
                    {profile.marital_status && (
                      <Badge variant="secondary">{translateMarital(profile.marital_status, lang)}</Badge>
                    )}
                  </div>
                </div>
              </div>

              <div className="text-sm text-muted-foreground space-y-2 pt-3 border-t border-border/50">
                {profile.university_name && (
                  <p className="flex items-start gap-2.5">
                    <GraduationCap className="w-4 h-4 shrink-0 mt-0.5 text-primary" />
                    <span>
                      {profile.university_name}
                      {profile.college_name
                        ? ` · ${profile.college_code ? `${profile.college_code} — ${profile.college_name}` : profile.college_name}`
                        : ''}
                      {profile.program ? ` · ${profile.program}` : ''}
                      {profile.graduation_year ? ` · ${profile.graduation_year}` : ''}
                    </span>
                  </p>
                )}
                {(profile.position || profile.organization || profile.workplace) && (
                  <p className="flex items-start gap-2.5">
                    <Building2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                      {[profile.position, profile.organization || profile.workplace]
                        .filter(Boolean)
                        .join(' @ ')}
                    </span>
                  </p>
                )}
                {(profile.region || profile.current_location) && (
                  <p className="flex items-start gap-2.5">
                    <MapPin className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{[profile.region, profile.current_location].filter(Boolean).join(' · ')}</span>
                  </p>
                )}
                {profile.profession && (
                  <p className="text-xs">
                    <span className="font-medium text-foreground">{t('profProfession')}:</span>{' '}
                    {profile.profession}
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-border/50">
                {hasVisibleContact ? (
                  <div className="flex flex-col gap-2">
                    {profile.email && (
                      <a
                        href={`mailto:${profile.email}`}
                        className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-border/70 bg-background hover:bg-muted transition-colors truncate"
                      >
                        <Mail className="w-4 h-4 text-primary shrink-0" />
                        <span className="truncate">{profile.email}</span>
                      </a>
                    )}
                    {profile.phone_number && (
                      <a
                        href={`tel:${profile.phone_number}`}
                        className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-border/70 bg-background hover:bg-muted transition-colors"
                      >
                        <Phone className="w-4 h-4 text-primary shrink-0" />
                        <span>{profile.phone_number}</span>
                      </a>
                    )}
                    {profile.whatsapp && (
                      <a
                        href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-2 text-sm px-3 py-2 rounded-lg border border-border/70 bg-background hover:bg-muted transition-colors"
                      >
                        <MessageSquare className="w-4 h-4 text-primary shrink-0" />
                        <span>{t('profWhatsapp')}</span>
                      </a>
                    )}
                  </div>
                ) : isOppositeGender ? (
                  <div className="flex flex-col gap-2">
                    {profile.contact_request_status === 'pending' ? (
                      <Badge variant="secondary" className="gap-1.5 py-2 px-3 whitespace-normal text-start h-auto">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{t('profPendingReq')}</span>
                      </Badge>
                    ) : (
                      <>
                        <Button
                          size="sm"
                          variant="outline"
                          className="gap-2 w-full"
                          onClick={() => {
                            setReasonError('');
                            setRequestOpen(true);
                          }}
                        >
                          <Lock className="w-3.5 h-3.5" />
                          {profile.contact_request_status === 'rejected'
                            ? t('profRequestAgain')
                            : t('profRequestBtn')}
                        </Button>
                        <p className="text-xs text-muted-foreground">
                          {profile.gender === 'female' ? t('profOppositeHintFemale') : t('profOppositeHintMale')}
                        </p>
                      </>
                    )}
                  </div>
                ) : !user ? (
                  <Button size="sm" variant="outline" className="w-full" onClick={() => navigate('/')}>
                    {t('profSignInToView')}
                  </Button>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Right/Main column: Bio + Recent Posts */}
          <div className="space-y-6 min-w-0">
            {profile.bio && (
              <Card className="border border-border/60 shadow-soft">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-display">{t('setBio')}</CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                  {profile.bio}
                </CardContent>
              </Card>
            )}

            <div>
              <h2 className="text-xl font-display font-semibold mb-3">{t('profRecentPosts')}</h2>
              {!profile.posts || profile.posts.length === 0 ? (
                <Card className="border-dashed border-2">
                  <CardContent className="py-10 text-center text-muted-foreground text-sm">
                    {t('profNoPosts')}
                  </CardContent>
                </Card>
              ) : (
                <div className="space-y-3">
                  {profile.posts.map((p) => (
                    <Card key={p.id} className="border border-border/60 shadow-soft">
                      <CardHeader className="pb-2">
                        <CardTitle className="text-base font-display">{p.title}</CardTitle>
                      </CardHeader>
                      <CardContent className="text-sm text-foreground/90 whitespace-pre-wrap leading-relaxed">
                        {p.body}
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">{t('profModalTitle')}</DialogTitle>
            <DialogDescription>
              {t('profModalDescStart')}
              <strong>{displayName}</strong>
              {t('profModalDescMid')}
              <strong>
                {profile.gender === 'female' ? t('roleSisterLeader') : t('roleBrotherLeader')}
              </strong>
              {profile.college_name ? ` (${profile.college_name})` : ''}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestContact} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contact-reason">{t('profReasonLabel')}</Label>
              <Textarea
                id="contact-reason"
                value={reason}
                onChange={(e) => {
                  setReason(e.target.value);
                  if (reasonError) setReasonError('');
                }}
                rows={3}
                maxLength={400}
                placeholder={t('profReasonPlaceholder')}
                className={reasonError ? 'border-destructive' : ''}
              />
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>{reason.length}/400</span>
                {reasonError && <span className="text-destructive">{reasonError}</span>}
              </div>
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" onClick={() => setRequestOpen(false)}>
                {t('cancel')}
              </Button>
              <Button type="submit" disabled={submittingReq}>
                {submittingReq ? t('profSubmittingReq') : t('profSubmitReq')}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
