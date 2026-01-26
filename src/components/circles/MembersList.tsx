import { useEffect, useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { Card, CardContent } from '@/components/ui/card';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { Users, Crown } from 'lucide-react';

interface Member {
  id: string;
  user_id: string;
  status: 'pending' | 'approved';
  profile?: {
    display_name: string;
    university: string | null;
    role: 'student' | 'ostadh';
  };
}

interface MembersListProps {
  circleId: string;
  ownerId: string;
}

export default function MembersList({ circleId, ownerId }: MembersListProps) {
  const [members, setMembers] = useState<Member[]>([]);
  const [ownerProfile, setOwnerProfile] = useState<{ display_name: string; university: string | null; role: 'student' | 'ostadh' } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchMembers();
  }, [circleId]);

  const fetchMembers = async () => {
    try {
      // Fetch owner profile
      const { data: ownerData } = await supabase
        .from('profiles')
        .select('display_name, university, role')
        .eq('user_id', ownerId)
        .single();

      if (ownerData) {
        setOwnerProfile(ownerData as { display_name: string; university: string | null; role: 'student' | 'ostadh' });
      }

      // Fetch members
      const { data: membersData } = await supabase
        .from('circle_memberships')
        .select('id, user_id, status')
        .eq('circle_id', circleId)
        .eq('status', 'approved');

      if (membersData && membersData.length > 0) {
        // Fetch profiles separately
        const userIds = membersData.map(m => m.user_id);
        const { data: profilesData } = await supabase
          .from('profiles')
          .select('user_id, display_name, university, role')
          .in('user_id', userIds);

        const profileMap = new Map(profilesData?.map(p => [p.user_id, p]) || []);

        setMembers(membersData.map(m => ({
          ...m,
          profile: profileMap.get(m.user_id) as { display_name: string; university: string | null; role: 'student' | 'ostadh' } | undefined
        })));
      } else {
        setMembers([]);
      }
    } catch (error) {
      console.error('Error fetching members:', error);
    } finally {
      setLoading(false);
    }
  };

  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);
  };

  if (loading) {
    return (
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-16 rounded-lg" />
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Owner */}
      {ownerProfile && (
        <Card className="border-0 shadow-soft animate-fade-in">
          <CardContent className="flex items-center gap-4 p-4">
            <Avatar className="h-10 w-10">
              <AvatarFallback className="bg-primary text-primary-foreground text-sm">
                {getInitials(ownerProfile.display_name)}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <div className="flex items-center gap-2">
                <span className="font-medium">{ownerProfile.display_name}</span>
                <Badge variant="default" className="gap-1">
                  <Crown className="w-3 h-3" /> Owner
                </Badge>
                <Badge variant="outline" className="capitalize">{ownerProfile.role}</Badge>
              </div>
              {ownerProfile.university && (
                <p className="text-sm text-muted-foreground">{ownerProfile.university}</p>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Members */}
      {members.length === 0 ? (
        <Card className="border-dashed border-2">
          <CardContent className="flex flex-col items-center justify-center py-8 text-center">
            <div className="p-3 rounded-full bg-muted mb-3">
              <Users className="w-5 h-5 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground">
              No other members yet. Invite people to join this circle.
            </p>
          </CardContent>
        </Card>
      ) : (
        members.map((member, index) => (
          <Card 
            key={member.id} 
            className="border-0 shadow-soft animate-fade-in"
            style={{ animationDelay: `${(index + 1) * 0.1}s` }}
          >
            <CardContent className="flex items-center gap-4 p-4">
              <Avatar className="h-10 w-10">
                <AvatarFallback className="bg-secondary text-secondary-foreground text-sm">
                  {member.profile ? getInitials(member.profile.display_name) : 'U'}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-medium">{member.profile?.display_name || 'Unknown'}</span>
                  <Badge variant="outline" className="capitalize">{member.profile?.role}</Badge>
                </div>
                {member.profile?.university && (
                  <p className="text-sm text-muted-foreground">{member.profile.university}</p>
                )}
              </div>
            </CardContent>
          </Card>
        ))
      )}
    </div>
  );
}
