import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { useTranslation } from "react-i18next";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Mail, Send, Ban, UserCheck } from "lucide-react";

interface Team {
  id: string;
  name: string;
}

interface UserProfile {
  id: string;
  email: string;
  team_id: string | null;
  invitation_sent_at: string | null;
  invitation_accepted_at: string | null;
  teams: { name: string } | null;
  user_roles: { role: string }[];
  banned_until: string | null;
}

const UserManagement = () => {
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [teams, setTeams] = useState<Team[]>([]);
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [resendingId, setResendingId] = useState<string | null>(null);
  const [banningId, setBanningId] = useState<string | null>(null);
  const [banDialogOpen, setBanDialogOpen] = useState(false);
  const [userToBan, setUserToBan] = useState<{ id: string; email: string; action: "ban" | "unban" } | null>(null);
  
  // Invite form state
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteTeam, setInviteTeam] = useState<string>("");
  const [inviteRole, setInviteRole] = useState<string>("user");
  
  const { toast } = useToast();
  const { t } = useTranslation();

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [profilesResult, rolesResult, teamsResult] = await Promise.all([
        supabase.from('profiles').select('id, email, team_id, invitation_sent_at, invitation_accepted_at, teams!fk_profiles_team(name)'),
        supabase.from('user_roles').select('user_id, role'),
        supabase.from('teams').select('id, name').order('name'),
      ]);

      if (profilesResult.error) throw profilesResult.error;
      if (teamsResult.error) throw teamsResult.error;

      const profiles = profilesResult.data || [];
      const roles = rolesResult.data || [];
      
      // Fetch auth users data to get ban status
      const { data: authData } = await supabase.auth.admin.listUsers();
      const authUsers = authData?.users || [];
      
      const usersWithRoles = profiles.map(profile => {
        const authUser = authUsers.find(au => au.id === profile.id);
        return {
          ...profile,
          user_roles: roles.filter(r => r.user_id === profile.id).map(r => ({ role: r.role })),
          banned_until: (authUser as any)?.banned_until || null
        };
      });

      setUsers(usersWithRoles);
      setTeams(teamsResult.data || []);
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: "Could not load data",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleInviteUser = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!inviteEmail) {
      toast({
        title: t('account.error'),
        description: "Please enter an email address",
        variant: "destructive",
      });
      return;
    }

    setInviting(true);
    try {
      const { error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: inviteEmail,
          teamId: inviteTeam || null,
          role: inviteRole,
        },
      });

      if (error) throw error;

      toast({
        title: t('account.success'),
        description: t('admin.inviteSuccess'),
      });
      
      setInviteEmail("");
      setInviteTeam("");
      setInviteRole("user");
      loadData();
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: error.message || t('admin.inviteError'),
        variant: "destructive",
      });
    } finally {
      setInviting(false);
    }
  };

  const handleResendInvitation = async (userId: string, email: string) => {
    setResendingId(userId);
    try {
      const user = users.find(u => u.id === userId);
      if (!user) return;

      const { error } = await supabase.functions.invoke('invite-user', {
        body: {
          email: email,
          teamId: user.team_id,
          role: user.user_roles[0]?.role || 'user',
        },
      });

      if (error) throw error;

      toast({
        title: t('account.success'),
        description: t('admin.resendSuccess'),
      });
      
      loadData();
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setResendingId(null);
    }
  };

  const handleTeamChange = async (userId: string, teamId: string | null) => {
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ team_id: teamId === "none" ? null : teamId })
        .eq('id', userId);

      if (error) throw error;

      toast({
        title: t('account.success'),
        description: "Team assignment updated",
      });
      loadData();
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleRoleToggle = async (userId: string, role: string, hasRole: boolean) => {
    try {
      if (hasRole) {
        const { error } = await supabase
          .from('user_roles')
          .delete()
          .eq('user_id', userId)
          .eq('role', role as 'admin' | 'user');

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('user_roles')
          .insert({ user_id: userId, role: role as 'admin' | 'user' });

        if (error) throw error;
      }

      toast({
        title: t('account.success'),
        description: "Role updated",
      });
      loadData();
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBanDialogOpen = (userId: string, email: string, isBanned: boolean) => {
    setUserToBan({
      id: userId,
      email: email,
      action: isBanned ? "unban" : "ban"
    });
    setBanDialogOpen(true);
  };

  const handleBanUser = async () => {
    if (!userToBan) return;

    setBanningId(userToBan.id);
    setBanDialogOpen(false);
    
    try {
      const { error } = await supabase.functions.invoke('manage-user-status', {
        body: {
          userId: userToBan.id,
          action: userToBan.action,
        },
      });

      if (error) throw error;

      toast({
        title: t('account.success'),
        description: userToBan.action === "ban" 
          ? "User has been banned successfully" 
          : "User has been activated successfully",
      });
      
      loadData();
    } catch (error: any) {
      toast({
        title: t('account.error'),
        description: error.message || `Failed to ${userToBan.action} user`,
        variant: "destructive",
      });
    } finally {
      setBanningId(null);
      setUserToBan(null);
    }
  };

  const getUserStatus = (user: UserProfile) => {
    if (user.banned_until) {
      return <Badge variant="destructive" className="flex items-center gap-1">
        <Ban className="h-3 w-3" />
        Banned
      </Badge>;
    }
    if (user.invitation_accepted_at) {
      return <Badge variant="default" className="flex items-center gap-1">
        <UserCheck className="h-3 w-3" />
        Active
      </Badge>;
    }
    return <Badge variant="default" className="flex items-center gap-1">
      <UserCheck className="h-3 w-3" />
      Active
    </Badge>;
  };

  const getInvitationStatus = (user: UserProfile) => {
    if (user.invitation_accepted_at) {
      return <Badge variant="default">{t('admin.statusActive')}</Badge>;
    }
    if (user.invitation_sent_at) {
      return <Badge variant="secondary">{t('admin.statusPending')}</Badge>;
    }
    return <Badge variant="default">{t('admin.statusActive')}</Badge>;
  };

  if (loading) {
    return <div>{t('common.loading')}</div>;
  }

  return (
    <div className="space-y-6">
      {/* Invite User Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Mail className="h-5 w-5" />
            {t('admin.inviteUser')}
          </CardTitle>
          <CardDescription>{t('admin.inviteUserDescription')}</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleInviteUser} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="space-y-2">
                <Label htmlFor="email">{t('auth.email')}</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="user@example.com"
                  value={inviteEmail}
                  onChange={(e) => setInviteEmail(e.target.value)}
                  required
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="team">{t('admin.selectTeam')}</Label>
                <Select value={inviteTeam} onValueChange={setInviteTeam}>
                  <SelectTrigger id="team">
                    <SelectValue placeholder={t('admin.selectTeam')} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">No team</SelectItem>
                    {teams.map((team) => (
                      <SelectItem key={team.id} value={team.id}>
                        {team.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="role">{t('admin.selectRole')}</Label>
                <Select value={inviteRole} onValueChange={setInviteRole}>
                  <SelectTrigger id="role">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="user">User</SelectItem>
                    <SelectItem value="moderator">Moderator</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              
              <div className="flex items-end">
                <Button type="submit" disabled={inviting} className="w-full">
                  <Send className="mr-2 h-4 w-4" />
                  {inviting ? t('admin.inviting') : t('admin.inviteButton')}
                </Button>
              </div>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Users List */}
      <Card>
        <CardHeader>
          <CardTitle>{t('admin.users')}</CardTitle>
          <CardDescription>Manage user teams and roles</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t('auth.email')}</TableHead>
                  <TableHead>{t('account.team')}</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>User Status</TableHead>
                  <TableHead>Invitation</TableHead>
                  <TableHead>{t('admin.actions')}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => {
                  const isAdmin = user.user_roles.some((r) => r.role === 'admin');
                  const isPending = user.invitation_sent_at && !user.invitation_accepted_at;
                  const isBanned = !!user.banned_until;
                  
                  return (
                    <TableRow key={user.id} className={isBanned ? "opacity-60" : ""}>
                      <TableCell className="font-medium">{user.email}</TableCell>
                      <TableCell>
                        <Select
                          value={user.team_id || "none"}
                          onValueChange={(value) => handleTeamChange(user.id, value)}
                          disabled={isBanned}
                        >
                          <SelectTrigger className="w-[180px]">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="none">No team</SelectItem>
                            {teams.map((team) => (
                              <SelectItem key={team.id} value={team.id}>
                                {team.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        <Button
                          size="sm"
                          variant={isAdmin ? "default" : "outline"}
                          onClick={() => handleRoleToggle(user.id, 'admin', isAdmin)}
                          disabled={isBanned}
                        >
                          {isAdmin ? "Remove Admin" : "Make Admin"}
                        </Button>
                      </TableCell>
                      <TableCell>{getUserStatus(user)}</TableCell>
                      <TableCell>{getInvitationStatus(user)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          {!isBanned && isPending && (
                            <Button
                              size="sm"
                              variant="ghost"
                              onClick={() => handleResendInvitation(user.id, user.email)}
                              disabled={resendingId === user.id}
                            >
                              <Mail className="mr-2 h-4 w-4" />
                              {resendingId === user.id ? t('admin.resending') : t('admin.resendInvitation')}
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant={isBanned ? "default" : "destructive"}
                            onClick={() => handleBanDialogOpen(user.id, user.email, isBanned)}
                            disabled={banningId === user.id}
                          >
                            {isBanned ? (
                              <>
                                <UserCheck className="mr-2 h-4 w-4" />
                                {banningId === user.id ? "Activating..." : "Activate"}
                              </>
                            ) : (
                              <>
                                <Ban className="mr-2 h-4 w-4" />
                                {banningId === user.id ? "Banning..." : "Ban User"}
                              </>
                            )}
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })}
                {users.length === 0 && (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center text-muted-foreground py-8">
                      No users found
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Ban/Unban Confirmation Dialog */}
      <AlertDialog open={banDialogOpen} onOpenChange={setBanDialogOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {userToBan?.action === "ban" ? "Ban User" : "Activate User"}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {userToBan?.action === "ban" ? (
                <>
                  Are you sure you want to ban <strong>{userToBan?.email}</strong>?
                  <br /><br />
                  This will:
                  <ul className="list-disc list-inside mt-2 space-y-1">
                    <li>Immediately prevent them from logging in</li>
                    <li>Preserve all their data and history</li>
                    <li>Can be reversed by activating the user again</li>
                  </ul>
                </>
              ) : (
                <>
                  Are you sure you want to activate <strong>{userToBan?.email}</strong>?
                  <br /><br />
                  This will allow them to log in again and access the system.
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleBanUser}
              className={userToBan?.action === "ban" ? "bg-destructive hover:bg-destructive/90" : ""}
            >
              {userToBan?.action === "ban" ? "Ban User" : "Activate User"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default UserManagement;
