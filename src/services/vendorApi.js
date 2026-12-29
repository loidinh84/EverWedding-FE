import api from "./api.js";

export const getServiceCategories = async () => {
  const response = await api.get("/vendors/categories");
  return response.data?.data ?? [];
};

export const createServiceCategory = async (payload) => {
  const response = await api.post("/vendors/categories", payload);
  return response.data?.data ?? null;
};

export const getVendorSummary = async (weddingId) => {
  const response = await api.get("/vendors/summary", {
    params: { wedding_id: weddingId },
  });
  return response.data?.data ?? null;
};

export const getPaymentReminders = async (
  weddingId,
  { days = 14, include_overdue = true } = {}
) => {
  const response = await api.get("/vendors/reminders", {
    params: {
      wedding_id: weddingId,
      days,
      include_overdue,
    },
  });
  return response.data?.data ?? null;
};

export const notifyPaymentReminders = async (weddingId, { days = 7 } = {}) => {
  const response = await api.post("/vendors/reminders/notify", {
    wedding_id: weddingId,
    days,
  });
  return response.data;
};

export const getVendors = async (weddingId, params = {}) => {
  const response = await api.get("/vendors", {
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

export const getVendorById = async (vendorId) => {
  const response = await api.get(`/vendors/${vendorId}`);
  return response.data?.data ?? null;
};

export const createVendor = async (weddingId, payload) => {
  const response = await api.post("/vendors", {
    wedding_id: weddingId,
    ...payload,
  });
  return response.data?.data ?? null;
};

export const updateVendor = async (vendorId, payload) => {
  const response = await api.patch(`/vendors/${vendorId}`, payload);
  return response.data?.data ?? null;
};

export const deleteVendor = async (vendorId) => {
  const response = await api.delete(`/vendors/${vendorId}`);
  return response.data;
};

export const upsertVendorContract = async (vendorId, payload) => {
  const response = await api.put(`/vendors/${vendorId}/contract`, payload);
  return response.data?.data ?? null;
};

export const getVendorPayments = async (vendorId) => {
  const response = await api.get(`/vendors/${vendorId}/payments`);
  return response.data?.data ?? [];
};

export const createVendorPayment = async (vendorId, payload) => {
  const response = await api.post(`/vendors/${vendorId}/payments`, payload);
  return response.data;
};

export const updateVendorPayment = async (expenseId, payload) => {
  const response = await api.patch(`/vendors/payments/${expenseId}`, payload);
  return response.data;
};

const vendorApi = {
  getServiceCategories,
  createServiceCategory,
  getVendorSummary,
  getPaymentReminders,
  notifyPaymentReminders,
  getVendors,
  getVendorById,
  createVendor,
  updateVendor,
  deleteVendor,
  upsertVendorContract,
  getVendorPayments,
  createVendorPayment,
  updateVendorPayment,
};

export default vendorApi;
