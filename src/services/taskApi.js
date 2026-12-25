import api from "./api.js";

export const getTaskTemplates = async () => {
  const response = await api.get("/tasks/templates");
  return response.data?.data ?? [];
};

export const getTaskSummary = async (weddingId) => {
  const response = await api.get("/tasks/summary", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? null;
};

export const initTasksFromTemplates = async (
  weddingId,
  { milestones } = {}
) => {
  const payload = {
    wedding_id: weddingId,
    ...(Array.isArray(milestones) && milestones.length > 0
      ? { milestones }
      : {}),
  };
  const response = await api.post("/tasks/init", payload);
  return response.data?.data ?? null;
};

export const getTasks = async (weddingId, params = {}) => {
  const response = await api.get("/tasks", {
    params: {
      wedding_id: weddingId,
      page: 1,
      limit: 100,
      ...params,
    },
  });
  return {
    items: response.data?.data ?? [],
    pagination: response.data?.pagination ?? null,
  };
};

export const getAllTasks = async (weddingId, params = {}) => {
  const firstPage = await getTasks(weddingId, {
    ...params,
    page: 1,
    limit: 100,
  });
  const items = [...firstPage.items];
  const totalPages = firstPage.pagination?.totalPages ?? 1;

  if (totalPages > 1) {
    const requests = [];
    for (let page = 2; page <= totalPages; page += 1) {
      requests.push(getTasks(weddingId, { ...params, page, limit: 100 }));
    }
    const pages = await Promise.all(requests);
    pages.forEach((p) => {
      items.push(...p.items);
    });
  }

  return items;
};

export const getTaskById = async (taskId) => {
  const response = await api.get(`/tasks/${taskId}`);
  return response.data?.data ?? null;
};

export const createTask = async (weddingId, payload) => {
  const response = await api.post("/tasks", {
    wedding_id: weddingId,
    ...payload,
  });
  return response.data?.data ?? null;
};

export const updateTask = async (taskId, payload) => {
  const response = await api.patch(`/tasks/${taskId}`, payload);
  return response.data?.data ?? null;
};

export const deleteTask = async (taskId) => {
  const response = await api.delete(`/tasks/${taskId}`);
  return response.data;
};

export const getChecklistOverview = async (weddingId) => {
  const [summary, tasks] = await Promise.all([
    getTaskSummary(weddingId),
    getAllTasks(weddingId),
  ]);
  return { summary, tasks };
};

const taskApi = {
  getTaskTemplates,
  getTaskSummary,
  initTasksFromTemplates,
  getTasks,
  getAllTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
  getChecklistOverview,
};

export default taskApi;
