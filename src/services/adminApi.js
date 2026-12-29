import api from "./api";
import aiApi from "./aiApi";

export const AI_STATUS_CHANGED_EVENT = "everwed:ai-status-changed";
const AI_KILL_SWITCH_STORAGE_KEY = "everwed:ai_kill_switch_state";
const AI_BUDGET_STORAGE_KEY = "everwed:ai_monthly_budget_vnd";
const LOCAL_AUDIT_LOGS_STORAGE_KEY = "everwed:local_admin_audit_logs";

export function readCachedAiKillSwitch() {
  if (typeof window === "undefined") {
    return { enabled: true, reason: "", updatedAt: null, syncedWithServer: true };
  }
  try {
    const raw = window.localStorage.getItem(AI_KILL_SWITCH_STORAGE_KEY);
    if (!raw) {
      return { enabled: true, reason: "", updatedAt: null, syncedWithServer: true };
    }
    const parsed = JSON.parse(raw);
    return {
      enabled: parsed?.enabled !== false,
      reason: typeof parsed?.reason === "string" ? parsed.reason : "",
      updatedAt: parsed?.updatedAt || null,
      syncedWithServer: parsed?.syncedWithServer !== false,
    };
  } catch {
    return { enabled: true, reason: "", updatedAt: null, syncedWithServer: true };
  }
}

export function writeCachedAiKillSwitch(state) {
  if (typeof window === "undefined") return;
  const payload = {
    enabled: state?.enabled !== false,
    reason: typeof state?.reason === "string" ? state.reason.trim() : "",
    updatedAt: state?.updatedAt || new Date().toISOString(),
    syncedWithServer: state?.syncedWithServer !== false,
  };
  try {
    window.localStorage.setItem(
      AI_KILL_SWITCH_STORAGE_KEY,
      JSON.stringify(payload)
    );
  } catch {
    // Ignore storage quota / private mode errors
  }
  window.dispatchEvent(
    new CustomEvent(AI_STATUS_CHANGED_EVENT, { detail: payload })
  );
}

function readCachedMonthlyBudget() {
  if (typeof window === "undefined") return 600000;
  try {
    const raw = window.localStorage.getItem(AI_BUDGET_STORAGE_KEY);
    const val = Number(raw);
    return Number.isFinite(val) && val > 0 ? val : 600000;
  } catch {
    return 600000;
  }
}

function writeCachedMonthlyBudget(amount) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(AI_BUDGET_STORAGE_KEY, String(amount));
  } catch {
    // Ignore storage errors
  }
}

function readLocalAuditLogs() {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(LOCAL_AUDIT_LOGS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function appendLocalAuditLog(entry) {
  if (typeof window === "undefined") return;
  try {
    const existing = readLocalAuditLogs();
    const next = [
      {
        id: `local-audit-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        created_at: new Date().toISOString(),
        ...entry,
      },
      ...existing,
    ].slice(0, 60);
    window.localStorage.setItem(
      LOCAL_AUDIT_LOGS_STORAGE_KEY,
      JSON.stringify(next)
    );
  } catch {
    // Ignore storage errors
  }
}

function buildLast7DaysSkeleton() {
  const days = [];
  const now = new Date();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setDate(now.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const label = `${String(d.getDate()).padStart(2, "0")}/${String(
      d.getMonth() + 1
    ).padStart(2, "0")}`;
    days.push({ key, label, users: 0, orders: 0, aiCalls: 0 });
  }
  return days;
}

function normalizeToolLogsResponse(raw) {
  if (Array.isArray(raw)) {
    return { toolLogs: raw, llmLogs: [] };
  }
  const toolLogs = Array.isArray(raw?.toolLogs)
    ? raw.toolLogs
    : Array.isArray(raw?.logs)
      ? raw.logs
      : Array.isArray(raw?.items)
        ? raw.items
        : [];
  const llmLogs = Array.isArray(raw?.llmLogs)
    ? raw.llmLogs
    : Array.isArray(raw?.usageLogs)
      ? raw.usageLogs
      : [];
  return { toolLogs, llmLogs };
}

function isMissingEndpointError(err) {
  const status = err?.response?.status;
  return status === 404 || status === 501;
}

const adminApi = {
  async getOverview() {
    try {
      const res = await api.get("/admin/overview");
      const data = res.data?.data ?? res.data;
      if (data?.systemStatus && typeof data.systemStatus.aiChatbotEnabled === "boolean") {
        const cached = readCachedAiKillSwitch();
        if (cached.enabled !== data.systemStatus.aiChatbotEnabled) {
          writeCachedAiKillSwitch({
            ...cached,
            enabled: data.systemStatus.aiChatbotEnabled,
            syncedWithServer: true,
          });
        }
      }
      return { ...data, dataSource: "live" };
    } catch (err) {
      if (!isMissingEndpointError(err)) {
        throw err;
      }

      const [healthRes, weddingsRes, toolLogsRes] = await Promise.allSettled([
        api.get("/health"),
        api.get("/weddings"),
        aiApi.getToolLogs({ limit: 50 }),
      ]);

      const healthData =
        healthRes.status === "fulfilled"
          ? healthRes.value?.data?.data ?? healthRes.value?.data ?? {}
          : {};
      const weddingsRaw =
        weddingsRes.status === "fulfilled"
          ? weddingsRes.value?.data?.data ?? weddingsRes.value?.data ?? []
          : [];
      const weddings = Array.isArray(weddingsRaw) ? weddingsRaw : [];
      const { toolLogs, llmLogs } =
        toolLogsRes.status === "fulfilled"
          ? normalizeToolLogsResponse(toolLogsRes.value)
          : { toolLogs: [], llmLogs: [] };

      const trend7d = buildLast7DaysSkeleton();
      const trendByKey = new Map(trend7d.map((d) => [d.key, d]));

      weddings.forEach((w) => {
        const key = String(w?.created_at || w?.createdAt || "").slice(0, 10);
        if (trendByKey.has(key)) {
          trendByKey.get(key).users += 1;
        }
      });

      [...toolLogs, ...llmLogs].forEach((log) => {
        const key = String(log?.created_at || log?.createdAt || "").slice(0, 10);
        if (trendByKey.has(key)) {
          trendByKey.get(key).aiCalls += 1;
        }
      });

      const totalTokens = llmLogs.reduce(
        (acc, item) =>
          acc +
          Number(item?.input_tokens || item?.inputTokens || 0) +
          Number(item?.output_tokens || item?.outputTokens || 0),
        0
      );

      const publishedInvitations = weddings.filter(
        (w) => w?.is_published || w?.isPublished || w?.status === "published"
      ).length;

      const totalGuests = weddings.reduce(
        (acc, w) => acc + Number(w?._count?.guests || w?.guestCount || 0),
        0
      );

      const cachedKillSwitch = readCachedAiKillSwitch();

      return {
        dataSource: "fallback",
        kpis: {
          totalUsers: Number(healthData?.totalUsers || healthData?.usersCount || 0),
          activeUsers: Number(healthData?.totalUsers || healthData?.usersCount || 0),
          lockedUsers: 0,
          adminCount: 1,
          totalWeddings: weddings.length,
          publishedInvitations,
          totalGuests,
          rsvpAttending: 0,
          rsvpDeclined: 0,
          rsvpPending: totalGuests,
          rsvpRate: 0,
          totalRevenue: 0,
          pendingOrders: 0,
          paidOrders: 0,
          aiCalls: llmLogs.length || toolLogs.length,
          aiTotalTokens: totalTokens,
          openPhotoReports: 0,
          openFeedbacks: 0,
        },
        trend7d,
        systemStatus: {
          aiChatbotEnabled: cachedKillSwitch.enabled,
          apiHealthy: healthRes.status === "fulfilled",
          reason: cachedKillSwitch.reason,
        },
        latestOrders: [],
        latestWeddings: weddings.slice(0, 5).map((w) => ({
          id: w.id,
          title:
            w.title ||
            [w.bride_name || w.brideName, w.groom_name || w.groomName]
              .filter(Boolean)
              .join(" & ") ||
            "Wedding Event",
          slug: w.slug || "",
          event_date: w.event_date || w.eventDate || null,
          is_published: Boolean(w.is_published || w.isPublished),
          created_at: w.created_at || w.createdAt || null,
        })),
      };
    }
  },

  async getAiOps() {
    try {
      const res = await api.get("/admin/ai-ops");
      const data = res.data?.data ?? res.data;
      if (data?.killSwitch && typeof data.killSwitch.enabled === "boolean") {
        const cached = readCachedAiKillSwitch();
        writeCachedAiKillSwitch({
          enabled: data.killSwitch.enabled,
          reason: data.killSwitch.reason || cached.reason || "",
          updatedAt: data.killSwitch.updatedAt || new Date().toISOString(),
          syncedWithServer: true,
        });
      }
      return { ...data, dataSource: "live" };
    } catch (err) {
      if (!isMissingEndpointError(err)) {
        throw err;
      }

      const cachedKillSwitch = readCachedAiKillSwitch();
      const monthlyBudgetVnd = readCachedMonthlyBudget();
      let toolLogs = [];
      let llmLogs = [];

      try {
        const raw = await aiApi.getToolLogs({ limit: 50 });
        const normalized = normalizeToolLogsResponse(raw);
        toolLogs = normalized.toolLogs;
        llmLogs = normalized.llmLogs;
      } catch {
        // Leave empty if user has no tool logs yet
      }

      const byModelMap = new Map();
      let inputTokens = 0;
      let outputTokens = 0;
      let totalCostUsd = 0;

      llmLogs.forEach((entry) => {
        const model = entry?.model || "llama-3.3-70b-versatile";
        const inTok = Number(entry?.input_tokens || entry?.inputTokens || 0);
        const outTok = Number(entry?.output_tokens || entry?.outputTokens || 0);
        const cost = Number(entry?.cost_usd || entry?.costUsd || 0);
        inputTokens += inTok;
        outputTokens += outTok;
        totalCostUsd += cost;
        const prev = byModelMap.get(model) || {
          model,
          calls: 0,
          inputTokens: 0,
          outputTokens: 0,
          costUsd: 0,
        };
        prev.calls += 1;
        prev.inputTokens += inTok;
        prev.outputTokens += outTok;
        prev.costUsd += cost;
        byModelMap.set(model, prev);
      });

      const estimatedCostVnd = Math.round(totalCostUsd * 25500);
      const budgetPercent =
        monthlyBudgetVnd > 0
          ? Math.min(100, Math.round((estimatedCostVnd / monthlyBudgetVnd) * 100))
          : 0;

      const toolSuccess = toolLogs.filter(
        (t) => t?.status === "success" || t?.status === "executed" || !t?.error
      ).length;
      const toolErrors = Math.max(0, toolLogs.length - toolSuccess);

      return {
        dataSource: "fallback",
        killSwitch: {
          enabled: cachedKillSwitch.enabled,
          reason: cachedKillSwitch.reason,
          updatedAt: cachedKillSwitch.updatedAt,
          syncedWithServer: false,
        },
        budget: {
          monthlyBudgetVnd,
          estimatedCostVnd,
          totalCostUsd,
          budgetPercent,
        },
        totals: {
          sessions: new Set(
            [...toolLogs, ...llmLogs]
              .map((i) => i?.session_id || i?.sessionId)
              .filter(Boolean)
          ).size,
          prompts: 2,
          calls: llmLogs.length,
          inputTokens,
          outputTokens,
          totalTokens: inputTokens + outputTokens,
          toolSuccess,
          toolErrors,
        },
        byModel: Array.from(byModelMap.values()),
        recentTools: toolLogs.slice(0, 20).map((item, idx) => ({
          id: item.id || `tool-${idx}`,
          tool_name: item.tool_name || item.toolName || "ai_tool",
          mode: item.mode || "owner",
          status: item.status || "executed",
          confirmed_by_user: Boolean(
            item.confirmed_by_user ?? item.confirmedByUser
          ),
          weddingTitle:
            item.weddingTitle ||
            item.wedding?.title ||
            (item.wedding_id ? `Wedding #${String(item.wedding_id).slice(0, 8)}` : "EverWedding"),
          created_at: item.created_at || item.createdAt || null,
        })),
      };
    }
  },

  async updateAiSettings({ enabled, monthlyBudgetVnd, reason = "", actor = null } = {}) {
    const payload = {};
    if (typeof enabled === "boolean") payload.enabled = enabled;
    if (monthlyBudgetVnd !== undefined) {
      payload.monthlyBudgetVnd = Number(monthlyBudgetVnd);
    }
    if (reason) payload.reason = reason;

    const prevState = readCachedAiKillSwitch();
    const prevBudget = readCachedMonthlyBudget();

    try {
      const res = await api.patch("/admin/ai-ops/settings", payload);
      if (typeof enabled === "boolean") {
        writeCachedAiKillSwitch({
          enabled,
          reason,
          updatedAt: new Date().toISOString(),
          syncedWithServer: true,
        });
      }
      if (monthlyBudgetVnd !== undefined && Number.isFinite(Number(monthlyBudgetVnd))) {
        writeCachedMonthlyBudget(Number(monthlyBudgetVnd));
      }
      return {
        ...(res.data || {}),
        syncedWithServer: true,
      };
    } catch (err) {
      if (!isMissingEndpointError(err)) {
        throw err;
      }

      if (typeof enabled === "boolean") {
        writeCachedAiKillSwitch({
          enabled,
          reason,
          updatedAt: new Date().toISOString(),
          syncedWithServer: false,
        });
      }
      if (monthlyBudgetVnd !== undefined && Number.isFinite(Number(monthlyBudgetVnd))) {
        writeCachedMonthlyBudget(Number(monthlyBudgetVnd));
      }

      appendLocalAuditLog({
        actor: {
          full_name: actor?.full_name || "Administrator",
          email: actor?.email || "admin@everwedding.vn",
        },
        action: "ADMIN_UPDATE_AI_SETTINGS",
        entity_type: "system_settings",
        entity_id: "ai_chatbot_enabled",
        old_value: {
          ai_chatbot_enabled: prevState.enabled,
          monthly_budget_vnd: prevBudget,
        },
        new_value: {
          ...(typeof enabled === "boolean" ? { ai_chatbot_enabled: enabled } : {}),
          ...(monthlyBudgetVnd !== undefined
            ? { monthly_budget_vnd: Number(monthlyBudgetVnd) }
            : {}),
          ...(reason ? { reason } : {}),
          sync_mode: "client_emergency_override",
        },
      });

      return {
        status: "success",
        syncedWithServer: false,
        message:
          typeof enabled === "boolean"
            ? enabled
              ? "Đã mở lại trợ lý AI (chế độ đồng bộ trình duyệt — chờ BE hợp nhất /api/admin/ai-ops/settings)."
              : "Đã kích hoạt tắt khẩn cấp trợ lý AI trên phiên làm việc (chờ BE hợp nhất /api/admin/ai-ops/settings)."
            : "Đã lưu định mức ngân sách AI cục bộ (chờ BE hợp nhất /api/admin/ai-ops/settings).",
      };
    }
  },

  async listAuditLogs({
    search = "",
    action = "all",
    entityType = "all",
    range = "all",
    page = 1,
    limit = 15,
  } = {}) {
    try {
      const res = await api.get("/admin/audit-logs", {
        params: {
          ...(search ? { search } : {}),
          ...(action && action !== "all" ? { action } : {}),
          ...(entityType && entityType !== "all" ? { entityType } : {}),
          ...(range && range !== "all" ? { range } : {}),
          page,
          limit,
        },
      });
      const data = res.data?.data ?? res.data;
      return { ...data, dataSource: "live" };
    } catch (err) {
      if (!isMissingEndpointError(err)) {
        throw err;
      }

      const localLogs = readLocalAuditLogs();
      let toolLogs = [];
      try {
        const raw = await aiApi.getToolLogs({ limit: 50 });
        toolLogs = normalizeToolLogsResponse(raw).toolLogs;
      } catch {
        // Keep empty array when tool logs cannot be fetched
      }

      const mappedToolLogs = toolLogs.map((item, idx) => ({
        id: item.id || `ai-tool-log-${idx}`,
        created_at: item.created_at || item.createdAt || new Date().toISOString(),
        actor: {
          full_name: item.user?.full_name || "AI Tool Executor",
          email: item.user?.email || "ai-tool@everwedding.vn",
        },
        action: `AI_TOOL_${String(item.tool_name || item.toolName || "EXEC").toUpperCase()}`,
        entity_type: "chat_tool_logs",
        entity_id: item.wedding_id || item.session_id || item.id || "",
        old_value: item.input || item.args || null,
        new_value: {
          status: item.status || "executed",
          mode: item.mode || "owner",
          confirmed_by_user: Boolean(
            item.confirmed_by_user ?? item.confirmedByUser
          ),
          ...(item.output ? { output: item.output } : {}),
        },
      }));

      const combined = [...localLogs, ...mappedToolLogs].sort(
        (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );

      const actionCounts = new Map();
      const entityCounts = new Map();
      combined.forEach((log) => {
        actionCounts.set(log.action, (actionCounts.get(log.action) || 0) + 1);
        entityCounts.set(
          log.entity_type,
          (entityCounts.get(log.entity_type) || 0) + 1
        );
      });

      const nowMs = Date.now();
      const rangeDays = range === "7d" ? 7 : range === "30d" ? 30 : null;
      const q = String(search || "").trim().toLowerCase();

      const filtered = combined.filter((log) => {
        if (action !== "all" && log.action !== action) return false;
        if (entityType !== "all" && log.entity_type !== entityType) return false;
        if (rangeDays) {
          const ts = new Date(log.created_at).getTime();
          if (!Number.isNaN(ts) && nowMs - ts > rangeDays * 86400000) {
            return false;
          }
        }
        if (q) {
          const haystack = [
            log.action,
            log.entity_type,
            log.entity_id,
            log.actor?.full_name,
            log.actor?.email,
          ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      });

      const total = filtered.length;
      const totalPages = Math.max(1, Math.ceil(total / limit));
      const safePage = Math.min(Math.max(1, page), totalPages);
      const start = (safePage - 1) * limit;

      return {
        dataSource: "fallback",
        filters: {
          actions: Array.from(actionCounts.entries()).map(([value, count]) => ({
            value,
            count,
          })),
          entityTypes: Array.from(entityCounts.entries()).map(
            ([value, count]) => ({ value, count })
          ),
        },
        items: filtered.slice(start, start + limit),
        pagination: {
          page: safePage,
          totalPages,
          total,
        },
      };
    }
  },

  async exportAuditLogsCsv({
    search = "",
    action = "all",
    entityType = "all",
    range = "all",
    limit = 1000,
  } = {}) {
    const res = await api.get("/admin/audit-logs/export", {
      params: {
        ...(search ? { search } : {}),
        ...(action && action !== "all" ? { action } : {}),
        ...(entityType && entityType !== "all" ? { entityType } : {}),
        ...(range && range !== "all" ? { range } : {}),
        limit,
      },
      responseType: "blob",
    });
    const disposition = String(res.headers?.["content-disposition"] || "");
    const match = disposition.match(/filename="?([^"]+)"?/i);
    const filename =
      match?.[1] ||
      `everwedding-audit-logs-${new Date().toISOString().slice(0, 10)}.csv`;
    return {
      blob: res.data,
      filename,
    };
  },
};

export default adminApi;
