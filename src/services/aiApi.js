import api from "./api";

export const aiApi = {
  async chat(payload, config = {}) {
    const startedAt = Date.now();
    const response = await api.post("/ai/chat", payload, config);
    const data = response.data?.data ?? response.data;
    if (data && typeof data === "object") {
      return {
        ...data,
        latencyMs:
          typeof data.latencyMs === "number" && Number.isFinite(data.latencyMs) && data.latencyMs >= 0
            ? data.latencyMs
            : Date.now() - startedAt,
      };
    }
    return data;
  },

  async sessionChat(payload, config = {}) {
    const startedAt = Date.now();
    const response = await api.post("/ai/session-chat", payload, config);
    const data = response.data?.data ?? response.data;
    if (data && typeof data === "object") {
      return {
        ...data,
        latencyMs:
          typeof data.latencyMs === "number" && Number.isFinite(data.latencyMs) && data.latencyMs >= 0
            ? data.latencyMs
            : Date.now() - startedAt,
      };
    }
    return data;
  },

  async getSessions({ weddingId, mode, limit = 30 } = {}) {
    const params = { limit };
    if (weddingId) params.weddingId = weddingId;
    if (mode) params.mode = mode;

    const response = await api.get("/ai/sessions", { params });
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  },

  async createSession({ weddingId, weddingSlug, mode = "owner", title } = {}) {
    const payload = { mode };
    if (weddingId) payload.weddingId = weddingId;
    if (weddingSlug) payload.weddingSlug = weddingSlug;
    if (title) payload.title = title;

    const response = await api.post("/ai/sessions", payload);
    return response.data?.data ?? response.data;
  },

  async getSessionDetail(sessionId) {
    const response = await api.get(`/ai/sessions/${sessionId}`);
    return response.data?.data ?? response.data;
  },

  async deleteSession(sessionId) {
    const response = await api.delete(`/ai/sessions/${sessionId}`);
    return response.data;
  },

  async clearAllSessions({ weddingId } = {}) {
    const params = weddingId ? { weddingId } : {};
    const response = await api.delete("/ai/sessions", { params });
    return response.data;
  },

  async getSystemPrompt({ weddingId, weddingSlug, mode } = {}) {
    const params = {};
    if (weddingId) params.weddingId = weddingId;
    if (weddingSlug) params.weddingSlug = weddingSlug;
    if (mode) params.mode = mode;

    const response = await api.get("/ai/prompt", { params });
    return response.data?.data ?? response.data;
  },

  async executeTool({
    toolName,
    input = {},
    weddingId,
    weddingSlug,
    sessionId,
    toolLogId,
    confirmedByUser = false,
    action = "execute",
    mode = "owner",
  } = {}) {
    const payload = {
      toolName,
      input,
      confirmedByUser: Boolean(confirmedByUser),
      action,
      mode,
    };
    if (weddingId) payload.weddingId = weddingId;
    if (weddingSlug) payload.weddingSlug = weddingSlug;
    if (sessionId) payload.sessionId = sessionId;
    if (toolLogId) payload.toolLogId = toolLogId;

    const response = await api.post("/ai/tools/execute", payload);
    return response.data?.data ?? response.data;
  },

  async getToolLogs({ weddingId, sessionId, limit = 30 } = {}) {
    const params = { limit };
    if (weddingId) params.weddingId = weddingId;
    if (sessionId) params.sessionId = sessionId;

    const response = await api.get("/ai/tools/logs", { params });
    return response.data?.data ?? response.data;
  },

  // --- Admin AI Training (EW-91) ---
  async listPrompts(mode) {
    const params = mode ? { mode } : {};
    const response = await api.get("/ai/training/prompts", { params });
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  },

  async createPrompt({ mode, content, activate = true } = {}) {
    const response = await api.post("/ai/training/prompts", {
      mode,
      content,
      activate: Boolean(activate),
    });
    return response.data?.data ?? response.data;
  },

  async activatePrompt(id) {
    const response = await api.patch(`/ai/training/prompts/${id}/activate`);
    return response.data?.data ?? response.data;
  },

  async listKnowledge({ category, mode, search } = {}) {
    const params = {};
    if (category) params.category = category;
    if (mode) params.mode = mode;
    if (search) params.search = search;

    const response = await api.get("/ai/training/knowledge", { params });
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  },

  async createKnowledge(payload) {
    const response = await api.post("/ai/training/knowledge", payload);
    return response.data?.data ?? response.data;
  },

  async updateKnowledge(id, payload) {
    const response = await api.patch(`/ai/training/knowledge/${id}`, payload);
    return response.data?.data ?? response.data;
  },

  async deleteKnowledge(id) {
    const response = await api.delete(`/ai/training/knowledge/${id}`);
    return response.data?.data ?? response.data;
  },

  async searchKnowledge(query, mode = "owner", limit = 5) {
    const response = await api.post("/ai/training/search", {
      query,
      mode,
      limit,
    });
    const data = response.data?.data;
    return Array.isArray(data) ? data : [];
  },

  async exportTrainingJsonl({
    mode = "all",
    includeKnowledge = true,
    includeConversations = true,
    limit = 150,
  } = {}) {
    const response = await api.get("/ai/training/export-jsonl", {
      params: {
        mode,
        includeKnowledge: String(Boolean(includeKnowledge)),
        includeConversations: String(Boolean(includeConversations)),
        limit,
      },
    });
    return response.data?.data ?? response.data;
  },
};

export default aiApi;
