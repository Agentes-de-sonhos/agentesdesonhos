import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { 
  CalendarEvent, 
  AgencyEventType, 
  eventTypeLabels, 
  eventTypeColors,
  defaultAgencyEventTypes,
  CustomEventType,
} from "@/types/agenda";
import { format, parseISO } from "date-fns";
import { ptBR } from "date-fns/locale";
import { Trash2, EyeOff, Loader2, Plus, Star, CalendarPlus, CheckCircle2, ExternalLink } from "lucide-react";
import { CreateCustomTypeDialog } from "./CreateCustomTypeDialog";
import { Switch } from "@/components/ui/switch";
import { useNavigate } from "react-router-dom";
import { eventTimeRangeError } from "@/lib/agendaTime";
import { isProjectedAgendaEvent } from "@/lib/agendaProjection";

interface EventModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedDate: string | null;
  event?: CalendarEvent | null;
  customEventTypes?: CustomEventType[];
  onSave: (event: {
    title: string;
    description: string | null;
    event_type: string;
    event_date: string;
    event_time: string | null;
    end_time?: string | null;
    color: string | null;
    location_city?: string | null;
    location_address?: string | null;
    event_url?: string | null;
    sync_to_google?: boolean;
  }) => void;
  onUpdate?: (id: string, event: Partial<CalendarEvent>) => void;
  onDelete?: (id: string) => void;
  readOnlyTripEvents?: boolean;
  onHide?: (id: string) => void;
  onHighlight?: (eventId: string, source: string) => void;
  onUnhighlight?: (eventId: string) => void;
  highlightedEventIds?: Set<string>;
  onCreateCustomType?: (name: string, color: string) => void;
  onCompleteFollowup?: (followupId: string) => void;
  isLoading?: boolean;
  isCreatingCustomType?: boolean;
}

function generateGoogleCalendarUrl(event: CalendarEvent): string {
  const title = encodeURIComponent(event.title);
  const details = encodeURIComponent(event.description || "");
  
  // Format date for Google Calendar (YYYYMMDD or YYYYMMDDTHHmmSS)
  const dateStr = event.event_date.replace(/-/g, "");
  let dates: string;
  if (event.event_time) {
    const time = event.event_time.replace(/:/g, "").slice(0, 4) + "00";
    const end = event.end_time ? event.end_time.replace(/:/g, "").slice(0, 4) + "00" : time;
    dates = `${dateStr}T${time}/${dateStr}T${end}`;
  } else {
    // All-day event
    dates = `${dateStr}/${dateStr}`;
  }
  
  return `https://www.google.com/calendar/render?action=TEMPLATE&text=${title}&dates=${dates}&details=${details}`;
}

export function EventModal({
  open,
  onOpenChange,
  selectedDate,
  event,
  customEventTypes = [],
  onSave,
  onUpdate,
  onDelete,
  readOnlyTripEvents = false,
  onHide,
  onHighlight,
  onUnhighlight,
  highlightedEventIds = new Set(),
  onCreateCustomType,
  onCompleteFollowup,
  isLoading,
  isCreatingCustomType,
}: EventModalProps) {
  const navigate = useNavigate();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [eventType, setEventType] = useState<string>("compromisso");
  const [eventTime, setEventTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [customColor, setCustomColor] = useState("");
  const [locationCity, setLocationCity] = useState("");
  const [locationAddress, setLocationAddress] = useState("");
  const [eventUrl, setEventUrl] = useState("");
  const [syncToGoogle, setSyncToGoogle] = useState(false);
  const [showCreateTypeDialog, setShowCreateTypeDialog] = useState(false);

  const isEditing = !!event;
  const isPresetEvent = event?.isPreset;
  const isFollowupEvent = event?.event_type === 'followup';
  const isHighlighted = event ? highlightedEventIds.has(event.id) : false;

  useEffect(() => {
    if (event) {
      setTitle(event.title);
      setDescription(event.description || "");
      setEventType(event.event_type);
      setEventTime(event.event_time?.slice(0, 5) || "");
      setEndTime(event.event_time ? event.end_time?.slice(0, 5) || "" : "");
      setCustomColor(event.color || "");
      setLocationCity(event.location_city || "");
      setLocationAddress(event.location_address || "");
      setEventUrl(event.event_url || "");
      setSyncToGoogle(!!(event as any).sync_to_google);
    } else {
      setTitle("");
      setDescription("");
      setEventType("compromisso");
      setEventTime("");
      setEndTime("");
      setCustomColor("");
      setLocationCity("");
      setLocationAddress("");
      setEventUrl("");
      setSyncToGoogle(false);
    }
  }, [event, open]);

  const timeError = eventTimeRangeError(eventTime, endTime);

  const handleSave = () => {
    if (!title.trim() || !selectedDate || timeError) return;

    let color = customColor;
    if (!color) {
      if (eventTypeColors[eventType]) {
        color = eventTypeColors[eventType];
      } else {
        const customType = customEventTypes.find(t => t.id === eventType);
        color = customType?.color || '#6b7280';
      }
    }

    const eventData: any = {
      title: title.trim(),
      description: description.trim() || null,
      event_type: eventType,
      event_date: selectedDate,
      event_time: eventTime || null,
      end_time: eventTime ? endTime || null : null,
      color,
      location_city: locationCity.trim() || null,
      location_address: locationAddress.trim() || null,
      event_url: eventUrl.trim() || null,
      sync_to_google: syncToGoogle,
    };

    if (isEditing && event && onUpdate) {
      onUpdate(event.id, eventData);
    } else {
      onSave(eventData);
    }

    onOpenChange(false);
  };

  const handleDelete = () => {
    if (event && onDelete) {
      onDelete(event.id);
      onOpenChange(false);
    }
  };

  const handleHide = () => {
    if (event && onHide) {
      onHide(event.id);
      onOpenChange(false);
    }
  };

  const handleToggleHighlight = () => {
    if (!event) return;
    if (isHighlighted) {
      onUnhighlight?.(event.id);
    } else {
      onHighlight?.(event.id, event.isPreset ? "preset" : "agency");
    }
  };

  const handleGoogleCalendar = () => {
    if (!event) return;
    const url = generateGoogleCalendarUrl(event);
    window.open(url, "_blank");
  };

  const handleCreateCustomType = (name: string, color: string) => {
    if (onCreateCustomType) {
      onCreateCustomType(name, color);
      setShowCreateTypeDialog(false);
    }
  };

  const formattedDate = selectedDate
    ? format(parseISO(selectedDate), "EEEE, d 'de' MMMM 'de' yyyy", { locale: ptBR })
    : "";

  const allEventTypes = [
    ...defaultAgencyEventTypes.map(type => ({
      id: type,
      name: eventTypeLabels[type],
      color: eventTypeColors[type],
    })),
    ...customEventTypes.map(type => ({
      id: type.id,
      name: type.name,
      color: type.color,
    })),
  ];

  const isTeamTrip = readOnlyTripEvents && event?.id.startsWith("trip_");
  // Viagens, aniversários e vencimentos vêm de outros cadastros: só leitura aqui.
  const isProjected = !!event && !isTeamTrip && isProjectedAgendaEvent(event.id);

  return (
    <>
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle>
              {isPresetEvent || isTeamTrip || isProjected
                ? event?.title
                : isEditing
                ? "Editar Evento"
                : "Novo Evento"}
            </DialogTitle>
            <DialogDescription className="capitalize">{formattedDate}</DialogDescription>
          </DialogHeader>

          {isTeamTrip ? (
            <div className="space-y-2 text-sm">
              <p>{event?.description}</p>
              <p className="text-muted-foreground">Viagem da equipe, exibida a partir da Carteira Digital.</p>
            </div>
          ) : isPresetEvent ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: event?.color }}
                />
                <span className="text-sm text-muted-foreground">
                  {eventTypeLabels[event?.event_type || ""] || event?.event_type}
                </span>
              </div>
              {event?.description && (
                <p className="text-sm text-muted-foreground">{event.description}</p>
              )}
              <div className="flex gap-1.5 justify-center">
                <Button variant="outline" size="sm" className="text-xs px-2.5 h-8" onClick={handleGoogleCalendar}>
                  <CalendarPlus className="h-3.5 w-3.5 mr-1" />
                  Google Calendar
                </Button>
                <Button
                  variant={isHighlighted ? "secondary" : "outline"}
                  size="sm"
                  className="text-xs px-2.5 h-8"
                  onClick={handleToggleHighlight}
                >
                  <Star className={`h-3.5 w-3.5 mr-1 ${isHighlighted ? "fill-yellow-400 text-yellow-400" : ""}`} />
                  {isHighlighted ? "Destacado" : "Destacar"}
                </Button>
                <Button variant="outline" size="sm" className="text-xs px-2.5 h-8" onClick={handleHide}>
                  <EyeOff className="h-3.5 w-3.5 mr-1" />
                  Ocultar
                </Button>
              </div>
            </div>
          ) : isProjected ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div className="w-4 h-4 rounded-full" style={{ backgroundColor: event?.color }} />
                <span className="text-sm text-muted-foreground">
                  {eventTypeLabels[event?.event_type || ""] || event?.event_type}
                </span>
              </div>
              {event?.description && <p className="text-sm text-muted-foreground">{event.description}</p>}
              <p className="text-xs text-muted-foreground">
                {event?.event_type === "viagem"
                  ? "Exibida a partir da Carteira Digital. Para alterar as datas, edite a viagem."
                  : event?.event_type === "aniversario"
                  ? "Exibido a partir do cadastro do cliente. Para alterar, edite a data de nascimento."
                  : "Exibido a partir do documento do viajante. Para alterar, edite a validade no cadastro."}
              </p>
              <div className="flex justify-end pt-2 border-t">
                <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>
                  Fechar
                </Button>
              </div>
            </div>
          ) : isFollowupEvent ? (
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <div
                  className="w-4 h-4 rounded-full"
                  style={{ backgroundColor: event?.color }}
                />
                <span className="text-sm text-muted-foreground">
                  {eventTypeLabels['followup']}
                </span>
              </div>
              <div className="rounded-md border bg-muted/30 p-3">
                <p className="text-sm font-medium">{event?.title}</p>
                {event?.description ? (
                  <p className="mt-2 text-sm text-muted-foreground whitespace-pre-wrap">
                    {event.description}
                  </p>
                ) : (
                  <p className="mt-2 text-sm text-muted-foreground italic">
                    Sem anotação para este follow-up.
                  </p>
                )}
              </div>
              <div className="flex flex-wrap gap-2 justify-end pt-2 border-t">
                {event?.opportunity_id && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      navigate(`/gestao-clientes?tab=oportunidades&opportunity=${event.opportunity_id}`);
                      onOpenChange(false);
                    }}
                  >
                    <ExternalLink className="h-4 w-4 mr-2" />
                    Ver oportunidade
                  </Button>
                )}
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => onOpenChange(false)}
                >
                  Fechar
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!event || !onCompleteFollowup) return;
                    const followupId = event.id.replace(/^followup_/, "");
                    onCompleteFollowup(followupId);
                    onOpenChange(false);
                  }}
                  disabled={isLoading || !onCompleteFollowup}
                >
                  {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                  <CheckCircle2 className="h-4 w-4 mr-2" />
                  Marcar como concluído
                </Button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Título *</Label>
                <Input
                  id="title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Nome do evento"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="eventType">Tipo de Evento</Label>
                <div className="flex gap-2">
                  <Select value={eventType} onValueChange={setEventType}>
                    <SelectTrigger className="flex-1">
                      <SelectValue placeholder="Selecione o tipo" />
                    </SelectTrigger>
                    <SelectContent>
                      {allEventTypes.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          <div className="flex items-center gap-2">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: type.color }}
                            />
                            {type.name}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => setShowCreateTypeDialog(true)}
                    title="Criar novo tipo"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-2">
                    <Label htmlFor="eventTime">Início (opcional)</Label>
                    <Input
                      id="eventTime"
                      type="time"
                      value={eventTime}
                      onChange={(e) => {
                        setEventTime(e.target.value);
                        if (!e.target.value) setEndTime("");
                      }}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eventEndTime">Término (opcional)</Label>
                    <Input
                      id="eventEndTime"
                      type="time"
                      value={endTime}
                      disabled={!eventTime}
                      aria-invalid={!!timeError}
                      onChange={(e) => setEndTime(e.target.value)}
                    />
                  </div>
                </div>
                {timeError && <p className="text-xs text-destructive">{timeError}</p>}
              </div>

              {eventType === "trade" && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="locationCity">Cidade do Evento (opcional)</Label>
                    <Input
                      id="locationCity"
                      value={locationCity}
                      onChange={(e) => setLocationCity(e.target.value)}
                      placeholder="Ex: São Paulo, SP"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="locationAddress">Endereço (opcional)</Label>
                    <Input
                      id="locationAddress"
                      value={locationAddress}
                      onChange={(e) => setLocationAddress(e.target.value)}
                      placeholder="Ex: Centro de Convenções Rebouças"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="eventUrl">Link do Evento / Inscrição (opcional)</Label>
                    <Input
                      id="eventUrl"
                      value={eventUrl}
                      onChange={(e) => setEventUrl(e.target.value)}
                      placeholder="https://..."
                    />
                  </div>
                </>
              )}

              {!isPresetEvent && !isFollowupEvent && (
                <div className="flex items-start justify-between gap-3 rounded-lg border border-border/60 p-3">
                  <div className="space-y-0.5">
                    <Label htmlFor="syncToGoogle" className="text-sm font-medium">
                      Sincronizar com o Google Calendário
                    </Label>
                    <p className="text-xs text-muted-foreground">
                      Envia este compromisso para a agenda "Agentes de Sonhos" no seu Google.
                    </p>
                  </div>
                  <Switch id="syncToGoogle" checked={syncToGoogle} onCheckedChange={setSyncToGoogle} />
                </div>
              )}

              <div className="space-y-2">
                <Label htmlFor="description">Descrição (opcional)</Label>
                <Textarea
                  id="description"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Detalhes do evento..."
                  rows={3}
                />
              </div>

              {/* Actions for user events */}
              {isEditing && event && (
                <div className="flex flex-wrap gap-2 pt-2 border-t">
                  <Button variant="outline" size="sm" onClick={handleGoogleCalendar}>
                    <CalendarPlus className="h-4 w-4 mr-2" />
                    Google Calendar
                  </Button>
                  <Button
                    variant={isHighlighted ? "secondary" : "outline"}
                    size="sm"
                    onClick={handleToggleHighlight}
                  >
                    <Star className={`h-4 w-4 mr-2 ${isHighlighted ? "fill-yellow-400 text-yellow-400" : ""}`} />
                    {isHighlighted ? "Destacado" : "Destacar no Dashboard"}
                  </Button>
                </div>
              )}

              <div className="flex justify-between pt-4">
                {isEditing ? (
                  <Button variant="destructive" onClick={handleDelete} disabled={isLoading}>
                    <Trash2 className="h-4 w-4 mr-2" />
                    Excluir
                  </Button>
                ) : (
                  <div />
                )}
                <div className="flex gap-2">
                  <Button variant="outline" onClick={() => onOpenChange(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={handleSave} disabled={!title.trim() || !!timeError || isLoading}>
                    {isLoading && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                    {isEditing ? "Salvar" : "Criar"}
                  </Button>
                </div>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      <CreateCustomTypeDialog
        open={showCreateTypeDialog}
        onOpenChange={setShowCreateTypeDialog}
        onSave={handleCreateCustomType}
        isLoading={isCreatingCustomType}
      />
    </>
  );
}
