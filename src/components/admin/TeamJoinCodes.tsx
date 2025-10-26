import { useState, useEffect } from "react";
import { useTranslation } from "react-i18next";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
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
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { Copy, Trash2, ToggleLeft, ToggleRight } from "lucide-react";
import { format, addDays } from "date-fns";

const generateCode = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const segments = 2;
  const segmentLength = 4;

  const parts = Array.from({ length: segments }, () => {
    return Array.from(
      { length: segmentLength },
      () => chars[Math.floor(Math.random() * chars.length)]
    ).join("");
  });

  return `TEAM-${parts.join("-")}`;
};

export const TeamJoinCodes = () => {
  const { t } = useTranslation();
  const { toast } = useToast();
  const [teams, setTeams] = useState<any[]>([]);
  const [codes, setCodes] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    team_id: "",
    role: "user",
    expires_in: "7",
    max_uses: "",
  });

  useEffect(() => {
    fetchTeams();
    fetchCodes();
  }, []);

  const fetchTeams = async () => {
    const { data } = await supabase.from("teams").select("*").order("name");
    if (data) setTeams(data);
  };

  const fetchCodes = async () => {
    const { data } = await supabase
      .from("team_join_codes")
      .select("*, teams(name)")
      .order("created_at", { ascending: false });
    if (data) setCodes(data);
  };

  const handleGenerate = async () => {
    if (!formData.team_id) {
      toast({
        title: t("admin.joinCodes.selectTeam"),
        variant: "destructive",
      });
      return;
    }

    setLoading(true);
    try {
      const code = generateCode();
      const expiresAt = addDays(new Date(), parseInt(formData.expires_in));

      const { data: userData } = await supabase.auth.getUser();

      const { error } = await supabase.from("team_join_codes").insert([{
        code,
        team_id: formData.team_id,
        role: formData.role as "admin" | "user",
        expires_at: expiresAt.toISOString(),
        max_uses: formData.max_uses ? parseInt(formData.max_uses) : null,
        created_by: userData?.user?.id,
      }]);

      if (error) throw error;

      toast({
        title: t("admin.joinCodes.codeGenerated"),
        description: code,
      });

      fetchCodes();
      setFormData({ team_id: "", role: "user", expires_in: "7", max_uses: "" });
    } catch (error: any) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    toast({ title: t("admin.joinCodes.codeCopied") });
  };

  const toggleActive = async (id: string, currentState: boolean) => {
    const { error } = await supabase
      .from("team_join_codes")
      .update({ is_active: !currentState })
      .eq("id", id);

    if (error) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    } else {
      fetchCodes();
      toast({
        title: currentState
          ? t("admin.joinCodes.deactivated")
          : t("admin.joinCodes.activated"),
      });
    }
  };

  const deleteCode = async (id: string) => {
    if (!confirm(t("admin.joinCodes.confirmDelete"))) return;

    const { error } = await supabase.from("team_join_codes").delete().eq("id", id);

    if (error) {
      toast({
        title: t("common.error"),
        description: error.message,
        variant: "destructive",
      });
    } else {
      fetchCodes();
      toast({ title: t("admin.joinCodes.deleted") });
    }
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{t("admin.joinCodes.generateNew")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div>
              <Label>{t("admin.joinCodes.selectTeam")}</Label>
              <Select
                value={formData.team_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, team_id: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("admin.joinCodes.selectTeam")} />
                </SelectTrigger>
                <SelectContent>
                  {teams.map((team) => (
                    <SelectItem key={team.id} value={team.id}>
                      {team.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t("admin.joinCodes.selectRole")}</Label>
              <Select
                value={formData.role}
                onValueChange={(value) =>
                  setFormData({ ...formData, role: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">{t("common.roleUser")}</SelectItem>
                  <SelectItem value="admin">{t("common.roleAdmin")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t("admin.joinCodes.expiresIn")}</Label>
              <Select
                value={formData.expires_in}
                onValueChange={(value) =>
                  setFormData({ ...formData, expires_in: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="1">{t("admin.joinCodes.duration1Day")}</SelectItem>
                  <SelectItem value="7">{t("admin.joinCodes.duration7Days")}</SelectItem>
                  <SelectItem value="30">{t("admin.joinCodes.duration30Days")}</SelectItem>
                  <SelectItem value="365">{t("admin.joinCodes.duration1Year")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <Label>{t("admin.joinCodes.maxUses")}</Label>
              <Input
                type="number"
                placeholder={t("admin.joinCodes.unlimited")}
                value={formData.max_uses}
                onChange={(e) =>
                  setFormData({ ...formData, max_uses: e.target.value })
                }
              />
            </div>
          </div>

          <Button
            onClick={handleGenerate}
            disabled={loading}
            className="mt-4"
          >
            {t("admin.joinCodes.generateNew")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>{t("admin.joinCodes.title")}</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("admin.joinCodes.code")}</TableHead>
                <TableHead>{t("common.team")}</TableHead>
                <TableHead>{t("common.role")}</TableHead>
                <TableHead>{t("admin.joinCodes.expires")}</TableHead>
                <TableHead>{t("admin.joinCodes.used")}</TableHead>
                <TableHead>{t("common.status")}</TableHead>
                <TableHead>{t("common.actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {codes.map((code) => (
                <TableRow key={code.id}>
                  <TableCell className="font-mono">{code.code}</TableCell>
                  <TableCell>{code.teams?.name}</TableCell>
                  <TableCell className="capitalize">{code.role}</TableCell>
                  <TableCell>
                    {format(new Date(code.expires_at), "MMM d, yyyy")}
                  </TableCell>
                  <TableCell>
                    {code.times_used}
                    {code.max_uses ? `/${code.max_uses}` : "/∞"}
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        code.is_active ? "text-green-600" : "text-muted-foreground"
                      }
                    >
                      {code.is_active ? t("common.active") : t("common.inactive")}
                    </span>
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => copyCode(code.code)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => toggleActive(code.id, code.is_active)}
                      >
                        {code.is_active ? (
                          <ToggleRight className="h-4 w-4" />
                        ) : (
                          <ToggleLeft className="h-4 w-4" />
                        )}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => deleteCode(code.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
};
