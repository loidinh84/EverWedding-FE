/**
 * Pure budget calculation & threshold alert helpers for EverWedding-FE.
 * Matches backend budgetService.js exact threshold rules (Warning >= 85%, Exceeded >= 100%).
 */

export const BUDGET_WARNING_PERCENT = 85;
export const BUDGET_EXCEEDED_PERCENT = 100;

export function parseMoneyInput(value) {
  if (typeof value === "number") {
    return Number.isFinite(value) ? Math.max(0, Math.round(value)) : 0;
  }
  const cleaned = String(value || "").replace(/[^\d]/g, "");
  return cleaned ? Number(cleaned) : 0;
}

export function formatMoneyInput(value) {
  const num = parseMoneyInput(value);
  return num > 0 ? num.toLocaleString("vi-VN") : "";
}

export function formatVnd(amount, isEnglish = false) {
  const num = Math.round(Number(amount) || 0);
  return isEnglish
    ? `${num.toLocaleString("en-US")} VND`
    : `${num.toLocaleString("vi-VN")} đ`;
}

export function computeEffectiveExpenseAmount(expense) {
  const actual = parseMoneyInput(expense?.actual_amount);
  const estimated = parseMoneyInput(expense?.estimated_amount);
  const paid = parseMoneyInput(expense?.paid_amount);
  const base = actual > 0 ? actual : estimated;
  return Math.max(base, paid);
}

/**
 * Exact budget threshold evaluator using cross-multiplication to prevent
 * rounding false-positives near 85% (e.g. 84.999%) and 100% (e.g. 99.999%).
 */
export function evaluateBudgetAlert(
  spentAmount,
  budgetLimit,
  {
    warningThreshold = BUDGET_WARNING_PERCENT,
    exceededThreshold = BUDGET_EXCEEDED_PERCENT,
  } = {}
) {
  const spent = Math.max(0, Math.round(Number(spentAmount) || 0));
  const limit = Math.max(0, Math.round(Number(budgetLimit) || 0));

  if (limit <= 0) {
    if (spent > 0) {
      return {
        usagePercent: 100,
        alertLevel: "exceeded",
        isWarning: true,
        isExceeded: true,
        overAmount: spent,
        remainingAmount: -spent,
      };
    }
    return {
      usagePercent: 0,
      alertLevel: "safe",
      isWarning: false,
      isExceeded: false,
      overAmount: 0,
      remainingAmount: 0,
    };
  }

  const isExceeded = spent * 100 >= limit * exceededThreshold;
  const isWarning = spent * 100 >= limit * warningThreshold;
  let usagePercent = Math.round((spent / limit) * 10000) / 100;

  if (!isExceeded && usagePercent >= exceededThreshold) {
    usagePercent = Number((exceededThreshold - 0.01).toFixed(2));
  } else if (!isWarning && usagePercent >= warningThreshold) {
    usagePercent = Number((warningThreshold - 0.01).toFixed(2));
  }

  const alertLevel = isExceeded ? "exceeded" : isWarning ? "warning" : "safe";

  return {
    usagePercent,
    alertLevel,
    isWarning,
    isExceeded,
    overAmount: Math.max(0, spent - limit),
    remainingAmount: limit - spent,
  };
}

/**
 * Computes live projected category usage inside the Add/Edit Expense modal.
 */
export function projectCategoryExpenseImpact({
  category,
  estimatedAmount,
  actualAmount,
  paidAmount = 0,
  editingExpense = null,
  warningThreshold = BUDGET_WARNING_PERCENT,
  exceededThreshold = BUDGET_EXCEEDED_PERCENT,
}) {
  if (!category) return null;

  const nextEff = computeEffectiveExpenseAmount({
    estimated_amount: estimatedAmount,
    actual_amount: actualAmount,
    paid_amount: paidAmount,
  });

  const prevEff =
    editingExpense && editingExpense.category_id === category.id
      ? computeEffectiveExpenseAmount(editingExpense)
      : 0;

  const projectedSpent = Math.max(
    0,
    Math.round(Number(category.spentAmount) || 0) - prevEff + nextEff
  );
  const limit = Math.max(0, Math.round(Number(category.planned_amount) || 0));
  const evaluated = evaluateBudgetAlert(projectedSpent, limit, {
    warningThreshold,
    exceededThreshold,
  });

  return {
    categoryName: category.name,
    limit,
    projectedSpent,
    projectedPercent: evaluated.usagePercent,
    level: evaluated.alertLevel,
    overAmount: evaluated.overAmount,
    remainingAmount: evaluated.remainingAmount,
  };
}

export function isExpenseOverdue(expense, nowDate = new Date()) {
  if (!expense?.due_date || expense.payment_status === "paid") return false;
  const due = new Date(expense.due_date);
  if (Number.isNaN(due.getTime())) return false;
  const today = new Date(nowDate);
  today.setHours(0, 0, 0, 0);
  due.setHours(0, 0, 0, 0);
  return due < today;
}

export function getBudgetStatusMeta(status, isEnglish = false) {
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

export function getAlertVisuals(alertLevel) {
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
