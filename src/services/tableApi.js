import api from "./api.js";

export const getTables = async (weddingId) => {
  const response = await api.get("/tables", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? [];
};

export const getTableById = async (tableId) => {
  const response = await api.get(`/tables/${tableId}`);
  return response.data?.data;
};

export const createTable = async (payload) => {
  const response = await api.post("/tables", payload);
  return response.data?.data;
};

export const updateTable = async (tableId, payload) => {
  const response = await api.patch(`/tables/${tableId}`, payload);
  return response.data?.data;
};

export const updateTablePositions = async (weddingId, positions) => {
  const response = await api.patch("/tables/positions", {
    wedding_id: weddingId,
    positions,
  });
  return response.data?.data ?? [];
};

export const deleteTable = async (tableId) => {
  const response = await api.delete(`/tables/${tableId}`);
  return response.data;
};

export const assignSeat = async (tableId, payload) => {
  const response = await api.post(`/tables/${tableId}/seats`, payload);
  return response.data;
};

export const updateSeatAssignment = async (assignmentId, payload) => {
  const response = await api.patch(`/tables/seats/${assignmentId}`, payload);
  return response.data;
};

export const removeSeatAssignment = async (assignmentId) => {
  const response = await api.delete(`/tables/seats/${assignmentId}`);
  return response.data;
};

export const removeGuestFromTable = async (tableId, guestId) => {
  const response = await api.delete(`/tables/${tableId}/seats/${guestId}`);
  return response.data;
};

export const getUnassignedGuests = async (weddingId, params = {}) => {
  const response = await api.get("/tables/unassigned-guests", {
    params: {
      wedding_id: weddingId,
      ...params,
    },
  });
  return response.data?.data ?? [];
};

export const autoAssignSeats = async (payload) => {
  const response = await api.post("/tables/auto-assign", payload);
  return response.data;
};

export const getSeatingSummary = async (weddingId) => {
  const response = await api.get("/tables/summary", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? null;
};

const tableApi = {
  getTables,
  getTableById,
  createTable,
  updateTable,
  updateTablePositions,
  deleteTable,
  assignSeat,
  updateSeatAssignment,
  removeSeatAssignment,
  removeGuestFromTable,
  getUnassignedGuests,
  autoAssignSeats,
  getSeatingSummary,
};

export default tableApi;
