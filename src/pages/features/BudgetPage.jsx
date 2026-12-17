import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Download,
  FolderPlus,
  Layers,
  Loader2,
  Pencil,
  PieChart,
  Plus,
  Search,
  Sparkles,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Modal, useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import budgetApi from "../../services/budgetApi";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";

const ALLOCATION_PALETTE = [
  "#3B52DE",
  "#0EA5E9",
  "#10B981",
  "#F59E0B",
  "#EC4899",
  "#8B5CF6",
  "#14B8A6",
  "#F97316",
  "#6366F1",
  "#84CC16",
];

const QUICK_TOTAL_PRESETS = [
  150_000_000,
  250_000_000,
  350_000_000,
  500_000_000,
  800_000_000,
];

const DEFAULT_TIER_FALLBACK = [
  {
    id: "economy",
    label: "Gói Tiết Kiệm & Ấm Cúng",
    labelEn: "Intimate & Budget-Smart",
    defaultBudgetVnd: 150_000_000,
    description: "Tối ưu cho tiệc 150–250 khách, tập trung vào sảnh tiệc & thực đơn.",
    descriptionEn: "Optimized for 150–250 guests, focused on venue & catering.",
  },
  {
    id: "standard",
    label: "Gói Tiêu Chuẩn Việt Nam",
    labelEn: "Standard Vietnamese Wedding",
    defaultBudgetVnd: 300_000_000,
    description: "Cân bằng toàn diện 8 hạng mục cưới phổ biến kèm 12% dự phòng.",
    descriptionEn: "Balanced 8-category breakdown with 12% contingency reserve.",
  },
  {
    id: "luxury",
    label: "Gói Cao Cấp & Sang Trọng",
    labelEn: "Luxury & Premium",
    defaultBudgetVnd: 600_000_000,
    description: "Tăng tỷ trọng trang trí hoa tươi, phóng sự cưới và trải nghiệm khách mời.",
    descriptionEn: "Higher allocation for floral decor, film coverage, and guest experience.",
  },
];

function parseMoneyInput(value) {
  if (typeof value === "number") return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  const cleaned = String(value || "").replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : 0;
}

function formatMoneyInput(value) {
  const num = parseMoneyInput(value);
  return num > 0 ? num.toLocaleString("vi-VN") : "";
}

function formatVnd(amount, isEnglish = false) {
  const num = Math.round(Number(amount) || 0);
  return isEnglish
    ? `${num.toLocaleString("en-US")} VND`
    : `${num.toLocaleString("vi-VN")} đ`;
}

function formatDateDisplay(value, isEnglish = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function toDateInputValue(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toISOString().slice(0, 10);
}

function isExpenseOverdue(expense) {
  if (!expense?.due_date || expense.payment_status === "paid") return false;
  const due = new Date(expense.due_date);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

function getStatusMeta(status, isEnglish = false) {
  const normalized = status === "partial" ? "deposit" : status || "unpaid";
  if (normalized === "paid") {
    return {
      key: "paid",
      label: isEnglish ? "Paid" : "Đã tất toán",
      badge: "bg-emerald-50 text-emerald-800 border-emerald-200",
    };
  }
  if (normalized === "deposit") {
    return {
      key: "deposit",
      label: isEnglish ? "Deposited" : "Đã cọc",
      badge: "bg-amber-50 text-amber-800 border-amber-200",
    };
  }
  return {
    key: "unpaid",
    label: isEnglish ? "Unpaid" : "Chưa trả",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
  };
}

function getAlertVisuals(alertLevel) {
  if (alertLevel === "exceeded") {
    return {
      bar: "bg-rose-500",
      text: "text-rose-600",
      border: "border-rose-300",
      softBg: "bg-rose-50",
      badge: "bg-rose-100 text-rose-700 border-rose-200",
    };
  }
  if (alertLevel === "warning") {
    return {
      bar: "bg-amber-400",
      text: "text-amber-600",
      border: "border-amber-300",
      softBg: "bg-amber-50",
      badge: "bg-amber-100 text-amber-800 border-amber-200",
    };
  }
  return {
    bar: "bg-emerald-500",
    text: "text-emerald-700",
    border: "border-stone-200",
    softBg: "bg-emerald-50/70",
    badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
  };
}

/**
 * Thanh tiến độ chi tiêu có vạch mốc cảnh báo 85% (vàng) và vượt trần 100% (đỏ)
 */
function BudgetThresholdBar({
  usagePercent = 0,
  alertLevel = "safe",
  warningThreshold = 85,
  heightClass = "h-2.5",
}) {
  const clampedWidth = Math.min(100, Math.max(0, Number(usagePercent) || 0));
  const visuals = getAlertVisuals(alertLevel);
  const markerPos = Math.min(98, Math.max(5, Number(warningThreshold) || 85));

  return (
    <div
      className={`relative w-full overflow-hidden rounded-full bg-stone-100 ${heightClass}`}
      role="progressbar"
      aria-valuenow={Math.round(Number(usagePercent) || 0)}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <div
        className={`h-full rounded-full transition-all duration-300 ${visuals.bar}`}
        style={{ width: `${clampedWidth}%` }}
      />
      <div
        className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-amber-600/70"
        style={{ left: `${markerPos}%` }}
        title={`${markerPos}%`}
      />
    </div>
  );
}

export default function BudgetPage() {
  const toast = useToast();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();
  const weddingId = wedding?.id;

  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [templateMeta, setTemplateMeta] = useState({
    thresholds: { warningPercent: 85, exceededPercent: 100 },
    tiers: DEFAULT_TIER_FALLBACK,
    templates: [],
  });
  const [loadedWeddingId, setLoadedWeddingId] = useState("");
  const [loadError, setLoadError] = useState("");

  // Filters & search
  const [filterMode, setFilterMode] = useState("all"); // all | warning | exceeded | unpaid | deposit | paid
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Total budget modal
  const [isTotalModalOpen, setIsTotalModalOpen] = useState(false);
  const [totalDraft, setTotalDraft] = useState("");
  const [savingTotal, setSavingTotal] = useState(false);

  // Init templates modal
  const [isInitModalOpen, setIsInitModalOpen] = useState(false);
  const [selectedTier, setSelectedTier] = useState("standard");
  const [initBudgetDraft, setInitBudgetDraft] = useState("");
  const [initializing, setInitializing] = useState(false);

  // Category modal
  const [isCatModalOpen, setIsCatModalOpen] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState("");
  const [catPlanned, setCatPlanned] = useState("");
  const [savingCat, setSavingCat] = useState(false);

  // Expense modal
  const [isExpModalOpen, setIsExpModalOpen] = useState(false);
  const [editingExp, setEditingExp] = useState(null);
  const [expForm, setExpForm] = useState({
    category_id: "",
    title: "",
    estimated_amount: "",
    actual_amount: "",
    paid_amount: "",
    due_date: "",
    payment_status: "unpaid",
  });
  const [savingExp, setSavingExp] = useState(false);

  // Delete confirmation modal
  const [deleteTarget, setDeleteTarget] = useState(null); // { type: 'category' | 'expense', item }
  const [deleting, setDeleting] = useState(false);

  const canFetch = Boolean(weddingId && !String(weddingId).startsWith("local-"));
  const loading = canFetch && loadedWeddingId !== String(weddingId);

  const refreshBudgetData = useCallback(async () => {
    if (!canFetch) return null;
    const overview = await budgetApi.getBudgetOverview(weddingId);
    setSummary(overview.summary);
    setExpenses(overview.expenses);
    return overview;
  }, [canFetch, weddingId]);

  useEffect(() => {
    let cancelled = false;
    budgetApi
      .getTemplates()
      .then((data) => {
        if (!cancelled && data) {
          setTemplateMeta({
            thresholds: data.thresholds || { warningPercent: 85, exceededPercent: 100 },
            tiers: Array.isArray(data.tiers) && data.tiers.length > 0 ? data.tiers : DEFAULT_TIER_FALLBACK,
            templates: Array.isArray(data.templates) ? data.templates : [],
          });
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!canFetch) return undefined;
    let cancelled = false;

    budgetApi
      .getBudgetOverview(weddingId)
      .then((data) => {
        if (cancelled) return;
        setSummary(data.summary);
        setExpenses(data.expenses);
        setLoadError("");
      })
      .catch((err) => {
        if (cancelled) return;
        setLoadError(
          extractApiError(
            err,
            t("Không thể tải dữ liệu ngân sách đám cưới.", "Failed to load wedding budget data.")
          ).message
        );
      })
      .finally(() => {
        if (!cancelled) setLoadedWeddingId(String(weddingId));
      });

    return () => {
      cancelled = true;
    };
  }, [canFetch, weddingId, t]);

  const warningThreshold = summary?.thresholds?.warningPercent ?? templateMeta.thresholds.warningPercent ?? 85;
  const exceededThreshold = summary?.thresholds?.exceededPercent ?? templateMeta.thresholds.exceededPercent ?? 100;

  const stats = useMemo(() => {
    return (
      summary || {
        totalBudget: 0,
        effectiveTotalBudget: 0,
        totalPlanned: 0,
        unallocatedBudget: 0,
        totalEstimated: 0,
        totalActual: 0,
        totalPaid: 0,
        totalUnpaid: 0,
        totalSpent: 0,
        remainingBudget: 0,
        overBudgetAmount: 0,
        usagePercent: 0,
        alertLevel: "safe",
        categoryCount: 0,
        expenseCount: 0,
        warningCategoryCount: 0,
        exceededCategoryCount: 0,
        alerts: [],
        categories: [],
      }
    );
  }, [summary]);

  // Group expenses by category_id
  const categoriesWithExpenses = useMemo(() => {
    const expMap = new Map();
    expenses.forEach((exp) => {
      const list = expMap.get(exp.category_id) || [];
      list.push(exp);
      expMap.set(exp.category_id, list);
    });

    const denominator =
      stats.effectiveTotalBudget > 0
        ? stats.effectiveTotalBudget
        : stats.totalPlanned > 0
          ? stats.totalPlanned
          : 0;

    return (stats.categories || []).map((cat, idx) => {
      const sharePercent =
        denominator > 0
          ? Math.round((Number(cat.planned_amount || 0) / denominator) * 1000) / 10
          : 0;
      return {
        ...cat,
        color: ALLOCATION_PALETTE[idx % ALLOCATION_PALETTE.length],
        sharePercent,
        expenses: expMap.get(cat.id) || [],
      };
    });
  }, [stats.categories, stats.effectiveTotalBudget, stats.totalPlanned, expenses]);

  const filteredCategories = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return categoriesWithExpenses
      .filter((cat) => {
        if (selectedCategoryId !== "all" && cat.id !== selectedCategoryId) {
          return false;
        }
        if (filterMode === "warning") {
          return cat.alertLevel === "warning" || cat.alertLevel === "exceeded";
        }
        if (filterMode === "exceeded") {
          return cat.alertLevel === "exceeded";
        }
        return true;
      })
      .map((cat) => {
        const catNameMatched = !q || cat.name.toLowerCase().includes(q);
        const filteredExps = cat.expenses.filter((exp) => {
          const statusMatch =
            filterMode === "all" ||
            filterMode === "warning" ||
            filterMode === "exceeded" ||
            exp.payment_status === filterMode;
          const queryMatch =
            !q || catNameMatched || (exp.title || "").toLowerCase().includes(q);
          return statusMatch && queryMatch;
        });
        return {
          ...cat,
          expenses: filteredExps,
          _catMatched: catNameMatched,
        };
      })
      .filter((cat) => {
        if (
          filterMode === "unpaid" ||
          filterMode === "deposit" ||
          filterMode === "paid"
        ) {
          return cat.expenses.length > 0;
        }
        if (q) {
          return cat._catMatched || cat.expenses.length > 0;
        }
        return true;
      });
  }, [categoriesWithExpenses, filterMode, selectedCategoryId, searchQuery]);

  // Helper to show immediate toast feedback from BE alerts
  const notifyBudgetAlerts = useCallback(
    (alertResult, defaultSuccessMsg) => {
      const level = alertResult?.overallAlertLevel || alertResult?.alertLevel;
      const pct = alertResult?.overallUsagePercent ?? alertResult?.usagePercent;
      const alerts = alertResult?.budgetAlerts || alertResult?.alerts || [];
      const exceededCat = alerts.find(
        (a) => a.scope === "category" && a.level === "exceeded"
      );
      const warningCat = alerts.find(
        (a) => a.scope === "category" && a.level === "warning"
      );

      if (level === "exceeded") {
        toast.error(
          t(
            `Cảnh báo đỏ: Tổng chi tiêu đã vượt trần ngân sách (${pct}%)!`,
            `Red Alert: Total spending exceeded budget (${pct}%)!`
          )
        );
      } else if (exceededCat) {
        toast.error(
          t(
            `Cảnh báo đỏ: Danh mục "${exceededCat.targetName}" đã vượt trần (${exceededCat.usagePercent}%)!`,
            `Red Alert: Category "${exceededCat.targetName}" exceeded limit (${exceededCat.usagePercent}%)!`
          )
        );
      } else if (level === "warning") {
        toast.warning(
          t(
            `Cảnh báo vàng: Tổng chi tiêu đã đạt ${pct}% ngân sách (≥ ${warningThreshold}%).`,
            `Yellow Warning: Total spending reached ${pct}% of budget (≥ ${warningThreshold}%).`
          )
        );
      } else if (warningCat) {
        toast.warning(
          t(
            `Cảnh báo vàng: Danh mục "${warningCat.targetName}" đã đạt ${warningCat.usagePercent}% hạn mức.`,
            `Yellow Warning: Category "${warningCat.targetName}" reached ${warningCat.usagePercent}% of its limit.`
          )
        );
      } else {
        toast.success(defaultSuccessMsg);
      }
    },
    [toast, t, warningThreshold]
  );

  // --- Handlers ---
  const openEditTotalModal = () => {
    setTotalDraft(formatMoneyInput(stats.totalBudget));
    setIsTotalModalOpen(true);
  };

  const handleSaveTotal = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    const nextBudget = parseMoneyInput(totalDraft);
    setSavingTotal(true);
    try {
      const updatedSummary = await budgetApi.updateTotalBudget(
        weddingId,
        nextBudget
      );
      setSummary(updatedSummary);
      setIsTotalModalOpen(false);
      notifyBudgetAlerts(
        updatedSummary,
        t("Đã cập nhật tổng ngân sách cưới!", "Updated total wedding budget!")
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể cập nhật tổng ngân sách.", "Failed to update total budget.")
        ).message
      );
    } finally {
      setSavingTotal(false);
    }
  };

  const openInitTemplatesModal = () => {
    const defaultTierObj =
      templateMeta.tiers.find((tier) => tier.id === selectedTier) ||
      templateMeta.tiers[1] ||
      DEFAULT_TIER_FALLBACK[1];
    const initialVal =
      stats.totalBudget > 0
        ? stats.totalBudget
        : defaultTierObj?.defaultBudgetVnd || 300_000_000;
    setInitBudgetDraft(formatMoneyInput(initialVal));
    setIsInitModalOpen(true);
  };

  const handleSelectTier = (tierId) => {
    setSelectedTier(tierId);
    if (stats.totalBudget === 0) {
      const tierObj = templateMeta.tiers.find((item) => item.id === tierId);
      if (tierObj?.defaultBudgetVnd) {
        setInitBudgetDraft(formatMoneyInput(tierObj.defaultBudgetVnd));
      }
    }
  };

  const handleInitCategories = async (e) => {
    e.preventDefault();
    if (!canFetch) {
      toast.error(
        t(
          "Vui lòng tạo hồ sơ đám cưới trước khi khởi tạo ngân sách.",
          "Please create a wedding profile first."
        )
      );
      return;
    }
    setInitializing(true);
    try {
      const parsedBudget = parseMoneyInput(initBudgetDraft);
      const res = await budgetApi.initCategories(weddingId, {
        tier: selectedTier,
        ...(parsedBudget > 0 ? { total_budget: parsedBudget } : {}),
      });
      if (res?.summary) {
        setSummary(res.summary);
      } else {
        await refreshBudgetData();
      }
      setIsInitModalOpen(false);
      toast.success(
        res?.createdCount > 0
          ? t(
              `Đã khởi tạo ${res.createdCount} danh mục theo tỷ trọng chuẩn!`,
              `Initialized ${res.createdCount} budget categories from template!`
            )
          : t(
              "Tất cả danh mục mẫu đã tồn tại trong sự kiện của bạn.",
              "All template categories already exist in your event."
            )
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể khởi tạo danh mục mẫu.", "Failed to initialize template categories.")
        ).message
      );
    } finally {
      setInitializing(false);
    }
  };

  const openAddCategory = () => {
    setEditingCat(null);
    setCatName("");
    setCatPlanned("");
    setIsCatModalOpen(true);
  };

  const openEditCategory = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name || "");
    setCatPlanned(formatMoneyInput(cat.planned_amount));
    setIsCatModalOpen(true);
  };

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (!catName.trim()) {
      toast.error(t("Vui lòng nhập tên danh mục.", "Please enter category name."));
      return;
    }
    setSavingCat(true);
    try {
      const payload = {
        name: catName.trim(),
        planned_amount: parseMoneyInput(catPlanned),
      };
      if (editingCat) {
        const res = await budgetApi.updateCategory(editingCat.id, payload);
        const overview = await refreshBudgetData();
        setIsCatModalOpen(false);
        notifyBudgetAlerts(
          { budgetAlerts: res?.budgetAlerts, ...overview?.summary },
          t("Đã cập nhật danh mục ngân sách!", "Budget category updated!")
        );
      } else {
        await budgetApi.createCategory(weddingId, payload);
        await refreshBudgetData();
        setIsCatModalOpen(false);
        toast.success(t("Đã thêm danh mục ngân sách mới!", "New budget category added!"));
      }
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể lưu danh mục ngân sách.", "Failed to save budget category.")
        ).message
      );
    } finally {
      setSavingCat(false);
    }
  };

  const openAddExpense = (defaultCategoryId = "") => {
    const fallbackCatId = defaultCategoryId || categoriesWithExpenses[0]?.id || "";
    if (!fallbackCatId) {
      toast.info(
        t(
          "Hãy tạo ít nhất 1 danh mục ngân sách trước khi thêm khoản chi.",
          "Please create at least one budget category first."
        )
      );
      openAddCategory();
      return;
    }
    setEditingExp(null);
    setExpForm({
      category_id: fallbackCatId,
      title: "",
      estimated_amount: "",
      actual_amount: "",
      paid_amount: "",
      due_date: "",
      payment_status: "unpaid",
    });
    setIsExpModalOpen(true);
  };

  const openEditExpense = (exp) => {
    setEditingExp(exp);
    setExpForm({
      category_id: exp.category_id || "",
      title: exp.title || "",
      estimated_amount: formatMoneyInput(exp.estimated_amount),
      actual_amount: formatMoneyInput(exp.actual_amount),
      paid_amount: formatMoneyInput(exp.paid_amount),
      due_date: toDateInputValue(exp.due_date),
      payment_status: exp.payment_status === "partial" ? "deposit" : exp.payment_status || "unpaid",
    });
    setIsExpModalOpen(true);
  };

  const handleSaveExpense = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (!expForm.title.trim()) {
      toast.error(t("Vui lòng nhập tên khoản chi.", "Please enter expense title."));
      return;
    }
    if (!expForm.category_id) {
      toast.error(t("Vui lòng chọn danh mục.", "Please select a category."));
      return;
    }

    setSavingExp(true);
    try {
      const estimatedNum = parseMoneyInput(expForm.estimated_amount);
      const actualNum = parseMoneyInput(expForm.actual_amount);
      const effectiveTarget = actualNum > 0 ? actualNum : estimatedNum;
      let paidNum = parseMoneyInput(expForm.paid_amount);
      if (expForm.payment_status === "paid" && paidNum === 0 && effectiveTarget > 0) {
        paidNum = effectiveTarget;
      }

      const payload = {
        category_id: expForm.category_id,
        title: expForm.title.trim(),
        estimated_amount: estimatedNum,
        actual_amount: actualNum,
        paid_amount: paidNum,
        due_date: expForm.due_date || null,
        payment_status: expForm.payment_status,
      };

      const res = editingExp
        ? await budgetApi.updateExpense(editingExp.id, payload)
        : await budgetApi.createExpense(weddingId, payload);

      await refreshBudgetData();
      setIsExpModalOpen(false);
      notifyBudgetAlerts(
        res,
        editingExp
          ? t("Đã cập nhật khoản chi!", "Expense updated!")
          : t("Đã thêm khoản chi mới!", "Expense added!")
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể lưu khoản chi.", "Failed to save expense.")
        ).message
      );
    } finally {
      setSavingExp(false);
    }
  };

  const handleQuickMarkPaid = async (exp) => {
    if (!canFetch) return;
    const targetAmount = exp.actual_amount > 0 ? exp.actual_amount : exp.estimated_amount;
    try {
      const res = await budgetApi.updateExpense(exp.id, {
        paid_amount: targetAmount,
        payment_status: "paid",
      });
      await refreshBudgetData();
      notifyBudgetAlerts(
        res,
        t(`Đã đánh dấu tất toán "${exp.title}"`, `Marked "${exp.title}" as paid`)
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể cập nhật trạng thái thanh toán.", "Failed to update payment status.")
        ).message
      );
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canFetch) return;
    setDeleting(true);
    try {
      if (deleteTarget.type === "category") {
        await budgetApi.deleteCategory(deleteTarget.item.id);
        toast.info(t("Đã xóa danh mục ngân sách.", "Budget category deleted."));
      } else {
        await budgetApi.deleteExpense(deleteTarget.item.id);
        toast.info(t("Đã xóa khoản chi.", "Expense deleted."));
      }
      setDeleteTarget(null);
      await refreshBudgetData();
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể xóa mục đã chọn.", "Failed to delete selected item.")
        ).message
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = () => {
    const summaryRows = [
      {
        "Chỉ tiêu": "Tổng ngân sách cưới",
        "Giá trị (VNĐ)": stats.totalBudget,
        "Ghi chú": `Đã phân bổ: ${formatVnd(stats.totalPlanned)}`,
      },
      {
        "Chỉ tiêu": "Tổng dự toán (Estimated)",
        "Giá trị (VNĐ)": stats.totalEstimated,
        "Ghi chú": `${stats.expenseCount} khoản chi`,
      },
      {
        "Chỉ tiêu": "Tổng thực chi (Actual)",
        "Giá trị (VNĐ)": stats.totalActual,
        "Ghi chú": `Chi tiêu hiệu lực: ${formatVnd(stats.totalSpent)} (${stats.usagePercent}%)`,
      },
      {
        "Chỉ tiêu": "Tổng đã thanh toán",
        "Giá trị (VNĐ)": stats.totalPaid,
        "Ghi chú": `Còn phải thanh toán: ${formatVnd(stats.totalUnpaid)}`,
      },
      {
        "Chỉ tiêu": "Ngân sách còn lại",
        "Giá trị (VNĐ)": stats.remainingBudget,
        "Ghi chú":
          stats.alertLevel === "exceeded"
            ? `Vượt trần ${formatVnd(stats.overBudgetAmount)}`
            : stats.alertLevel === "warning"
              ? `Cảnh báo ≥ ${warningThreshold}%`
              : "Trong ngưỡng an toàn",
      },
    ];

    const detailRows = [];
    categoriesWithExpenses.forEach((cat) => {
      if (cat.expenses.length === 0) {
        detailRows.push({
          "Danh mục": cat.name,
          "Tỷ trọng (%)": `${cat.sharePercent}%`,
          "Hạn mức (VNĐ)": cat.planned_amount,
          "Tên khoản chi": "(Chưa có khoản chi)",
          "Dự toán (VNĐ)": 0,
          "Thực chi (VNĐ)": 0,
          "Đã thanh toán (VNĐ)": 0,
          "Ngày đến hạn": "—",
          "Trạng thái": "—",
          "Cảnh báo danh mục": `${cat.usagePercent}%`,
        });
      } else {
        cat.expenses.forEach((exp) => {
          detailRows.push({
            "Danh mục": cat.name,
            "Tỷ trọng (%)": `${cat.sharePercent}%`,
            "Hạn mức (VNĐ)": cat.planned_amount,
            "Tên khoản chi": exp.title,
            "Dự toán (VNĐ)": exp.estimated_amount,
            "Thực chi (VNĐ)": exp.actual_amount,
            "Đã thanh toán (VNĐ)": exp.paid_amount,
            "Ngày đến hạn": formatDateDisplay(exp.due_date, false),
            "Trạng thái": getStatusMeta(exp.payment_status, false).label,
            "Cảnh báo danh mục":
              cat.alertLevel === "exceeded"
                ? `Vượt trần (${cat.usagePercent}%)`
                : cat.alertLevel === "warning"
                  ? `Cảnh báo ≥85% (${cat.usagePercent}%)`
                  : `An toàn (${cat.usagePercent}%)`,
          });
        });
      }
    });

    const wb = XLSX.utils.book_new();
    const wsSummary = XLSX.utils.json_to_sheet(summaryRows);
    const wsDetail = XLSX.utils.json_to_sheet(detailRows);
    XLSX.utils.book_append_sheet(wb, wsSummary, "TongQuanNganSach");
    XLSX.utils.book_append_sheet(wb, wsDetail, "ChiTietKhoanChi");
    XLSX.writeFile(
      wb,
      `EverWedding_NganSach_${wedding?.slug || "dam-cuoi"}.xlsx`
    );
    toast.success(
      t(
        "Đã xuất bảng ngân sách ra tệp Excel (.xlsx)!",
        "Exported budget workbook to Excel (.xlsx)!"
      )
    );
  };

  // Live impact preview inside Expense Modal
  const expensePreview = useMemo(() => {
    if (!isExpModalOpen || !expForm.category_id) return null;
    const cat = categoriesWithExpenses.find((c) => c.id === expForm.category_id);
    if (!cat) return null;

    const nextEst = parseMoneyInput(expForm.estimated_amount);
    const nextAct = parseMoneyInput(expForm.actual_amount);
    const nextEff = nextAct > 0 ? nextAct : nextEst;
    const prevEff =
      editingExp && editingExp.category_id === cat.id
        ? editingExp.actual_amount > 0
          ? editingExp.actual_amount
          : editingExp.estimated_amount
        : 0;
    const projectedSpent = Math.max(0, cat.spentAmount - prevEff + nextEff);
    const limit = cat.planned_amount || 0;
    const projectedPercent =
      limit > 0
        ? Math.round((projectedSpent / limit) * 1000) / 10
        : projectedSpent > 0
          ? 100
          : 0;
    const level =
      projectedPercent >= exceededThreshold
        ? "exceeded"
        : projectedPercent >= warningThreshold
          ? "warning"
          : "safe";

    return {
      categoryName: cat.name,
      limit,
      projectedSpent,
      projectedPercent,
      level,
    };
  }, [
    isExpModalOpen,
    expForm.category_id,
    expForm.estimated_amount,
    expForm.actual_amount,
    categoriesWithExpenses,
    editingExp,
    warningThreshold,
    exceededThreshold,
  ]);

  const paidPercent =
    stats.totalSpent > 0
      ? Math.min(100, Math.round((stats.totalPaid / stats.totalSpent) * 100))
      : 0;

  const overallVisuals = getAlertVisuals(stats.alertLevel);
  const activeTierObj =
    templateMeta.tiers.find((item) => item.id === selectedTier) ||
    templateMeta.tiers[0];

  const headerActions = (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={handleExportExcel}
        disabled={categoriesWithExpenses.length === 0}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] disabled:opacity-40 transition cursor-pointer"
      >
        <Download size={13} />
        <span className="hidden sm:inline">{t("Xuất Excel", "Export Excel")}</span>
      </button>
      <button
        type="button"
        onClick={openInitTemplatesModal}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE] hover:bg-blue-50/40 transition cursor-pointer"
      >
        <Sparkles size={13} />
        <span>{t("Gói phân bổ mẫu", "Templates")}</span>
      </button>
      <button
        type="button"
        onClick={openAddCategory}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] transition cursor-pointer"
      >
        <FolderPlus size={13} />
        <span>{t("Thêm danh mục", "Add Category")}</span>
      </button>
      <button
        type="button"
        onClick={() => openAddExpense()}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
      >
        <Plus size={14} />
        <span>{t("Thêm khoản chi", "Add Expense")}</span>
      </button>
    </div>
  );

  return (
    <FeatureShell
      title={t("Quản lý ngân sách cưới", "Wedding Budget")}
      subtitle={t(
        "Theo dõi tỷ trọng phân bổ, khoản chi dự toán/thực chi và cảnh báo vượt trần tự động (≥ 85% vàng · ≥ 100% đỏ)",
        "Track allocation ratios, planned vs actual spending, and automatic alerts (≥ 85% yellow · ≥ 100% red)"
      )}
      badgeText={t("NGÂN SÁCH+", "BUDGET+")}
      wedding={wedding}
      actions={headerActions}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-xs text-stone-500 gap-2.5">
          <Loader2 size={22} className="animate-spin text-[#3B52DE]" />
          <span>{t("Đang tải sổ ngân sách đám cưới...", "Loading wedding budget ledger...")}</span>
        </div>
      ) : !canFetch ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50/60 p-10 text-center">
          <Wallet size={30} className="mx-auto text-stone-400" />
          <p className="mt-3 text-sm font-semibold text-[#1F1A17]">
            {t("Chưa tìm thấy sự kiện cưới đang hoạt động", "No active wedding event found")}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {t(
              "Vui lòng tạo hoặc chọn một sự kiện cưới từ Trung tâm sự kiện để bắt đầu lập ngân sách.",
              "Please create or select a wedding event from Event Hub to start planning your budget."
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {loadError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {loadError}
            </div>
          )}

          {/* 1. BANNER CẢNH BÁO CHI TIÊU TỰ ĐỘNG (>= 85% VÀNG / >= 100% ĐỎ) */}
          {stats.alertLevel === "exceeded" || stats.exceededCategoryCount > 0 ? (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-5 py-4 text-rose-950">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="mt-0.5 shrink-0 text-rose-600" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-rose-900">
                      {stats.alertLevel === "exceeded"
                        ? t(
                            `Cảnh báo đỏ: Tổng ngân sách đã vượt trần (${stats.usagePercent}%)!`,
                            `Red Alert: Overall budget exceeded (${stats.usagePercent}%)!`
                          )
                        : t(
                            `Cảnh báo đỏ: Có ${stats.exceededCategoryCount} danh mục vượt trần ngân sách (≥ ${exceededThreshold}%)!`,
                            `Red Alert: ${stats.exceededCategoryCount} category exceeded its limit (≥ ${exceededThreshold}%)!`
                          )}
                    </p>
                    <span className="rounded-full bg-rose-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {stats.alertLevel === "exceeded"
                        ? t(
                            `Vượt ${formatVnd(stats.overBudgetAmount, isEnglish)}`,
                            `Over by ${formatVnd(stats.overBudgetAmount, isEnglish)}`
                          )
                        : `${stats.exceededCategoryCount} ${t("mục vượt trần", "exceeded")}`}
                    </span>
                  </div>
                  <p className="text-xs text-rose-800">
                    {t(
                      `Chi tiêu hiệu lực hiện tại là ${formatVnd(stats.totalSpent)} trên tổng ngân sách ${formatVnd(stats.effectiveTotalBudget)}. Vui lòng rà soát lại các hạng mục dưới đây để điều chỉnh kịp thời.`,
                      `Effective spending is ${formatVnd(stats.totalSpent, true)} out of ${formatVnd(stats.effectiveTotalBudget, true)}. Please review the flagged categories below.`
                    )}
                  </p>
                  {stats.alerts?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {stats.alerts.map((al) => (
                        <button
                          key={`${al.scope}-${al.targetId}`}
                          type="button"
                          onClick={() => {
                            if (al.scope === "category") {
                              setSelectedCategoryId(al.targetId);
                              setFilterMode("all");
                            }
                          }}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                            al.level === "exceeded"
                              ? "border-rose-300 bg-white text-rose-700 hover:bg-rose-100"
                              : "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              al.level === "exceeded" ? "bg-rose-600" : "bg-amber-500"
                            }`}
                          />
                          {al.scope === "overall"
                            ? t("Tổng sự kiện", "Overall")
                            : al.targetName}
                          : {al.usagePercent}%
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : stats.alertLevel === "warning" || stats.warningCategoryCount > 0 ? (
            <div className="rounded-2xl border border-amber-300 bg-amber-50 px-5 py-4 text-amber-950">
              <div className="flex items-start gap-3">
                <AlertTriangle size={20} className="mt-0.5 shrink-0 text-amber-600" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm font-bold text-amber-950">
                      {t(
                        `Cảnh báo vàng: Chi tiêu đang chạm ngưỡng ≥ ${warningThreshold}% (${stats.usagePercent}% tổng ngân sách)`,
                        `Yellow Warning: Spending reached ≥ ${warningThreshold}% (${stats.usagePercent}% overall)`
                      )}
                    </p>
                    <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                      {t("Cận trần ≥ 85%", "Near Limit ≥ 85%")}
                    </span>
                  </div>
                  <p className="text-xs text-amber-900">
                    {t(
                      `Hiện có ${stats.warningCategoryCount} danh mục đạt ngưỡng cảnh báo vàng. Nên giữ lại quỹ dự phòng cho các phát sinh sát ngày cưới.`,
                      `${stats.warningCategoryCount} category reached the yellow warning threshold. Keep contingency funds for last-minute costs.`
                    )}
                  </p>
                  {stats.alerts?.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-0.5">
                      {stats.alerts.map((al) => (
                        <button
                          key={`${al.scope}-${al.targetId}`}
                          type="button"
                          onClick={() => {
                            if (al.scope === "category") {
                              setSelectedCategoryId(al.targetId);
                              setFilterMode("all");
                            }
                          }}
                          className="inline-flex items-center gap-1 rounded-full border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-amber-900 hover:bg-amber-100 transition cursor-pointer"
                        >
                          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
                          {al.scope === "overall"
                            ? t("Tổng sự kiện", "Overall")
                            : al.targetName}
                          : {al.usagePercent}%
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50/70 px-5 py-3.5 text-xs text-emerald-900">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 size={18} className="shrink-0 text-emerald-600" />
                <span>
                  {t(
                    "Ngân sách đang trong vùng an toàn:",
                    "Budget is within the safe zone:"
                  )}{" "}
                  <b>{stats.usagePercent}%</b> —{" "}
                  {t("còn lại", "remaining")}{" "}
                  <b>{formatVnd(Math.max(0, stats.remainingBudget), isEnglish)}</b>.
                </span>
              </div>
              <span className="text-[11px] text-emerald-700">
                {t(
                  `Ngưỡng cảnh báo: Vàng ≥ ${warningThreshold}% · Đỏ ≥ ${exceededThreshold}%`,
                  `Alert thresholds: Yellow ≥ ${warningThreshold}% · Red ≥ ${exceededThreshold}%`
                )}
              </span>
            </div>
          )}

          {/* 2. 4 THẺ KPI TỔNG QUAN */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Total Budget */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Tổng ngân sách cưới", "Total Wedding Budget")}
                </span>
                <button
                  type="button"
                  onClick={openEditTotalModal}
                  className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold text-[#3B52DE] hover:bg-blue-50 transition cursor-pointer"
                >
                  <Pencil size={11} />
                  {t("Sửa", "Edit")}
                </button>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-[#1F1A17]">
                {formatVnd(stats.totalBudget, isEnglish)}
              </p>
              <div className="mt-2 flex items-center justify-between text-[11px] text-stone-500">
                <span>
                  {t("Đã phân bổ:", "Allocated:")}{" "}
                  <b className="text-[#1F1A17]">{formatVnd(stats.totalPlanned, isEnglish)}</b>
                </span>
                {stats.unallocatedBudget < 0 ? (
                  <span className="font-semibold text-rose-600">
                    {t("Vượt phân bổ", "Over")} {formatVnd(Math.abs(stats.unallocatedBudget), isEnglish)}
                  </span>
                ) : (
                  <span>
                    {t("Chưa chia:", "Unallocated:")}{" "}
                    {formatVnd(stats.unallocatedBudget, isEnglish)}
                  </span>
                )}
              </div>
            </div>

            {/* Card 2: Effective Spending + Warning Bar */}
            <div className={`rounded-2xl border bg-white p-5 ${overallVisuals.border}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Tổng chi tiêu (Hiệu lực)", "Effective Spending")}
                </span>
                <span
                  className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${overallVisuals.badge}`}
                >
                  {stats.usagePercent}%
                </span>
              </div>
              <p className={`mt-2 text-2xl font-bold tracking-tight ${overallVisuals.text}`}>
                {formatVnd(stats.totalSpent, isEnglish)}
              </p>
              <div className="mt-2.5">
                <BudgetThresholdBar
                  usagePercent={stats.usagePercent}
                  alertLevel={stats.alertLevel}
                  warningThreshold={warningThreshold}
                />
                <div className="mt-1.5 flex items-center justify-between text-[11px] text-stone-500">
                  <span>
                    {t("Dự toán:", "Est:")} {formatVnd(stats.totalEstimated, isEnglish)}
                  </span>
                  <span>
                    {t("Thực chi:", "Actual:")} {formatVnd(stats.totalActual, isEnglish)}
                  </span>
                </div>
              </div>
            </div>

            {/* Card 3: Paid vs Unpaid */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Đã thanh toán / Đặt cọc", "Paid / Deposited")}
                </span>
                <span className="text-[11px] font-bold text-emerald-700">{paidPercent}%</span>
              </div>
              <p className="mt-2 text-2xl font-bold tracking-tight text-emerald-700">
                {formatVnd(stats.totalPaid, isEnglish)}
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${paidPercent}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11px] text-stone-500">
                {t("Còn phải thanh toán:", "Balance due:")}{" "}
                <b className="text-[#1F1A17]">{formatVnd(stats.totalUnpaid, isEnglish)}</b>
              </p>
            </div>

            {/* Card 4: Remaining & Category Health */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {stats.remainingBudget < 0
                    ? t("Số tiền vượt trần", "Over Budget Amount")
                    : t("Ngân sách còn lại", "Remaining Budget")}
                </span>
                <TrendingUp
                  size={15}
                  className={stats.remainingBudget < 0 ? "text-rose-500" : "text-[#3B52DE]"}
                />
              </div>
              <p
                className={`mt-2 text-2xl font-bold tracking-tight ${
                  stats.remainingBudget < 0 ? "text-rose-600" : "text-[#1F1A17]"
                }`}
              >
                {stats.remainingBudget < 0
                  ? `-${formatVnd(Math.abs(stats.remainingBudget), isEnglish)}`
                  : formatVnd(stats.remainingBudget, isEnglish)}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[10px] font-semibold">
                <span className="rounded-full bg-stone-100 px-2 py-0.5 text-stone-600">
                  {stats.categoryCount} {t("danh mục", "categories")}
                </span>
                <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-800">
                  {stats.warningCategoryCount} {t("vàng ≥85%", "yellow")}
                </span>
                <span className="rounded-full bg-rose-100 px-2 py-0.5 text-rose-700">
                  {stats.exceededCategoryCount} {t("đỏ ≥100%", "red")}
                </span>
              </div>
            </div>
          </div>

          {/* 3. THANH TỶ TRỌNG PHÂN BỔ NGÂN SÁCH THEO DANH MỤC */}
          {categoriesWithExpenses.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <PieChart size={16} className="text-[#3B52DE]" />
                  <h2 className="text-sm font-bold text-[#1F1A17]">
                    {t("Tỷ trọng phân bổ ngân sách theo danh mục", "Budget Allocation Ratio by Category")}
                  </h2>
                </div>
                <span className="text-xs text-stone-500">
                  {t(
                    "Nhấn vào một danh mục bên dưới để lọc nhanh",
                    "Click any category pill below to filter"
                  )}
                </span>
              </div>

              {/* Multi-segment stacked bar */}
              <div className="mt-3.5 flex h-3.5 w-full overflow-hidden rounded-full bg-stone-100">
                {categoriesWithExpenses.map((cat) => {
                  const widthPct = Math.max(0, cat.sharePercent);
                  if (widthPct <= 0) return null;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategoryId((prev) => (prev === cat.id ? "all" : cat.id))
                      }
                      style={{
                        width: `${widthPct}%`,
                        backgroundColor: cat.color,
                      }}
                      className={`h-full transition-opacity cursor-pointer ${
                        selectedCategoryId !== "all" && selectedCategoryId !== cat.id
                          ? "opacity-30"
                          : "hover:opacity-85"
                      }`}
                      title={`${cat.name}: ${cat.sharePercent}% (${formatVnd(cat.planned_amount, isEnglish)})`}
                    />
                  );
                })}
              </div>

              {/* Interactive legend pills */}
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId("all")}
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    selectedCategoryId === "all"
                      ? "border-[#1F1A17] bg-[#1F1A17] text-white"
                      : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  <Layers size={11} />
                  {t("Tất cả danh mục", "All Categories")} ({categoriesWithExpenses.length})
                </button>
                {categoriesWithExpenses.map((cat) => {
                  const active = selectedCategoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() =>
                        setSelectedCategoryId((prev) => (prev === cat.id ? "all" : cat.id))
                      }
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium transition cursor-pointer ${
                        active
                          ? "border-[#3B52DE] bg-blue-50 text-[#1F1A17] font-semibold"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      <span
                        className="h-2 w-2 rounded-full shrink-0"
                        style={{ backgroundColor: cat.color }}
                      />
                      <span className="max-w-[170px] truncate">{cat.name}</span>
                      <span className="font-bold text-[#1F1A17]">{cat.sharePercent}%</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* 4. THANH LỌC & TÌM KIẾM */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-1.5">
              {[
                { key: "all", label: t("Tất cả", "All") },
                { key: "warning", label: t("Cảnh báo (≥85%)", "Warning (≥85%)") },
                { key: "exceeded", label: t("Vượt trần (≥100%)", "Exceeded (≥100%)") },
                { key: "unpaid", label: t("Chưa trả", "Unpaid") },
                { key: "deposit", label: t("Đã cọc", "Deposited") },
                { key: "paid", label: t("Đã tất toán", "Paid") },
              ].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setFilterMode(item.key)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    filterMode === item.key
                      ? "bg-[#1F1A17] text-white"
                      : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-64">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t("Tìm danh mục, khoản chi...", "Search categories, expenses...")}
                className="w-full rounded-full border border-stone-200 bg-white py-1.5 pr-3.5 pl-8 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          {/* 5. DANH SÁCH DANH MỤC & KHOẢN CHI */}
          {categoriesWithExpenses.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center space-y-4">
              <Wallet size={36} className="mx-auto text-stone-300" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1F1A17]">
                  {t("Chưa có danh mục ngân sách nào", "No budget categories yet")}
                </h3>
                <p className="mx-auto max-w-lg text-xs text-stone-500">
                  {t(
                    "Bắt đầu nhanh bằng 1 cú nhấn với 8 danh mục phân bổ chuẩn đám cưới Việt Nam (Nhà hàng 45%, Quỹ dự phòng 12%, Trang trí 10%, Chụp ảnh 10%...) hoặc tự tạo danh mục riêng.",
                    "Get started with our 8-category Vietnamese wedding budget presets (Venue 45%, Reserve 12%, Decor 10%, Photo 10%...) or add your own."
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openInitTemplatesModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2F43C2] transition cursor-pointer"
                >
                  <Sparkles size={14} />
                  {t("Khởi tạo nhanh theo gói mẫu", "Quick-Init from Templates")}
                </button>
                <button
                  type="button"
                  onClick={openAddCategory}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] transition cursor-pointer"
                >
                  <FolderPlus size={14} />
                  {t("Tự tạo danh mục mới", "Create Custom Category")}
                </button>
              </div>
            </div>
          ) : filteredCategories.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white py-12 text-center space-y-2">
              <p className="text-xs font-medium text-stone-500">
                {t(
                  "Không có danh mục hoặc khoản chi nào khớp với bộ lọc đang chọn.",
                  "No categories or expenses match your active filter."
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setFilterMode("all");
                  setSelectedCategoryId("all");
                  setSearchQuery("");
                }}
                className="text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
              >
                {t("Xóa bộ lọc", "Reset filters")}
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {filteredCategories.map((cat) => {
                const visuals = getAlertVisuals(cat.alertLevel);
                return (
                  <section
                    key={cat.id}
                    className={`rounded-2xl border bg-white p-5 transition ${visuals.border}`}
                  >
                    {/* Category header */}
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-2.5 w-2.5 rounded-full shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <h3 className="text-base font-bold text-[#1F1A17]">
                            {cat.name}
                          </h3>
                          <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            {t("Tỷ trọng", "Share")}: {cat.sharePercent}%
                          </span>
                          {cat.alertLevel === "exceeded" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-rose-200 bg-rose-100 px-2.5 py-0.5 text-[10px] font-bold text-rose-700">
                              <AlertTriangle size={11} />
                              {t("Vượt trần", "Exceeded")} ({cat.usagePercent}%)
                            </span>
                          ) : cat.alertLevel === "warning" ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-amber-200 bg-amber-100 px-2.5 py-0.5 text-[10px] font-bold text-amber-800">
                              <AlertTriangle size={11} />
                              {t("Cảnh báo ≥85%", "Warning ≥85%")} ({cat.usagePercent}%)
                            </span>
                          ) : (
                            <span className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                              {t("An toàn", "Safe")} ({cat.usagePercent}%)
                            </span>
                          )}
                        </div>

                        {/* Category numbers summary */}
                        <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-stone-500">
                          <span>
                            {t("Hạn mức:", "Planned:")}{" "}
                            <b className="text-[#1F1A17]">
                              {formatVnd(cat.planned_amount, isEnglish)}
                            </b>
                          </span>
                          <span>
                            {t("Dự toán:", "Est:")}{" "}
                            <b className="text-stone-700">
                              {formatVnd(cat.estimatedAmount, isEnglish)}
                            </b>
                          </span>
                          <span>
                            {t("Thực chi:", "Actual:")}{" "}
                            <b className={visuals.text}>
                              {formatVnd(cat.actualAmount, isEnglish)}
                            </b>
                          </span>
                          <span>
                            {t("Đã trả:", "Paid:")}{" "}
                            <b className="text-emerald-700">
                              {formatVnd(cat.paidAmount, isEnglish)}
                            </b>
                          </span>
                          {cat.overAmount > 0 ? (
                            <span className="font-semibold text-rose-600">
                              {t("Vượt hạn mức:", "Over limit:")}{" "}
                              {formatVnd(cat.overAmount, isEnglish)}
                            </span>
                          ) : (
                            <span>
                              {t("Còn lại:", "Left:")}{" "}
                              <b className="text-[#1F1A17]">
                                {formatVnd(cat.remainingAmount, isEnglish)}
                              </b>
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Category action buttons */}
                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          onClick={() => openAddExpense(cat.id)}
                          className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
                        >
                          <Plus size={12} />
                          {t("Khoản chi", "Expense")}
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditCategory(cat)}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#1F1A17] transition cursor-pointer"
                          title={t("Sửa danh mục", "Edit category")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeleteTarget({ type: "category", item: cat })}
                          className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                          title={t("Xóa danh mục", "Delete category")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Category Warning Progress Bar */}
                    <div className="mt-3">
                      <BudgetThresholdBar
                        usagePercent={cat.usagePercent}
                        alertLevel={cat.alertLevel}
                        warningThreshold={warningThreshold}
                        heightClass="h-2"
                      />
                    </div>

                    {/* Expenses list/table */}
                    {cat.expenses.length === 0 ? (
                      <div className="mt-4 flex items-center justify-between rounded-xl bg-stone-50/80 px-4 py-3 text-xs text-stone-500">
                        <span>
                          {t(
                            "Chưa có khoản chi nào trong danh mục này.",
                            "No expenses recorded in this category yet."
                          )}
                        </span>
                        <button
                          type="button"
                          onClick={() => openAddExpense(cat.id)}
                          className="font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                        >
                          + {t("Thêm khoản chi đầu tiên", "Add first expense")}
                        </button>
                      </div>
                    ) : (
                      <div className="mt-4 overflow-x-auto">
                        <table className="w-full min-w-[680px] border-collapse text-left text-xs">
                          <thead>
                            <tr className="border-b border-stone-200 text-[11px] font-semibold text-stone-500">
                              <th className="py-2 pr-3">{t("Khoản chi", "Expense Item")}</th>
                              <th className="px-2.5 py-2 text-right">{t("Dự toán", "Estimated")}</th>
                              <th className="px-2.5 py-2 text-right">{t("Thực chi", "Actual")}</th>
                              <th className="px-2.5 py-2 text-right">{t("Đã thanh toán", "Paid")}</th>
                              <th className="px-2.5 py-2 text-center">{t("Ngày đến hạn", "Due Date")}</th>
                              <th className="px-2.5 py-2 text-center">{t("Trạng thái", "Status")}</th>
                              <th className="py-2 pl-2 text-right">{t("Thao tác", "Actions")}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-stone-100">
                            {cat.expenses.map((exp) => {
                              const statusMeta = getStatusMeta(exp.payment_status, isEnglish);
                              const overdue = isExpenseOverdue(exp);
                              return (
                                <tr
                                  key={exp.id}
                                  className="hover:bg-stone-50/70 transition"
                                >
                                  <td className="py-2.5 pr-3 font-medium text-[#1F1A17]">
                                    <div className="flex items-center gap-1.5">
                                      <span>{exp.title}</span>
                                      {exp.vendors?.name && (
                                        <span className="rounded bg-stone-100 px-1.5 py-0.5 text-[10px] font-normal text-stone-500">
                                          {exp.vendors.name}
                                        </span>
                                      )}
                                    </div>
                                  </td>
                                  <td className="px-2.5 py-2.5 text-right text-stone-600 tabular-nums">
                                    {formatVnd(exp.estimated_amount, isEnglish)}
                                  </td>
                                  <td className="px-2.5 py-2.5 text-right font-semibold text-[#1F1A17] tabular-nums">
                                    {formatVnd(exp.actual_amount, isEnglish)}
                                  </td>
                                  <td className="px-2.5 py-2.5 text-right font-semibold text-emerald-700 tabular-nums">
                                    {formatVnd(exp.paid_amount, isEnglish)}
                                  </td>
                                  <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                                    {exp.due_date ? (
                                      <span
                                        className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] ${
                                          overdue
                                            ? "bg-rose-50 font-semibold text-rose-700"
                                            : "text-stone-600"
                                        }`}
                                      >
                                        <CalendarDays size={11} />
                                        {formatDateDisplay(exp.due_date, isEnglish)}
                                      </span>
                                    ) : (
                                      <span className="text-stone-400">—</span>
                                    )}
                                  </td>
                                  <td className="px-2.5 py-2.5 text-center whitespace-nowrap">
                                    <span
                                      className={`inline-block rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${statusMeta.badge}`}
                                    >
                                      {statusMeta.label}
                                    </span>
                                  </td>
                                  <td className="py-2.5 pl-2 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      {exp.payment_status !== "paid" && (
                                        <button
                                          type="button"
                                          onClick={() => handleQuickMarkPaid(exp)}
                                          className="rounded-md px-2 py-1 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-50 transition cursor-pointer"
                                          title={t("Đánh dấu đã tất toán", "Mark as paid")}
                                        >
                                          {t("Tất toán", "Pay")}
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={() => openEditExpense(exp)}
                                        className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#1F1A17] transition cursor-pointer"
                                        title={t("Sửa khoản chi", "Edit expense")}
                                      >
                                        <Pencil size={13} />
                                      </button>
                                      <button
                                        type="button"
                                        onClick={() =>
                                          setDeleteTarget({ type: "expense", item: exp })
                                        }
                                        className="rounded-md p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                        title={t("Xóa khoản chi", "Delete expense")}
                                      >
                                        <Trash2 size={13} />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: CẬP NHẬT TỔNG NGÂN SÁCH */}
      <Modal
        isOpen={isTotalModalOpen}
        onClose={() => setIsTotalModalOpen(false)}
        title={t("Cập nhật tổng ngân sách cưới", "Update Total Wedding Budget")}
        size="sm"
      >
        <form onSubmit={handleSaveTotal} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              {t("Tổng ngân sách dự kiến (VNĐ)", "Total Budget (VND)")}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={totalDraft}
              onChange={(e) => setTotalDraft(formatMoneyInput(e.target.value))}
              placeholder="300.000.000"
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              required
            />
            <div className="mt-2.5 flex flex-wrap gap-1.5">
              {QUICK_TOTAL_PRESETS.map((amount) => (
                <button
                  key={amount}
                  type="button"
                  onClick={() => setTotalDraft(formatMoneyInput(amount))}
                  className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] cursor-pointer"
                >
                  {Math.round(amount / 1_000_000)} {t("triệu", "M")}
                </button>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsTotalModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={savingTotal}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {savingTotal && <Loader2 size={13} className="animate-spin" />}
              {t("Lưu ngân sách", "Save Budget")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: KHỞI TẠO DANH MỤC MẪU THEO GÓI TỶ TRỌNG */}
      <Modal
        isOpen={isInitModalOpen}
        onClose={() => setIsInitModalOpen(false)}
        title={t("Khởi tạo danh mục theo gói tỷ trọng chuẩn", "Initialize Budget from Tier Presets")}
        size="lg"
      >
        <form onSubmit={handleInitCategories} className="space-y-4">
          <p className="text-xs text-stone-500">
            {t(
              "Chọn gói quy mô tiệc cưới để hệ thống tự động tạo các danh mục còn thiếu kèm hạn mức gợi ý (tổng tỷ trọng 100%, bao gồm quỹ dự phòng phát sinh).",
              "Choose a wedding scale preset to automatically generate missing categories with suggested allocations (total 100%, including contingency reserve)."
            )}
          </p>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {templateMeta.tiers.map((tier) => {
              const selected = selectedTier === tier.id;
              return (
                <button
                  key={tier.id}
                  type="button"
                  onClick={() => handleSelectTier(tier.id)}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    selected
                      ? "border-[#3B52DE] bg-blue-50/50 ring-1 ring-[#3B52DE]"
                      : "border-stone-200 bg-white hover:border-stone-300"
                  }`}
                >
                  <p className="text-xs font-bold text-[#1F1A17]">
                    {isEnglish ? tier.labelEn || tier.label : tier.label}
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-[#3B52DE]">
                    {t("Gợi ý:", "Suggested:")}{" "}
                    {formatVnd(tier.defaultBudgetVnd, isEnglish)}
                  </p>
                  <p className="mt-1 text-[11px] text-stone-500 leading-relaxed">
                    {isEnglish ? tier.descriptionEn || tier.description : tier.description}
                  </p>
                </button>
              );
            })}
          </div>

          <div>
            <label className="block text-xs font-semibold text-stone-700">
              {t("Tổng ngân sách áp dụng để chia tỷ trọng (VNĐ)", "Total Budget to Allocate (VND)")}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={initBudgetDraft}
              onChange={(e) => setInitBudgetDraft(formatMoneyInput(e.target.value))}
              placeholder="300.000.000"
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
            />
          </div>

          {templateMeta.templates.length > 0 && (
            <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500">
                {t("Xem trước tỷ trọng phân bổ:", "Allocation Preview:")}
              </p>
              <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {templateMeta.templates.map((tpl) => {
                  const pct =
                    activeTierObj?.percentagesByCode?.[tpl.code] ??
                    tpl.suggested_percent;
                  const estMoney = Math.round(
                    (parseMoneyInput(initBudgetDraft) * Number(pct || 0)) / 100
                  );
                  return (
                    <div
                      key={tpl.code || tpl.name}
                      className="flex items-center justify-between gap-2 rounded-lg bg-white px-2.5 py-1.5 text-[11px] border border-stone-100"
                    >
                      <span className="truncate text-stone-700">
                        {isEnglish && tpl.nameEn ? tpl.nameEn : tpl.name}
                      </span>
                      <span className="shrink-0 font-semibold text-[#1F1A17]">
                        {pct}% ({formatVnd(estMoney, isEnglish)})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsInitModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={initializing}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 cursor-pointer"
            >
              {initializing ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <Sparkles size={13} />
              )}
              {t("Khởi tạo danh mục", "Initialize Categories")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: THÊM / SỬA DANH MỤC NGÂN SÁCH */}
      <Modal
        isOpen={isCatModalOpen}
        onClose={() => setIsCatModalOpen(false)}
        title={
          editingCat
            ? t("Chỉnh sửa danh mục ngân sách", "Edit Budget Category")
            : t("Thêm danh mục ngân sách mới", "Add New Budget Category")
        }
        size="sm"
      >
        <form onSubmit={handleSaveCategory} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              {t("Tên danh mục", "Category Name")} *
            </label>
            <input
              type="text"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              placeholder={t("VD: Nhà hàng, Trang trí, Váy cưới...", "e.g. Venue, Decor, Attire...")}
              maxLength={100}
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-stone-700">
              {t("Hạn mức dự kiến (VNĐ)", "Planned Limit (VND)")}
            </label>
            <input
              type="text"
              inputMode="numeric"
              value={catPlanned}
              onChange={(e) => setCatPlanned(formatMoneyInput(e.target.value))}
              placeholder="50.000.000"
              className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
            />
            {stats.totalBudget > 0 && parseMoneyInput(catPlanned) > 0 && (
              <p className="mt-1 text-[11px] text-stone-500">
                {t("Tương đương", "Equals")}{" "}
                <b className="text-[#3B52DE]">
                  {(
                    (parseMoneyInput(catPlanned) / stats.totalBudget) *
                    100
                  ).toFixed(1)}
                  %
                </b>{" "}
                {t("tổng ngân sách cưới.", "of total wedding budget.")}
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsCatModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={savingCat}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {savingCat && <Loader2 size={13} className="animate-spin" />}
              {editingCat ? t("Lưu thay đổi", "Save Changes") : t("Tạo danh mục", "Create Category")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 4: THÊM / SỬA KHOẢN CHI */}
      <Modal
        isOpen={isExpModalOpen}
        onClose={() => setIsExpModalOpen(false)}
        title={
          editingExp
            ? t("Chỉnh sửa khoản chi", "Edit Expense")
            : t("Thêm khoản chi mới", "Add New Expense")
        }
        size="md"
      >
        <form onSubmit={handleSaveExpense} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                {t("Danh mục ngân sách", "Budget Category")} *
              </label>
              <select
                value={expForm.category_id}
                onChange={(e) =>
                  setExpForm((prev) => ({ ...prev, category_id: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                required
              >
                {categoriesWithExpenses.map((cat) => (
                  <option key={cat.id} value={cat.id}>
                    {cat.name} ({t("Hạn mức", "Limit")}: {formatVnd(cat.planned_amount, isEnglish)})
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                {t("Tên khoản chi", "Expense Title")} *
              </label>
              <input
                type="text"
                value={expForm.title}
                onChange={(e) =>
                  setExpForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder={t(
                  "VD: Đặt cọc sảnh tiệc đợt 1, Thuê váy cưới...",
                  "e.g. Banquet hall 1st deposit, Bridal gown rental..."
                )}
                maxLength={255}
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Chi phí dự toán (VNĐ)", "Estimated Amount (VND)")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expForm.estimated_amount}
                onChange={(e) =>
                  setExpForm((prev) => ({
                    ...prev,
                    estimated_amount: formatMoneyInput(e.target.value),
                  }))
                }
                placeholder="15.000.000"
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Chi phí thực chi (VNĐ)", "Actual Amount (VND)")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expForm.actual_amount}
                onChange={(e) =>
                  setExpForm((prev) => ({
                    ...prev,
                    actual_amount: formatMoneyInput(e.target.value),
                  }))
                }
                placeholder="16.500.000"
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Số tiền đã thanh toán (VNĐ)", "Paid Amount (VND)")}
              </label>
              <input
                type="text"
                inputMode="numeric"
                value={expForm.paid_amount}
                onChange={(e) => {
                  const formatted = formatMoneyInput(e.target.value);
                  const paidVal = parseMoneyInput(formatted);
                  const target =
                    parseMoneyInput(expForm.actual_amount) ||
                    parseMoneyInput(expForm.estimated_amount);
                  let nextStatus = expForm.payment_status;
                  if (paidVal === 0) nextStatus = "unpaid";
                  else if (target > 0 && paidVal >= target) nextStatus = "paid";
                  else nextStatus = "deposit";
                  setExpForm((prev) => ({
                    ...prev,
                    paid_amount: formatted,
                    payment_status: nextStatus,
                  }));
                }}
                placeholder="5.000.000"
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-emerald-700 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Ngày đến hạn thanh toán", "Payment Due Date")}
              </label>
              <input
                type="date"
                value={expForm.due_date}
                onChange={(e) =>
                  setExpForm((prev) => ({ ...prev, due_date: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                {t("Trạng thái thanh toán", "Payment Status")}
              </label>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {[
                  { key: "unpaid", label: t("Chưa trả", "Unpaid") },
                  { key: "deposit", label: t("Đã cọc", "Deposited") },
                  { key: "paid", label: t("Đã tất toán", "Paid") },
                ].map((opt) => (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => {
                      setExpForm((prev) => {
                        const target =
                          parseMoneyInput(prev.actual_amount) ||
                          parseMoneyInput(prev.estimated_amount);
                        const nextPaid =
                          opt.key === "paid" && target > 0
                            ? formatMoneyInput(target)
                            : opt.key === "unpaid"
                              ? ""
                              : prev.paid_amount;
                        return {
                          ...prev,
                          payment_status: opt.key,
                          paid_amount: nextPaid,
                        };
                      });
                    }}
                    className={`rounded-xl border py-2 text-xs font-semibold transition cursor-pointer ${
                      expForm.payment_status === opt.key
                        ? "border-[#1F1A17] bg-[#1F1A17] text-white"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Live category threshold impact preview */}
          {expensePreview && (
            <div
              className={`rounded-xl border p-3 text-xs ${
                expensePreview.level === "exceeded"
                  ? "border-rose-200 bg-rose-50 text-rose-900"
                  : expensePreview.level === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-900"
                    : "border-stone-200 bg-stone-50 text-stone-700"
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold">
                  {t("Dự kiến mức sử dụng mục", "Projected usage for")} "{expensePreview.categoryName}":
                </span>
                <span className="font-bold">{expensePreview.projectedPercent}%</span>
              </div>
              <div className="mt-2">
                <BudgetThresholdBar
                  usagePercent={expensePreview.projectedPercent}
                  alertLevel={expensePreview.level}
                  warningThreshold={warningThreshold}
                  heightClass="h-1.5"
                />
              </div>
              <p className="mt-1.5 text-[11px]">
                {expensePreview.level === "exceeded"
                  ? t(
                      `Khoản chi này sẽ làm danh mục vượt trần 100% (tổng ${formatVnd(expensePreview.projectedSpent)} / hạn mức ${formatVnd(expensePreview.limit)}).`,
                      `This expense will push the category over 100% (${formatVnd(expensePreview.projectedSpent, true)} / ${formatVnd(expensePreview.limit, true)}).`
                    )
                  : expensePreview.level === "warning"
                    ? t(
                        `Danh mục sẽ chạm ngưỡng cảnh báo vàng ≥ ${warningThreshold}% sau khi lưu.`,
                        `Category will reach the yellow warning threshold (≥ ${warningThreshold}%) after saving.`
                      )
                    : t(
                        `Trong ngưỡng an toàn (${formatVnd(expensePreview.projectedSpent)} / ${formatVnd(expensePreview.limit)}).`,
                        `Within safe range (${formatVnd(expensePreview.projectedSpent, true)} / ${formatVnd(expensePreview.limit, true)}).`
                      )}
              </p>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setIsExpModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={savingExp}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {savingExp && <Loader2 size={13} className="animate-spin" />}
              {editingExp ? t("Cập nhật khoản chi", "Update Expense") : t("Lưu khoản chi", "Save Expense")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 5: XÁC NHẬN XÓA */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={
          deleteTarget?.type === "category"
            ? t("Xóa danh mục ngân sách?", "Delete Budget Category?")
            : t("Xóa khoản chi?", "Delete Expense?")
        }
        size="sm"
      >
        <div className="space-y-4 text-xs text-stone-600">
          <p>
            {deleteTarget?.type === "category"
              ? t(
                  `Bạn có chắc chắn muốn xóa danh mục "${deleteTarget?.item?.name}"? Lưu ý: danh mục đang có khoản chi cần được xóa hoặc chuyển khoản chi trước.`,
                  `Are you sure you want to delete "${deleteTarget?.item?.name}"? Categories containing expenses must be emptied first.`
                )
              : t(
                  `Bạn có chắc chắn muốn xóa khoản chi "${deleteTarget?.item?.title}"? Hành động này sẽ cập nhật lại ngay tỷ lệ cảnh báo ngân sách.`,
                  `Are you sure you want to delete "${deleteTarget?.item?.title}"? Budget alert ratios will recalculate immediately.`
                )}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {deleting && <Loader2 size={13} className="animate-spin" />}
              {t("Xác nhận xóa", "Confirm Delete")}
            </button>
          </div>
        </div>
      </Modal>
    </FeatureShell>
  );
}
