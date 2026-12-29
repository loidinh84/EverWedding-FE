import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { useLocation } from "react-router-dom";
import {
  AlertCircle,
  ArrowUp,
  Calendar,
  Check,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  FileEdit,
  HelpCircle,
  History,
  Loader2,
  MapPin,
  Maximize2,
  MessageSquare,
  Minimize2,
  Plus,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Trash2,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import everwebLogo from "../../assets/image/everweb-logo.jpg";
import aiApi from "../../services/aiApi";
import {
  AI_STATUS_CHANGED_EVENT,
  readCachedAiKillSwitch,
} from "../../services/adminApi";
import weddingApi from "../../services/weddingApi";
import { extractApiError } from "../../services/api";
import {
  cancelDraftAction,
  executeConfirmedAction,
  formatBudgetAlertSummary,
  getDraftCardTitle,
  normalizePendingActions,
} from "../../services/aiActionDispatcher";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import {
  RESPONSE_SLA_MS,
  formatLatency,
  isWithinLatencySla,
  maskPiiForClientStorage,
} from "../../utils/chatHelpers";
import MarkdownContent from "./MarkdownContent";

const HIDDEN_ROUTES = new Set([
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
  "/403",
  "/unauthorized",
]);

let localMsgSeq = 0;
function nextMsgId(prefix = "msg") {
  localMsgSeq += 1;
  return `${prefix}-${Date.now()}-${localMsgSeq}`;
}

function readCachedWedding() {
  if (typeof window === "undefined") return null;
  try {
    const raw =
      window.sessionStorage.getItem("everweb_pending_wedding") ||
      window.localStorage.getItem("everweb_recent_wedding");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function getGuestSessionStorageKey(slug) {
  return `everwed_guest_ai_session:${slug || "default"}`;
}

function loadGuestLocalConversation(slug) {
  if (typeof window === "undefined" || !slug) {
    return { sessionId: null, messages: [] };
  }
  try {
    const raw = window.sessionStorage.getItem(getGuestSessionStorageKey(slug));
    if (!raw) return { sessionId: null, messages: [] };
    const parsed = JSON.parse(raw);
    return {
      sessionId: typeof parsed?.sessionId === "string" ? parsed.sessionId : null,
      messages: Array.isArray(parsed?.messages) ? parsed.messages : [],
    };
  } catch {
    return { sessionId: null, messages: [] };
  }
}

function saveGuestLocalConversation(slug, payload) {
  if (typeof window === "undefined" || !slug) return;
  try {
    window.sessionStorage.setItem(
      getGuestSessionStorageKey(slug),
      JSON.stringify(payload)
    );
  } catch {
    return;
  }
}

function clearGuestLocalConversation(slug) {
  if (typeof window === "undefined" || !slug) return;
  try {
    window.sessionStorage.removeItem(getGuestSessionStorageKey(slug));
  } catch {
    return;
  }
}

function formatRelativeTime(isoString, isEn) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  const diffMin = Math.floor((Date.now() - date.getTime()) / 60000);
  if (diffMin < 1) return isEn ? "Just now" : "Vừa xong";
  if (diffMin < 60) return isEn ? `${diffMin}m ago` : `${diffMin} phút trước`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return isEn ? `${diffHr}h ago` : `${diffHr} giờ trước`;
  return date.toLocaleDateString(isEn ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
  });
}

function buildQuickPrompts(isGuestMode, isEn) {
  if (isGuestMode) {
    return [
      {
        label: isEn ? "Time & Venue" : "Thời gian & Địa điểm",
        icon: MapPin,
        prompt: isEn
          ? "When and where is the wedding held, and what is the event schedule?"
          : "Cho mình hỏi tiệc cưới tổ chức vào thời gian, địa điểm và lịch trình nào vậy?",
      },
      {
        label: isEn ? "Dress Code & FAQ" : "Trang phục & Lưu ý",
        icon: HelpCircle,
        prompt: isEn
          ? "What is the wedding dress code and are there any important FAQs for guests?"
          : "Cho mình hỏi trang phục (dress code) và các lưu ý FAQ quan trọng cho khách mời nhé?",
      },
      {
        label: isEn ? "Parking & Travel" : "Gửi xe & Di chuyển",
        icon: Calendar,
        prompt: isEn
          ? "Is there parking or hotel/travel guidance near the wedding venue?"
          : "Sảnh tiệc có chỗ gửi xe hoặc hướng dẫn di chuyển, lưu trú nào gần đó không?",
      },
      {
        label: isEn ? "How to RSVP" : "Cách xác nhận RSVP",
        icon: Users,
        prompt: isEn
          ? "How can I confirm my attendance (RSVP) and send wishes to the couple?"
          : "Mình xác nhận tham dự (RSVP) và gửi lời chúc cho cô dâu chú rể bằng cách nào?",
      },
    ];
  }

  return [
    {
      label: isEn ? "Add Draft Expense" : "Thêm khoản chi nháp",
      icon: Wallet,
      prompt: isEn
        ? "Add a draft expense of 5,000,000 VND for Bridal Makeup Deposit in Attire & Beauty category."
        : "Thêm khoản chi nháp 5 triệu đặt cọc trang điểm cô dâu vào mục Trang phục & Làm đẹp",
    },
    {
      label: isEn ? "Add Draft Guest" : "Thêm khách mời nháp",
      icon: Users,
      prompt: isEn
        ? "Propose adding a new guest named Nguyen Minh Anh, group College Friends, max 1 companion."
        : "Thêm khách mời Nguyễn Minh Anh, nhóm Bạn đại học, đi cùng 1 người",
    },
    {
      label: isEn ? "6-Month Checklist" : "Checklist 6 tháng",
      icon: ClipboardList,
      prompt: isEn
        ? "Create a concise 6-month wedding preparation checklist by milestone."
        : "Lập checklist các đầu việc chuẩn bị đám cưới trong 6 tháng theo từng mốc thời gian.",
    },
    {
      label: isEn ? "Ceremony Customs" : "Nghi lễ cưới VN",
      icon: Sparkles,
      prompt: isEn
        ? "Summarize the key steps and offerings for Vietnamese engagement and wedding ceremonies."
        : "Tóm tắt trình tự và lễ vật chuẩn cho lễ ăn hỏi, rước dâu và lễ gia tiên truyền thống.",
    },
  ];
}

function createWelcomeMessage({ isGuestMode, isEn, coupleLabel }) {
  if (isGuestMode) {
    return {
      id: "welcome-guest",
      role: "assistant",
      isWelcome: true,
      content: isEn
        ? `Welcome to **${coupleLabel || "the Wedding"}**.\n\nI am the **EverWedding 24/7 Guest Concierge**. Ask me about the date, venue, directions, schedule, dress code, or FAQs — and I can guide you to submit your RSVP.`
        : `Chào mừng bạn đến với lễ cưới **${coupleLabel || "Cô dâu & Chú rể"}**.\n\nMình là **Trợ lý Lễ tân EverWedding 24/7**. Bạn có thể hỏi thông tin ngày giờ, địa điểm, lịch trình, trang phục (dress code), gửi xe, lưu trú hoặc hướng dẫn xác nhận tham dự (RSVP) bất cứ lúc nào.`,
      createdAt: new Date().toISOString(),
    };
  }

  return {
    id: "welcome-owner",
    role: "assistant",
    isWelcome: true,
    content: isEn
      ? "Hello! I am **EverWedding AI Assistant**.\n\nI can help you plan your wedding budget, 6-month checklist, Vietnamese wedding customs, guest list & seating tips, and personalize advice using your active event context — with automatic **PII masking** before calling the LLM."
      : "Chào hai bạn, mình là **Trợ lý Kế hoạch Cưới EverWedding AI**.\n\nMình đồng hành cùng hai bạn tư vấn **phân bổ ngân sách**, **checklist tiến độ**, **nghi lễ cưới hỏi Việt Nam**, **sơ đồ bàn tiệc** và **quản lý khách mời** dựa trên ngữ cảnh sự kiện hiện tại — tích hợp tự động **che thông tin cá nhân (SĐT, Email, STK)** an toàn.",
    createdAt: new Date().toISOString(),
  };
}

function WeddingAssistantChatbotInner({
  selectedWedding = null,
  forceGuestMode = false,
  publicSlug: propPublicSlug = "",
}) {
  const location = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { language, t } = useLanguage();
  const isEn = language === "en";

  const isHiddenRoute = HIDDEN_ROUTES.has(location.pathname);

  const slugMatch = location.pathname.match(
    /^\/(?:w|rsvp|contact)\/([^/?#]+)/i
  );
  const publicSlug =
    propPublicSlug || (slugMatch ? decodeURIComponent(slugMatch[1]) : "");

  const isGuestMode = Boolean(
    forceGuestMode ||
      (publicSlug && !selectedWedding) ||
      !isAuthenticated
  );

  const [userWeddings, setUserWeddings] = useState([]);
  const [weddingsLoaded, setWeddingsLoaded] = useState(false);
  const [manualWeddingId, setManualWeddingId] = useState(null);

  const activeWedding = useMemo(() => {
    if (isGuestMode) return null;
    if (selectedWedding?.id) return selectedWedding;
    if (manualWeddingId) {
      const matched = userWeddings.find((w) => w.id === manualWeddingId);
      if (matched) return matched;
    }
    if (location.state?.wedding?.id) return location.state.wedding;
    const cached = readCachedWedding();
    if (cached?.id && userWeddings.some((w) => w.id === cached.id)) {
      return userWeddings.find((w) => w.id === cached.id) || cached;
    }
    if (userWeddings.length > 0) return userWeddings[0];
    return weddingsLoaded ? null : cached;
  }, [
    isGuestMode,
    selectedWedding,
    manualWeddingId,
    userWeddings,
    weddingsLoaded,
    location.state,
  ]);

  const activeWeddingId = activeWedding?.id || null;
  const activeContextKey = isGuestMode
    ? `guest:${publicSlug || "general"}`
    : `owner:${user?.id || "anon"}:${activeWeddingId || "none"}`;

  const [isOpen, setIsOpen] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [showSessionsPanel, setShowSessionsPanel] = useState(false);

  const [sessions, setSessions] = useState([]);
  const [loadingSessions, setLoadingSessions] = useState(false);
  const [loadingSessionDetail, setLoadingSessionDetail] = useState(false);
  const [currentSessionId, setCurrentSessionId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loadedContextKey, setLoadedContextKey] = useState("");

  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [elapsedMs, setElapsedMs] = useState(0);
  const [errorMsg, setErrorMsg] = useState("");
  const [copiedId, setCopiedId] = useState(null);
  const [aiKillSwitch, setAiKillSwitch] = useState(() =>
    readCachedAiKillSwitch()
  );

  useEffect(() => {
    if (typeof window === "undefined") return undefined;
    const handleAiStatusChange = (event) => {
      if (event?.detail && typeof event.detail.enabled === "boolean") {
        setAiKillSwitch(event.detail);
      } else {
        setAiKillSwitch(readCachedAiKillSwitch());
      }
    };
    const handleStorage = (event) => {
      if (!event.key || event.key === "everwed:ai_kill_switch_state") {
        setAiKillSwitch(readCachedAiKillSwitch());
      }
    };
    window.addEventListener(AI_STATUS_CHANGED_EVENT, handleAiStatusChange);
    window.addEventListener("storage", handleStorage);
    return () => {
      window.removeEventListener(AI_STATUS_CHANGED_EVENT, handleAiStatusChange);
      window.removeEventListener("storage", handleStorage);
    };
  }, []);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);
  const abortControllerRef = useRef(null);

  const quickPrompts = useMemo(
    () => buildQuickPrompts(isGuestMode, isEn),
    [isGuestMode, isEn]
  );

  const coupleLabel =
    activeWedding?.title ||
    [activeWedding?.groom_name, activeWedding?.bride_name]
      .filter(Boolean)
      .join(" & ") ||
    publicSlug ||
    "";

  const welcomeMessage = useMemo(
    () => createWelcomeMessage({ isGuestMode, isEn, coupleLabel }),
    [isGuestMode, isEn, coupleLabel]
  );

  useEffect(() => {
    if (!isAuthenticated || isGuestMode || isHiddenRoute) {
      return undefined;
    }
    let cancelled = false;
    weddingApi
      .getAll()
      .then((items) => {
        if (!cancelled) {
          setUserWeddings(Array.isArray(items) ? items : []);
          setWeddingsLoaded(true);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setWeddingsLoaded(true);
        }
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, isGuestMode, isHiddenRoute, user?.id]);

  const fetchOwnerSessions = useCallback(async (weddingId) => {
    if (!isAuthenticated || !weddingId) {
      setSessions([]);
      return [];
    }
    setLoadingSessions(true);
    try {
      const list = await aiApi.getSessions({
        weddingId,
        mode: "owner",
        limit: 30,
      });
      setSessions(list);
      return list;
    } catch {
      setSessions([]);
      return [];
    } finally {
      setLoadingSessions(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (!isOpen || isHiddenRoute) return undefined;
    if (loadedContextKey === activeContextKey) return undefined;

    let cancelled = false;

    const hydrateContext = async () => {
      setErrorMsg("");
      setLoadedContextKey(activeContextKey);

      if (isGuestMode) {
        const stored = loadGuestLocalConversation(publicSlug);
        if (!cancelled) {
          setSessions([]);
          setCurrentSessionId(stored.sessionId);
          setMessages(
            stored.messages.length > 0 ? stored.messages : [welcomeMessage]
          );
        }
        return;
      }

      if (!activeWeddingId) {
        if (!cancelled) {
          setSessions([]);
          setCurrentSessionId(null);
          setMessages([welcomeMessage]);
        }
        return;
      }

      const list = await fetchOwnerSessions(activeWeddingId);
      if (cancelled) return;

      if (list.length > 0) {
        setLoadingSessionDetail(true);
        try {
          const detail = await aiApi.getSessionDetail(list[0].id);
          if (!cancelled) {
            setCurrentSessionId(detail.id);
            const mapped = (detail.messages || []).map((m) => ({
              id: m.id,
              role: m.role,
              content: m.content,
              createdAt: m.createdAt,
            }));
            setMessages(mapped.length > 0 ? mapped : [welcomeMessage]);
          }
        } catch {
          if (!cancelled) {
            setCurrentSessionId(null);
            setMessages([welcomeMessage]);
          }
        } finally {
          if (!cancelled) setLoadingSessionDetail(false);
        }
      } else {
        setCurrentSessionId(null);
        setMessages([welcomeMessage]);
      }
    };

    hydrateContext();

    return () => {
      cancelled = true;
    };
  }, [
    isOpen,
    isHiddenRoute,
    loadedContextKey,
    activeContextKey,
    isGuestMode,
    publicSlug,
    activeWeddingId,
    fetchOwnerSessions,
    welcomeMessage,
  ]);

  useEffect(() => {
    if (!isSending) return undefined;
    const startedAt = Date.now();
    const timer = window.setInterval(() => {
      setElapsedMs(Date.now() - startedAt);
    }, 100);
    return () => window.clearInterval(timer);
  }, [isSending]);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isSending, isOpen]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
    };
  }, []);

  if (isHiddenRoute) {
    return null;
  }

  const handleOpenWidget = () => {
    setIsOpen(true);
    window.setTimeout(() => {
      inputRef.current?.focus();
    }, 80);
  };

  const handleStartNewSession = () => {
    abortControllerRef.current?.abort();
    setIsSending(false);
    setElapsedMs(0);
    setErrorMsg("");
    setCurrentSessionId(null);
    setMessages([welcomeMessage]);

    if (isGuestMode && publicSlug) {
      clearGuestLocalConversation(publicSlug);
    }
    setShowSessionsPanel(false);
    inputRef.current?.focus();
  };

  const handleSelectSession = async (sessionId) => {
    if (!sessionId || sessionId === currentSessionId) {
      setShowSessionsPanel(false);
      return;
    }
    setLoadingSessionDetail(true);
    setErrorMsg("");
    try {
      const detail = await aiApi.getSessionDetail(sessionId);
      setCurrentSessionId(detail.id);
      const mapped = (detail.messages || []).map((m) => ({
        id: m.id,
        role: m.role,
        content: m.content,
        createdAt: m.createdAt,
      }));
      setMessages(mapped.length > 0 ? mapped : [welcomeMessage]);
      setShowSessionsPanel(false);
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          t("Không thể tải phiên trò chuyện.", "Unable to load chat session.")
        ).message
      );
    } finally {
      setLoadingSessionDetail(false);
    }
  };

  const handleDeleteSession = async (event, sessionId) => {
    event.stopPropagation();
    if (!sessionId) return;
    setErrorMsg("");
    try {
      await aiApi.deleteSession(sessionId);
      setSessions((prev) => prev.filter((s) => s.id !== sessionId));
      if (currentSessionId === sessionId) {
        setCurrentSessionId(null);
        setMessages([welcomeMessage]);
      }
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          t("Không thể xóa phiên trò chuyện.", "Unable to delete session.")
        ).message
      );
    }
  };

  const handleClearAllSessions = async () => {
    if (!activeWeddingId) return;
    setErrorMsg("");
    try {
      await aiApi.clearAllSessions({ weddingId: activeWeddingId });
      setSessions([]);
      setCurrentSessionId(null);
      setMessages([welcomeMessage]);
      setShowSessionsPanel(false);
    } catch (err) {
      setErrorMsg(
        extractApiError(
          err,
          t("Không thể xóa lịch sử trò chuyện.", "Unable to clear history.")
        ).message
      );
    }
  };

  const handleStopGenerating = () => {
    abortControllerRef.current?.abort();
    setIsSending(false);
    setElapsedMs(0);
  };

  const handleCopyMessage = async (msgId, content) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(msgId);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === msgId ? null : prev));
      }, 1800);
    } catch {
      return;
    }
  };

  const updateActionInMessage = (messageId, actionId, patch) => {
    setMessages((prev) =>
      prev.map((msg) => {
        if (msg.id !== messageId || !Array.isArray(msg.pendingActions)) {
          return msg;
        }
        return {
          ...msg,
          pendingActions: msg.pendingActions.map((act) =>
            act.id === actionId ? { ...act, ...patch } : act
          ),
        };
      })
    );
  };

  const handleConfirmDraftAction = async (messageId, action) => {
    if (!action || isGuestMode || action.status === "executing" || action.status === "confirmed") {
      return;
    }
    updateActionInMessage(messageId, action.id, {
      status: "executing",
      errorMessage: "",
    });
    setErrorMsg("");

    try {
      const result = await executeConfirmedAction(action, {
        weddingId: activeWeddingId,
        sessionId: currentSessionId,
        mode: "owner",
      });

      if (result?.sessionId && !currentSessionId) {
        setCurrentSessionId(result.sessionId);
      }

      updateActionInMessage(messageId, action.id, {
        status: "confirmed",
        toolLogId: result?.toolLogId || action.toolLogId,
        resultDetail:
          result?.detail ||
          t("Đã lưu bản ghi vào hệ thống thành công.", "Saved draft record successfully."),
        budgetAlerts: Array.isArray(result?.budgetAlerts)
          ? result.budgetAlerts
          : [],
        errorMessage: "",
      });

      if (action.toolName === "update_wedding_draft") {
        weddingApi
          .getAll()
          .then((items) => {
            if (Array.isArray(items)) setUserWeddings(items);
          })
          .catch(() => {});
      }
    } catch (err) {
      const parsedErr = extractApiError(
        err,
        t(
          "Không thể lưu bản ghi nháp. Vui lòng kiểm tra lại thông tin.",
          "Unable to save draft record. Please review the details."
        )
      );
      updateActionInMessage(messageId, action.id, {
        status: "error",
        errorMessage: parsedErr.message,
      });
    }
  };

  const handleCancelDraftAction = async (messageId, action) => {
    if (!action || isGuestMode || action.status === "executing" || action.status === "confirmed") {
      return;
    }
    updateActionInMessage(messageId, action.id, {
      status: "cancelled",
      errorMessage: "",
    });
    await cancelDraftAction(action, {
      weddingId: activeWeddingId,
      sessionId: currentSessionId,
      mode: "owner",
    });
  };

  const handleSendMessage = async (overrideText) => {
    const text = String(overrideText ?? input).trim();
    if (!text || isSending) return;
    if (aiKillSwitch.enabled === false && aiKillSwitch.syncedWithServer === false) {
      setErrorMsg(
        aiKillSwitch.reason ||
          t(
            "Trợ lý AI đang tạm dừng bởi Quản trị viên hệ thống. Vui lòng thử lại sau.",
            "AI Assistant is temporarily disabled by the system administrator. Please try again later."
          )
      );
      return;
    }

    const userMsg = {
      id: nextMsgId("user"),
      role: "user",
      content: text,
      createdAt: new Date().toISOString(),
    };

    const nextHistory = [
      ...messages.filter((m) => !m.isWelcome),
      userMsg,
    ];

    setMessages((prev) => [...prev, userMsg]);
    if (overrideText === undefined) {
      setInput("");
    }
    setErrorMsg("");
    setElapsedMs(0);
    setIsSending(true);

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      let result;
      const canUseSessionEndpoint = isGuestMode
        ? Boolean(publicSlug)
        : Boolean(activeWeddingId);

      if (canUseSessionEndpoint) {
        result = await aiApi.sessionChat(
          {
            ...(currentSessionId ? { sessionId: currentSessionId } : {}),
            ...(isGuestMode
              ? { weddingSlug: publicSlug, mode: "guest" }
              : { weddingId: activeWeddingId, mode: "owner" }),
            message: text,
          },
          { signal: controller.signal }
        );
      } else {
        result = await aiApi.chat(
          {
            messages: nextHistory.slice(-10).map((m) => ({
              role: m.role === "assistant" ? "assistant" : "user",
              content: m.content,
            })),
            mode: isGuestMode ? "guest" : "owner",
            ...(publicSlug ? { weddingSlug: publicSlug } : {}),
          },
          { signal: controller.signal }
        );
      }

      if (aiKillSwitch.enabled === false) {
        setAiKillSwitch({
          enabled: true,
          reason: "",
          updatedAt: new Date().toISOString(),
          syncedWithServer: true,
        });
      }

      const actualLatencyMs =
        typeof result?.latencyMs === "number" &&
        Number.isFinite(result.latencyMs) &&
        result.latencyMs >= 0
          ? result.latencyMs
          : null;

      const sanitizedUserText =
        typeof result?.userMessage?.content === "string" &&
        result.userMessage.content.trim()
          ? result.userMessage.content
          : result?.piiProtection?.redacted
            ? maskPiiForClientStorage(text)
            : text;

      const normalizedActions = normalizePendingActions(
        result?.pendingActions,
        { isGuestMode }
      );

      const assistantMsg = {
        id: result?.assistantMessage?.id || nextMsgId("ai"),
        role: "assistant",
        content:
          result?.reply ||
          t(
            "Mình chưa nhận được phản hồi phù hợp. Bạn thử hỏi lại nhé.",
            "I could not generate a response. Please try again."
          ),
        createdAt:
          result?.assistantMessage?.createdAt || new Date().toISOString(),
        latencyMs: actualLatencyMs,
        piiRedacted: Boolean(result?.piiProtection?.redacted),
        guardrailBlocked: Boolean(result?.guardrail?.blocked),
        model: result?.model || "",
        pendingActions: normalizedActions,
      };

      const resolvedSessionId = result?.sessionId || currentSessionId;
      if (resolvedSessionId && resolvedSessionId !== currentSessionId) {
        setCurrentSessionId(resolvedSessionId);
      }

      setMessages((prev) => {
        const syncedPrev = prev.map((item) =>
          item.id === userMsg.id
            ? {
                ...item,
                id: result?.userMessage?.id || item.id,
                content: sanitizedUserText,
              }
            : item
        );
        const updated = [...syncedPrev, assistantMsg];
        if (isGuestMode && publicSlug) {
          saveGuestLocalConversation(publicSlug, {
            sessionId: resolvedSessionId || null,
            messages: updated.slice(-40).map((m) => ({
              ...m,
              content: maskPiiForClientStorage(m.content),
            })),
          });
        }
        return updated;
      });

      if (!isGuestMode && activeWeddingId) {
        fetchOwnerSessions(activeWeddingId);
      }
    } catch (err) {
      if (err?.code === "ERR_CANCELED" || err?.name === "CanceledError") {
        return;
      }
      const parsedErr = extractApiError(
        err,
        t(
          "Không thể kết nối tới Trợ lý AI. Vui lòng thử lại sau giây lát.",
          "Unable to reach AI Assistant. Please try again shortly."
        )
      );
      if (err?.response?.status === 503) {
        setAiKillSwitch({
          enabled: false,
          reason: parsedErr.message,
          updatedAt: new Date().toISOString(),
          syncedWithServer: true,
        });
      }
      setErrorMsg(parsedErr.message);
    } finally {
      setIsSending(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleWeddingChange = (event) => {
    const nextId = event.target.value;
    setManualWeddingId(nextId || null);
    setLoadedContextKey("");
    setShowSessionsPanel(false);
  };

  const showQuickChips =
    !isSending && messages.filter((m) => m.role === "user").length === 0;

  return (
    <>
      {!isOpen && (
        <button
          type="button"
          onClick={handleOpenWidget}
          aria-label={t(
            "Mở Trợ lý Cưới EverWedding AI",
            "Open EverWedding AI Assistant"
          )}
          className="fixed right-4 bottom-4 sm:right-6 sm:bottom-6 z-40 group inline-flex items-center gap-2.5 rounded-full border border-[#D8CFC4] bg-[#1F1A17] px-4 py-2.5 text-[#FAF8F5] shadow-lg transition-all duration-200 hover:-translate-y-0.5 hover:bg-[#2F2723] hover:shadow-xl focus:outline-none focus:ring-2 focus:ring-[#8C6B53] focus:ring-offset-2 cursor-pointer"
        >
          <span className="relative flex h-8 w-8 items-center justify-center overflow-hidden rounded-full border border-[#8C6B53]/50 bg-[#FAF8F5]">
            <img
              src={everwebLogo}
              alt="EverWedding AI"
              className="h-full w-full object-cover"
            />
            <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#1F1A17] bg-emerald-400" />
          </span>
          <span className="flex flex-col items-start text-left pr-1">
            <span className="text-xs font-semibold tracking-wide leading-tight">
              {isGuestMode
                ? t("Lễ tân AI 24/7", "24/7 Guest AI")
                : t("Trợ lý Cưới AI", "Wedding AI")}
            </span>
            <span className="text-[10px] text-stone-300 leading-tight">
              {isGuestMode
                ? t("Hỏi lịch trình & RSVP", "Ask schedule & RSVP")
                : t("Ngân sách, Bàn tiệc, PII", "Budget, Seating, PII")}
            </span>
          </span>
        </button>
      )}

      {isOpen && (
        <aside
          role="dialog"
          aria-label={t("Trợ lý EverWedding AI", "EverWedding AI Assistant")}
          className={`fixed z-50 flex flex-col overflow-hidden rounded-2xl border border-stone-200 bg-[#FAF8F5] shadow-2xl transition-all duration-200 ${
            isExpanded
              ? "inset-3 sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(82vh,760px)] sm:w-[min(92vw,720px)]"
              : "inset-x-3 bottom-3 h-[min(82dvh,620px)] sm:inset-auto sm:right-6 sm:bottom-6 sm:h-[min(80vh,620px)] sm:w-[420px]"
          }`}
        >
          <header className="flex items-center justify-between gap-2 border-b border-stone-200 bg-[#1F1A17] px-4 py-3 text-[#FAF8F5]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-full border border-[#8C6B53]/60 bg-[#FAF8F5]">
                <img
                  src={everwebLogo}
                  alt="EverWedding AI"
                  className="h-full w-full object-cover"
                />
                <span className="absolute right-0 bottom-0 h-2.5 w-2.5 rounded-full border-2 border-[#1F1A17] bg-emerald-400" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <h2 className="truncate text-sm font-semibold tracking-tight">
                    {isGuestMode
                      ? t("Lễ tân Cưới AI 24/7", "24/7 Guest Concierge")
                      : t("Trợ lý EverWedding AI", "EverWedding AI")}
                  </h2>
                  <span
                    className={`shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider ${
                      isGuestMode
                        ? "bg-amber-500/20 text-amber-200 border border-amber-400/30"
                        : "bg-emerald-500/20 text-emerald-200 border border-emerald-400/30"
                    }`}
                  >
                    {isGuestMode ? "Guest" : "Couple"}
                  </span>
                </div>
                <p className="truncate text-[11px] text-stone-300">
                  {coupleLabel
                    ? coupleLabel
                    : isGuestMode
                      ? t("Hỗ trợ thông tin lễ cưới công khai", "Public wedding Q&A")
                      : t("Bảo vệ PII · Lưu lịch sử đa phiên", "PII Guard · Multi-session")}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              {!isGuestMode && activeWeddingId && (
                <button
                  type="button"
                  onClick={() => setShowSessionsPanel((v) => !v)}
                  title={t("Lịch sử phiên trò chuyện", "Chat sessions")}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                    showSessionsPanel
                      ? "bg-[#8C6B53] text-white"
                      : "text-stone-300 hover:bg-white/10 hover:text-white"
                  }`}
                >
                  <History className="h-4 w-4" />
                </button>
              )}

              <button
                type="button"
                onClick={handleStartNewSession}
                title={t("Cuộc trò chuyện mới", "New chat")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {isGuestMode ? (
                  <RotateCcw className="h-4 w-4" />
                ) : (
                  <Plus className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsExpanded((v) => !v)}
                title={
                  isExpanded
                    ? t("Thu gọn", "Compact view")
                    : t("Mở rộng", "Expand view")
                }
                className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                {isExpanded ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title={t("Đóng khung chat", "Close chat")}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-stone-300 transition-colors hover:bg-white/10 hover:text-white cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </header>

          {!isGuestMode && userWeddings.length > 1 && !selectedWedding && (
            <div className="flex items-center justify-between gap-2 border-b border-stone-200 bg-white px-3.5 py-2 text-xs">
              <span className="shrink-0 font-medium text-stone-500">
                {t("Sự kiện:", "Event:")}
              </span>
              <select
                value={activeWeddingId || ""}
                onChange={handleWeddingChange}
                className="min-w-0 flex-1 truncate rounded-lg border border-stone-200 bg-[#FAF8F5] px-2.5 py-1 text-xs font-medium text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
              >
                {userWeddings.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.title || w.slug}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="relative flex min-h-0 flex-1 overflow-hidden">
            {!isGuestMode && showSessionsPanel && (
              <div className="absolute inset-0 z-20 flex flex-col border-r border-stone-200 bg-white sm:static sm:w-60 sm:shrink-0">
                <div className="flex items-center justify-between border-b border-stone-200 px-3 py-2.5">
                  <span className="text-xs font-semibold text-[#1F1A17]">
                    {t("Phiên trò chuyện", "Chat Sessions")} ({sessions.length})
                  </span>
                  <div className="flex items-center gap-1">
                    {sessions.length > 0 && (
                      <button
                        type="button"
                        onClick={handleClearAllSessions}
                        title={t("Xóa tất cả phiên", "Clear all sessions")}
                        className="rounded-md px-1.5 py-1 text-[10px] font-medium text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        {t("Xóa hết", "Clear")}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setShowSessionsPanel(false)}
                      className="sm:hidden rounded-md p-1 text-stone-500 hover:bg-stone-100 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="p-2">
                  <button
                    type="button"
                    onClick={handleStartNewSession}
                    className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#8C6B53]/50 bg-[#FAF8F5] px-3 py-2 text-xs font-semibold text-[#1F1A17] transition-colors hover:bg-stone-100 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5 text-[#8C6B53]" />
                    {t("Tạo phiên mới", "New session")}
                  </button>
                </div>

                <div className="flex-1 overflow-y-auto px-2 pb-2 space-y-1">
                  {loadingSessions ? (
                    <div className="flex items-center justify-center gap-2 py-8 text-xs text-stone-400">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      {t("Đang tải...", "Loading...")}
                    </div>
                  ) : sessions.length === 0 ? (
                    <p className="px-2 py-6 text-center text-xs text-stone-400">
                      {t(
                        "Chưa có phiên trò chuyện nào cho sự kiện này.",
                        "No saved sessions for this event yet."
                      )}
                    </p>
                  ) : (
                    sessions.map((item) => {
                      const isActive = item.id === currentSessionId;
                      return (
                        <div
                          key={item.id}
                          onClick={() => handleSelectSession(item.id)}
                          role="button"
                          tabIndex={0}
                          onKeyDown={(e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              handleSelectSession(item.id);
                            }
                          }}
                          className={`group flex items-start justify-between gap-2 rounded-xl border px-2.5 py-2 text-left transition-colors cursor-pointer ${
                            isActive
                              ? "border-[#8C6B53]/40 bg-[#FAF8F5]"
                              : "border-transparent hover:bg-stone-50"
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <MessageSquare className="h-3 w-3 shrink-0 text-[#8C6B53]" />
                              <p className="truncate text-xs font-medium text-[#1F1A17]">
                                {item.title ||
                                  t("Cuộc trò chuyện", "Conversation")}
                              </p>
                            </div>
                            <p className="mt-0.5 text-[10px] text-stone-400">
                              {item.messageCount || 0}{" "}
                              {t("tin nhắn", "msgs")} ·{" "}
                              {formatRelativeTime(item.updatedAt, isEn)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteSession(e, item.id)}
                            title={t("Xóa phiên này", "Delete session")}
                            className="shrink-0 rounded-md p-1 text-stone-400 opacity-70 hover:bg-rose-50 hover:text-rose-600 hover:opacity-100 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            )}

            <div className="flex min-w-0 flex-1 flex-col">
              <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
                {loadingSessionDetail ? (
                  <div className="flex h-full items-center justify-center gap-2 text-xs text-stone-500">
                    <Loader2 className="h-4 w-4 animate-spin text-[#8C6B53]" />
                    {t("Đang tải lịch sử phiên...", "Loading session...")}
                  </div>
                ) : (
                  <>
                    {messages.map((msg) => {
                      const isUser = msg.role === "user";
                      const latencyLabel = formatLatency(msg.latencyMs);
                      const isWithinSla = isWithinLatencySla(
                        msg.latencyMs,
                        RESPONSE_SLA_MS
                      );

                      return (
                        <div
                          key={msg.id}
                          className={`flex flex-col ${
                            isUser ? "items-end" : "items-start"
                          }`}
                        >
                          <div
                            className={`max-w-[90%] rounded-2xl px-3.5 py-2.5 ${
                              isUser
                                ? "rounded-br-md bg-[#1F1A17] text-[#FAF8F5] text-[13px] leading-relaxed"
                                : "rounded-bl-md border border-stone-200/90 bg-white text-[#1F1A17] shadow-2xs"
                            }`}
                          >
                            {isUser ? (
                              <p className="whitespace-pre-wrap break-words">
                                {msg.content}
                              </p>
                            ) : (
                              <MarkdownContent content={msg.content} />
                            )}
                          </div>

                          {!isUser &&
                            !isGuestMode &&
                            Array.isArray(msg.pendingActions) &&
                            msg.pendingActions.length > 0 && (
                              <div className="mt-2 w-full max-w-[92%] space-y-2">
                                {msg.pendingActions.map((action) => {
                                  const isPending = action.status === "pending";
                                  const isExecuting = action.status === "executing";
                                  const isConfirmed = action.status === "confirmed";
                                  const isCancelled = action.status === "cancelled";
                                  const isError = action.status === "error";
                                  const alertText = formatBudgetAlertSummary(
                                    action.budgetAlerts,
                                    isEn
                                  );

                                  return (
                                    <div
                                      key={action.id}
                                      className={`rounded-xl border p-3 text-xs transition-colors ${
                                        isConfirmed
                                          ? "border-emerald-300 bg-emerald-50/70"
                                          : isCancelled
                                            ? "border-stone-200 bg-stone-50/80 opacity-80"
                                            : isError
                                              ? "border-rose-300 bg-rose-50/70"
                                              : "border-[#8C6B53]/45 bg-[#FAF8F5] shadow-2xs"
                                      }`}
                                    >
                                      <div className="flex items-start justify-between gap-2">
                                        <div className="flex items-center gap-1.5 font-semibold text-[#1F1A17]">
                                          {isConfirmed ? (
                                            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                                          ) : isCancelled ? (
                                            <XCircle className="h-4 w-4 shrink-0 text-stone-400" />
                                          ) : (
                                            <FileEdit className="h-4 w-4 shrink-0 text-[#8C6B53]" />
                                          )}
                                          <span>{getDraftCardTitle(action, isEn)}</span>
                                        </div>
                                        <span
                                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                            isConfirmed
                                              ? "bg-emerald-100 text-emerald-800"
                                              : isCancelled
                                                ? "bg-stone-200 text-stone-600"
                                                : isError
                                                  ? "bg-rose-100 text-rose-700"
                                                  : action.riskLevel === "high"
                                                    ? "bg-amber-100 text-amber-800"
                                                    : "bg-[#8C6B53]/15 text-[#6F523D]"
                                          }`}
                                        >
                                          {isConfirmed
                                            ? t("Đã lưu", "Saved")
                                            : isCancelled
                                              ? t("Đã hủy", "Cancelled")
                                              : isError
                                                ? t("Lỗi lưu", "Error")
                                                : action.riskLevel === "high"
                                                  ? t("Kiểm tra kỹ", "Review carefully")
                                                  : t("Chờ xác nhận", "Pending")}
                                        </span>
                                      </div>

                                      {action.summary && (
                                        <p className="mt-1.5 text-[11.5px] leading-relaxed text-stone-700">
                                          {action.summary}
                                        </p>
                                      )}

                                      {Array.isArray(action.fields) &&
                                        action.fields.length > 0 && (
                                          <dl className="mt-2 grid grid-cols-1 gap-1 rounded-lg border border-stone-200/80 bg-white/90 px-2.5 py-2">
                                            {action.fields.map((field, fIdx) => (
                                              <div
                                                key={`${action.id}-f-${fIdx}`}
                                                className="flex items-baseline justify-between gap-2 text-[11px]"
                                              >
                                                <dt className="shrink-0 text-stone-500">
                                                  {field.label}:
                                                </dt>
                                                <dd className="text-right font-medium text-[#1F1A17] break-words">
                                                  {field.value}
                                                </dd>
                                              </div>
                                            ))}
                                          </dl>
                                        )}

                                      {isConfirmed && action.resultDetail && (
                                        <p className="mt-2 text-[11px] font-medium text-emerald-800">
                                          {action.resultDetail}
                                        </p>
                                      )}

                                      {isConfirmed && alertText && (
                                        <div className="mt-1.5 flex items-start gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2 py-1.5 text-[11px] text-amber-800">
                                          <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                                          <span>{alertText}</span>
                                        </div>
                                      )}

                                      {isError && action.errorMessage && (
                                        <p className="mt-2 text-[11px] font-medium text-rose-700">
                                          {action.errorMessage}
                                        </p>
                                      )}

                                      {(isPending || isExecuting || isError) && (
                                        <div className="mt-2.5 flex items-center gap-2">
                                          <button
                                            type="button"
                                            disabled={isExecuting || !activeWeddingId}
                                            onClick={() =>
                                              handleConfirmDraftAction(msg.id, action)
                                            }
                                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#1F1A17] px-3 py-1.5 text-[11.5px] font-semibold text-[#FAF8F5] transition-colors hover:bg-[#3A312C] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                                          >
                                            {isExecuting ? (
                                              <>
                                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                                                {t("Đang lưu...", "Saving...")}
                                              </>
                                            ) : (
                                              <>
                                                <Check className="h-3.5 w-3.5" />
                                                {isError
                                                  ? t("Thử lại", "Retry")
                                                  : t("Xác nhận lưu", "Confirm & Save")}
                                              </>
                                            )}
                                          </button>
                                          <button
                                            type="button"
                                            disabled={isExecuting}
                                            onClick={() =>
                                              handleCancelDraftAction(msg.id, action)
                                            }
                                            className="inline-flex items-center justify-center gap-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-[11.5px] font-medium text-stone-600 transition-colors hover:bg-stone-100 disabled:opacity-50 cursor-pointer"
                                          >
                                            <X className="h-3.5 w-3.5" />
                                            {t("Hủy", "Cancel")}
                                          </button>
                                        </div>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}

                          {!isUser && !msg.isWelcome && (
                            <div className="mt-1 flex flex-wrap items-center gap-1.5 px-1">
                              {latencyLabel && (
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                                    isWithinSla
                                      ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70"
                                      : "bg-amber-50 text-amber-700 border border-amber-200/70"
                                  }`}
                                >
                                  <Clock className="h-2.5 w-2.5" />
                                  {latencyLabel}
                                </span>
                              )}

                              {msg.piiRedacted && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-200/80 bg-emerald-50 px-2 py-0.5 text-[10px] font-medium text-emerald-700">
                                  <ShieldCheck className="h-2.5 w-2.5" />
                                  {t("Đã che PII", "PII masked")}
                                </span>
                              )}

                              {msg.guardrailBlocked && (
                                <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-medium text-amber-800">
                                  <ShieldAlert className="h-2.5 w-2.5" />
                                  {t("Giới hạn phạm vi", "Scope guard")}
                                </span>
                              )}

                              <button
                                type="button"
                                onClick={() =>
                                  handleCopyMessage(msg.id, msg.content)
                                }
                                className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-stone-400 transition-colors hover:bg-stone-200/60 hover:text-stone-700 cursor-pointer"
                              >
                                {copiedId === msg.id ? (
                                  <>
                                    <Check className="h-2.5 w-2.5 text-emerald-600" />
                                    {t("Đã chép", "Copied")}
                                  </>
                                ) : (
                                  <>
                                    <Copy className="h-2.5 w-2.5" />
                                    {t("Sao chép", "Copy")}
                                  </>
                                )}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}

                    {showQuickChips && (
                      <div className="pt-1">
                        <p className="mb-2 text-[11px] font-medium text-stone-500">
                          {t("Gợi ý câu hỏi nhanh:", "Quick prompts:")}
                        </p>
                        <div className="grid grid-cols-2 gap-1.5">
                          {quickPrompts.map((chip) => {
                            const Icon = chip.icon;
                            return (
                              <button
                                key={chip.label}
                                type="button"
                                onClick={() => handleSendMessage(chip.prompt)}
                                className="flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-2.5 py-2 text-left text-xs font-medium text-[#1F1A17] transition-all hover:border-[#8C6B53] hover:bg-[#FAF8F5] cursor-pointer"
                              >
                                <Icon className="h-3.5 w-3.5 shrink-0 text-[#8C6B53]" />
                                <span className="truncate">{chip.label}</span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {isSending && (
                      <div className="flex items-start">
                        <div className="flex items-center gap-2.5 rounded-2xl rounded-bl-md border border-stone-200 bg-white px-3.5 py-2.5 text-xs text-stone-600 shadow-2xs">
                          <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-[#8C6B53]" />
                          <div className="flex flex-col">
                            <span className="font-medium text-[#1F1A17]">
                              {t(
                                "Trợ lý AI đang tổng hợp phản hồi...",
                                "AI Assistant is responding..."
                              )}
                            </span>
                            <span className="text-[10px] text-stone-400">
                              {formatLatency(elapsedMs) || "0.1s"} ·{" "}
                              {elapsedMs <= RESPONSE_SLA_MS
                                ? t("Mục tiêu ≤ 5 giây", "Target ≤ 5s")
                                : t(
                                    "Đang xử lý câu hỏi chi tiết...",
                                    "Finishing detailed answer..."
                                  )}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}

                    {errorMsg && (
                      <div className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                        <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                        <span className="flex-1 leading-relaxed">
                          {errorMsg}
                        </span>
                        <button
                          type="button"
                          onClick={() => setErrorMsg("")}
                          className="shrink-0 text-rose-500 hover:text-rose-700 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}

                    <div ref={messagesEndRef} />
                  </>
                )}
              </div>

              <div className="border-t border-stone-200 bg-white p-3">
                {aiKillSwitch.enabled === false && (
                  <div className="mb-2.5 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <span className="leading-relaxed">
                      {aiKillSwitch.reason ||
                        t(
                          "Trợ lý AI đang tạm ngưng hoạt động (Công tắc khẩn cấp Admin).",
                          "AI Assistant is currently paused (Admin Emergency Kill-Switch)."
                        )}
                    </span>
                  </div>
                )}

                <div className="flex items-end gap-2 rounded-2xl border border-stone-300/90 bg-[#FAF8F5] px-3 py-2 focus-within:border-[#8C6B53] focus-within:bg-white transition-colors">
                  <textarea
                    ref={inputRef}
                    rows={1}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    onKeyDown={handleKeyDown}
                    disabled={isSending || aiKillSwitch.enabled === false}
                    placeholder={
                      aiKillSwitch.enabled === false
                        ? t(
                            "Trợ lý AI đang tạm khóa để bảo trì...",
                            "AI Assistant is temporarily paused..."
                          )
                        : isGuestMode
                          ? t(
                              "Hỏi địa điểm, lịch trình, dress code, RSVP...",
                              "Ask venue, schedule, dress code, RSVP..."
                            )
                          : t(
                              "Nhập câu hỏi về ngân sách, khách mời, bàn tiệc...",
                              "Ask about budget, guests, seating, checklist..."
                            )
                    }
                    className="max-h-28 min-h-[24px] flex-1 resize-none bg-transparent text-[13px] text-[#1F1A17] placeholder:text-stone-400 focus:outline-none disabled:opacity-60"
                  />

                  {isSending ? (
                    <button
                      type="button"
                      onClick={handleStopGenerating}
                      title={t("Dừng chờ phản hồi", "Stop")}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-rose-600 text-white transition-colors hover:bg-rose-700 cursor-pointer"
                    >
                      <Square className="h-3.5 w-3.5 fill-current" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleSendMessage()}
                      disabled={!input.trim() || aiKillSwitch.enabled === false}
                      title={t("Gửi tin nhắn", "Send message")}
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#1F1A17] text-[#FAF8F5] transition-colors hover:bg-[#3A312C] disabled:cursor-not-allowed disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between px-1 text-[10px] text-stone-400">
                  <span className="inline-flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3 text-emerald-600" />
                    {t(
                      "Tự động che SĐT/Email/STK trước khi gửi AI",
                      "Auto-masks Phone/Email/Bank before AI"
                    )}
                  </span>
                  <span>Enter ↵</span>
                </div>
              </div>
            </div>
          </div>
        </aside>
      )}
    </>
  );
}

function WeddingAssistantChatbot(props) {
  const { user } = useAuth();
  return <WeddingAssistantChatbotInner key={user?.id || "guest"} {...props} />;
}

export default memo(WeddingAssistantChatbot);
