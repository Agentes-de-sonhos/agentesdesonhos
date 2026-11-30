import { useState, useCallback, useEffect, useRef } from "react";
import { useLocation } from "react-router-dom";
import { useSubscription } from "@/hooks/useSubscription";
import { useUserRole } from "@/hooks/useUserRole";
import { shouldApplyPremiumFundadorFilter } from "@/lib/sidebarVisibility";
import { useDirectMessages } from "@/hooks/useDirectMessages";
import { useCommunityChat, CommunityRoom } from "@/hooks/useCommunityChat";
import { usePresence, OnlineAgent } from "@/hooks/usePresence";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import {
  MessageCircle,
  X,
  ArrowLeft,
  Users,
  Hash,
} from "lucide-react";
import { ChatMessageList } from "./ChatMessageList";
import { ChatInput } from "./ChatInput";
import { useOverlayPresence } from "@/hooks/useOverlayPresence";
import {
  OPEN_COMMUNITY_CONVERSATION_EVENT,
  type OpenCommunityConversationDetail,
} from "@/lib/communityChatNavigation";
import { toast } from "sonner";

type ChatView = "menu" | "room" | "dm" | "conversations";

export function ChatFloatingButton() {
  const { hasFeature, plan } = useSubscription();
  const { isAdmin } = useUserRole();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [view, setView] = useState<ChatView>("menu");
  const [activeRoomId, setActiveRoomId] = useState<string>();
  const [activeConversationId, setActiveConversationId] = useState<string>();
  const [activeRoomName, setActiveRoomName] = useState("");
  const [highlightMessageId, setHighlightMessageId] = useState<string | null>(null);

  const { rooms, messages: roomMessages, sendMessage: sendRoomMessage, isSending: isSendingRoom } =
    useCommunityChat(activeRoomId);
  const {
    conversations,
    messages: dmMessages,
    sendMessage: sendDM,
    isSending: isSendingDM,
    startConversation,
    totalUnread,
  } = useDirectMessages(activeConversationId);
  const { onlineUsers, onlineCount, isOnline } = usePresence();
  // Botão só aparece com mensagem nova (usuário online) ou chat aberto; toca aviso ao chegar mensagem.
  const prevUnread = useRef(totalUnread);
  useEffect(() => {
    if (isOnline && totalUnread > prevUnread.current) playNewMessageChime();
    prevUnread.current = totalUnread;
  }, [totalUnread, isOnline]);
  const showLauncher = isOpen || (isOnline && totalUnread > 0);
  const hasOverlay = useOverlayPresence();

  const handleAgentChat = useCallback(
    async (agent: OnlineAgent) => {
      try {
        const convId = await startConversation(agent.user_id);
        if (convId) {
          setActiveConversationId(convId);
          setView("dm");
          setIsOpen(true);
        }
      } catch {
        toast.error("Não foi possível abrir a conversa");
      }
    },
    [startConversation]
  );

  useEffect(() => {
    const handler = (e: Event) => {
      const agent = (e as CustomEvent<OnlineAgent>).detail;
      if (agent) handleAgentChat(agent);
    };
    window.addEventListener("start-dm", handler);
    return () => window.removeEventListener("start-dm", handler);
  }, [handleAgentChat]);

  // Permite abrir o chat a partir do cabeçalho mobile, sem alterar rota.
  useEffect(() => {
    const openHandler = () => {
      setView("menu");
      setIsOpen(true);
    };
    window.addEventListener("community-chat:open", openHandler);
    return () => window.removeEventListener("community-chat:open", openHandler);
  }, []);

  // Abre a conversa vinda da busca de mensagens e destaca a mensagem encontrada.
  useEffect(() => {
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<OpenCommunityConversationDetail>).detail;
      if (!detail?.conversationId) return;
      setActiveConversationId(detail.conversationId);
      setHighlightMessageId(detail.messageId ?? null);
      setView("dm");
      setIsOpen(true);
    };
    window.addEventListener(OPEN_COMMUNITY_CONVERSATION_EVENT, handler);
    return () => window.removeEventListener(OPEN_COMMUNITY_CONVERSATION_EVENT, handler);
  }, []);

  // Swipe-to-close support (hooks before early returns)
  const panelRef = useRef<HTMLDivElement>(null);
  const touchStartY = useRef<number | null>(null);
  const touchDeltaY = useRef(0);

  if (!isAdmin && !hasFeature("community")) return null;

  const isDashboard = location.pathname === "/" || location.pathname === "/dashboard";
  // Hide chat button on dashboard for Premium/Fundador non-admin users
  // ...but never hide while the panel is open (e.g. opened via "Mensagem" in the
  // online users popover), otherwise the DM window would never appear here.
  const hideOnDashboardForPlan =
    isDashboard && shouldApplyPremiumFundadorFilter(isAdmin, plan) && !isOpen;
  const shouldShow = (isDashboard || totalUnread > 0 || isOpen) && !hideOnDashboardForPlan;
  if (!shouldShow) return null;
  // Hide button when other overlays (modals, drawers, expanded sidebar) are open,
  // unless the chat panel itself is the active overlay.
  const hideForOverlay = hasOverlay && !isOpen;

  const openRoom = (room: CommunityRoom) => {
    setActiveRoomId(room.id);
    setActiveRoomName(`${room.emoji} ${room.name}`);
    setView("room");
  };

  const openDM = (conversationId: string) => {
    setActiveConversationId(conversationId);
    setView("dm");
  };

  const goBack = () => {
    if (view === "room") {
      setActiveRoomId(undefined);
      setView("menu");
    } else if (view === "dm") {
      setActiveConversationId(undefined);
      setHighlightMessageId(null);
      setView("conversations");
    } else if (view === "conversations") {
      setView("menu");
    } else {
      setView("menu");
    }
  };

  const generalRoom = rooms.find((r) => r.is_general);
  const thematicRooms = rooms.filter((r) => !r.is_general);

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartY.current = e.touches[0].clientY;
    touchDeltaY.current = 0;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    if (touchStartY.current === null) return;
    touchDeltaY.current = e.touches[0].clientY - touchStartY.current;
  };

  const handleTouchEnd = () => {
    if (touchDeltaY.current > 80) {
      setIsOpen(false);
    }
    touchStartY.current = null;
    touchDeltaY.current = 0;
  };

  return (
    <>
      {/* Floating Button */}
      {showLauncher && (
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-24 right-3 lg:bottom-6 lg:right-6 z-50 h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:shadow-xl transition-all hover:scale-105 flex items-center justify-center ${
          hideForOverlay ? "opacity-0 pointer-events-none translate-y-4" : "opacity-100"
        }`}
        aria-hidden={hideForOverlay}
      >
        {isOpen ? (
          <X className="h-6 w-6" />
        ) : (
          <div className="relative">
            <MessageCircle className="h-6 w-6" />
            {totalUnread > 0 && (
              <span className="absolute -top-2 -right-2 h-5 w-5 rounded-full bg-destructive text-destructive-foreground text-[10px] flex items-center justify-center font-bold">
                {totalUnread > 9 ? "9+" : totalUnread}
              </span>
            )}
          </div>
        )}
      </button>
      )}

      {/* Overlay — click outside to close (mobile) */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/40 lg:bg-transparent lg:pointer-events-none"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Chat Panel */}
      {isOpen && (
        <div
          ref={panelRef}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="fixed inset-x-0 bottom-0 z-50 h-[85vh] sm:inset-auto sm:bottom-24 sm:right-6 sm:h-[520px] sm:w-[380px] bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl flex flex-col overflow-hidden animate-in slide-in-from-bottom-4"
        >
          {/* Swipe indicator (mobile) */}
          <div className="sm:hidden flex justify-center pt-2 pb-1">
            <div className="w-10 h-1 rounded-full bg-muted-foreground/30" />
          </div>

          {/* Header */}
          <div className="flex items-center gap-2 px-4 py-3 border-b border-border bg-muted/30">
            {view !== "menu" && (
              <Button variant="ghost" size="icon" className="h-8 w-8" onClick={goBack}>
                <ArrowLeft className="h-4 w-4" />
              </Button>
            )}
            <h3 className="font-semibold text-sm flex-1 truncate">
              {view === "menu" && "Comunidade"}
              {view === "room" && activeRoomName}
              {view === "conversations" && "Mensagens Diretas"}
              {view === "dm" &&
                conversations.find((c) => c.id === activeConversationId)?.other_user
                  .name}
            </h3>
            {view === "menu" && (
              <Badge variant="secondary" className="text-xs gap-1">
                <span className="h-2 w-2 rounded-full bg-success inline-block" />
                {onlineCount + 1} online
              </Badge>
            )}
            <Button
              variant="ghost"
              size="icon"
              className="h-8 w-8 flex-shrink-0"
              onClick={() => setIsOpen(false)}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>

          {/* Content */}
          {view === "menu" && (
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-3">
                {/* 1) Online Agents Strip */}
                {onlineUsers.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                      Agentes Online
                    </h4>
                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-1">
                      {onlineUsers.slice(0, 20).map((agent) => (
                        <Tooltip key={agent.user_id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => handleAgentChat(agent)}
                              className="relative flex-shrink-0 transition-transform hover:scale-110"
                            >
                              <Avatar className="h-9 w-9 border-2 border-card">
                                <AvatarImage src={agent.avatar_url || undefined} alt={agent.name} />
                                <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                                  {agent.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success border-2 border-card" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom" className="text-center">
                            <p className="font-semibold text-xs">{agent.name}</p>
                            {agent.agency_name && (
                              <p className="text-xs text-muted-foreground">{agent.agency_name}</p>
                            )}
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                )}

                {/* 2) Mensagens Diretas — agora em primeiro lugar */}
                <div>
                  <button
                    onClick={() => setView("conversations")}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-primary/5 border border-primary/20 hover:bg-primary/10 transition-colors text-left"
                  >
                    <MessageCircle className="h-5 w-5 text-primary" />
                    <div className="flex-1">
                      <p className="text-sm font-semibold">Mensagens Diretas</p>
                      <p className="text-xs text-muted-foreground">
                        Converse com outros agentes
                      </p>
                    </div>
                    {totalUnread > 0 && (
                      <Badge variant="destructive" className="text-xs">
                        {totalUnread}
                      </Badge>
                    )}
                  </button>
                </div>

                {/* 3) General Room */}
                {generalRoom && (
                  <button
                    onClick={() => openRoom(generalRoom)}
                    className="w-full flex items-center gap-3 p-3 rounded-xl bg-muted hover:bg-muted/80 transition-colors text-left"
                  >
                    <span className="text-2xl">{generalRoom.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <p className="font-semibold text-sm">{generalRoom.name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {generalRoom.description}
                      </p>
                    </div>
                    <Users className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                  </button>
                )}

                {/* 4) Thematic Rooms */}
                {thematicRooms.length > 0 && (
                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                      Salas Temáticas
                    </h4>
                    <div className="space-y-1">
                      {thematicRooms.map((room) => (
                        <button
                          key={room.id}
                          onClick={() => openRoom(room)}
                          className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted transition-colors text-left"
                        >
                          <span className="text-lg">{room.emoji}</span>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium">{room.name}</p>
                            <p className="text-xs text-muted-foreground truncate">
                              {room.description}
                            </p>
                          </div>
                          <Hash className="h-3.5 w-3.5 text-muted-foreground flex-shrink-0" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </ScrollArea>
          )}

          {/* Room Chat View */}
          {view === "room" && activeRoomId && (
            <>
              <ChatMessageList messages={roomMessages} />
              <ChatInput
                onSend={(content) =>
                  sendRoomMessage({ roomId: activeRoomId, content })
                }
                disabled={isSendingRoom}
                placeholder="Envie uma mensagem para a sala..."
              />
            </>
          )}

          {/* Conversations List */}
          {view === "conversations" && (
            <ScrollArea className="flex-1">
              <div className="p-3 space-y-1">
                {/* Online agents at top of DM list */}
                {onlineUsers.length > 0 && (
                  <div className="mb-3">
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2 px-1">
                      Online agora
                    </h4>
                    <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-hide pb-2">
                      {onlineUsers.slice(0, 20).map((agent) => (
                        <Tooltip key={agent.user_id}>
                          <TooltipTrigger asChild>
                            <button
                              onClick={() => handleAgentChat(agent)}
                              className="relative flex-shrink-0 transition-transform hover:scale-110 flex flex-col items-center gap-0.5"
                            >
                              <Avatar className="h-10 w-10 border-2 border-card">
                                <AvatarImage src={agent.avatar_url || undefined} alt={agent.name} />
                                <AvatarFallback className="text-xs bg-primary/10 text-primary font-semibold">
                                  {agent.name.split(" ").map((n) => n[0]).join("").slice(0, 2).toUpperCase()}
                                </AvatarFallback>
                              </Avatar>
                              <span className="absolute bottom-0 right-0 h-2.5 w-2.5 rounded-full bg-success border-2 border-card" />
                            </button>
                          </TooltipTrigger>
                          <TooltipContent side="bottom">
                            <p className="text-xs font-semibold">{agent.name}</p>
                          </TooltipContent>
                        </Tooltip>
                      ))}
                    </div>
                  </div>
                )}

                {conversations.length === 0 && onlineUsers.length === 0 ? (
                  <div className="text-center text-muted-foreground text-sm py-8">
                    <MessageCircle className="h-8 w-8 mx-auto mb-2 opacity-40" />
                    <p>Nenhuma conversa ainda.</p>
                    <p className="text-xs mt-1">
                      Clique no avatar de um agente online para iniciar uma conversa.
                    </p>
                  </div>
                ) : (
                  <>
                    {conversations.length > 0 && (
                      <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1 px-1">
                        Conversas
                      </h4>
                    )}
                    {conversations.map((conv) => (
                      <button
                        key={conv.id}
                        onClick={() => openDM(conv.id)}
                        className="w-full flex items-center gap-3 p-2.5 rounded-lg hover:bg-muted transition-colors text-left"
                      >
                        <div className="relative">
                          <Avatar className="h-9 w-9">
                            <AvatarImage
                              src={conv.other_user.avatar_url || undefined}
                            />
                            <AvatarFallback className="text-xs bg-primary/10 text-primary">
                              {conv.other_user.name[0]?.toUpperCase()}
                            </AvatarFallback>
                          </Avatar>
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium truncate">
                            {conv.other_user.name}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(conv.last_message_at).toLocaleDateString("pt-BR")}
                          </p>
                        </div>
                        {conv.unread_count > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {conv.unread_count}
                          </Badge>
                        )}
                      </button>
                    ))}
                  </>
                )}
              </div>
            </ScrollArea>
          )}

          {/* DM Chat View */}
          {view === "dm" && activeConversationId && (
            <>
              <ChatMessageList
                messages={dmMessages}
                showReadStatus
                highlightMessageId={highlightMessageId}
              />
              <ChatInput
                onSend={(content) =>
                  sendDM({ conversationId: activeConversationId, content })
                }
                disabled={isSendingDM}
                placeholder="Envie uma mensagem..."
              />
            </>
          )}
        </div>
      )}
    </>
  );
}

function playNewMessageChime() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      const t = ctx.currentTime + i * 0.14;
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.exponentialRampToValueAtTime(0.15, t + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.32);
    });
    setTimeout(() => ctx.close(), 800);
  } catch {
    /* som é opcional */
  }
}
