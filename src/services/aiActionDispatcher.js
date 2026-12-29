import aiApi from "./aiApi";

/**
 * EW-90: Bộ điều phối hành động AI (FE aiActionDispatcher) cho cơ chế Tool Calling Draft & Confirm.
 * - Chuẩn hóa danh sách thẻ đề xuất bản ghi nháp (pendingActions) từ phản hồi của BE.
 * - Gửi xác nhận hoặc hủy bỏ tới `POST /api/ai/tools/execute` và phát sự kiện đồng bộ UI.
 * - Tuyệt đối không thực thi ghi dữ liệu ở chế độ Guest hoặc khi chưa có xác nhận của người dùng.
 */

export const SUPPORTED_DRAFT_TOOLS = new Set([
  "add_guest_draft",
  "add_expense_draft",
  "update_wedding_draft",
  "add_task_draft",
]);

export const AI_TOOL_EXECUTED_EVENT = "everwed:ai-tool-executed";

const TOOL_LABELS = {
  add_guest_draft: {
    vi: "Đề xuất thêm khách mời",
    en: "Draft: Add Guest",
    domain: "guests",
    actionType: "ADD_GUEST",
    riskLevel: "normal",
  },
  add_expense_draft: {
    vi: "Đề xuất thêm khoản chi nháp",
    en: "Draft: Add Expense",
    domain: "budgets",
    actionType: "ADD_EXPENSE",
    riskLevel: "normal",
  },
  update_wedding_draft: {
    vi: "Đề xuất cập nhật sự kiện",
    en: "Draft: Update Wedding Event",
    domain: "weddings",
    actionType: "UPDATE_WEDDING",
    riskLevel: "high",
  },
  add_task_draft: {
    vi: "Đề xuất thêm đầu việc Checklist",
    en: "Draft: Add Checklist Task",
    domain: "tasks",
    actionType: "ADD_TASK",
    riskLevel: "normal",
  },
};

export function normalizePendingActions(rawList = [], { isGuestMode = false } = {}) {
  if (isGuestMode || !Array.isArray(rawList) || rawList.length === 0) {
    return [];
  }

  return rawList
    .filter((item) => item && SUPPORTED_DRAFT_TOOLS.has(item.toolName))
    .map((item, idx) => {
      const meta = TOOL_LABELS[item.toolName] || {};
      return {
        id: item.id || `draft-${Date.now()}-${idx}`,
        toolLogId: item.toolLogId || null,
        toolName: item.toolName,
        type: item.type || meta.actionType || "AI_DRAFT",
        domain: item.domain || meta.domain || "general",
        title: item.title || meta.vi || "Bản ghi nháp chờ xác nhận",
        summary: item.summary || "",
        fields: Array.isArray(item.fields) ? item.fields : [],
        params: item.params && typeof item.params === "object" ? item.params : {},
        riskLevel: item.riskLevel || meta.riskLevel || "normal",
        requiresConfirmation: true,
        status: item.status || "pending",
        resultDetail: "",
        budgetAlerts: [],
        errorMessage: "",
      };
    });
}

export function getDraftCardTitle(action, isEn = false) {
  const meta = TOOL_LABELS[action?.toolName];
  if (isEn && meta?.en) return meta.en;
  return action?.title || meta?.vi || (isEn ? "Draft Action" : "Bản ghi nháp");
}

function dispatchDataSyncEvent(detail) {
  if (typeof window === "undefined") return;
  try {
    window.dispatchEvent(new CustomEvent(AI_TOOL_EXECUTED_EVENT, { detail }));
  } catch {
    return;
  }
}

/**
 * Thực thi bản ghi nháp sau khi người dùng bấm nút "Xác nhận lưu" trên thẻ đề xuất.
 */
export async function executeConfirmedAction(
  action,
  { weddingId, sessionId, mode = "owner" } = {}
) {
  if (!action || !SUPPORTED_DRAFT_TOOLS.has(action.toolName)) {
    throw new Error("Thao tác bản ghi nháp không hợp lệ.");
  }
  if (mode === "guest") {
    throw new Error("Chế độ khách mời không có quyền lưu dữ liệu sự kiện.");
  }
  if (!weddingId) {
    throw new Error("Vui lòng chọn sự kiện đám cưới trước khi xác nhận lưu.");
  }

  const result = await aiApi.executeTool({
    toolName: action.toolName,
    input: action.params || {},
    weddingId,
    sessionId: sessionId || undefined,
    toolLogId: action.toolLogId || undefined,
    confirmedByUser: true,
    action: "execute",
    mode: "owner",
  });

  dispatchDataSyncEvent({
    domain: result?.domain || action.domain,
    toolName: action.toolName,
    weddingId,
    record: result?.record || null,
    budgetAlerts: Array.isArray(result?.budgetAlerts) ? result.budgetAlerts : [],
  });

  return result;
}

/**
 * Ghi nhận hủy bỏ bản ghi nháp (không tạo/sửa dữ liệu nghiệp vụ, chỉ cập nhật log `cancelled`).
 */
export async function cancelDraftAction(
  action,
  { weddingId, sessionId, mode = "owner" } = {}
) {
  if (!action || !SUPPORTED_DRAFT_TOOLS.has(action.toolName) || mode === "guest") {
    return { status: "cancelled" };
  }

  if (!weddingId) {
    return { status: "cancelled" };
  }

  try {
    return await aiApi.executeTool({
      toolName: action.toolName,
      input: action.params || {},
      weddingId,
      sessionId: sessionId || undefined,
      toolLogId: action.toolLogId || undefined,
      confirmedByUser: false,
      action: "cancel",
      mode: "owner",
    });
  } catch {
    return { status: "cancelled" };
  }
}

export function formatBudgetAlertSummary(alerts = [], isEn = false) {
  if (!Array.isArray(alerts) || alerts.length === 0) return "";
  const first = alerts[0];
  if (typeof first === "string") return first;
  if (first?.message) return first.message;
  return isEn
    ? `Budget alert triggered (${alerts.length} threshold warning(s)).`
    : `Cảnh báo ngân sách: có ${alerts.length} hạng mục chạm/vượt ngưỡng chi tiêu.`;
}

const aiActionDispatcher = {
  SUPPORTED_DRAFT_TOOLS,
  AI_TOOL_EXECUTED_EVENT,
  normalizePendingActions,
  getDraftCardTitle,
  executeConfirmedAction,
  cancelDraftAction,
  formatBudgetAlertSummary,
};

export default aiActionDispatcher;
