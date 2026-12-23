import api from "./api.js";

export const getPublicPlans = async () => {
  const res = await api.get("/subscriptions/plans");
  return res.data?.data ?? res.data;
};

export const getMySubscription = async (weddingId = null) => {
  const params = weddingId ? { wedding_id: weddingId } : undefined;
  const res = await api.get("/subscriptions/me", { params });
  return res.data?.data ?? res.data;
};

export const activateFreePlan = async ({
  cycleId = "event",
  weddingId = null,
} = {}) => {
  const payload = {
    cycleId,
    ...(weddingId ? { weddingId } : {}),
  };
  const res = await api.post("/subscriptions/free", payload);
  return res.data?.data ?? res.data;
};

export const createOrder = async ({
  planId,
  cycleId = "event",
  promoCode = null,
  weddingId = null,
}) => {
  const payload = {
    planId,
    cycleId,
    promoCode: promoCode || null,
    ...(weddingId ? { weddingId } : {}),
  };
  const res = await api.post("/subscriptions/orders", payload);
  return res.data?.data ?? res.data;
};

export const confirmOrderPayment = async (orderId) => {
  const res = await api.post(`/subscriptions/orders/${orderId}/confirm`);
  return res.data?.data ?? res.data;
};

const subscriptionApi = {
  getPublicPlans,
  getMySubscription,
  activateFreePlan,
  createOrder,
  confirmOrderPayment,
};

export default subscriptionApi;
