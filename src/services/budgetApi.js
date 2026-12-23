import api from "./api.js";

export const getTemplates = async () => {
  const response = await api.get("/budgets/templates");
  return response.data?.data ?? { thresholds: { warningPercent: 85, exceededPercent: 100 }, tiers: [], templates: [] };
};

export const getSummary = async (weddingId) => {
  const response = await api.get("/budgets/summary", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? null;
};

export const getAlerts = async (weddingId) => {
  const response = await api.get("/budgets/alerts", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? null;
};

export const updateTotalBudget = async (weddingId, totalBudget) => {
  const response = await api.patch("/budgets/total", {
    wedding_id: weddingId,
    total_budget: totalBudget,
  });
  return response.data?.data ?? null;
};

export const initCategories = async (weddingId, { total_budget, tier = "standard" } = {}) => {
  const payload = {
    wedding_id: weddingId,
    tier,
    ...(total_budget !== undefined ? { total_budget } : {}),
  };
  const response = await api.post("/budgets/categories/init", payload);
  return response.data?.data ?? null;
};

export const getCategories = async (weddingId) => {
  const response = await api.get("/budgets/categories", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? [];
};

export const createCategory = async (weddingId, payload) => {
  const response = await api.post("/budgets/categories", {
    wedding_id: weddingId,
    ...payload,
  });
  return response.data?.data ?? null;
};

export const updateCategory = async (categoryId, payload) => {
  const response = await api.patch(`/budgets/categories/${categoryId}`, payload);
  return response.data;
};

export const deleteCategory = async (categoryId) => {
  const response = await api.delete(`/budgets/categories/${categoryId}`);
  return response.data;
};

export const getExpenses = async (weddingId, params = {}) => {
  const response = await api.get("/budgets/expenses", {
    params: {
      wedding_id: weddingId,
      limit: 100,
      page: 1,
      ...params,
    },
  });
  return {
    items: response.data?.data ?? [],
    pagination: response.data?.pagination ?? null,
  };
};

export const getAllExpenses = async (weddingId) => {
  const firstPage = await getExpenses(weddingId, { page: 1, limit: 100 });
  const items = [...firstPage.items];
  const totalPages = firstPage.pagination?.totalPages ?? 1;

  if (totalPages > 1) {
    const restRequests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      restRequests.push(getExpenses(weddingId, { page, limit: 100 }));
    }
    const restPages = await Promise.all(restRequests);
    restPages.forEach((p) => {
      items.push(...p.items);
    });
  }

  return items;
};

export const getExpenseById = async (expenseId) => {
  const response = await api.get(`/budgets/expenses/${expenseId}`);
  return response.data?.data ?? null;
};

export const createExpense = async (weddingId, payload) => {
  const response = await api.post("/budgets/expenses", {
    wedding_id: weddingId,
    ...payload,
  });
  return response.data;
};

export const updateExpense = async (expenseId, payload) => {
  const response = await api.patch(`/budgets/expenses/${expenseId}`, payload);
  return response.data;
};

export const deleteExpense = async (expenseId) => {
  const response = await api.delete(`/budgets/expenses/${expenseId}`);
  return response.data;
};

export const getBudgetOverview = async (weddingId) => {
  const [summary, expenses] = await Promise.all([
    getSummary(weddingId),
    getAllExpenses(weddingId),
  ]);
  return { summary, expenses };
};

const budgetApi = {
  getTemplates,
  getSummary,
  getAlerts,
  updateTotalBudget,
  initCategories,
  getCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  getExpenses,
  getAllExpenses,
  getExpenseById,
  createExpense,
  updateExpense,
  deleteExpense,
  getBudgetOverview,
};

export default budgetApi;
