import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  Activity,
  AlertTriangle,
  ArrowRight,
  BellRing,
  Briefcase,
  CalendarDays,
  Camera,
  CheckCircle2,
  Clock,
  Download,
  FileSpreadsheet,
  Gift,
  HeartHandshake,
  Lightbulb,
  ListChecks,
  Loader2,
  MapPin,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";
import { AI_TOOL_EXECUTED_EVENT } from "../../services/aiActionDispatcher";
import dashboardApi from "../../services/dashboardApi";
import {
  exportMasterWeddingExcel,
  MASTER_EXCEL_SHEET_OPTIONS,
} from "../../utils/dashboardExcel";
import {
  formatDateVi,
  formatVnd,
  getCountdownInfo,
} from "../../utils/weddingHelpers";
import FeedbackModal from "../onboarding/FeedbackModal";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";

const AUTO_REFRESH_INTERVAL_MS = 30000;

function formatShortVnd(amount, isEnglish = false) {
  const value = Math.round(Number(amount) || 0);
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${(abs / 1_000_000_000).toFixed(2)} ${isEnglish ? "B VND" : "tỷ đ"}`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${(abs / 1_000_000).toFixed(1)} ${isEnglish ? "M VND" : "tr đ"}`;
  }
  return formatVnd(value);
}

function formatTimeOnly(isoStr, isEnglish = false) {
  if (!isoStr) return "--:--:--";
  const dt = new Date(isoStr);
  if (Number.isNaN(dt.getTime())) return "--:--:--";
  return dt.toLocaleTimeString(isEnglish ? "en-US" : "vi-VN", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function clampPercent(value) {
  const num = Number(value) || 0;
  return Math.max(0, Math.min(100, Math.round(num)));
}

export default function WeddingDashboardPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const { isEnglish, language, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const weddingId = wedding?.id || "";
  const coupleNames = (
    wedding?.title ||
    [wedding?.groom_name, wedding?.bride_name].filter(Boolean).join(" & ") ||
    "EverWedding"
  ).normalize("NFC");

  const [bundle, setBundle] = useState(null);
  const [loading, setLoading] = useState(Boolean(weddingId));
  const [refreshing, setRefreshing] = useState(false);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [lastExportMeta, setLastExportMeta] = useState(null);
  const [exporting, setExporting] = useState(false);

  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [selectedSheets, setSelectedSheets] = useState(() =>
    MASTER_EXCEL_SHEET_OPTIONS.map((opt) => opt.key)
  );
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);

  // Initial load from real PostgreSQL APIs
  useEffect(() => {
    if (!weddingId) return undefined;
    let active = true;

    dashboardApi
      .fetchWeddingDashboardBundle(weddingId)
      .then((data) => {
        if (!active) return;
        setBundle(data);
      })
      .catch(() => {
        if (!active) return;
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [weddingId]);

  // Realtime auto-polling every 30s (toggleable)
  useEffect(() => {
    if (!weddingId || !autoRefresh) return undefined;
    let active = true;
    const timer = setInterval(() => {
      dashboardApi
        .fetchWeddingDashboardBundle(weddingId)
        .then((data) => {
          if (active) setBundle(data);
        })
        .catch(() => {});
    }, AUTO_REFRESH_INTERVAL_MS);

    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [weddingId, autoRefresh]);

  // Đồng bộ tức thì khi người dùng xác nhận lưu bản ghi nháp từ Chatbot AI Tool Calling
  useEffect(() => {
    if (!weddingId) return undefined;
    let active = true;
    const handleAiToolExecuted = (event) => {
      const detail = event?.detail;
      if (!detail?.weddingId || detail.weddingId === weddingId) {
        dashboardApi
          .fetchWeddingDashboardBundle(weddingId)
          .then((data) => {
            if (active) setBundle(data);
          })
          .catch(() => {});
      }
    };
    window.addEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    return () => {
      active = false;
      window.removeEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    };
  }, [weddingId]);

  const handleManualRefresh = useCallback(async () => {
    if (!weddingId || refreshing) return;
    setRefreshing(true);
    try {
      const data = await dashboardApi.fetchWeddingDashboardBundle(weddingId);
      setBundle(data);
      toast.success(
        t(
          `Đã đồng bộ KPI mới nhất (${data.durationMs} ms)`,
          `Synced latest live KPIs (${data.durationMs} ms)`
        )
      );
    } catch {
      toast.error(
        t("Không thể làm mới dữ liệu Dashboard.", "Failed to refresh dashboard.")
      );
    } finally {
      setRefreshing(false);
    }
  }, [weddingId, refreshing, t, toast]);

  // Extract optional-chaining fields before useMemo (React Compiler friendly)
  const rawGuests = bundle?.guests;
  const rawGuestStats = bundle?.guestStats;
  const rawTables = bundle?.tables;
  const rawSeatingSummary = bundle?.seatingSummary;
  const rawBudgetSummary = bundle?.budgetSummary;
  const rawExpenses = bundle?.expenses;
  const rawGifts = bundle?.gifts;
  const rawGiftSummary = bundle?.giftSummary;
  const rawTaskSummary = bundle?.taskSummary;
  const rawTasks = bundle?.tasks;
  const rawVendorSummary = bundle?.vendorSummary;
  const rawVendorReminders = bundle?.vendorReminders;
  const rawVendors = bundle?.vendors;
  const rawAlbums = bundle?.albums;
  const rawModerationQueue = bundle?.moderationQueue;

  const metrics = useMemo(() => {
    const guests = Array.isArray(rawGuests) ? rawGuests : [];
    const tables = Array.isArray(rawTables) ? rawTables : [];
    const expenses = Array.isArray(rawExpenses) ? rawExpenses : [];
    const gifts = Array.isArray(rawGifts) ? rawGifts : [];
    const tasks = Array.isArray(rawTasks) ? rawTasks : [];
    const vendors = Array.isArray(rawVendors) ? rawVendors : [];
    const albums = Array.isArray(rawAlbums) ? rawAlbums : [];

    // 1. RSVP & Guests
    const totalGuests = rawGuestStats?.totalGuests ?? guests.length;
    const attendingGuests =
      rawGuestStats?.attendingGuests ??
      guests.filter(
        (g) => g.rsvp_status === "accepted" || g.rsvp_status === "attending"
      ).length;
    const declinedGuests =
      rawGuestStats?.declinedGuests ??
      guests.filter((g) => g.rsvp_status === "declined").length;
    const pendingGuests =
      rawGuestStats?.pendingGuests ??
      guests.filter((g) => g.rsvp_status === "pending").length;
    const totalAttendeesCount =
      rawGuestStats?.totalAttendeesCount ??
      guests.reduce((s, g) => s + (Number(g.attending_count) || 0), 0);
    const responseRate =
      totalGuests > 0
        ? Math.round(((attendingGuests + declinedGuests) / totalGuests) * 100)
        : 0;

    let groomSideCount = 0;
    let brideSideCount = 0;
    let bothSideCount = 0;
    guests.forEach((g) => {
      const side = String(g.guest_groups?.side || "").toLowerCase();
      if (side === "groom") groomSideCount += 1;
      else if (side === "bride") brideSideCount += 1;
      else bothSideCount += 1;
    });

    // 2. Seating Chart
    const totalTables = rawSeatingSummary?.totalTables ?? tables.length;
    const totalCapacity =
      rawSeatingSummary?.totalCapacity ??
      tables.reduce((s, tb) => s + (Number(tb.capacity) || 0), 0);
    const assignedSeats =
      rawSeatingSummary?.assignedSeats ??
      tables.reduce((s, tb) => s + (Number(tb.occupiedSeats) || 0), 0);
    const availableSeats =
      rawSeatingSummary?.availableSeats ??
      Math.max(0, totalCapacity - assignedSeats);
    const assignedGuests = rawSeatingSummary?.assignedGuests ?? 0;
    const unassignedGuests = rawSeatingSummary?.unassignedGuests ?? 0;
    const fullTables = rawSeatingSummary?.fullTables ?? 0;
    const seatFillRate =
      totalCapacity > 0 ? Math.round((assignedSeats / totalCapacity) * 100) : 0;

    // 3. Budget & Thu-chi
    const totalBudget =
      rawBudgetSummary?.effectiveTotalBudget ||
      rawBudgetSummary?.totalBudget ||
      wedding?.total_budget ||
      0;
    const totalSpent = rawBudgetSummary?.totalSpent ?? 0;
    const totalPaid = rawBudgetSummary?.totalPaid ?? 0;
    const totalUnpaid = rawBudgetSummary?.totalUnpaid ?? 0;
    const remainingBudget =
      rawBudgetSummary?.remainingBudget ?? totalBudget - totalSpent;
    const usagePercent = Number(rawBudgetSummary?.usagePercent || 0);
    const budgetAlertLevel = rawBudgetSummary?.alertLevel || "safe";
    const budgetCategories = Array.isArray(rawBudgetSummary?.categories)
      ? rawBudgetSummary.categories
      : [];
    const budgetAlerts = Array.isArray(rawBudgetSummary?.alerts)
      ? rawBudgetSummary.alerts
      : [];

    // 4. Gifts & Cashflow
    const totalGifts = rawGiftSummary?.totalGifts ?? gifts.length;
    const confirmedGifts = rawGiftSummary?.confirmedCount ?? 0;
    const totalGiftAmount = rawGiftSummary?.totalAmount ?? 0;
    const totalConfirmedGiftAmount = rawGiftSummary?.totalConfirmedAmount ?? 0;
    const netBalance = totalGiftAmount - totalSpent;

    // 5. Checklist
    const totalTasks = rawTaskSummary?.totalTasks ?? tasks.length;
    const doneTasks = rawTaskSummary?.doneCount ?? 0;
    const inProgressTasks = rawTaskSummary?.inProgressCount ?? 0;
    const overdueTasks = rawTaskSummary?.overdueCount ?? 0;
    const dueSoonTasks = rawTaskSummary?.dueSoonCount ?? 0;
    const taskCompletionPercent = Math.round(
      Number(rawTaskSummary?.completionPercent || 0)
    );

    // 6. Vendors & Albums
    const totalVendors = rawVendorSummary?.totalVendors ?? vendors.length;
    const signedContracts = rawVendorSummary?.signedContractsCount ?? 0;
    const overdueDeposits = rawVendorSummary?.overduePaymentsCount ?? 0;
    const dueTodayDeposits = rawVendorSummary?.dueTodayPaymentsCount ?? 0;
    const upcomingDeposits = rawVendorSummary?.upcomingPaymentsCount ?? 0;
    const reminderItems = Array.isArray(rawVendorReminders?.reminders)
      ? rawVendorReminders.reminders
      : [];

    const totalAlbums = albums.length;
    const totalPhotos = albums.reduce(
      (sum, a) => sum + (Number(a.photoCount ?? a.photos?.length) || 0),
      0
    );
    const approvedPhotos = albums.reduce(
      (sum, a) => sum + (Number(a.approvedCount) || 0),
      0
    );
    const pendingPhotos =
      rawModerationQueue?.pendingApprovalCount ??
      albums.reduce((sum, a) => sum + (Number(a.pendingCount) || 0), 0);
    const openReports =
      rawModerationQueue?.openReportedCount ??
      albums.reduce((sum, a) => sum + (Number(a.reportedCount) || 0), 0);

    // Overall Wedding Readiness Score (0-100%)
    const scoreComponents = [];
    if (totalTasks > 0) scoreComponents.push(taskCompletionPercent);
    if (totalGuests > 0) scoreComponents.push(responseRate);
    if (totalGuests > 0 && totalTables > 0) {
      scoreComponents.push(
        Math.round((assignedGuests / Math.max(1, totalGuests)) * 100)
      );
    }
    if (totalBudget > 0) {
      scoreComponents.push(
        budgetAlertLevel === "exceeded"
          ? 60
          : budgetAlertLevel === "warning"
          ? 85
          : 100
      );
    }
    const readinessScore =
      scoreComponents.length > 0
        ? Math.round(
            scoreComponents.reduce((sum, val) => sum + val, 0) /
              scoreComponents.length
          )
        : 0;

    return {
      guests,
      tables,
      expenses,
      gifts,
      tasks,
      vendors,
      albums,
      totalGuests,
      attendingGuests,
      declinedGuests,
      pendingGuests,
      totalAttendeesCount,
      responseRate,
      groomSideCount,
      brideSideCount,
      bothSideCount,
      totalTables,
      totalCapacity,
      assignedSeats,
      availableSeats,
      assignedGuests,
      unassignedGuests,
      fullTables,
      seatFillRate,
      totalBudget,
      totalSpent,
      totalPaid,
      totalUnpaid,
      remainingBudget,
      usagePercent,
      budgetAlertLevel,
      budgetCategories,
      budgetAlerts,
      totalGifts,
      confirmedGifts,
      totalGiftAmount,
      totalConfirmedGiftAmount,
      netBalance,
      totalTasks,
      doneTasks,
      inProgressTasks,
      overdueTasks,
      dueSoonTasks,
      taskCompletionPercent,
      totalVendors,
      signedContracts,
      overdueDeposits,
      dueTodayDeposits,
      upcomingDeposits,
      reminderItems,
      totalAlbums,
      totalPhotos,
      approvedPhotos,
      pendingPhotos,
      openReports,
      readinessScore,
    };
  }, [
    rawGuests,
    rawGuestStats,
    rawTables,
    rawSeatingSummary,
    rawBudgetSummary,
    rawExpenses,
    rawGifts,
    rawGiftSummary,
    rawTaskSummary,
    rawTasks,
    rawVendorSummary,
    rawVendorReminders,
    rawVendors,
    rawAlbums,
    rawModerationQueue,
    wedding?.total_budget,
  ]);

  // Unified Action Center items
  const actionItems = useMemo(() => {
    const items = [];

    metrics.budgetAlerts.slice(0, 3).forEach((alert, idx) => {
      items.push({
        id: `budget-${idx}`,
        severity: alert.level === "exceeded" ? "high" : "medium",
        tag: t("Ngân sách", "Budget"),
        title: alert.message,
        route: ROUTE_PATHS.BUDGET,
      });
    });

    metrics.reminderItems.slice(0, 3).forEach((rem, idx) => {
      items.push({
        id: `vendor-${idx}`,
        severity:
          rem.urgency === "overdue" || rem.urgency === "due_today"
            ? "high"
            : "medium",
        tag: t("Đặt cọc NCC", "Vendor Deposit"),
        title: rem.message,
        route: ROUTE_PATHS.VENDORS,
      });
    });

    if (metrics.unassignedGuests > 0) {
      items.push({
        id: "seating-unassigned",
        severity: "medium",
        tag: t("Sơ đồ bàn", "Seating"),
        title: t(
          `Còn ${metrics.unassignedGuests} khách mời chưa được xếp chỗ ngồi vào bàn tiệc.`,
          `${metrics.unassignedGuests} guests have not been assigned to a banquet table yet.`
        ),
        route: ROUTE_PATHS.SEATING_CHART,
      });
    }

    if (metrics.overdueTasks > 0) {
      items.push({
        id: "tasks-overdue",
        severity: "high",
        tag: "Checklist",
        title: t(
          `Có ${metrics.overdueTasks} công việc trong Checklist đã quá hạn hoàn thành.`,
          `${metrics.overdueTasks} checklist tasks are currently overdue.`
        ),
        route: ROUTE_PATHS.CHECKLIST,
      });
    }

    if (metrics.pendingPhotos > 0 || metrics.openReports > 0) {
      items.push({
        id: "album-moderation",
        severity: metrics.openReports > 0 ? "high" : "info",
        tag: t("Album QR", "Photo Album"),
        title: t(
          `Có ${metrics.pendingPhotos} ảnh khách gửi đang chờ duyệt và ${metrics.openReports} báo cáo vi phạm đang mở.`,
          `${metrics.pendingPhotos} guest photos pending review and ${metrics.openReports} open violation reports.`
        ),
        route: ROUTE_PATHS.PHOTO_MOMENTS,
      });
    }

    return items;
  }, [metrics, t]);

  const countdown = useMemo(
    () => getCountdownInfo(wedding?.wedding_date),
    [wedding?.wedding_date]
  );

  const handleRunMasterExport = async (sheetsToInclude = selectedSheets) => {
    if (!weddingId || exporting) return;
    setExporting(true);
    try {
      // Pull freshest realtime data before writing Excel so report is always 100% up-to-date
      const freshBundle =
        await dashboardApi.fetchWeddingDashboardBundle(weddingId);
      setBundle(freshBundle);

      const exportRes = exportMasterWeddingExcel({
        wedding,
        bundle: freshBundle,
        language,
        selectedSheets: sheetsToInclude,
      });

      const totalElapsedMs = freshBundle.durationMs + exportRes.durationMs;
      setLastExportMeta({
        ...exportRes,
        totalElapsedMs,
        exportedAt: new Date().toISOString(),
      });
      setIsExportModalOpen(false);
      toast.success(
        t(
          `Đã xuất Excel tổng hợp (${exportRes.sheetsCount} sheet) trong ${(
            totalElapsedMs / 1000
          ).toFixed(2)} giây!`,
          `Exported master Excel (${exportRes.sheetsCount} sheets) in ${(
            totalElapsedMs / 1000
          ).toFixed(2)}s!`
        )
      );
    } catch {
      toast.error(
        t(
          "Không thể xuất báo cáo Excel tổng hợp lúc này.",
          "Failed to export master Excel workbook."
        )
      );
    } finally {
      setExporting(false);
    }
  };

  const toggleSheetSelection = (key) => {
    if (key === "overview") return;
    setSelectedSheets((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const budgetBarColor =
    metrics.budgetAlertLevel === "exceeded"
      ? "bg-rose-600"
      : metrics.budgetAlertLevel === "warning"
      ? "bg-amber-500"
      : "bg-emerald-600";

  const budgetBadgeClass =
    metrics.budgetAlertLevel === "exceeded"
      ? "bg-rose-100 text-rose-700"
      : metrics.budgetAlertLevel === "warning"
      ? "bg-amber-100 text-amber-800"
      : "bg-emerald-100 text-emerald-700";

  return (
    <FeatureShell
      title={t("Dashboard tổng hợp & Báo cáo Excel", "Master Wedding Dashboard")}
      subtitle={t(
        "KPI thời gian thực · Xuất Excel tổng hợp ≤ 5 phút",
        "Realtime KPIs · Master Excel Export ≤ 5 mins"
      )}
      badgeText="DASHBOARD+"
      wedding={wedding}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAutoRefresh((prev) => !prev)}
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
              autoRefresh
                ? "border-emerald-200 bg-emerald-50 text-emerald-700"
                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
            }`}
            title={t(
              "Tự động đồng bộ KPI mỗi 30 giây",
              "Auto-refresh KPIs every 30s"
            )}
          >
            <span
              className={`h-2 w-2 rounded-full ${
                autoRefresh ? "bg-emerald-500 animate-pulse" : "bg-stone-300"
              }`}
            />
            <span className="hidden sm:inline">
              {autoRefresh ? t("Realtime 30s", "Live 30s") : t("Tạm dừng", "Paused")}
            </span>
          </button>

          <button
            type="button"
            onClick={handleManualRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer disabled:opacity-60"
          >
            <RefreshCw size={13} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden md:inline">{t("Làm mới", "Refresh")}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsFeedbackOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
          >
            <Lightbulb size={13} />
            <span className="hidden sm:inline">{t("Gửi góp ý", "Feedback")}</span>
          </button>

          <button
            type="button"
            onClick={() => setIsExportModalOpen(true)}
            disabled={exporting || !weddingId}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs cursor-pointer disabled:opacity-60"
          >
            {exporting ? (
              <Loader2 size={13} className="animate-spin" />
            ) : (
              <FileSpreadsheet size={13} />
            )}
            <span>{t("Xuất Excel tổng hợp", "Export Master Excel")}</span>
          </button>
        </div>
      }
    >
      {/* HERO EXECUTIVE SUMMARY & ONE-CLICK EXCEL EXPORT */}
      <div className="mb-7 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Wedding Executive Overview */}
        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EEF2FF] px-3 py-1 text-[11px] font-bold tracking-wider text-[#3B52DE] uppercase">
                <Activity size={13} />
                {t("Bảng điều khiển KPI thời gian thực", "Realtime KPI Command Center")}
              </span>
              <span className="text-[11px] text-stone-500">
                {t("Đồng bộ lúc:", "Last synced:")}{" "}
                <strong className="text-stone-700">
                  {formatTimeOnly(bundle?.fetchedAt, isEnglish)}
                </strong>
                {bundle?.durationMs ? ` (${bundle.durationMs} ms)` : ""}
              </span>
            </div>

            <h2 className="mt-4 font-display text-2xl sm:text-3xl font-semibold tracking-tight text-[#1F1A17]">
              {coupleNames}
            </h2>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-stone-600">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1">
                <CalendarDays size={13} className="text-[#3B52DE]" />
                {wedding?.wedding_date
                  ? formatDateVi(wedding.wedding_date)
                  : t("Chưa chốt ngày cưới", "Date TBD")}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1">
                <Clock size={13} className="text-amber-600" />
                {countdown.label}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-stone-50 px-3 py-1">
                <MapPin size={13} className="text-rose-500" />
                {wedding?.venue_name ||
                  t("Đang cập nhật địa điểm", "Venue TBD")}
              </span>
            </div>

            {/* Readiness meter */}
            <div className="mt-5 rounded-2xl border border-stone-200 bg-stone-50/70 p-4">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-semibold text-[#1F1A17] flex items-center gap-1.5">
                  <Sparkles size={14} className="text-amber-500" />
                  {t(
                    "Chỉ số sẵn sàng tổ chức tiệc cưới",
                    "Overall Wedding Readiness Score"
                  )}
                </span>
                <span className="font-bold text-[#3B52DE] tabular-nums">
                  {metrics.readinessScore}%
                </span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-stone-200 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#3B52DE] to-emerald-500 transition-all duration-500"
                  style={{ width: `${clampPercent(metrics.readinessScore)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  "Tính tự động từ 4 nhóm chỉ số thật: Tiến độ Checklist, Tỷ lệ phản hồi RSVP, Tỷ lệ xếp bàn tiệc và Sức khỏe ngân sách.",
                  "Calculated live from Checklist progress, RSVP response rate, Seating coverage, and Budget health."
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-4 border-t border-stone-100 flex flex-wrap items-center gap-2 text-xs">
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.GUEST_LIST, { state: { wedding } })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              {t("Khách mời", "Guests")} ({metrics.totalGuests})
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.SEATING_CHART, { state: { wedding } })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              {t("Sơ đồ bàn", "Seating")} ({metrics.totalTables})
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.BUDGET, { state: { wedding } })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              {t("Ngân sách", "Budget")} ({metrics.usagePercent}%)
            </button>
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.REGISTRY, { state: { wedding } })
              }
              className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              {t("Sổ vàng", "Gifts")} ({metrics.totalGifts})
            </button>
          </div>
        </div>

        {/* One-click Master Excel Export Card (YC07 <= 5 phút) */}
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-gradient-to-br from-[#1F1A17] via-[#2B2420] to-[#1F1A17] p-6 sm:p-7 text-white shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[10px] font-bold tracking-wider uppercase text-amber-300">
                <FileSpreadsheet size={12} />
                {t("Chuẩn YC07 · Xuất Excel ≤ 5 phút", "YC07 · Excel Export ≤ 5 mins")}
              </span>
              {lastExportMeta && (
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-bold text-emerald-300">
                  {(lastExportMeta.totalElapsedMs / 1000).toFixed(2)}s ✓
                </span>
              )}
            </div>

            <h3 className="mt-4 text-lg sm:text-xl font-bold tracking-tight">
              {t(
                "Xuất báo cáo Excel tổng hợp 1 chạm",
                "One-Click Master Excel Workbook"
              )}
            </h3>
            <p className="mt-1.5 text-xs text-stone-300 leading-relaxed">
              {t(
                "Đóng gói đầy đủ 6 trang tính chuẩn in ấn & bàn giao: Tổng quan KPI, Danh sách khách & RSVP, Sơ đồ bàn tiệc, Thu-chi ngân sách, Sổ vàng tiền mừng và Checklist/NCC.",
                "Exports 6 print-ready sheets in seconds: KPI Overview, Guests & RSVP, Seating Chart, Budget & Expenses, Gift Ledger, and Checklist & Vendors."
              )}
            </p>

            <div className="mt-4 grid grid-cols-2 gap-2 text-[11px] text-stone-200">
              <div className="rounded-xl bg-white/8 px-3 py-2 flex items-center gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                <span>{t("RSVP & Khách mời", "Guests & RSVP")}</span>
              </div>
              <div className="rounded-xl bg-white/8 px-3 py-2 flex items-center gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                <span>{t("Sơ đồ bàn tiệc", "Seating Chart")}</span>
              </div>
              <div className="rounded-xl bg-white/8 px-3 py-2 flex items-center gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                <span>{t("Thu-chi & Ngân sách", "Budget & Cashflow")}</span>
              </div>
              <div className="rounded-xl bg-white/8 px-3 py-2 flex items-center gap-2">
                <CheckCircle2 size={13} className="text-emerald-400 shrink-0" />
                <span>{t("Sổ vàng & Tiền mừng", "Gifts & VietQR")}</span>
              </div>
            </div>
          </div>

          <div className="mt-6 space-y-2.5">
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exporting || !weddingId}
                onClick={() =>
                  handleRunMasterExport(
                    MASTER_EXCEL_SHEET_OPTIONS.map((o) => o.key)
                  )
                }
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-bold text-[#1F1A17] hover:bg-stone-100 transition cursor-pointer disabled:opacity-60"
              >
                {exporting ? (
                  <Loader2 size={14} className="animate-spin" />
                ) : (
                  <Download size={14} />
                )}
                {exporting
                  ? t("Đang tổng hợp dữ liệu...", "Generating Excel...")
                  : t("Tải ngay trọn bộ (6 sheet)", "Export All 6 Sheets")}
              </button>
              <button
                type="button"
                disabled={exporting || !weddingId}
                onClick={() => setIsExportModalOpen(true)}
                className="rounded-full border border-white/25 px-4 py-2.5 text-xs font-semibold text-white hover:bg-white/10 transition cursor-pointer disabled:opacity-60"
              >
                {t("Tùy chọn sheet", "Customize")}
              </button>
            </div>

            {lastExportMeta && (
              <p className="text-[11px] text-stone-400 truncate">
                {t("Lần xuất gần nhất:", "Last export:")}{" "}
                <span className="text-stone-200 font-medium">
                  {lastExportMeta.filename}
                </span>{" "}
                ({(lastExportMeta.totalElapsedMs / 1000).toFixed(2)}s)
              </p>
            )}
          </div>
        </div>
      </div>

      {/* LOADING STATE */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 gap-2 text-stone-500">
          <Loader2 size={24} className="animate-spin text-[#3B52DE]" />
          <span className="text-xs font-medium">
            {t(
              "Đang tổng hợp dữ liệu thời gian thực từ các phân hệ...",
              "Aggregating realtime KPIs across all modules..."
            )}
          </span>
        </div>
      ) : (
        <div className="space-y-7">
          {/* PARTIAL API WARNING (if any sub-module failed) */}
          {Array.isArray(bundle?.errors) && bundle.errors.length > 0 && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-800 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <AlertTriangle size={15} className="shrink-0" />
                <span>
                  {t(
                    `Một số phân hệ (${bundle.errors.length}) chưa tải xong dữ liệu mới nhất. Nhấn "Làm mới" để đồng bộ lại.`,
                    `${bundle.errors.length} module(s) could not be synced. Click Refresh to retry.`
                  )}
                </span>
              </div>
              <button
                type="button"
                onClick={handleManualRefresh}
                className="rounded-lg border border-amber-300 bg-white px-3 py-1 font-semibold hover:bg-amber-100 cursor-pointer"
              >
                {t("Thử lại", "Retry")}
              </button>
            </div>
          )}

          {/* 6 REALTIME KPI CARDS */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* KPI 1: RSVP */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.GUEST_LIST, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                  <Users size={19} />
                </span>
                <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                  {metrics.responseRate}% {t("phản hồi", "replied")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Khách mời & Xác nhận RSVP", "Guests & RSVP")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {metrics.attendingGuests}
                </span>
                <span className="text-xs text-stone-400">
                  / {metrics.totalGuests} {t("khách mời", "invited")}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Tổng người dự kiến: ${metrics.totalAttendeesCount} · Chờ phản hồi: ${metrics.pendingGuests}`,
                  `Confirmed attendees: ${metrics.totalAttendeesCount} · Pending: ${metrics.pendingGuests}`
                )}
              </p>
            </button>

            {/* KPI 2: SEATING */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.SEATING_CHART, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                  <UtensilsCrossed size={19} />
                </span>
                <span className="rounded-full bg-sky-50 px-2.5 py-0.5 text-[11px] font-bold text-sky-700">
                  {metrics.seatFillRate}% {t("lấp đầy", "filled")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Sơ đồ bàn tiệc & Chỗ ngồi", "Banquet Seating")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {metrics.assignedSeats}
                </span>
                <span className="text-xs text-stone-400">
                  / {metrics.totalCapacity} {t("ghế", "seats")} ({metrics.totalTables}{" "}
                  {t("bàn", "tables")})
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Ghế trống: ${metrics.availableSeats} · Chưa xếp bàn: ${metrics.unassignedGuests}`,
                  `Available seats: ${metrics.availableSeats} · Unassigned: ${metrics.unassignedGuests}`
                )}
              </p>
            </button>

            {/* KPI 3: BUDGET */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.BUDGET, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-600">
                  <Wallet size={19} />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${budgetBadgeClass}`}
                >
                  {metrics.usagePercent}% {t("ngân sách", "used")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Ngân sách & Chi tiêu cưới", "Budget & Expenses")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {formatShortVnd(metrics.totalSpent, isEnglish)}
                </span>
                <span className="text-xs text-stone-400">
                  / {formatShortVnd(metrics.totalBudget, isEnglish)}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Đã trả: ${formatShortVnd(metrics.totalPaid)} · Còn phải trả: ${formatShortVnd(metrics.totalUnpaid)}`,
                  `Paid: ${formatShortVnd(metrics.totalPaid, true)} · Unpaid: ${formatShortVnd(metrics.totalUnpaid, true)}`
                )}
              </p>
            </button>

            {/* KPI 4: GIFTS & CASHFLOW */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.REGISTRY, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-rose-50 text-rose-600">
                  <Gift size={19} />
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-bold text-rose-700">
                  {metrics.totalGifts} {t("lượt mừng", "gifts")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Sổ vàng & Tiền mừng cưới", "Gift Ledger & Cash")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {formatShortVnd(metrics.totalGiftAmount, isEnglish)}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Đã xác nhận: ${metrics.confirmedGifts}/${metrics.totalGifts} · Cân đối: ${formatShortVnd(metrics.netBalance)}`,
                  `Confirmed: ${metrics.confirmedGifts}/${metrics.totalGifts} · Net: ${formatShortVnd(metrics.netBalance, true)}`
                )}
              </p>
            </button>

            {/* KPI 5: CHECKLIST */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.CHECKLIST, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-teal-50 text-teal-600">
                  <ListChecks size={19} />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    metrics.overdueTasks > 0
                      ? "bg-rose-100 text-rose-700"
                      : "bg-teal-50 text-teal-700"
                  }`}
                >
                  {metrics.taskCompletionPercent}% {t("xong", "done")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Tiến độ Checklist công việc", "Checklist Progress")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {metrics.doneTasks}
                </span>
                <span className="text-xs text-stone-400">
                  / {metrics.totalTasks} {t("việc", "tasks")}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Đang làm: ${metrics.inProgressTasks} · Quá hạn: ${metrics.overdueTasks} · Sắp đến hạn: ${metrics.dueSoonTasks}`,
                  `In progress: ${metrics.inProgressTasks} · Overdue: ${metrics.overdueTasks} · Due soon: ${metrics.dueSoonTasks}`
                )}
              </p>
            </button>

            {/* KPI 6: VENDORS & ALBUM */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.VENDORS, { state: { wedding } })
              }
              className="group rounded-3xl border border-stone-200 bg-white p-5 text-left shadow-2xs hover:border-[#3B52DE] hover:shadow-md transition cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
                  <Briefcase size={19} />
                </span>
                <span
                  className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                    metrics.overdueDeposits > 0
                      ? "bg-rose-100 text-rose-700"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  {metrics.signedContracts}/{metrics.totalVendors}{" "}
                  {t("HĐ đã ký", "signed")}
                </span>
              </div>
              <p className="mt-4 text-xs font-semibold text-stone-500">
                {t("Nhà cung cấp & Album QR", "Vendors & Photo Albums")}
              </p>
              <div className="mt-1 flex items-baseline gap-2">
                <span className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                  {metrics.totalVendors}
                </span>
                <span className="text-xs text-stone-400">
                  {t("đối tác", "vendors")} · {metrics.totalPhotos}{" "}
                  {t("ảnh", "photos")}
                </span>
              </div>
              <p className="mt-2 text-[11px] text-stone-500">
                {t(
                  `Quá hạn cọc: ${metrics.overdueDeposits} · Ảnh chờ duyệt: ${metrics.pendingPhotos}`,
                  `Overdue deposits: ${metrics.overdueDeposits} · Pending photos: ${metrics.pendingPhotos}`
                )}
              </p>
            </button>
          </div>

          {/* ANALYTICS BREAKDOWN ROW 1: RSVP + SEATING */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* RSVP & Guest Distribution */}
            <div className="lg:col-span-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                    <HeartHandshake size={17} className="text-indigo-600" />
                    {t("Phân tích Khách mời & RSVP", "RSVP & Guest Breakdown")}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t(
                      "Theo dõi phản hồi tham dự và cơ cấu khách mời hai bên gia đình",
                      "Live attendance confirmations and family-side distribution"
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(ROUTE_PATHS.RSVP_BUILDER, { state: { wedding } })
                  }
                  className="text-xs font-semibold text-[#3B52DE] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {t("Chi tiết", "Details")} <ArrowRight size={12} />
                </button>
              </div>

              {/* Stacked Progress Bar */}
              <div className="space-y-2">
                <div className="h-3.5 w-full rounded-full bg-stone-100 overflow-hidden flex">
                  {metrics.totalGuests > 0 && (
                    <>
                      <div
                        className="bg-emerald-500 h-full transition-all"
                        style={{
                          width: `${(metrics.attendingGuests / metrics.totalGuests) * 100}%`,
                        }}
                      />
                      <div
                        className="bg-amber-400 h-full transition-all"
                        style={{
                          width: `${(metrics.pendingGuests / metrics.totalGuests) * 100}%`,
                        }}
                      />
                      <div
                        className="bg-rose-400 h-full transition-all"
                        style={{
                          width: `${(metrics.declinedGuests / metrics.totalGuests) * 100}%`,
                        }}
                      />
                    </>
                  )}
                </div>

                <div className="grid grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-2xl bg-emerald-50/70 border border-emerald-100 p-3">
                    <span className="text-[10px] font-bold text-emerald-700 uppercase block">
                      {t("Tham dự", "Attending")}
                    </span>
                    <span className="text-lg font-bold text-[#1F1A17] tabular-nums">
                      {metrics.attendingGuests}
                    </span>
                    <span className="text-[10px] text-emerald-700 block">
                      {metrics.totalAttendeesCount} {t("suất ăn", "seats")}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-amber-50/70 border border-amber-100 p-3">
                    <span className="text-[10px] font-bold text-amber-700 uppercase block">
                      {t("Chờ phản hồi", "Pending")}
                    </span>
                    <span className="text-lg font-bold text-[#1F1A17] tabular-nums">
                      {metrics.pendingGuests}
                    </span>
                    <span className="text-[10px] text-amber-700 block">
                      {t("cần nhắc RSVP", "follow-up")}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-rose-50/70 border border-rose-100 p-3">
                    <span className="text-[10px] font-bold text-rose-700 uppercase block">
                      {t("Từ chối", "Declined")}
                    </span>
                    <span className="text-lg font-bold text-[#1F1A17] tabular-nums">
                      {metrics.declinedGuests}
                    </span>
                    <span className="text-[10px] text-rose-700 block">
                      {t("không tham dự", "regrets")}
                    </span>
                  </div>
                </div>
              </div>

              {/* Family sides */}
              <div className="border-t border-stone-100 pt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-stone-600">
                <span>
                  {t("Nhà trai:", "Groom's side:")}{" "}
                  <strong className="text-[#1F1A17]">
                    {metrics.groomSideCount}
                  </strong>
                </span>
                <span>
                  {t("Nhà gái:", "Bride's side:")}{" "}
                  <strong className="text-[#1F1A17]">
                    {metrics.brideSideCount}
                  </strong>
                </span>
                <span>
                  {t("Chung / Bạn bè:", "Friends / Both:")}{" "}
                  <strong className="text-[#1F1A17]">
                    {metrics.bothSideCount}
                  </strong>
                </span>
              </div>
            </div>

            {/* Seating Chart Utilization */}
            <div className="lg:col-span-6 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                    <UtensilsCrossed size={17} className="text-sky-600" />
                    {t("Tình trạng Sơ đồ bàn tiệc", "Seating Utilization")}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t(
                      `${metrics.fullTables}/${metrics.totalTables} bàn đã kín · Còn ${metrics.availableSeats} ghế trống`,
                      `${metrics.fullTables}/${metrics.totalTables} full tables · ${metrics.availableSeats} seats available`
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(ROUTE_PATHS.SEATING_CHART, { state: { wedding } })
                  }
                  className="text-xs font-semibold text-[#3B52DE] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {t("Sắp xếp bàn", "Manage Tables")} <ArrowRight size={12} />
                </button>
              </div>

              {metrics.tables.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50 p-6 text-center text-xs text-stone-500">
                  {t(
                    "Chưa tạo bàn tiệc nào. Mở trang Sơ đồ bàn tiệc để thêm bàn và xếp chỗ ngồi.",
                    "No banquet tables created yet. Open Seating Chart to create tables."
                  )}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                  {metrics.tables.slice(0, 8).map((tb) => {
                    const cap = Number(tb.capacity) || 1;
                    const used = Number(tb.occupiedSeats) || 0;
                    const pct = clampPercent((used / cap) * 100);
                    const isFull = used >= cap;
                    return (
                      <div
                        key={tb.id}
                        className="rounded-xl border border-stone-100 bg-stone-50/70 px-3.5 py-2.5"
                      >
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-semibold text-[#1F1A17] truncate">
                            {tb.name}
                            {tb.menu ? (
                              <span className="ml-1.5 text-[10px] font-normal text-stone-400">
                                ({tb.menu})
                              </span>
                            ) : null}
                          </span>
                          <span
                            className={`text-[11px] font-bold tabular-nums ${
                              isFull ? "text-emerald-700" : "text-sky-700"
                            }`}
                          >
                            {used}/{cap} {t("ghế", "seats")}
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-stone-200 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              isFull ? "bg-emerald-500" : "bg-sky-500"
                            }`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* ANALYTICS BREAKDOWN ROW 2: BUDGET & CASHFLOW + ACTION CENTER */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Budget & Thu-Chi vs Tien Mung */}
            <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-5">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                    <TrendingUp size={17} className="text-emerald-600" />
                    {t(
                      "Cân đối Thu - Chi & Hạng mục Ngân sách",
                      "Cashflow Balance & Budget Categories"
                    )}
                  </h3>
                  <p className="text-xs text-stone-500 mt-0.5">
                    {t(
                      "So sánh tổng chi tiêu với hạn mức ngân sách và tổng tiền mừng cưới thực nhận",
                      "Compare actual spending against budget limits and wedding gift receipts"
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigate(ROUTE_PATHS.BUDGET, { state: { wedding } })
                  }
                  className="text-xs font-semibold text-[#3B52DE] hover:underline inline-flex items-center gap-1 cursor-pointer"
                >
                  {t("Quản lý ngân sách", "Budget")} <ArrowRight size={12} />
                </button>
              </div>

              {/* Overall Budget bar */}
              <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[#1F1A17]">
                    {t("Tổng sử dụng ngân sách", "Overall Budget Usage")}
                  </span>
                  <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${budgetBadgeClass}`}>
                    {metrics.usagePercent}% · {formatVnd(metrics.totalSpent)} /{" "}
                    {formatVnd(metrics.totalBudget)}
                  </span>
                </div>
                <div className="h-2.5 w-full rounded-full bg-stone-200 overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all ${budgetBarColor}`}
                    style={{ width: `${clampPercent(metrics.usagePercent)}%` }}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-xs">
                  <div className="rounded-xl bg-white border border-stone-200 p-2.5">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t("Đã thanh toán", "Total Paid")}
                    </span>
                    <span className="font-bold text-emerald-700 tabular-nums">
                      {formatVnd(metrics.totalPaid)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white border border-stone-200 p-2.5">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t("Tổng tiền mừng", "Wedding Gifts")}
                    </span>
                    <span className="font-bold text-rose-600 tabular-nums">
                      {formatVnd(metrics.totalGiftAmount)}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white border border-stone-200 p-2.5">
                    <span className="text-[10px] uppercase font-bold text-stone-400 block">
                      {t("Thu - Chi ròng", "Net Balance")}
                    </span>
                    <span
                      className={`font-bold tabular-nums ${
                        metrics.netBalance >= 0
                          ? "text-emerald-700"
                          : "text-amber-700"
                      }`}
                    >
                      {metrics.netBalance >= 0 ? "+" : "-"}
                      {formatVnd(Math.abs(metrics.netBalance))}
                    </span>
                  </div>
                </div>
              </div>

              {/* Top Budget Categories */}
              {metrics.budgetCategories.length === 0 ? (
                <p className="text-xs text-stone-500 text-center py-3">
                  {t(
                    "Chưa có danh mục ngân sách. Mở trang Ngân sách để khởi tạo bộ danh mục chuẩn.",
                    "No budget categories yet. Open Budget page to initialize standard categories."
                  )}
                </p>
              ) : (
                <div className="space-y-2.5">
                  {metrics.budgetCategories.slice(0, 6).map((cat) => {
                    const barCls =
                      cat.alertLevel === "exceeded"
                        ? "bg-rose-500"
                        : cat.alertLevel === "warning"
                        ? "bg-amber-500"
                        : "bg-emerald-500";
                    return (
                      <div key={cat.id} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[#1F1A17] truncate">
                            {cat.name}
                          </span>
                          <span className="text-[11px] text-stone-600 tabular-nums">
                            {formatShortVnd(cat.spentAmount, isEnglish)} /{" "}
                            {formatShortVnd(cat.planned_amount, isEnglish)} (
                            {cat.usagePercent}%)
                          </span>
                        </div>
                        <div className="h-1.5 w-full rounded-full bg-stone-100 overflow-hidden">
                          <div
                            className={`h-full rounded-full ${barCls}`}
                            style={{ width: `${clampPercent(cat.usagePercent)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Unified Action Center & Alerts */}
            <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                      <BellRing size={17} className="text-amber-600" />
                      {t("Trung tâm cảnh báo & Việc cần làm", "Live Action Center")}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {t(
                        "Tự động tổng hợp cảnh báo vượt ngân sách, hạn cọc NCC, Checklist & Album",
                        "Aggregated alerts for budget, vendor deposits, checklist, and photos"
                      )}
                    </p>
                  </div>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                      actionItems.length > 0
                        ? "bg-amber-100 text-amber-800"
                        : "bg-emerald-100 text-emerald-700"
                    }`}
                  >
                    {actionItems.length}
                  </span>
                </div>

                {actionItems.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-emerald-200 bg-emerald-50/50 p-6 text-center space-y-2">
                    <CheckCircle2
                      size={26}
                      className="mx-auto text-emerald-600"
                    />
                    <p className="text-xs font-semibold text-emerald-800">
                      {t(
                        "Mọi hạng mục đang trong trạng thái an toàn!",
                        "Everything is on track with zero urgent alerts!"
                      )}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
                    {actionItems.map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          navigate(item.route, { state: { wedding } })
                        }
                        className={`w-full rounded-2xl border p-3.5 text-left transition hover:shadow-xs cursor-pointer ${
                          item.severity === "high"
                            ? "border-rose-200 bg-rose-50/60 hover:bg-rose-50"
                            : item.severity === "medium"
                            ? "border-amber-200 bg-amber-50/60 hover:bg-amber-50"
                            : "border-stone-200 bg-stone-50/60 hover:bg-stone-100/70"
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 mb-1">
                          <span
                            className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              item.severity === "high"
                                ? "bg-rose-600 text-white"
                                : item.severity === "medium"
                                ? "bg-amber-500 text-white"
                                : "bg-stone-700 text-white"
                            }`}
                          >
                            <ShieldAlert size={10} />
                            {item.tag}
                          </span>
                          <ArrowRight size={13} className="text-stone-400" />
                        </div>
                        <p className="text-xs font-medium text-[#1F1A17] leading-relaxed">
                          {item.title}
                        </p>
                      </button>
                    ))}
                  </div>
                )}
              </div>

              {/* Quick Feedback & Album Shortcuts */}
              <div className="border-t border-stone-100 pt-4 flex flex-wrap items-center justify-between gap-2 text-xs">
                <button
                  type="button"
                  onClick={() =>
                    navigate(ROUTE_PATHS.PHOTO_MOMENTS, { state: { wedding } })
                  }
                  className="inline-flex items-center gap-1.5 font-semibold text-stone-700 hover:text-[#3B52DE] cursor-pointer"
                >
                  <Camera size={14} />
                  {t(
                    `Album (${metrics.approvedPhotos}/${metrics.totalPhotos} ảnh duyệt)`,
                    `Albums (${metrics.approvedPhotos}/${metrics.totalPhotos} approved)`
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => setIsFeedbackOpen(true)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  <Lightbulb size={14} />
                  {t("Góp ý cải thiện Dashboard", "Send Dashboard Feedback")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL: CUSTOMIZE MASTER EXCEL EXPORT */}
      <Modal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        title={t(
          "Xuất báo cáo Excel tổng hợp (≤ 5 phút)",
          "Export Master Wedding Excel Workbook"
        )}
        size="md"
      >
        <div className="space-y-4 text-xs">
          <p className="text-stone-600 leading-relaxed">
            {t(
              "Chọn các trang tính bạn muốn gộp vào tệp Excel (.xlsx). Hệ thống sẽ tự động lấy dữ liệu thời gian thực mới nhất từ cơ sở dữ liệu trước khi xuất tệp.",
              "Select the worksheets to include in your master .xlsx file. Realtime data is synced automatically right before export."
            )}
          </p>

          <div className="space-y-2">
            {MASTER_EXCEL_SHEET_OPTIONS.map((opt) => {
              const checked = selectedSheets.includes(opt.key);
              const countHint =
                opt.key === "rsvp"
                  ? `${metrics.totalGuests} ${t("khách", "guests")}`
                  : opt.key === "seating"
                  ? `${metrics.totalTables} ${t("bàn", "tables")}`
                  : opt.key === "budget"
                  ? `${metrics.expenses.length} ${t("khoản chi", "expenses")}`
                  : opt.key === "gifts"
                  ? `${metrics.totalGifts} ${t("lượt mừng", "gifts")}`
                  : opt.key === "operations"
                  ? `${metrics.totalTasks} tasks · ${metrics.totalVendors} NCC`
                  : t("Bắt buộc", "Required");

              return (
                <label
                  key={opt.key}
                  className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 transition ${
                    checked
                      ? "border-[#3B52DE] bg-[#EEF2FF]/50"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  } ${opt.required ? "opacity-90" : "cursor-pointer"}`}
                >
                  <div className="flex items-center gap-2.5">
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={opt.required}
                      onChange={() => toggleSheetSelection(opt.key)}
                      className="h-4 w-4 accent-[#3B52DE]"
                    />
                    <span className="font-semibold text-[#1F1A17]">
                      {isEnglish ? opt.labelEn : opt.labelVi}
                    </span>
                  </div>
                  <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5 text-[11px] font-medium text-stone-600">
                    {countHint}
                  </span>
                </label>
              );
            })}
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsExportModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="button"
              disabled={exporting || selectedSheets.length === 0}
              onClick={() => handleRunMasterExport(selectedSheets)}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
            >
              {exporting ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Download size={13} />
              )}
              {exporting
                ? t("Đang xuất Excel...", "Exporting...")
                : t(
                    `Xuất file .xlsx (${selectedSheets.length} sheet)`,
                    `Download .xlsx (${selectedSheets.length} sheets)`
                  )}
            </button>
          </div>
        </div>
      </Modal>

      {/* FEEDBACK MODAL */}
      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        wedding={wedding}
      />
    </FeatureShell>
  );
}
