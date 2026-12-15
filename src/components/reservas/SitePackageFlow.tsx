import { useEffect, useId, useState } from "react";
import { SupplierCreateDialog } from "@/components/financial/SupplierCreateDialog";
import { useFinancialSuppliers } from "@/hooks/useFinancialSuppliers";
import { useAgencyOwnerId } from "@/hooks/useAgencyOwnerId";
import { Link } from "react-router-dom";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { formatPackageAmount, parsePackageAmount, useSitePackageOperations } from "@/hooks/useSitePackageOperations";
import type { PackageAction } from "@/hooks/useSitePackageOperations";
import type { TravelFile, TravelFileService } from "@/types/travelFile";

type Props = {
  file: TravelFile;
  service: TravelFileService;
  canEdit: boolean;
  canTakeReceipt: boolean;
  canViewAmounts: boolean;
  operationHref: string | null;
  nextAction: string | null;
  apply: ReturnType<typeof useSitePackageOperations>["apply"];
  children?: React.ReactNode;
};

export function SitePackageFlow({ file, service, canEdit, canTakeReceipt, canViewAmounts, operationHref, nextAction, apply, children }: Props) {
  const formId = useId();
  const [panel, setPanel] = useState<"conditions" | "unavailable" | "book" | "receipt" | null>(null);
  const [input, setInput] = useState("");
  const [error, setError] = useState("");
  const [supplierId, setSupplierId] = useState("");
  const [searchSupplier, setSearchSupplier] = useState("");
  const [creatingSupplier, setCreatingSupplier] = useState(false);
  const [newSupplier, setNewSupplier] = useState<{ id: string; name: string; agencyId: string } | null>(null);
  const { agencyOwnerId } = useAgencyOwnerId();
  const canChooseSupplier = !!agencyOwnerId && agencyOwnerId === file.agency_id;
  const supplierQuery = useFinancialSuppliers(agencyOwnerId, panel === "book" && canEdit && canChooseSupplier);
  const suppliers = supplierQuery.data ?? [];
  const createdHere = newSupplier?.agencyId === file.agency_id ? newSupplier : null;
  const supplier = canChooseSupplier ? suppliers.find((item) => item.id === supplierId) ?? (createdHere?.id === supplierId ? createdHere : null) : null;
  const options = createdHere && !suppliers.some((item) => item.id === createdHere.id) ? [createdHere, ...suppliers] : suppliers;
  const visibleSuppliers = options.filter((item) => item.id === supplierId || item.name.toLocaleLowerCase("pt-BR").includes(searchSupplier.trim().toLocaleLowerCase("pt-BR")));
  const converted = file.status === "in_operation" || file.status === "trip_completed";
  const cancelled = file.status === "cancelled";
  const available = service.status === "awaiting_client";
  const booked = service.status === "booked";
  const canAct = canEdit && !converted && !cancelled && file.status !== "sale_confirmed";
  const total = Number(service.reconfirmed_amount ?? 0);

  const openPanel = (mode: NonNullable<typeof panel>) => {
    setPanel(mode);
    setSupplierId("");
    setSearchSupplier("");
    setError("");
    setInput(mode === "conditions" && total > 0 ? String(total).replace(".", ",") : "");
  };
  const submit = async (action: PackageAction) => {
    setError("");
    const amount = ["conditions", "receipt"].includes(action) ? parsePackageAmount(input) : undefined;
    if (["conditions", "receipt"].includes(action) && (!(Number(amount) > 0) || (action === "receipt" && Number(amount) > total))) {
      setError("Confira o valor informado.");
      return;
    }
    if (action === "book" && !supplier) {
      setError("Selecione um fornecedor da agência.");
      return;
    }
    if (action === "unavailable" && !input.trim()) {
      setError("Informe o motivo.");
      return;
    }
    try {
      await apply.mutateAsync({ action, amount, supplier: action === "book" ? supplier?.name : undefined,
        reason: action === "unavailable" ? input : undefined });
      setPanel(null);
      toast.success(action === "receipt" ? "Recebimento registrado. A viagem está em Operações." : "Atendimento atualizado.");
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Não foi possível salvar. Tente de novo.");
    }
  };

  const label = converted ? "Em Operações" : cancelled ? "Cancelado" : booked ? "Reservado · aguardando sinal" :
    available ? nextAction === "book_supplier" ? "Cliente aceitou · confirmar com fornecedor" : "Aguardando cliente" : service.status === "unavailable" ? "Indisponível" :
      service.status === "reconfirming" ? "Em conferência" : "Pendente de conferência";

  return (
    <Card className="min-w-0 rounded-2xl border-border/60 p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold">Serviços da reserva</h3>
        <Badge variant="secondary">{label}</Badge>
      </div>
      <div className="mt-3 rounded-xl border p-4">
        <p className="text-sm font-medium">{service.product_name}</p>
        <p className="text-xs text-muted-foreground">{file.passengers_count} viajante(s) · 1 pacote</p>
        {children}
        {canViewAmounts && (
          <dl className="mt-3 grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
            <div><dt className="text-muted-foreground">Solicitado no site</dt><dd>{formatPackageAmount(Number(service.requested_amount ?? 0), file.currency)}</dd></div>
            <div><dt className="text-muted-foreground">Total reconfirmado</dt><dd>{total > 0 ? formatPackageAmount(total, file.currency) : "A conferir"}</dd></div>
          </dl>
        )}
        {service.supplier_name && <p className="mt-2 text-sm">Fornecedor: {service.supplier_name}</p>}
        {converted && (
          <div className="mt-4 space-y-2">
            <p className="text-sm text-muted-foreground">Emissão, entrega e saldo são acompanhados em Operações.</p>
            {operationHref && <Button asChild variant="outline"><Link to={operationHref}>Abrir operação</Link></Button>}
          </div>
        )}
        {canAct && !panel && (
          <div className="mt-4 flex flex-wrap gap-2">
            {!booked && canViewAmounts && <Button onClick={() => openPanel("conditions")}>{available ? "Revisar condições" : "Registrar condições conferidas"}</Button>}
            {!booked && !available && service.status !== "reconfirming" && <Button variant="outline" onClick={() => void submit("check")} disabled={apply.isPending}>Iniciar conferência</Button>}
            {!booked && <Button variant="outline" onClick={() => openPanel("unavailable")}>Marcar indisponível</Button>}
            {available && <>
              {nextAction !== "book_supplier" && <Button variant="outline" onClick={() => void submit("accept")} disabled={apply.isPending}>Registrar aceite do cliente</Button>}
              <Button variant="outline" onClick={() => openPanel("book")}>Registrar reserva confirmada</Button>
            </>}
            {booked && canTakeReceipt && <Button onClick={() => openPanel("receipt")}>Registrar sinal ou pagamento</Button>}
            {booked && !canTakeReceipt && <p className="text-sm text-muted-foreground">O titular da agência registra o recebimento para abrir a operação.</p>}
          </div>
        )}
        {panel && canAct && (
          <form className="mt-4 space-y-2" onSubmit={(e) => { e.preventDefault(); void submit(panel); }}>
            <Label htmlFor={formId}>{panel === "book" ? "Fornecedor" : panel === "unavailable" ? "Motivo ou alternativa" : panel === "receipt" ? "Valor efetivamente recebido" : "Total reconfirmado para todos os viajantes"}</Label>
            {panel === "book" ? (
              <div className="space-y-2">
                {canChooseSupplier ? <>
                  <Input aria-label="Buscar fornecedor" placeholder="Buscar pelo nome"
                    value={searchSupplier} onChange={(e) => setSearchSupplier(e.target.value)} />
                  <select id={formId} required value={supplierId} onChange={(e) => setSupplierId(e.target.value)}
                    disabled={supplierQuery.isPending || supplierQuery.isError}
                    className="h-10 w-full rounded-md border border-input bg-background px-3 text-sm">
                    <option value="">{supplierQuery.isPending ? "Carregando fornecedores…" : "Selecione um fornecedor"}</option>
                    {visibleSuppliers.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
                  </select>
                  {supplierQuery.isError ? <div className="space-y-1">
                    <p role="alert" className="text-sm text-destructive">Não foi possível carregar os fornecedores.</p>
                    <Button type="button" variant="outline" size="sm" onClick={() => void supplierQuery.refetch()}>Tentar novamente</Button>
                  </div> : !supplierQuery.isPending && <>
                    {!visibleSuppliers.length && <p className="text-xs text-muted-foreground">Nenhum fornecedor encontrado.</p>}
                    <Button type="button" variant="outline" size="sm" onClick={() => setCreatingSupplier(true)}>Cadastrar novo fornecedor</Button>
                  </>}
                </> : <p role="alert" className="text-sm text-muted-foreground">Não foi possível identificar a agência para listar os fornecedores.</p>}
              </div>
            ) : (
            <Input id={formId} required value={input} onChange={(e) => setInput(e.target.value)} maxLength={panel === "unavailable" ? 500 : panel === "book" ? 200 : 20}
              inputMode={panel === "receipt" || panel === "conditions" ? "decimal" : "text"} />
            )}
            <p className="text-xs text-muted-foreground">
              {panel === "conditions" ? "Use a ação após informar o preço e a disponibilidade ao cliente. Não envia mensagem automaticamente." :
                panel === "book" ? "Registre só depois do aceite do cliente e com a confirmação real do fornecedor." :
                panel === "receipt" ? "Registra um recebimento já realizado. Não cobra o cliente. O que faltar aparece em Operações." :
                "Deixe registrado o que ficou indisponível ou qual alternativa vai verificar."}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={apply.isPending || (panel === "book" && (!supplier || supplierQuery.isError))}>{panel === "receipt" ? "Salvar e abrir em Operações" : panel === "conditions" ? "Salvar e aguardar cliente" : "Salvar"}</Button>
              <Button type="button" variant="ghost" disabled={apply.isPending} onClick={() => { setPanel(null); setError(""); }}>Voltar</Button>
            </div>
          </form>
        )}
        {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
      </div>
      {canAct && canChooseSupplier && panel === "book" && creatingSupplier && (
        <SupplierCreateDialog open onOpenChange={setCreatingSupplier} expectedAgencyId={file.agency_id}
          onCreated={(item) => {
            setNewSupplier({ ...item, agencyId: file.agency_id });
            setSupplierId(item.id);
            setSearchSupplier("");
          }} />
      )}
    </Card>
  );
}

export function SitePackageReceipt({ fileId, total, received, currency, canEdit }: {
  fileId: string; total: number; received: number; currency: string; canEdit: boolean;
}) {
  const controlId = useId();
  const { apply } = useSitePackageOperations(fileId, false);
  const [input, setInput] = useState("");
  const [recorded, setRecorded] = useState(received);
  const [error, setError] = useState("");
  useEffect(() => setRecorded(received), [fileId, received]);
  const balance = Math.round((total - recorded) * 100) / 100;
  const save = async () => {
    const value = parsePackageAmount(input);
    if (value == null || value <= recorded || value > total) {
      setError("Informe o total já recebido, incluindo o sinal, sem passar do valor da venda.");
      return;
    }
    try {
      await apply.mutateAsync({ action: "receipt", amount: value, expectedReceived: recorded });
      setRecorded(value);
      setInput("");
      setError("");
      toast.success("Recebimento registrado.");
    } catch (err) {
      setError((err as { message?: string })?.message ?? "Não foi possível salvar.");
    }
  };
  return (
    <section className="space-y-2 rounded-xl border p-3">
      <h3 className="text-sm font-medium">Recebimento do cliente</h3>
      <p className="text-sm">Recebido: {formatPackageAmount(recorded, currency)} · {balance > 0 ? `Saldo pendente: ${formatPackageAmount(balance, currency)}` : "Quitado"}</p>
      {canEdit && balance > 0 && (
        <div className="space-y-2">
          <Label htmlFor={controlId}>Total recebido até agora, incluindo o sinal</Label>
          <Input id={controlId} inputMode="decimal" value={input} onChange={(e) => setInput(e.target.value)} maxLength={20} />
          <Button type="button" variant="outline" onClick={() => void save()} disabled={apply.isPending}>Atualizar recebimento</Button>
        </div>
      )}
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </section>
  );
}
