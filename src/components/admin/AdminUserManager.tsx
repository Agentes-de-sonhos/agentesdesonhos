import { csvCellText } from "@/lib/csvSafe";
import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { DEFAULT_DEACTIVATION_NOTICE, DEACTIVATION_NOTICE_MAX } from "@/lib/accountAccessNotice";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Users,
  Search,
  Shield,
  UserCheck,
  Loader2,
  CreditCard,
  UserPlus,
  KeyRound,
  Globe,
  Trash2,
  Eye,
  EyeOff,
  Settings2,
  LogOut,
  Download,
  Link2,
  Copy,
  MessageCircle,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";
import { format } from "date-fns";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { clearImpersonationData, setImpersonationData, type ImpersonationData } from "@/lib/impersonation";
import { UserFeatureAccessDialog } from "./UserFeatureAccessDialog";
import { WhiteLabelAdminDialog } from "./WhiteLabelAdminDialog";
import { PLAN_LABELS, type SubscriptionPlan } from "@/types/subscription";
import { AdminUserUsageReport } from "./AdminUserUsageReport";
import {
  buildAdminAccountRows,
  allowedActions,
  type AdminAccountRow,
  type TeamOverview,
} from "@/lib/adminUserAccounts";
import { parseDeleteUserError } from "@/lib/adminDeleteGuard";

const ROLE_OPTIONS: { value: "admin" | "agente" | "promotor" | "fornecedor"; label: string }[] = [
  { value: "agente", label: "Agente" },
  { value: "admin", label: "Admin" },
  { value: "promotor", label: "Promotor" },
  { value: "fornecedor", label: "Fornecedor" },
];

const PLAN_OPTIONS: { value: SubscriptionPlan; label: string }[] = [
  { value: "start", label: PLAN_LABELS.start },
  { value: "profissional", label: PLAN_LABELS.profissional },
  { value: "premium", label: PLAN_LABELS.premium },
  { value: "fundador", label: PLAN_LABELS.fundador },
  { value: "promo_grupo_sc", label: PLAN_LABELS.promo_grupo_sc },
  { value: "fornecedor_parceiro", label: PLAN_LABELS.fornecedor_parceiro },
];

interface UserWithDetails {
  id: string;
  user_id: string;
  name: string;
  email: string;
  phone: string | null;
  agency_name: string | null;
  city: string | null;
  state: string | null;
  created_at: string;
  role: "admin" | "agente";
  plan: SubscriptionPlan;
  is_active: boolean;
  monthly_paid: boolean;
  kind?: "master" | "member" | "invite";
  plan_inherited?: boolean;
  is_orphan?: boolean;
  access_profile_name?: string | null;
  master_name?: string | null;
  team_member_id?: string | null;
  invite_id?: string | null;
  team_status?: string | null;
}

export function AdminUserManager() {
  const [searchTerm, setSearchTerm] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("all");
  const [planFilter, setPlanFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [deactivationTarget, setDeactivationTarget] = useState<Pick<UserWithDetails, "user_id" | "name" | "email"> | null>(null);
  const [customNotice, setCustomNotice] = useState(false);
  const [noticeText, setNoticeText] = useState("");
  const closeDeactivation = () => { setDeactivationTarget(null); setCustomNotice(false); setNoticeText(""); };
  const [editingUser, setEditingUser] = useState<UserWithDetails | null>(null);
  const [selectedPlan, setSelectedPlan] = useState<string>("");
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deletingUser, setDeletingUser] = useState<UserWithDetails | null>(null);
  const [newUser, setNewUser] = useState({ name: "", email: "", phone: "", agency_name: "", role: "agente", plan: "essencial", password: "" });
  const [showNewUserPassword, setShowNewUserPassword] = useState(false);
  const [featureAccessUser, setFeatureAccessUser] = useState<UserWithDetails | null>(null);
  const [whiteLabelUser, setWhiteLabelUser] = useState<UserWithDetails | null>(null);
  const [setupLinkUser, setSetupLinkUser] = useState<UserWithDetails | null>(null);
  const [setupLinkUrl, setSetupLinkUrl] = useState<string>("");
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const navigate = useNavigate();

  const currentMonth = new Date().getMonth() + 1;
  const currentYear = new Date().getFullYear();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["admin-users-full"],
    queryFn: async () => {
      // Fetch profiles, roles, subscriptions, emails, and monthly payments in parallel
      const [profilesRes, rolesRes, subsRes, emailsRes, paymentsRes, teamRes] = await Promise.all([
        supabase.from("profiles").select("*").order("created_at", { ascending: false }),
        supabase.from("user_roles").select("user_id, role"),
        supabase.from("subscriptions").select("user_id, plan, is_active"),
        supabase.functions.invoke("admin-list-emails"),
        supabase.from("monthly_payments").select("user_id, is_paid").eq("month", currentMonth).eq("year", currentYear),
        supabase.rpc("admin_team_accounts_overview"),
      ]);

      if (profilesRes.error) throw profilesRes.error;
      if (rolesRes.error) throw rolesRes.error;
      if (subsRes.error) throw subsRes.error;

      const emailMap: Record<string, string> = emailsRes.data?.emails || {};
      const paymentMap: Record<string, boolean> = {};
      (paymentsRes.data || []).forEach((p: any) => { paymentMap[p.user_id] = p.is_paid; });

      const baseRows = (profilesRes.data || []).map((profile) => {
        const userRoles = rolesRes.data?.filter((r) => r.user_id === profile.user_id) || [];
        const hasAdmin = userRoles.some((r) => r.role === "admin");
        const userRole = hasAdmin ? "admin" : (userRoles[0]?.role || "agente");
        const userSub = subsRes.data?.find((s) => s.user_id === profile.user_id);

        return {
          id: profile.id,
          user_id: profile.user_id,
          name: profile.name,
          email: emailMap[profile.user_id] || "",
          phone: profile.phone,
          agency_name: profile.agency_name,
          city: profile.city,
          state: profile.state,
          created_at: profile.created_at,
          role: (userRole as "admin" | "agente") || "agente",
          plan: (userSub?.plan as SubscriptionPlan) || "start",
          is_active: userSub?.is_active ?? true,
          monthly_paid: paymentMap[profile.user_id] ?? false,
        } as unknown as AdminAccountRow;
      });

      // Sobrepõe colaboradores de equipe (e-mail real + plano herdado da master)
      // e adiciona os convites pendentes como linhas próprias.
      const overview = (teamRes.data as unknown as TeamOverview | null) ?? null;
      if (teamRes.error) console.error("admin_team_accounts_overview error", teamRes.error);
      return buildAdminAccountRows(baseRows, overview) as unknown as UserWithDetails[];
    },
  });

  const toggleRoleMutation = useMutation({
    mutationFn: async ({ userId, newRole }: { userId: string; newRole: "admin" | "agente" }) => {
      const { error } = await supabase
        .from("user_roles")
        .update({ role: newRole })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast({ title: "Permissão atualizada!" });
    },
    onError: () => {
      toast({ title: "Erro ao atualizar permissão", variant: "destructive" });
    },
  });

  const updatePlanMutation = useMutation({
    mutationFn: async ({ userId, plan }: { userId: string; plan: "start" | "essencial" | "profissional" }) => {
      const { error } = await supabase
        .from("subscriptions")
        .update({ plan })
        .eq("user_id", userId);
      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast({ title: "Plano atualizado!" });
      setEditingUser(null);
    },
    onError: () => {
      toast({ title: "Erro ao atualizar plano", variant: "destructive" });
    },
  });

  const togglePaymentMutation = useMutation({
    mutationFn: async ({ userId, isPaid }: { userId: string; isPaid: boolean }) => {
      const { data: existing } = await supabase
        .from("monthly_payments")
        .select("id")
        .eq("user_id", userId)
        .eq("month", currentMonth)
        .eq("year", currentYear)
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from("monthly_payments")
          .update({ is_paid: isPaid, updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("monthly_payments")
          .insert({ user_id: userId, month: currentMonth, year: currentYear, is_paid: isPaid });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast({ title: "Pagamento atualizado!" });
    },
    onError: () => {
      toast({ title: "Erro ao atualizar pagamento", variant: "destructive" });
    },
  });
  const toggleActiveMutation = useMutation({
    mutationFn: async ({ userId, isActive, notice }: { userId: string; isActive: boolean; notice?: string }) => {
      const resp = await supabase.functions.invoke("admin-manage-account-access", {
        body: { user_id: userId, is_active: isActive, notice: isActive ? null : notice || null },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao alterar status");
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: (_, { isActive }) => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      if (!isActive) closeDeactivation();
      toast({ title: isActive ? "Usuário ativado com sucesso!" : "Usuário desativado." });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao atualizar status", description: err.message, variant: "destructive" });
    },
  });
  const [passwordUser, setPasswordUser] = useState<UserWithDetails | null>(null);
  const [newPassword, setNewPassword] = useState("");
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordSaved, setPasswordSaved] = useState(false);
  const setPasswordMutation = useMutation({
    mutationFn: async ({ userId, password }: { userId: string; password: string }) => {
      const resp = await supabase.functions.invoke("admin-reset-password", {
        body: { user_id: userId, new_password: password },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao alterar senha");
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: () => {
      setPasswordSaved(true);
      toast({ title: "Senha alterada com sucesso!" });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao alterar senha", description: err.message, variant: "destructive" });
    },
  });
  const resetPasswordMutation = useMutation({
    mutationFn: async (userId: string) => {
      const resp = await supabase.functions.invoke("admin-reset-password", {
        body: { user_id: userId },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao resetar senha");
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: (data) => {
      toast({ title: "E-mail de redefinição enviado!", description: `Enviado para ${data.email}` });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao enviar e-mail", description: err.message, variant: "destructive" });
    },
  });

  const forceLogoutMutation = useMutation({
    mutationFn: async (userId: string) => {
      const resp = await supabase.functions.invoke("admin-force-logout", {
        body: { user_id: userId },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao forçar logout");
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: () => {
      toast({ title: "Logout forçado com sucesso!", description: "Todas as sessões do usuário foram encerradas." });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao forçar logout", description: err.message, variant: "destructive" });
    },
  });

  const generateSetupLinkMutation = useMutation({
    mutationFn: async (user: UserWithDetails) => {
      const resp = await supabase.functions.invoke("admin-reset-password", {
        body: {
          user_id: user.user_id,
          return_link: true,
          redirect_to: `${window.location.origin}/reset-password`,
        },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao gerar link");
      if (resp.data?.error) throw new Error(resp.data.error);
      return { user, link: resp.data?.action_link as string };
    },
    onSuccess: ({ user, link }) => {
      if (!link) {
        toast({ title: "Não foi possível obter o link", variant: "destructive" });
        return;
      }
      setSetupLinkUser(user);
      setSetupLinkUrl(link);
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao gerar link", description: err.message, variant: "destructive" });
    },
  });
  const createUserMutation = useMutation({
    mutationFn: async (userData: typeof newUser) => {
      const { data: { session } } = await supabase.auth.getSession();
      const resp = await supabase.functions.invoke("admin-create-user", {
        body: userData,
      });
      if (resp.error) {
        let msg = resp.error.message || "Erro ao criar usuário";
        try {
          const ctx: any = (resp.error as any).context;
          if (ctx && typeof ctx.json === "function") {
            const body = await ctx.json();
            if (body?.error) msg = body.error;
          } else if (ctx && typeof ctx.text === "function") {
            const text = await ctx.text();
            try {
              const parsed = JSON.parse(text);
              if (parsed?.error) msg = parsed.error;
            } catch {}
          }
        } catch {}
        throw new Error(msg);
      }
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast({ title: "Usuário criado com sucesso!" });
      setShowCreateDialog(false);
      setNewUser({ name: "", email: "", phone: "", agency_name: "", role: "agente", plan: "essencial", password: "" });
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao criar usuário", description: err.message, variant: "destructive" });
    },
  });

  const deleteUserMutation = useMutation({
    mutationFn: async (userId: string) => {
      const resp = await supabase.functions.invoke("admin-delete-user", {
        body: { user_id: userId },
      });
      if (resp.error) throw new Error(await parseDeleteUserError(resp.error));
      if (resp.data?.error) throw new Error(resp.data.error);
      return resp.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin-users-full"] });
      toast({ title: "Usuário excluído com sucesso!" });
      setDeletingUser(null);
    },
    onError: (err: Error) => {
      toast({ title: "Erro ao excluir usuário", description: err.message, variant: "destructive" });
      setDeletingUser(null);
    },
  });

  const impersonateMutation = useMutation({
    mutationFn: async (user: UserWithDetails) => {
      // Save current admin session
      const { data: sessionData } = await supabase.auth.getSession();
      if (!sessionData.session) throw new Error("Sessão admin não encontrada");

      const resp = await supabase.functions.invoke("impersonate-user", {
        body: { targetUserId: user.user_id },
      });
      if (resp.error) throw new Error(resp.error.message || "Erro ao impersonar");
      if (resp.data?.error) throw new Error(resp.data.error);

      const { token_hash, email, target_user_name, target_user_id, impersonation_log_id } = resp.data;

      // Store admin session before switching
      const impData: ImpersonationData = {
        adminSessionAccess: sessionData.session.access_token,
        adminSessionRefresh: sessionData.session.refresh_token,
        targetUserName: target_user_name,
        targetUserId: target_user_id,
        adminId: sessionData.session.user.id,
        startedAt: new Date().toISOString(),
        impersonationLogId: impersonation_log_id ?? null,
      };
      setImpersonationData(impData);

      // Sign in as the target user using the magic link token
      const { error: verifyError } = await supabase.auth.verifyOtp({
        type: "magiclink",
        token_hash,
      });

      if (verifyError) {
        // Rollback
        clearImpersonationData();
        throw new Error("Erro ao autenticar como usuário: " + verifyError.message);
      }

      return target_user_name;
    },
    onSuccess: (name) => {
      toast({ title: "Modo suporte ativado", description: `Acessando como ${name}` });
      navigate("/dashboard");
    },
    onError: (err: Error) => {
      toast({ title: "Erro na impersonação", description: err.message, variant: "destructive" });
    },
  });

  const [statFilter, setStatFilter] = useState<string>("all");

  const filteredUsers = useMemo(() => {
    return users.filter((user) => {
      const matchesSearch =
        user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.agency_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.city?.toLowerCase().includes(searchTerm.toLowerCase());

      let matchesStat = true;
      const kind = user.kind ?? "master";
      if (statFilter === "members") matchesStat = kind === "member";
      else if (statFilter === "invites") matchesStat = kind === "invite";
      else if (statFilter === "admins") matchesStat = kind === "master" && user.role === "admin";
      else if (statFilter !== "all") matchesStat = kind === "master" && user.role !== "admin" && user.plan === statFilter;

      return matchesSearch && matchesStat;
    });
  }, [users, searchTerm, statFilter]);

  const stats = {
    // Estatísticas de plano consideram apenas contas comerciais (masters):
    // colaboradores herdam o plano e convites ainda não são contas.
    total: users.filter((u) => (u.kind ?? "master") === "master").length,
    admins: users.filter((u) => (u.kind ?? "master") === "master" && u.role === "admin").length,
    start: users.filter((u) => (u.kind ?? "master") === "master" && u.role !== "admin" && u.plan === "start").length,
    profissional: users.filter((u) => (u.kind ?? "master") === "master" && u.role !== "admin" && u.plan === "profissional").length,
    premium: users.filter((u) => (u.kind ?? "master") === "master" && u.role !== "admin" && u.plan === "premium").length,
    fundador: users.filter((u) => (u.kind ?? "master") === "master" && u.role !== "admin" && u.plan === "fundador").length,
    fornecedor_parceiro: users.filter((u) => (u.kind ?? "master") === "master" && u.role !== "admin" && u.plan === "fornecedor_parceiro").length,
  };

  const statCards: { key: string; label: string; value: number }[] = [
    { key: "all", label: "Total", value: stats.total },
    { key: "admins", label: "Admins", value: stats.admins },
    { key: "start", label: "Start", value: stats.start },
    { key: "profissional", label: "Profissional", value: stats.profissional },
    { key: "premium", label: "Premium", value: stats.premium },
    { key: "fundador", label: "Fundador", value: stats.fundador },
    { key: "fornecedor_parceiro", label: "Fornecedor Parceiro", value: stats.fornecedor_parceiro },
    { key: "members", label: "Colaboradores", value: users.filter((u) => u.kind === "member").length },
    { key: "invites", label: "Convites pendentes", value: users.filter((u) => u.kind === "invite").length },
  ];

  const planColors: Record<string, string> = {
    educa_pass: "bg-blue-500",
    cartao_digital: "bg-teal-500",
    essencial: "bg-muted-foreground",
    profissional: "bg-primary",
  };

  return (
    <Card className="border-0 shadow-md">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Users className="h-5 w-5" />
              Gerenciar Usuários
            </CardTitle>
            <CardDescription>
              Visualize, filtre e gerencie os usuários da plataforma
            </CardDescription>
          </div>
          <div className="flex gap-2">
            <AdminUserUsageReport />
            <Button
              variant="outline"
              onClick={() => {
                const headers = ["Nome","E-mail","Telefone","Agência","Cidade","Estado","Permissão","Plano","Ativo","Pago no Mês","Cadastrado em"];
                const escape = (v: any) => {
                  const s = csvCellText(v);
                  return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
                };
                const rows = filteredUsers.map((u) => [
                  u.name, u.email, u.phone, u.agency_name, u.city, u.state,
                  u.role, u.plan, u.is_active ? "Sim" : "Não", u.monthly_paid ? "Sim" : "Não",
                  u.created_at ? format(new Date(u.created_at), "yyyy-MM-dd HH:mm") : "",
                ].map(escape).join(";"));
                const csv = "\uFEFF" + [headers.join(";"), ...rows].join("\n");
                const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
                const url = URL.createObjectURL(blob);
                const a = document.createElement("a");
                a.href = url;
                a.download = `usuarios-${format(new Date(), "yyyy-MM-dd")}.csv`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                toast({ title: `${filteredUsers.length} usuários exportados` });
              }}
              className="gap-2"
              disabled={filteredUsers.length === 0}
            >
              <Download className="h-4 w-4" />
              Baixar CSV
            </Button>
            <Button onClick={() => setShowCreateDialog(true)} className="gap-2">
              <UserPlus className="h-4 w-4" />
              Adicionar Usuário
            </Button>
          </div>
        </div>

        {/* Stats — clicáveis para filtrar */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3 mt-4">
          {statCards.map((s) => {
            const active = statFilter === s.key;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => setStatFilter(s.key)}
                className={`text-center p-3 rounded-lg transition-colors ${
                  active ? "bg-primary text-primary-foreground" : "bg-muted hover:bg-muted/70"
                }`}
              >
                <p className="text-2xl font-bold">{s.value}</p>
                <p className={`text-xs ${active ? "opacity-90" : "text-muted-foreground"}`}>{s.label}</p>
              </button>
            );
          })}
        </div>

        {/* Search */}
        <div className="mt-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar por nome, e-mail, agência ou cidade..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="flex items-center justify-center py-8">
            <Loader2 className="h-6 w-6 animate-spin text-primary" />
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>Nenhum usuário encontrado</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Nome / Agência</TableHead>
                  <TableHead>E-mail</TableHead>
                  <TableHead>Telefone</TableHead>
                  <TableHead>Localização</TableHead>
                  <TableHead>Plano</TableHead>
                  <TableHead>Permissão</TableHead>
                  <TableHead>Cadastro</TableHead>
                  <TableHead>Pago</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Ações</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredUsers.map((user) => {
                  const kind = user.kind ?? "master";
                  const can = allowedActions({ kind, is_orphan: !!user.is_orphan });
                  return (
                  <TableRow key={user.id} className={user.role === "admin" && kind === "master" ? "bg-amber-50/60 dark:bg-amber-950/20 border-l-4 border-l-amber-500" : ""}>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        {user.role === "admin" && kind === "master" && (
                          <div className="flex-shrink-0 w-8 h-8 rounded-full bg-amber-500 flex items-center justify-center">
                            <Shield className="h-4 w-4 text-white" />
                          </div>
                        )}
                        <div>
                          <p className="font-medium">{user.name}</p>
                          {user.agency_name && (
                            <p className="text-sm text-muted-foreground">{user.agency_name}</p>
                          )}
                          {kind !== "master" && (
                            <p className="text-xs text-muted-foreground">
                              {kind === "invite" ? "Convite pendente" : "Colaborador"}
                              {user.master_name ? ` · equipe de ${user.master_name}` : ""}
                            </p>
                          )}
                          {user.access_profile_name && (
                            <p className="text-xs text-muted-foreground">Perfil: {user.access_profile_name}</p>
                          )}
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.email || "-"}
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {user.phone || "-"}
                    </TableCell>
                    <TableCell>
                    </TableCell>
                    <TableCell>
                      <div className="space-y-1">
                        <Badge className={`${planColors[user.plan]} text-white border-0`}>
                          {user.plan.charAt(0).toUpperCase() + user.plan.slice(1)}
                        </Badge>
                        {user.plan_inherited && (
                          <p className="text-xs text-muted-foreground">Herdado da conta master</p>
                        )}
                      </div>
                    </TableCell>
                    <TableCell>
                      {kind === "invite" ? (
                        <Badge variant="outline" className="gap-1 px-3 py-1 text-xs">
                          <UserPlus className="h-3 w-3" /> Convite pendente
                        </Badge>
                      ) : kind === "member" ? (
                        <Badge variant="secondary" className="gap-1 px-3 py-1 text-xs">
                          <Users className="h-3 w-3" /> Colaborador
                        </Badge>
                      ) : user.role === "admin" ? (
                        <Badge className="bg-amber-500 hover:bg-amber-600 text-white border-0 gap-1 px-3 py-1 text-xs font-semibold">
                          <Shield className="h-3 w-3" /> Administrador
                        </Badge>
                      ) : (
                        <Badge variant="secondary" className="gap-1 px-3 py-1 text-xs">
                          <UserCheck className="h-3 w-3" /> Agente
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground text-sm">
                      {user.created_at ? format(new Date(user.created_at), "dd/MM/yyyy") : "-"}
                    </TableCell>
                    <TableCell>
                      {can.togglePayment ? (
                        <Switch
                          checked={user.monthly_paid}
                          onCheckedChange={(checked) =>
                            togglePaymentMutation.mutate({
                              userId: user.user_id,
                              isPaid: checked,
                            })
                          }
                        />
                      ) : (
                        <span className="text-xs text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell>
                      {can.toggleActive ? (
                        <Switch
                          checked={user.is_active}
                          aria-label={user.is_active ? "Desativar " + user.name : "Reativar " + user.name}
                          disabled={toggleActiveMutation.isPending}
                          onCheckedChange={(checked) => {
                            if (checked) toggleActiveMutation.mutate({ userId: user.user_id, isActive: true });
                            else setDeactivationTarget(user);
                          }}
                        />
                      ) : user.is_orphan ? (
                        <Badge variant="destructive" className="text-xs">Registro órfão</Badge>
                      ) : (
                        <Badge variant={user.is_active ? "secondary" : "outline"} className="text-xs">
                          {kind === "invite" ? "Aguardando aceite" : user.is_active ? "Ativo" : "Inativo"}
                        </Badge>
                      )}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        {can.toggleRole && <Button
                          variant={user.role === "admin" ? "destructive" : "default"}
                          size="sm"
                          className="text-xs gap-1"
                          onClick={() =>
                            toggleRoleMutation.mutate({
                              userId: user.user_id,
                              newRole: user.role === "admin" ? "agente" : "admin",
                            })
                          }
                        >
                          {user.role === "admin" ? (
                            <><Shield className="h-3 w-3" /> Remover Admin</>
                          ) : (
                            <><Shield className="h-3 w-3" /> Tornar Admin</>
                          )}
                        </Button>}
                        {can.impersonate && <Button
                          variant="ghost"
                          size="icon"
                          title="Acessar como usuário"
                          className="text-amber-600 hover:text-amber-700"
                          onClick={() => impersonateMutation.mutate(user)}
                          disabled={impersonateMutation.isPending}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>}
                        {kind === "master" && <Button
                          variant="ghost"
                          size="icon"
                          title="Permissões especiais"
                          onClick={() => setFeatureAccessUser(user)}
                        >
                          <Settings2 className="h-4 w-4" />
                        </Button>}
                        {kind === "master" && <Button
                          variant="ghost"
                          size="icon"
                          title="White Label da agência"
                          className="text-amber-500 hover:text-amber-600"
                          onClick={() => setWhiteLabelUser(user)}
                        >
                          <Globe className="h-4 w-4" />
                        </Button>}
                        {can.resetPassword && <Button
                          variant="ghost"
                          size="icon"
                          title="Resetar senha"
                          onClick={() => resetPasswordMutation.mutate(user.user_id)}
                          disabled={resetPasswordMutation.isPending}
                        >
                          <KeyRound className="h-4 w-4" />
                        </Button>}
                        {can.resetPassword && <Button
                          variant="ghost"
                          size="icon"
                          title="Alterar senha"
                          onClick={() => setPasswordUser(user)}
                        >
                          <span className="sr-only">Alterar senha</span>
                          <KeyRound className="h-4 w-4 text-primary" />
                        </Button>}
                        {can.resetPassword && <Button
                          variant="ghost"
                          size="icon"
                          title="Gerar link para criar senha"
                          className="text-blue-600 hover:text-blue-700"
                          onClick={() => generateSetupLinkMutation.mutate(user)}
                          disabled={generateSetupLinkMutation.isPending}
                        >
                          <Link2 className="h-4 w-4" />
                        </Button>}
                        {can.changePlan && <Button
                          variant="outline"
                          size="icon"
                          onClick={() => {
                            setEditingUser(user);
                            setSelectedPlan(user.plan);
                          }}
                        >
                          <CreditCard className="h-4 w-4" />
                        </Button>}
                        {can.forceLogout && <Button
                          variant="ghost"
                          size="icon"
                          title="Forçar logout"
                          className="text-orange-600 hover:text-orange-700"
                          onClick={() => forceLogoutMutation.mutate(user.user_id)}
                          disabled={forceLogoutMutation.isPending}
                        >
                          <LogOut className="h-4 w-4" />
                        </Button>}
                        {can.delete && <Button
                          variant="ghost"
                          size="icon"
                          title="Excluir usuário"
                          className="text-destructive hover:text-destructive"
                          onClick={() => setDeletingUser(user)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>}
                        {kind === "invite" && (
                          <span className="text-xs text-muted-foreground">
                            Gerencie em Equipe e Permissões
                          </span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        <Dialog open={!!deactivationTarget} onOpenChange={(open) => {
          if (!open && !toggleActiveMutation.isPending) closeDeactivation();
        }}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Desativar acesso</DialogTitle>
              <DialogDescription>
                O acesso de {deactivationTarget?.name} será desativado. A mensagem abaixo será exibida somente para esta conta após uma tentativa válida de login.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              {deactivationTarget?.email && <p className="break-all text-sm font-medium">{deactivationTarget.email}</p>}
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="admin-custom-deactivation-notice">Personalizar mensagem</Label>
                <Switch id="admin-custom-deactivation-notice" checked={customNotice}
                  disabled={toggleActiveMutation.isPending} onCheckedChange={setCustomNotice} />
              </div>
              {customNotice ? <div className="space-y-1.5">
                <Label htmlFor="admin-deactivation-notice-text">Mensagem para este usuário</Label>
                <Textarea id="admin-deactivation-notice-text" value={noticeText} maxLength={DEACTIVATION_NOTICE_MAX}
                  rows={4} disabled={toggleActiveMutation.isPending}
                  placeholder={DEFAULT_DEACTIVATION_NOTICE} onChange={(event) => setNoticeText(event.target.value)} />
                <p className="text-xs text-muted-foreground">{noticeText.length}/{DEACTIVATION_NOTICE_MAX} · Se deixar em branco, usamos o aviso padrão.</p>
              </div> : <p className="rounded-lg border bg-muted/40 p-3 text-sm">{DEFAULT_DEACTIVATION_NOTICE}</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" disabled={toggleActiveMutation.isPending} onClick={closeDeactivation}>Cancelar</Button>
              <Button variant="destructive" disabled={!deactivationTarget || toggleActiveMutation.isPending}
                onClick={() => deactivationTarget && toggleActiveMutation.mutate({
                  userId: deactivationTarget.user_id, isActive: false, notice: customNotice ? noticeText.trim() : undefined,
                })}>Desativar usuário</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Edit Plan Dialog */}
        <Dialog open={!!editingUser} onOpenChange={() => setEditingUser(null)}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Alterar Plano</DialogTitle>
              <DialogDescription>
                Altere o plano de assinatura de {editingUser?.name}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Plano atual</Label>
                <Badge className={`${planColors[editingUser?.plan || "essencial"]} text-white mt-1`}>
                  {editingUser?.plan}
                </Badge>
              </div>
              <div>
                <Label>Novo plano</Label>
                <Select value={selectedPlan} onValueChange={setSelectedPlan}>
                  <SelectTrigger className="mt-1">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PLAN_OPTIONS.map((p) => (
                      <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setEditingUser(null)}>
                Cancelar
              </Button>
              <Button
                onClick={() => {
                  if (editingUser) {
                    updatePlanMutation.mutate({
                      userId: editingUser.user_id,
                      plan: selectedPlan as "start" | "essencial" | "profissional",
                    });
                  }
                }}
                disabled={updatePlanMutation.isPending}
              >
                {updatePlanMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Salvar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Create User Dialog */}
        <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Adicionar Novo Usuário</DialogTitle>
              <DialogDescription>
                Crie uma conta para um novo usuário. Defina uma senha ou deixe em branco para gerar uma temporária (o usuário poderá redefinir por e-mail).
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <Label>Nome *</Label>
                <Input
                  value={newUser.name}
                  onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
                  placeholder="Nome completo"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>E-mail *</Label>
                <Input
                  type="email"
                  value={newUser.email}
                  onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
                  placeholder="email@exemplo.com"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Telefone</Label>
                <Input
                  value={newUser.phone}
                  onChange={(e) => setNewUser({ ...newUser, phone: e.target.value })}
                  placeholder="(11) 99999-9999"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Agência</Label>
                <Input
                  value={newUser.agency_name}
                  onChange={(e) => setNewUser({ ...newUser, agency_name: e.target.value })}
                  placeholder="Nome da agência"
                  className="mt-1"
                />
              </div>
              <div>
                <Label>Senha</Label>
                <div className="relative mt-1">
                  <Input
                    type={showNewUserPassword ? "text" : "password"}
                    value={newUser.password}
                    onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
                    placeholder="Mínimo 6 caracteres (opcional)"
                    className="pr-10"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewUserPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    aria-label={showNewUserPassword ? "Ocultar senha" : "Mostrar senha"}
                  >
                    {showNewUserPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
                <p className="text-xs text-muted-foreground mt-1">
                  Se preenchida, o usuário poderá fazer login imediatamente com esta senha.
                </p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Permissão</Label>
                  <Select value={newUser.role} onValueChange={(v) => setNewUser({ ...newUser, role: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {ROLE_OPTIONS.map((r) => (
                        <SelectItem key={r.value} value={r.value}>{r.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label>Plano</Label>
                  <Select value={newUser.plan} onValueChange={(v) => setNewUser({ ...newUser, plan: v })}>
                    <SelectTrigger className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PLAN_OPTIONS.map((p) => (
                        <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
                Cancelar
              </Button>
              <Button
                onClick={() => createUserMutation.mutate(newUser)}
                disabled={
                  createUserMutation.isPending ||
                  !newUser.name ||
                  !newUser.email ||
                  (newUser.password.length > 0 && newUser.password.length < 6)
                }
              >
                {createUserMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Criar Usuário
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* Delete Confirmation Dialog */}
        <AlertDialog open={!!deletingUser} onOpenChange={() => setDeletingUser(null)}>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Excluir usuário</AlertDialogTitle>
              <AlertDialogDescription>
                Tem certeza que deseja excluir <strong>{deletingUser?.name}</strong>
                {deletingUser?.email ? ` (${deletingUser.email})` : ""}? Esta ação é irreversível e removerá todos os dados do usuário.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Cancelar</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={() => deletingUser && deleteUserMutation.mutate(deletingUser.user_id)}
                disabled={deleteUserMutation.isPending}
              >
                {deleteUserMutation.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Excluir
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>

        {/* Feature Access Dialog */}
        {featureAccessUser && (
          <UserFeatureAccessDialog
            open={!!featureAccessUser}
            onOpenChange={(open) => !open && setFeatureAccessUser(null)}
            userId={featureAccessUser.user_id}
            userName={featureAccessUser.name}
          />
        )}

        {/* White Label administration */}
        {whiteLabelUser && (
          <WhiteLabelAdminDialog
            open={!!whiteLabelUser}
            onOpenChange={(open) => !open && setWhiteLabelUser(null)}
            userId={whiteLabelUser.user_id}
            userName={whiteLabelUser.agency_name || whiteLabelUser.name}
          />
        )}

        {/* Password Setup Link Dialog */}
        <Dialog
          open={!!setupLinkUser}
          onOpenChange={(open) => {
            if (!open) {
              setSetupLinkUser(null);
              setSetupLinkUrl("");
            }
          }}
        >
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Link para criar senha</DialogTitle>
              <DialogDescription>
                Envie este link para <strong>{setupLinkUser?.name}</strong> ({setupLinkUser?.email}).
                Ao clicar, o usuário poderá definir a própria senha. O link expira em ~1 hora.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3">
              <div className="flex gap-2">
                <Input value={setupLinkUrl} readOnly className="font-mono text-xs" />
                <Button
                  variant="outline"
                  size="icon"
                  title="Copiar link"
                  onClick={() => {
                    navigator.clipboard.writeText(setupLinkUrl);
                    toast({ title: "Link copiado!" });
                  }}
                >
                  <Copy className="h-4 w-4" />
                </Button>
              </div>
              <div className="flex flex-wrap gap-2">
                {setupLinkUser?.phone && (
                  <Button
                    variant="default"
                    className="gap-2"
                    onClick={() => {
                      const phone = (setupLinkUser.phone || "").replace(/\D/g, "");
                      const text = encodeURIComponent(
                        `Olá ${setupLinkUser.name}! Bem-vindo(a) à Agentes de Sonhos. Para acessar sua conta, crie sua senha neste link: ${setupLinkUrl}`
                      );
                      window.open(`https://wa.me/${phone}?text=${text}`, "_blank");
                    }}
                  >
                    <MessageCircle className="h-4 w-4" /> Enviar por WhatsApp
                  </Button>
                )}
                <Button
                  variant="outline"
                  className="gap-2"
                  onClick={() => {
                    const subject = encodeURIComponent("Crie sua senha — Agentes de Sonhos");
                    const body = encodeURIComponent(
                      `Olá ${setupLinkUser?.name},\n\nSua conta foi criada. Clique no link abaixo para definir sua senha:\n${setupLinkUrl}\n\nEste link expira em 1 hora.`
                    );
                    window.open(
                      `mailto:${setupLinkUser?.email}?subject=${subject}&body=${body}`,
                      "_blank"
                    );
                  }}
                >
                  Enviar por e-mail
                </Button>
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                onClick={() => {
                  setSetupLinkUser(null);
                  setSetupLinkUrl("");
                }}
              >
                Fechar
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        <Dialog
          open={!!passwordUser}
          onOpenChange={(o) => {
            if (!o) { setPasswordUser(null); setNewPassword(""); setShowNewPassword(false); setPasswordSaved(false); }
          }}
        >
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Alterar senha do usuário</DialogTitle>
              <DialogDescription>
                {passwordUser?.name} — {passwordUser?.email}
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-2">
              <Label htmlFor="admin-new-password">Nova senha</Label>
              <div className="relative">
                <Input
                  id="admin-new-password"
                  type={showNewPassword ? "text" : "password"}
                  value={newPassword}
                  onChange={(e) => { setNewPassword(e.target.value); setPasswordSaved(false); }}
                  placeholder="Mínimo de 6 caracteres"
                  autoComplete="new-password"
                  className="pr-10"
                />
                <button
                  type="button"
                  className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground"
                  onClick={() => setShowNewPassword((v) => !v)}
                  aria-label={showNewPassword ? "Ocultar senha" : "Mostrar senha"}
                >
                  {showNewPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="button" variant="outline" size="sm" onClick={() => {
                  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
                  const arr = new Uint32Array(12);
                  crypto.getRandomValues(arr);
                  setNewPassword(Array.from(arr, (n) => chars[n % chars.length]).join(""));
                  setShowNewPassword(true);
                  setPasswordSaved(false);
                }}>Gerar senha segura</Button>
                {passwordSaved && (
                  <Button type="button" variant="outline" size="sm" className="gap-2" onClick={() => {
                    navigator.clipboard.writeText(newPassword);
                    toast({ title: "Senha copiada" });
                  }}>
                    <Copy className="h-4 w-4" /> Copiar senha
                  </Button>
                )}
              </div>
              {passwordSaved && <p className="text-sm text-muted-foreground">Senha salva. O usuário já pode entrar com ela.</p>}
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setPasswordUser(null)}>Fechar</Button>
              <Button
                disabled={newPassword.length < 6 || setPasswordMutation.isPending || passwordSaved}
                onClick={() => passwordUser && setPasswordMutation.mutate({ userId: passwordUser.user_id, password: newPassword })}
              >
                {setPasswordMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Salvar senha
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
}
