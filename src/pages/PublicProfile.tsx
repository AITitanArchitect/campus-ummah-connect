import { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { api, PostItem, UserProfile } from '@/lib/api';
import { useAuth } from '@/hooks/useAuth';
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
  const [profile, setProfile] = useState<PublicProfileResponse | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [requestOpen, setRequestOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);

  const fetchProfile = useCallback(async () => {
    if (!userId) return;
    try {
      const data = await api.get<PublicProfileResponse>(`/users/${userId}/`);
      setProfile(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Profile not found.');
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    fetchProfile();
  }, [fetchProfile]);

  const handleRequestContact = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    if (reason.trim().length < 5) {
      toast.error('Please enter a brief reason (at least 5 characters).');
      return;
    }
    setSubmittingReq(true);
    try {
      await api.post('/contact-requests/', {
        target_id: profile.id,
        reason: reason.trim(),
      });
      toast.success("Contact request sent to the member's same-gender College Leader.");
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
        <div className="container max-w-3xl py-8">
          <Skeleton className="h-64 rounded-xl" />
        </div>
      </div>
    );
  }

  if (!profile) {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <div className="container max-w-3xl py-8">{errorMsg || 'Profile not found.'}</div>
      </div>
    );
  }

  const displayName = profile.display_name || profile.username;
  const initials = displayName
    .split(' ')
    .map((x) => x[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const isOppositeGender =
    !!user && !!user.gender && !!profile.gender && user.gender !== profile.gender;
  const hasVisibleContact = !!(profile.phone_number || profile.whatsapp || profile.email);

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-3xl py-8 px-4 space-y-6">
        <Card className="border-0 shadow-soft">
          <CardContent className="p-6 flex flex-col sm:flex-row gap-6">
            <Avatar className="h-24 w-24 mx-auto sm:mx-0">
              <AvatarFallback className="bg-primary text-primary-foreground text-2xl">
                {initials}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="flex items-center gap-2 flex-wrap justify-center sm:justify-start">
                <h1 className="text-2xl font-display font-bold">{displayName}</h1>
                <RoleBadge
                  role={profile.role}
                  gender={profile.gender}
                  isUniversityLeader={profile.is_university_leader}
                  canManageInstitutions={profile.can_manage_institutions}
                  isFormerLeader={profile.is_former_leader}
                />
                {profile.university_name && (
                  <Badge variant="outline">{profile.university_short_name || profile.university_name}</Badge>
                )}
                {profile.college_name && (
                  <Badge variant="outline">
                    {profile.college_code ? `${profile.college_code} — ${profile.college_name}` : profile.college_name}
                  </Badge>
                )}
                {profile.gender && (
                  <Badge variant="outline">
                    {profile.gender === 'male' ? 'Brother' : 'Sister'}
                  </Badge>
                )}
                {profile.marital_status && (
                  <Badge variant="secondary" className="capitalize">
                    {profile.marital_status}
                  </Badge>
                )}
              </div>
              {profile.bio && <p className="text-muted-foreground">{profile.bio}</p>}
              <div className="text-sm text-muted-foreground space-y-1 pt-2">
                {(profile.position || profile.organization) && (
                  <p className="flex items-center gap-2 justify-center sm:justify-start">
                    <Building2 className="w-4 h-4" />
                    {[profile.position, profile.organization].filter(Boolean).join(' @ ')}
                  </p>
                )}
                {(profile.region || profile.current_location) && (
                  <p className="flex items-center gap-2 justify-center sm:justify-start">
                    <MapPin className="w-4 h-4" />
                    {[profile.region, profile.current_location].filter(Boolean).join(' · ')}
                  </p>
                )}
                {profile.university_name && (
                  <p className="flex items-center gap-2 justify-center sm:justify-start">
                    <GraduationCap className="w-4 h-4" />
                    {profile.university_name}
                    {profile.program ? ` · ${profile.program}` : ''}
                    {profile.graduation_year ? ` · ${profile.graduation_year}` : ''}
                  </p>
                )}
                {profile.profession && <p>Profession: {profile.profession}</p>}
              </div>

              {hasVisibleContact ? (
                <div className="flex flex-wrap gap-2 pt-3 justify-center sm:justify-start">
                  {profile.email && (
                    <a
                      href={`mailto:${profile.email}`}
                      className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border hover:bg-muted"
                    >
                      <Mail className="w-4 h-4" />{profile.email}
                    </a>
                  )}
                  {profile.phone_number && (
                    <a
                      href={`tel:${profile.phone_number}`}
                      className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border hover:bg-muted"
                    >
                      <Phone className="w-4 h-4" />{profile.phone_number}
                    </a>
                  )}
                  {profile.whatsapp && (
                    <a
                      href={`https://wa.me/${profile.whatsapp.replace(/\D/g, '')}`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-2 text-sm px-3 py-1.5 rounded-md border hover:bg-muted"
                    >
                      <MessageSquare className="w-4 h-4" />WhatsApp
                    </a>
                  )}
                </div>
              ) : isOppositeGender ? (
                <div className="pt-3 flex flex-col sm:items-start items-center gap-2">
                  {profile.contact_request_status === 'pending' ? (
                    <Badge variant="secondary" className="gap-1.5 py-1 px-3">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Contact request pending approval by their same-gender College Leader
                    </Badge>
                  ) : (
                    <>
                      <Button
                        size="sm"
                        variant="outline"
                        className="gap-2"
                        onClick={() => setRequestOpen(true)}
                      >
                        <Lock className="w-3.5 h-3.5" />
                        {profile.contact_request_status === 'rejected'
                          ? 'Request Contact Info Again'
                          : 'Request Contact Info'}
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        Opposite-gender contact details require approval from their{' '}
                        {profile.gender === 'female' ? 'Female' : 'Male'} College Leader.
                      </p>
                    </>
                  )}
                </div>
              ) : !user ? (
                <div className="pt-3">
                  <Button size="sm" variant="outline" onClick={() => navigate('/auth')}>
                    Sign in to view or request contact info
                  </Button>
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>

        <div>
          <h2 className="text-xl font-display font-semibold mb-3">Recent Posts</h2>
          {!profile.posts || profile.posts.length === 0 ? (
            <Card className="border-dashed border-2">
              <CardContent className="py-8 text-center text-muted-foreground text-sm">
                No posts yet.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {profile.posts.map((p) => (
                <Card key={p.id} className="border-0 shadow-soft">
                  <CardHeader className="pb-2">
                    <CardTitle className="text-base font-display">{p.title}</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-foreground/90 whitespace-pre-wrap">
                    {p.body}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </main>

      <Dialog open={requestOpen} onOpenChange={setRequestOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="font-display">Request Contact Information</DialogTitle>
            <DialogDescription>
              Your request for <strong>{displayName}</strong>&apos;s contact info will be reviewed by their{' '}
              <strong>{profile.gender === 'female' ? 'Female' : 'Male'} College Leader</strong>
              {profile.college_name ? ` (${profile.college_name})` : ''}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleRequestContact} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="contact-reason">Reason for Request</Label>
              <Textarea
                id="contact-reason"
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="e.g., Marriage inquiry through family, academic collaboration, or career mentorship..."
                rows={4}
                required
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setRequestOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={submittingReq}>
                {submittingReq ? 'Sending...' : 'Send Request'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
