import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import { Save } from 'lucide-react';
import { z } from 'zod';
import TopNav from '@/components/TopNav';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const profileSchema = z.object({
  displayName: z.string().trim().min(2, "Name must be at least 2 characters").max(100),
  university: z.string().trim().max(100).optional(),
  bio: z.string().trim().max(500).optional(),
  current_location: z.string().trim().max(120).optional(),
  organization: z.string().trim().max(120).optional(),
  position: z.string().trim().max(120).optional(),
  profession: z.string().trim().max(120).optional(),
  phone: z.string().trim().max(40).optional(),
  whatsapp: z.string().trim().max(40).optional(),
});

interface Profile {
  id: string;
  display_name: string;
  university: string | null;
  bio: string | null;
  role: string;
  current_location: string | null;
  organization: string | null;
  position: string | null;
  profession: string | null;
  graduation_year: number | null;
  willing_to_help: boolean;
  contact_visible: boolean;
  phone: string | null;
  whatsapp: string | null;
}

export default function Settings() {
  const navigate = useNavigate();
  const { user, loading: authLoading } = useAuth();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Form state
  const [displayName, setDisplayName] = useState('');
  const [university, setUniversity] = useState('');
  const [bio, setBio] = useState('');
  const [role, setRole] = useState<string>('student');
  const [currentLocation, setCurrentLocation] = useState('');
  const [organization, setOrganization] = useState('');
  const [position, setPosition] = useState('');
  const [profession, setProfession] = useState('');
  const [graduationYear, setGraduationYear] = useState<string>('');
  const [willingToHelp, setWillingToHelp] = useState(false);
  const [contactVisible, setContactVisible] = useState(false);
  const [phone, setPhone] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (user) {
      fetchProfile();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const fetchProfile = async () => {
    if (!user) return;

    try {
      const { data } = await supabase
        .from('profiles')
        .select('*')
        .eq('user_id', user.id)
        .single();

      if (data) {
        const p = data as any;
        setProfile(p);
        setDisplayName(data.display_name);
        setUniversity(data.university || '');
        setBio(data.bio || '');
        setRole(p.role || 'student');
        setCurrentLocation(p.current_location || '');
        setOrganization(p.organization || '');
        setPosition(p.position || '');
        setProfession(p.profession || '');
        setGraduationYear(p.graduation_year ? String(p.graduation_year) : '');
        setWillingToHelp(!!p.willing_to_help);
        setContactVisible(!!p.contact_visible);
        setPhone(p.phone || '');
        setWhatsapp(p.whatsapp || '');
      }
    } catch (error) {
      console.error('Error fetching profile:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      profileSchema.parse({
        displayName, university, bio,
        current_location: currentLocation, organization, position, profession, phone, whatsapp,
      });
      setErrors({});
    } catch (error) {
      if (error instanceof z.ZodError) {
        const newErrors: Record<string,string> = {};
        error.errors.forEach((err) => {
          newErrors[String(err.path[0])] = err.message;
        });
        setErrors(newErrors);
        return;
      }
    }

    if (!user || !profile) {
      toast.info('Authentication is currently disabled — profile changes will save once sign-in is re-enabled.');
      return;
    }

    setSaving(true);

    try {
      const { error } = await supabase
        .from('profiles')
        .update({
          display_name: displayName.trim(),
          university: university.trim() || null,
          bio: bio.trim() || null,
          role: role as any,
          current_location: currentLocation.trim() || null,
          organization: organization.trim() || null,
          position: position.trim() || null,
          profession: profession.trim() || null,
          graduation_year: graduationYear ? parseInt(graduationYear, 10) : null,
          willing_to_help: willingToHelp,
          contact_visible: contactVisible,
          phone: phone.trim() || null,
          whatsapp: whatsapp.trim() || null,
        })
        .eq('id', profile.id);

      if (error) throw error;

      toast.success('Profile updated successfully!');
      fetchProfile();
    } catch (error: any) {
      toast.error(error.message || 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background">
        <div className="container max-w-2xl py-8">
          <Skeleton className="h-8 w-32 mb-8" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />

      {/* Main Content */}
      <main className="container max-w-2xl py-8 px-4">
        <Card className="border-0 shadow-soft animate-fade-in">
          <CardHeader>
            <CardTitle className="font-display">Profile Settings</CardTitle>
            <CardDescription>
              Update your profile information. This helps others in your circles know more about you.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSave} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="displayName">Display Name</Label>
                <Input
                  id="displayName"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Your name"
                  className={errors.displayName ? 'border-destructive' : ''}
                />
                {errors.displayName && (
                  <p className="text-sm text-destructive">{errors.displayName}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="university">University</Label>
                <Input
                  id="university"
                  value={university}
                  onChange={(e) => setUniversity(e.target.value)}
                  placeholder="e.g., University of Toronto"
                  className={errors.university ? 'border-destructive' : ''}
                />
                {errors.university && (
                  <p className="text-sm text-destructive">{errors.university}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  This helps connect you with students from your university.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>
                <Textarea
                  id="bio"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder="Tell others about yourself, your interests, or your journey..."
                  rows={4}
                  className={errors.bio ? 'border-destructive' : ''}
                />
                {errors.bio && (
                  <p className="text-sm text-destructive">{errors.bio}</p>
                )}
                <p className="text-sm text-muted-foreground">
                  {bio.length}/500 characters
                </p>
              </div>

              <div className="space-y-2">
                <Label>Role</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="student">Student</SelectItem>
                    <SelectItem value="alumni">Alumni</SelectItem>
                    <SelectItem value="leader">Leader</SelectItem>
                    <SelectItem value="ostadh">Ostadh (Imam / Mentor)</SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">Determines the badge shown next to your name.</p>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="current_location">Current location</Label>
                  <Input id="current_location" value={currentLocation} onChange={(e) => setCurrentLocation(e.target.value)} placeholder="e.g., Dubai, UAE" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="graduation_year">Graduation year</Label>
                  <Input id="graduation_year" type="number" value={graduationYear} onChange={(e) => setGraduationYear(e.target.value)} placeholder="e.g., 2024" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="organization">Organization / Company</Label>
                  <Input id="organization" value={organization} onChange={(e) => setOrganization(e.target.value)} placeholder="Where do you work / study now?" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="position">Position / Role</Label>
                  <Input id="position" value={position} onChange={(e) => setPosition(e.target.value)} placeholder="e.g., Software Engineer" />
                </div>
                <div className="space-y-2 sm:col-span-2">
                  <Label htmlFor="profession">Profession / Field</Label>
                  <Input id="profession" value={profession} onChange={(e) => setProfession(e.target.value)} placeholder="e.g., Medicine, Education, Engineering" />
                </div>
              </div>

              <div className="space-y-3 rounded-lg border p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Willing to help others</Label>
                    <p className="text-sm text-muted-foreground">Show a "Helping" badge so people can reach out for guidance, jobs or services.</p>
                  </div>
                  <Switch checked={willingToHelp} onCheckedChange={setWillingToHelp} />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label className="text-base">Show contact info on my profile</Label>
                    <p className="text-sm text-muted-foreground">Phone and WhatsApp will be visible to other signed-in members.</p>
                  </div>
                  <Switch checked={contactVisible} onCheckedChange={setContactVisible} />
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone</Label>
                  <Input id="phone" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+1 555 555 5555" />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="whatsapp">WhatsApp</Label>
                  <Input id="whatsapp" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} placeholder="+1 555 555 5555" />
                </div>
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={saving} className="gap-2">
                  <Save className="w-4 h-4" />
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
