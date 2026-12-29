import { Fragment, useCallback, useEffect, useState } from "react";
import {
  ChevronDown,
  ChevronRight,
  Download,
  Loader2,
  Search,
  ShieldCheck,
} from "lucide-react";
import { useToast } from "../../../components/common";
import { useLanguage } from "../../../hooks/useLanguage";
import adminApi from "../../../services/adminApi";
import { extractApiError } from "../../../services/api";

const formatDateTime = (iso, isEnglish) => {
  if (!iso) return "—";
  try {
    return new Date(iso).toLocaleString(isEnglish ? "en-US" : "vi-VN", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  } catch {
    return "—";
  }
};

const ACTION_META = {
  ADMIN_UPDATE_USER: {
    vi: "Cập nhật tài khoản / RBAC",
    en: "Update User / RBAC",
    tone: "text-[#1F1A17]",
  },
  ADMIN_APPROVE_ORDER: {
    vi: "Duyệt đơn VietQR",
    en: "Approve VietQR Order",
    tone: "text-[#2F6F52]",
  },
  ADMIN_REJECT_ORDER: {
    vi: "Từ chối đơn VietQR",
    en: "Reject VietQR Order",
    tone: "text-rose-700",
  },
  ADMIN_UPDATE_AI_SETTINGS: {
    vi: "Cấu hình AI & Kill-Switch",
    en: "Update AI & Kill-Switch",
    tone: "text-[#9F584A]",
  },
  ADMIN_HIDE_PHOTO: {
    vi: "Ẩn ảnh vi phạm",
    en: "Hide Reported Photo",
    tone: "text-amber-800",
  },
  ADMIN_DELETE_PHOTO: {
    vi: "Xóa vĩnh viễn ảnh",
    en: "Delete Reported Photo",
    tone: "text-rose-700",
  },
  ADMIN_DISMISS_REPORT: {
    vi: "Bỏ qua báo cáo ảnh",
    en: "Dismiss Photo Report",
    tone: "text-[#6E645C]",
  },
  ADMIN_UPDATE_FEEDBACK: {
    vi: "Cập nhật xử lý góp ý",
    en: "Update Feedback Status",
    tone: "text-[#2F6F52]",
  },
  USER_FEEDBACK: {
    vi: "Người dùng gửi góp ý",
    en: "User Submitted Feedback",
    tone: "text-[#5C534C]",
  },
  ADMIN_UPSERT_SETTING: {
    vi: "Cập nhật cấu hình hệ thống",
    en: "Upsert System Setting",
    tone: "text-[#9F584A]",
  },
};

function escapeCsvCell(value) {
  let str = String(value ?? "");
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`;
  }
  if (/[",\n\r]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export default function AuditLogsSection() {
  const { isEnglish, t } = useLanguage();
  const toast = useToast();

  const [search, setSearch] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const [entityFilter, setEntityFilter] = useState("all");
  const [range, setRange] = useState("all");
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [expandedId, setExpandedId] = useState(null);
  const [data, setData] = useState({
    dataSource: "live",
    filters: { actions: [], entityTypes: [] },
    items: [],
    pagination: { page: 1, totalPages: 1, total: 0 },
  });

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const res = await adminApi.listAuditLogs({
        search: search.trim(),
        action: actionFilter,
        entityType: entityFilter,
        range,
        page,
        limit: 15,
      });
      setData(res);
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t(
            "Không thể tải nhật ký hệ thống (audit_logs).",
            "Could not load audit_logs."
          )
        ).message
      );
    } finally {
      setLoading(false);
    }
  }, [search, actionFilter, entityFilter, range, page, toast, t]);

  useEffect(() => {
    const timer = setTimeout(fetchLogs, 180);
    return () => clearTimeout(timer);
  }, [fetchLogs]);

  const { filters, items, pagination } = data;

  const rangeOptions = [
    { id: "7d", label: t("7 ngày", "7 days") },
    { id: "30d", label: t("30 ngày", "30 days") },
    { id: "all", label: t("Toàn thời gian", "All time") },
  ];

  const handleExportCsv = async () => {
    try {
      const { blob, filename } = await adminApi.exportAuditLogsCsv({
        search: search.trim(),
        action: actionFilter,
        entityType: entityFilter,
        range,
        limit: 1000,
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = filename;
      link.click();
      URL.revokeObjectURL(url);
      toast.success(
        t("Đã xuất file CSV audit_logs từ máy chủ.", "Exported audit_logs CSV.")
      );
      return;
    } catch {
      // Fallback xuất CSV an toàn phía client nếu API chưa sẵn sàng
    }

    if (!items.length) {
      toast.info(t("Không có bản ghi để xuất.", "No records to export."));
      return;
    }
    const headers = [
      "ID",
      "Timestamp",
      "Actor Name",
      "Actor Email",
      "Action",
      "Entity Type",
      "Entity ID",
      "Old Value",
      "New Value",
    ];
    const rows = items.map((log) => [
      log.id,
      log.created_at,
      log.actor?.full_name || "System",
      log.actor?.email || "",
      log.action,
      log.entity_type,
      log.entity_id || "",
      log.old_value ? JSON.stringify(log.old_value) : "",
      log.new_value ? JSON.stringify(log.new_value) : "",
    ]);

    const csv =
      "\uFEFF" +
      [headers, ...rows]
        .map((row) => row.map(escapeCsvCell).join(","))
        .join("\r\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `everwedding-audit-logs-${new Date()
      .toISOString()
      .slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    toast.success(t("Đã xuất file CSV audit_logs.", "Exported audit_logs CSV."));
  };

  return (
    <div className="space-y-6">
      {/* Compliance Banner */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <span className="w-10 h-10 rounded-xl bg-[#F4F0EA] text-[#1F1A17] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </span>
          <div>
            <h2 className="text-[15px] font-semibold text-[#1F1A17]">
              {t(
                "Lưu vết thao tác nhạy cảm (audit_logs) & Bảo vệ dữ liệu PII",
                "Sensitive Operations Trail (audit_logs) & PII Protection"
              )}
            </h2>
            <p className="text-[13px] text-[#6E645C] mt-0.5">
              {t(
                "Ghi nhận lịch sử thay đổi phân quyền RBAC, duyệt đơn hàng, bật/tắt AI Kill-Switch và đối chiếu dữ liệu trước/sau (old_value / new_value).",
                "Tracks RBAC role updates, VietQR approvals, AI Kill-Switch toggles, and before/after JSON snapshots."
              )}
            </p>
          </div>
        </div>

        <div className="inline-flex rounded-xl bg-[#F5F1EC] p-1 self-start sm:self-center shrink-0">
          {rangeOptions.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => {
                setRange(r.id);
                setPage(1);
              }}
              className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                range === r.id
                  ? "bg-white text-[#1F1A17] shadow-xs"
                  : "text-[#6E645C] hover:text-[#1F1A17]"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </section>

      {/* Main Audit Logs Table */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-[#8C8178] absolute left-3.5 top-3" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder={t(
                "Tìm hành động, email người thực hiện...",
                "Search action, actor email, entity..."
              )}
              className="w-full h-10 pl-10 pr-4 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] placeholder:text-[#8C8178] focus:bg-white focus:outline-none focus:border-[#1F1A17] transition-colors"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            >
              <option value="all">{t("Tất cả hành động", "All actions")}</option>
              {(filters?.actions || []).map((a) => (
                <option key={a.value} value={a.value}>
                  {(isEnglish
                    ? ACTION_META[a.value]?.en
                    : ACTION_META[a.value]?.vi) || a.value}{" "}
                  ({a.count})
                </option>
              ))}
            </select>

            <select
              value={entityFilter}
              onChange={(e) => {
                setEntityFilter(e.target.value);
                setPage(1);
              }}
              className="h-10 px-3 text-[13px] bg-[#F7F5F2] border border-[#E4DDD4] rounded-xl text-[#1F1A17] focus:bg-white focus:outline-none focus:border-[#1F1A17]"
            >
              <option value="all">
                {t("Tất cả đối tượng", "All entities")}
              </option>
              {(filters?.entityTypes || []).map((e) => (
                <option key={e.value} value={e.value}>
                  {e.value} ({e.count})
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-xl text-[13px] font-medium bg-white border border-[#DED7CD] text-[#1F1A17] hover:bg-[#FAF8F5] cursor-pointer"
            >
              <Download className="w-4 h-4 text-[#6E645C]" />
              <span>CSV</span>
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#EFEAE2] bg-[#FAF8F5] text-[12px] font-semibold text-[#6E645C]">
                <th className="py-3.5 pl-6 pr-2 w-10" />
                <th className="py-3.5 px-4">{t("Thời điểm", "Timestamp")}</th>
                <th className="py-3.5 px-4">
                  {t("Người thực hiện", "Actor")}
                </th>
                <th className="py-3.5 px-4">{t("Hành động", "Action")}</th>
                <th className="py-3.5 px-4">
                  {t("Đối tượng", "Target Entity")}
                </th>
                <th className="py-3.5 px-6 text-right">
                  {t("Chi tiết", "Diff")}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5] text-[13px]">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    <Loader2 className="w-4 h-4 animate-spin inline mr-2" />
                    {t(
                      "Đang tải nhật ký hệ thống...",
                      "Loading audit logs..."
                    )}
                  </td>
                </tr>
              ) : items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-[#6E645C]">
                    {t(
                      "Chưa có bản ghi audit_logs nào khớp bộ lọc.",
                      "No audit_logs entries match the current filters."
                    )}
                  </td>
                </tr>
              ) : (
                items.map((log) => {
                  const isOpen = expandedId === log.id;
                  const meta = ACTION_META[log.action];
                  const label = meta
                    ? isEnglish
                      ? meta.en
                      : meta.vi
                    : log.action;
                  const tone = meta?.tone || "text-[#1F1A17]";
                  const hasDiff = Boolean(log.old_value || log.new_value);

                  return (
                    <Fragment key={log.id}>
                      <tr
                        onClick={() =>
                          hasDiff && setExpandedId(isOpen ? null : log.id)
                        }
                        className={`transition-colors hover:bg-[#FCFBF9] ${
                          hasDiff ? "cursor-pointer" : ""
                        }`}
                      >
                        <td className="py-3.5 pl-6 pr-2 text-[#8C8178]">
                          {hasDiff &&
                            (isOpen ? (
                              <ChevronDown className="w-4 h-4 text-[#1F1A17]" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            ))}
                        </td>

                        <td className="py-3.5 px-4 font-mono text-[12px] text-[#5C534C] whitespace-nowrap">
                          {formatDateTime(log.created_at, isEnglish)}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="font-medium text-[#1F1A17]">
                            {log.actor?.full_name || t("Hệ thống", "System")}
                          </div>
                          <div className="text-[12px] text-[#6E645C]">
                            {log.actor?.email || "—"}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className={`font-medium ${tone}`}>{label}</div>
                          <div className="font-mono text-[11px] text-[#8C8178]">
                            {log.action}
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <span className="font-mono text-[12px] text-[#1F1A17]">
                            {log.entity_type}
                          </span>
                          {log.entity_id && (
                            <div className="font-mono text-[11px] text-[#8C8178]">
                              #{String(log.entity_id).slice(0, 12)}
                            </div>
                          )}
                        </td>

                        <td className="py-3.5 px-6 text-right">
                          {hasDiff ? (
                            <span className="text-[12px] font-medium text-[#9F584A]">
                              {isOpen
                                ? t("Ẩn chi tiết", "Hide diff")
                                : t("Xem trước/sau", "Inspect JSON")}
                            </span>
                          ) : (
                            <span className="text-[12px] text-[#8C8178]">—</span>
                          )}
                        </td>
                      </tr>

                      {isOpen && hasDiff && (
                        <tr className="bg-[#FAF8F5]">
                          <td
                            colSpan={6}
                            className="px-6 py-4 border-t border-[#EFEAE2]"
                          >
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div>
                                <div className="text-[12px] font-medium text-[#6E645C] mb-1.5">
                                  {t(
                                    "Giá trị trước thay đổi (old_value)",
                                    "Previous Value (old_value)"
                                  )}
                                </div>
                                <pre className="p-3.5 rounded-xl bg-white border border-[#E7E1D8] font-mono text-[11px] text-[#4A423C] overflow-x-auto leading-relaxed">
                                  {log.old_value
                                    ? JSON.stringify(log.old_value, null, 2)
                                    : t("Không có", "None")}
                                </pre>
                              </div>
                              <div>
                                <div className="text-[12px] font-medium text-[#6E645C] mb-1.5">
                                  {t(
                                    "Giá trị sau thay đổi (new_value)",
                                    "New Value (new_value)"
                                  )}
                                </div>
                                <pre className="p-3.5 rounded-xl bg-white border border-[#E7E1D8] font-mono text-[11px] text-[#1F1A17] overflow-x-auto leading-relaxed">
                                  {log.new_value
                                    ? JSON.stringify(log.new_value, null, 2)
                                    : t("Không có", "None")}
                                </pre>
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {pagination.totalPages > 1 && (
          <div className="px-6 py-3.5 border-t border-[#EFEAE2] flex items-center justify-between text-[12px] text-[#6E645C]">
            <span>
              {t(
                `Trang ${pagination.page} / ${pagination.totalPages} (${pagination.total} bản ghi)`,
                `Page ${pagination.page} / ${pagination.totalPages} (${pagination.total} entries)`
              )}
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
              >
                {t("Trước", "Prev")}
              </button>
              <button
                type="button"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="h-8 px-3 rounded-lg border border-[#DED7CD] bg-white hover:bg-[#FAF8F5] disabled:opacity-40 cursor-pointer"
              >
                {t("Sau", "Next")}
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
