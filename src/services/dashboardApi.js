import api from "./api";
import albumApi from "./albumApi";
import budgetApi from "./budgetApi";
import giftApi from "./giftApi";
import { getGuestStats } from "./guestApi";
import tableApi from "./tableApi";
import taskApi from "./taskApi";
import vendorApi from "./vendorApi";

async function getAllGuestsPaginated(weddingId) {
  const firstRes = await api.get("/guests", {
    params: { wedding_id: weddingId, page: 1, limit: 100 },
  });
  const items = Array.isArray(firstRes.data?.data) ? [...firstRes.data.data] : [];
  const totalPages = firstRes.data?.pagination?.totalPages ?? 1;

  if (totalPages > 1) {
    const requests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      requests.push(
        api.get("/guests", {
          params: { wedding_id: weddingId, page, limit: 100 },
        })
      );
    }
    const pages = await Promise.all(requests);
    pages.forEach((res) => {
      if (Array.isArray(res.data?.data)) {
        items.push(...res.data.data);
      }
    });
  }

  return items;
}

async function getAllVendorsPaginated(weddingId) {
  const firstPage = await vendorApi.getVendors(weddingId, {
    page: 1,
    limit: 100,
  });
  const items = Array.isArray(firstPage?.items) ? [...firstPage.items] : [];
  const totalPages = firstPage?.pagination?.totalPages ?? 1;

  if (totalPages > 1) {
    const requests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      requests.push(vendorApi.getVendors(weddingId, { page, limit: 100 }));
    }
    const pages = await Promise.all(requests);
    pages.forEach((p) => {
      if (Array.isArray(p?.items)) {
        items.push(...p.items);
      }
    });
  }

  return items;
}

function unwrapSettled(result, fallback, errors, key) {
  if (result.status === "fulfilled") {
    return result.value ?? fallback;
  }
  errors.push({
    module: key,
    message:
      result.reason?.response?.data?.message ||
      result.reason?.message ||
      "Request failed",
  });
  return fallback;
}

function deriveGiftSummary(gifts = [], rawSummary = null) {
  if (rawSummary && typeof rawSummary === "object") {
    return {
      totalGifts: Number(rawSummary.totalGifts) || gifts.length,
      confirmedCount: Number(rawSummary.confirmedCount) || 0,
      pendingCount: Number(rawSummary.pendingCount) || 0,
      totalConfirmedAmount: Number(rawSummary.totalConfirmedAmount) || 0,
      totalPendingAmount: Number(rawSummary.totalPendingAmount) || 0,
      totalAmount: Number(rawSummary.totalAmount) || 0,
    };
  }

  let confirmedCount = 0;
  let pendingCount = 0;
  let totalConfirmedAmount = 0;
  let totalPendingAmount = 0;

  for (const g of gifts) {
    const amount = Math.round(Number(g?.amount || 0));
    if (g?.status === "confirmed") {
      confirmedCount += 1;
      totalConfirmedAmount += amount;
    } else {
      pendingCount += 1;
      totalPendingAmount += amount;
    }
  }

  return {
    totalGifts: gifts.length,
    confirmedCount,
    pendingCount,
    totalConfirmedAmount,
    totalPendingAmount,
    totalAmount: totalConfirmedAmount + totalPendingAmount,
  };
}

/**
 * Tổng hợp toàn bộ KPI và dữ liệu chi tiết theo thời gian thực cho Dashboard cặp đôi
 * và bộ xuất Excel tổng hợp (RSVP + Sơ đồ bàn + Thu-chi + Tiền mừng + Checklist + NCC + Album).
 */
export async function fetchWeddingDashboardBundle(weddingId) {
  const startedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  const errors = [];

  const [
    guestStatsRes,
    guestsRes,
    seatingSummaryRes,
    tablesRes,
    budgetSummaryRes,
    expensesRes,
    giftsBundleRes,
    taskSummaryRes,
    tasksRes,
    vendorSummaryRes,
    vendorRemindersRes,
    vendorsRes,
    albumsRes,
    moderationQueueRes,
  ] = await Promise.allSettled([
    getGuestStats(weddingId),
    getAllGuestsPaginated(weddingId),
    tableApi.getSeatingSummary(weddingId),
    tableApi.getTables(weddingId),
    budgetApi.getSummary(weddingId),
    budgetApi.getAllExpenses(weddingId),
    giftApi.listByWedding(weddingId),
    taskApi.getTaskSummary(weddingId),
    taskApi.getAllTasks(weddingId),
    vendorApi.getVendorSummary(weddingId),
    vendorApi.getPaymentReminders(weddingId, {
      days: 14,
      include_overdue: true,
    }),
    getAllVendorsPaginated(weddingId),
    albumApi.getAlbums(weddingId),
    albumApi.getModerationQueue(weddingId, "all"),
  ]);

  const guestStats = unwrapSettled(guestStatsRes, null, errors, "guests");
  const guests = unwrapSettled(guestsRes, [], errors, "guests_list");
  const seatingSummary = unwrapSettled(
    seatingSummaryRes,
    null,
    errors,
    "seating"
  );
  const tables = unwrapSettled(tablesRes, [], errors, "tables");
  const budgetSummary = unwrapSettled(budgetSummaryRes, null, errors, "budget");
  const expenses = unwrapSettled(expensesRes, [], errors, "expenses");
  const giftsBundle = unwrapSettled(
    giftsBundleRes,
    { gifts: [], accounts: [], summary: null },
    errors,
    "gifts"
  );
  const taskSummary = unwrapSettled(taskSummaryRes, null, errors, "tasks");
  const tasks = unwrapSettled(tasksRes, [], errors, "tasks_list");
  const vendorSummary = unwrapSettled(
    vendorSummaryRes,
    null,
    errors,
    "vendors"
  );
  const vendorReminders = unwrapSettled(
    vendorRemindersRes,
    null,
    errors,
    "vendor_reminders"
  );
  const vendors = unwrapSettled(vendorsRes, [], errors, "vendors_list");
  const albums = unwrapSettled(albumsRes, [], errors, "albums");
  const moderationQueue = unwrapSettled(
    moderationQueueRes,
    null,
    errors,
    "album_moderation"
  );

  const gifts = Array.isArray(giftsBundle?.gifts) ? giftsBundle.gifts : [];
  const giftAccounts = Array.isArray(giftsBundle?.accounts)
    ? giftsBundle.accounts
    : [];
  const giftSummary = deriveGiftSummary(gifts, giftsBundle?.summary);

  const endedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();

  return {
    fetchedAt: new Date().toISOString(),
    durationMs: Math.max(1, Math.round(endedAt - startedAt)),
    guestStats,
    guests,
    seatingSummary,
    tables,
    budgetSummary,
    expenses,
    gifts,
    giftAccounts,
    giftSummary,
    taskSummary,
    tasks,
    vendorSummary,
    vendorReminders,
    vendors,
    albums,
    moderationQueue,
    errors,
  };
}

const dashboardApi = {
  fetchWeddingDashboardBundle,
};

export default dashboardApi;
