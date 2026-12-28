import { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  Clock,
  Loader2,
  Power,
  ShieldAlert,
  XCircle,
} from "lucide-react";
import { useToast } from "../../../components/common";
import { useAuth } from "../../../hooks/useAuth";
import { useLanguage } from "../../../hooks/useLanguage";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const formatVnd = (amount, isEnglish) =>
  new Intl.NumberFormat(isEnglish ? "en-US" : "vi-VN").format(
    Math.round(Number(amount) || 0)
  ) + (isEnglish ? " VND" : " đ");

const formatDateTime = (iso, isEnglish) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(isEnglish ? "en-US" : "vi-VN", {
      day: "2-digit",
      month: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return "—";
  }
};

export default function AiKillSwitchSection({ onAiSettingsChanged }) {
  const { user } = useAuth();
  const { isEnglish, t } = useLanguage();
  const toast = useToast();

  const [loading, setLoading] = useState(true);
  const [data, setData] = useState(null);
  const [toggling, setToggling] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [reasonInput, setReasonInput] = useState("");
  const [budgetInput, setBudgetInput] = useState("600000");
  const [savingBudget, setSavingBudget] = useState(false);

  const locale = isEnglish ? "en-US" : "vi-VN";

  const fetchAiOps = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.getAiOps();
      setData(res);
      if (res?.budget?.monthlyBudgetVnd !== undefined) {
        setBudgetInput(String(res.budget.monthlyBudgetVnd));
      }
      if (res?.killSwitch?.reason) {
        setReasonInput(res.killSwitch.reason);
      }
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t(
            "Không thể tải dữ liệu vận hành AI.",
            "Could not load AI operations telemetry."
          )
        ).message
      );
    } finally {
      setLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    let active = true;
    adminApi
      .getAiOps()
      .then((res) => {
        if (!active) return;
        setData(res);
        if (res?.budget?.monthlyBudgetVnd !== undefined) {
          setBudgetInput(String(res.budget.monthlyBudgetVnd));
        }
        if (res?.killSwitch?.reason) {
          setReasonInput(res.killSwitch.reason);
        }
      })
      .catch((err) => {
        if (active) {
          toast.error(
            extractApiError(
              err,
              t(
                "Không thể tải dữ liệu vận hành AI.",
                "Could not load AI operations telemetry."
              )
            ).message
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [toast, t]);

  const enabled = data?.killSwitch?.enabled ?? true;

  const executeToggleKillSwitch = async (nextEnabled) => {
    setToggling(true);
    try {
      const res = await adminApi.updateAiSettings({
        enabled: nextEnabled,
        reason: nextEnabled ? "" : reasonInput.trim(),
        actor: user,
      });
      toast.success(
        res.message ||
          (nextEnabled
            ? t("Đã bật lại Trợ lý AI.", "AI Assistant re-enabled.")
            : t(
                "Đã tắt khẩn cấp Trợ lý AI.",
                "Emergency AI Kill-Switch activated."
              ))
      );
      setConfirmOpen(false);
      await fetchAiOps();
      onAiSettingsChanged?.();
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t(
            "Không thể thay đổi trạng thái Trợ lý AI.",
            "Could not update AI Assistant status."
          )
        ).message
      );
    } finally {
      setToggling(false);
    }
  };

  const handlePrimarySwitchClick = () => {
    if (enabled) {
      setConfirmOpen(true);
    } else {
      executeToggleKillSwitch(true);
    }
  };

  const handleSaveBudget = async (e) => {
    e.preventDefault();
    const numeric = Number(budgetInput);
    if (!Number.isFinite(numeric) || numeric < 0) {
      toast.error(
        t("Vui lòng nhập mức ngân sách hợp lệ.", "Please enter a valid budget.")
      );
      return;
    }
    setSavingBudget(true);
    try {
      const res = await adminApi.updateAiSettings({
        monthlyBudgetVnd: numeric,
        actor: user,
      });
      toast.success(
        res.message ||
          t("Đã cập nhật trần ngân sách AI.", "AI monthly budget cap updated.")
      );
      await fetchAiOps();
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể cập nhật ngân sách AI.", "Could not update AI budget.")
        ).message
      );
    } finally {
      setSavingBudget(false);
    }
  };

  if (loading && !data) {
    return (
      <div className="py-16 text-center text-[14px] text-[#6E645C] bg-white rounded-2xl border border-[#E7E1D8]">
        <Loader2 className="w-5 h-5 animate-spin inline mr-2" />
        {t("Đang tải dữ liệu vận hành AI...", "Loading AI operations...")}
      </div>
    );
  }

  const budget = data?.budget || {
    monthlyBudgetVnd: 600000,
    estimatedCostVnd: 0,
    totalCostUsd: 0,
    budgetPercent: 0,
  };
  const totals = data?.totals || {};

  return (
    <div className="space-y-6">
      {/* Dark High-Contrast Kill-Switch & Budget Deck */}
      <section className="rounded-2xl bg-[#1A1715] text-[#FAF8F5] overflow-hidden border border-[#2C2723]">
        <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-white/10">
          {/* Left 7 cols: Emergency Kill-Switch */}
          <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 text-[13px] text-[#BFB6AC]">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    enabled ? "bg-emerald-400" : "bg-rose-500 animate-pulse"
                  }`}
                />
                <span>
                  {t(
                    "Công tắc khẩn cấp toàn hệ thống (Emergency Kill-Switch)",
                    "System-wide Emergency Kill-Switch"
                  )}
                </span>
              </div>

              <h2 className="mt-3 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-white">
                {enabled
                  ? t(
                      "Trợ lý Chatbot AI đang hoạt động",
                      "AI Chatbot Assistant is Online"
                    )
                  : t(
                      "Trợ lý Chatbot AI đang bị ngắt khẩn cấp",
                      "AI Chatbot is Suspended (Kill-Switch Active)"
                    )}
              </h2>

              <p className="mt-2 text-[14px] text-[#B5ABA0] leading-relaxed max-w-xl">
                {t(
                  "Ngắt ngay lập tức các tuyến /api/ai/chat, /api/ai/session-chat và /api/ai/tools/execute (trả HTTP 503) đồng thời khóa khung chat trên giao diện khi gặp lỗi mô hình, tấn công spam hoặc chạm ngưỡng chi phí LLM.",
                  "Immediately disables /api/ai/chat, /api/ai/session-chat, and /api/ai/tools/execute (HTTP 503) and locks the chat widget during model incidents, abuse spikes, or LLM budget overruns."
                )}
              </p>

              {!enabled && data?.killSwitch?.reason && (
                <div className="mt-3 inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-rose-500/15 border border-rose-500/30 text-[13px] text-rose-200">
                  <ShieldAlert className="w-4 h-4 shrink-0" />
                  <span>
                    {t("Lý do tạm ngưng:", "Maintenance notice:")}{" "}
                    {data.killSwitch.reason}
                  </span>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-white/10">
              <span className="text-[12px] text-[#9E948A]">
                {data?.killSwitch?.updatedAt
                  ? `${t("Cập nhật gần nhất:", "Last updated:")} ${formatDateTime(
                      data.killSwitch.updatedAt,
                      isEnglish
                    )}`
                  : t("Trạng thái mặc định: Đang bật", "Default state: Enabled")}
              </span>

              <button
                type="button"
                disabled={toggling}
                onClick={handlePrimarySwitchClick}
                className={`inline-flex items-center gap-2 h-10 px-5 rounded-xl text-[14px] font-medium transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer ${
                  enabled
                    ? "bg-rose-600 text-white hover:bg-rose-500"
                    : "bg-emerald-600 text-white hover:bg-emerald-500"
                }`}
              >
                <Power className="w-4 h-4" />
                <span>
                  {toggling
                    ? t("Đang áp dụng...", "Applying...")
                    : enabled
                      ? t("Tắt Chatbot khẩn cấp", "Emergency Shutoff")
                      : t("Bật lại Chatbot AI", "Restore AI Chatbot")}
                </span>
              </button>
            </div>
          </div>

          {/* Right 5 cols: LLM Budget Cap */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between gap-6">
            <div>
              <div className="flex items-center justify-between text-[13px] text-[#BFB6AC]">
                <span>
                  {t(
                    "Định mức chi phí LLM hàng tháng",
                    "Monthly LLM Cost Budget"
                  )}
                </span>
                <span className="font-mono text-white font-semibold">
                  {budget.budgetPercent}%
                </span>
              </div>

              <div className="mt-3 flex items-baseline gap-2.5 flex-wrap">
                <span className="font-mono text-3xl font-semibold text-white">
                  {formatVnd(budget.estimatedCostVnd, isEnglish)}
                </span>
                <span className="text-[13px] text-[#9E948A]">
                  / {formatVnd(budget.monthlyBudgetVnd, isEnglish)}
                </span>
              </div>

              <div className="mt-1 font-mono text-[12px] text-[#9E948A]">
                ≈ ${(Number(budget.totalCostUsd) || 0).toFixed(4)} USD
              </div>

              <div className="mt-4 w-full h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  style={{ width: `${Math.max(3, budget.budgetPercent)}%` }}
                  className={`h-full rounded-full transition-all duration-500 ${
                    budget.budgetPercent >= 85
                      ? "bg-rose-500"
                      : budget.budgetPercent >= 60
                        ? "bg-amber-400"
                        : "bg-emerald-400"
                  }`}
                />
              </div>
            </div>

            <form
              onSubmit={handleSaveBudget}
              className="pt-4 border-t border-white/10 flex items-center gap-2.5"
            >
              <label
                htmlFor="admin-ai-budget-input"
                className="text-[13px] text-[#BFB6AC] shrink-0"
              >
                {t("Trần tháng:", "Cap (VND):")}
              </label>
              <input
                id="admin-ai-budget-input"
                type="number"
                min="0"
                step="50000"
                value={budgetInput}
                onChange={(e) => setBudgetInput(e.target.value)}
                className="flex-1 min-w-0 h-9 px-3 text-[13px] font-mono bg-white/10 border border-white/15 rounded-lg text-white focus:outline-none focus:border-white/40"
              />
              <button
                type="submit"
                disabled={savingBudget}
                className="h-9 px-4 rounded-lg text-[13px] font-medium bg-white text-[#1A1715] hover:bg-[#EFEAE2] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
              >
                {t("Lưu", "Save")}
              </button>
            </form>
          </div>
        </div>
      </section>

      {budget.budgetPercent >= 85 && (
        <div className="rounded-xl border border-amber-300 bg-amber-50 px-5 py-3.5 flex items-center gap-3 text-[14px] text-amber-950">
          <AlertTriangle className="w-4 h-4 shrink-0 text-amber-700" />
          <span>
            {t(
              `Chi phí LLM đã đạt ${budget.budgetPercent}% ngân sách tháng. Nên bật công tắc Kill-Switch nếu lưu lượng tăng đột biến.`,
              `LLM spending reached ${budget.budgetPercent}% of the monthly cap. Consider activating the emergency kill-switch if usage spikes.`
            )}
          </span>
        </div>
      )}

      {/* 4-Column AI Telemetry Band */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#EFEAE2]">
          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              {t("Phiên trò chuyện", "Chat Sessions")}
            </div>
            <div className="mt-2 font-mono text-[26px] font-semibold text-[#1F1A17]">
              {(totals.sessions ?? 0).toLocaleString(locale)}
            </div>
            <div className="mt-1 text-[12px] text-[#8C8178]">
              {totals.prompts ?? 0} {t("phiên bản prompt", "prompt versions")}
            </div>
          </div>

          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              {t("Lượt gọi mô hình", "Model Calls")}
            </div>
            <div className="mt-2 font-mono text-[26px] font-semibold text-[#1F1A17]">
              {(totals.calls ?? 0).toLocaleString(locale)}
            </div>
            <div className="mt-1 text-[12px] text-[#8C8178]">
              {(data?.byModel || []).length}{" "}
              {t("model ghi nhận", "models tracked")}
            </div>
          </div>

          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              {t("Tổng số tokens", "Total Tokens")}
            </div>
            <div className="mt-2 font-mono text-[26px] font-semibold text-[#1F1A17]">
              {(totals.totalTokens ?? 0).toLocaleString(locale)}
            </div>
            <div className="mt-1 text-[12px] text-[#8C8178]">
              In {(totals.inputTokens ?? 0).toLocaleString(locale)} · Out{" "}
              {(totals.outputTokens ?? 0).toLocaleString(locale)}
            </div>
          </div>

          <div className="p-6">
            <div className="text-[13px] font-medium text-[#6E645C]">
              {t("Thực thi Tool Calling", "Tool Executions")}
            </div>
            <div className="mt-2 font-mono text-[26px] font-semibold text-[#1F1A17]">
              {totals.toolSuccess ?? 0}
              <span className="text-[15px] font-normal text-rose-700 ml-2">
                / {totals.toolErrors ?? 0} {t("lỗi", "err")}
              </span>
            </div>
            <div className="mt-1 text-[12px] text-[#8C8178]">
              {t(
                `Chờ duyệt: ${totals.toolPending ?? 0} · Đã hủy: ${totals.toolCancelled ?? 0}`,
                `Pending: ${totals.toolPending ?? 0} · Cancelled: ${totals.toolCancelled ?? 0}`
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Model Breakdown & Recent Tool Calls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6">
          <h3 className="text-[16px] font-semibold text-[#1F1A17] pb-3.5 border-b border-[#EFEAE2]">
            {t("Phân bổ theo model LLM", "Usage by LLM Model")}
          </h3>

          {(data?.byModel || []).length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#7A6F66]">
              {t(
                "Chưa có dữ liệu ghi nhận trong bảng llm_usage_logs.",
                "No records logged in llm_usage_logs yet."
              )}
            </p>
          ) : (
            <div className="overflow-x-auto mt-2">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[#EFEAE2] text-[12px] text-[#6E645C]">
                    <th className="py-2.5 font-medium">Model</th>
                    <th className="py-2.5 font-medium text-right">Calls</th>
                    <th className="py-2.5 font-medium text-right">Tokens</th>
                    <th className="py-2.5 font-medium text-right">
                      {t("Chi phí", "Cost")}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F4EFE9]">
                  {data.byModel.map((m) => (
                    <tr key={m.model}>
                      <td className="py-3 font-mono text-[12px] font-medium text-[#1F1A17]">
                        {m.model}
                      </td>
                      <td className="py-3 font-mono text-right">{m.calls}</td>
                      <td className="py-3 font-mono text-right text-[#6E645C]">
                        {(m.inputTokens + m.outputTokens).toLocaleString(locale)}
                      </td>
                      <td className="py-3 font-mono text-right font-semibold text-[#1F1A17]">
                        ${(Number(m.costUsd) || 0).toFixed(4)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6">
          <h3 className="text-[16px] font-semibold text-[#1F1A17] pb-3.5 border-b border-[#EFEAE2]">
            {t("Nhật ký gọi Tool gần nhất", "Recent Tool Calling Logs")}
          </h3>

          {(data?.recentTools || []).length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#7A6F66]">
              {t(
                "Chưa có lệnh Tool Calling nào được thực thi.",
                "No Tool Calling actions executed yet."
              )}
            </p>
          ) : (
            <div className="divide-y divide-[#F1ECE5] max-h-80 overflow-y-auto pr-1">
              {data.recentTools.map((item) => {
                const st = String(item.status || "").toLowerCase();
                const isErr = st === "error" || st === "failed";
                const isPending = st === "pending";
                const isCancelled = st === "cancelled";
                return (
                  <div
                    key={item.id}
                    className="py-3 flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-mono text-[12px] font-semibold text-[#1F1A17]">
                          {item.tool_name}
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded bg-[#F5F1EC] text-[#5C534C]">
                          {item.mode}
                        </span>
                        {isPending && (
                          <span className="text-[11px] text-amber-700 font-medium">
                            {t("Chờ xác nhận", "Pending")}
                          </span>
                        )}
                        {isCancelled && (
                          <span className="text-[11px] text-stone-500 font-medium">
                            {t("Đã hủy", "Cancelled")}
                          </span>
                        )}
                        {!isPending && !isCancelled && !isErr && item.confirmed_by_user && (
                          <span className="text-[11px] text-[#2F6F52] font-medium">
                            {t("Đã xác nhận", "Confirmed")}
                          </span>
                        )}
                      </div>
                      <p className="text-[12px] text-[#7A6F66] truncate mt-0.5">
                        {item.weddingTitle}
                      </p>
                    </div>
                    <div className="shrink-0 flex items-center gap-2 text-[12px]">
                      {isErr ? (
                        <XCircle className="w-4 h-4 text-rose-600" />
                      ) : isPending ? (
                        <Clock className="w-4 h-4 text-amber-600" />
                      ) : isCancelled ? (
                        <Ban className="w-4 h-4 text-stone-400" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-[#2F6F52]" />
                      )}
                      <span className="font-mono text-[#7A6F66]">
                        {formatDateTime(item.created_at, isEnglish)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>

      {/* Confirmation Modal for Emergency Shutoff */}
      {confirmOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[1px] flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white rounded-2xl border border-[#E7E1D8] max-w-md w-full p-6 shadow-xl space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-700 flex items-center justify-center shrink-0">
                <Power className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-[17px] font-semibold text-[#1F1A17]">
                  {t(
                    "Xác nhận tắt khẩn cấp Chatbot AI?",
                    "Confirm Emergency AI Shutoff?"
                  )}
                </h3>
                <p className="text-[13px] text-[#6E645C] mt-1 leading-relaxed">
                  {t(
                    "Mọi yêu cầu mới gửi tới Trợ lý AI sẽ bị tạm dừng ngay lập tức và hiển thị thông báo bảo trì cho người dùng.",
                    "All new requests to the AI Assistant will be blocked immediately and users will see a maintenance notice."
                  )}
                </p>
              </div>
            </div>

            <div>
              <label
                htmlFor="kill-switch-reason"
                className="block text-[12px] font-medium text-[#5C534C] mb-1.5"
              >
                {t(
                  "Lý do tạm ngưng (tùy chọn, lưu vào audit_logs)",
                  "Suspension reason (optional, recorded in audit_logs)"
                )}
              </label>
              <input
                id="kill-switch-reason"
                type="text"
                value={reasonInput}
                onChange={(e) => setReasonInput(e.target.value)}
                placeholder={t(
                  "VD: Bảo trì định mức Groq TPM / kiểm tra bảo mật",
                  "e.g. Groq TPM limit protection / security check"
                )}
                className="w-full h-10 px-3.5 text-[13px] bg-[#FAF8F5] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={toggling}
                onClick={() => setConfirmOpen(false)}
                className="h-9 px-4 rounded-xl text-[13px] font-medium border border-[#DED7CD] text-[#5C534C] hover:bg-[#FAF8F5] cursor-pointer"
              >
                {t("Hủy", "Cancel")}
              </button>
              <button
                type="button"
                disabled={toggling}
                onClick={() => executeToggleKillSwitch(false)}
                className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl text-[13px] font-medium bg-rose-600 text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
              >
                {toggling && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>{t("Xác nhận tắt AI", "Confirm Shutoff")}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
