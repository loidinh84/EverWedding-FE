import { useCallback, useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarHeart,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Copy,
  Crown,
  Gift,
  Loader2,
  Minus,
  QrCode,
  Receipt,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Tag,
  Zap,
} from "lucide-react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import subscriptionApi from "../../services/subscriptionApi";
import weddingApi from "../../services/weddingApi";
import {
  BILLING_CYCLES,
  PROMO_CONFIG,
  calculateDiscountedPrice,
  formatVnd,
  getActiveSubscription,
  getCyclePrice,
  getLocalizedPricingData,
  saveActiveSubscription,
} from "../../constants/pricingPlans";

const LOCAL_ORDERS_STORAGE_KEY = "everweb_local_subscription_orders";

function readLocalOrders() {
  try {
    const raw = localStorage.getItem(LOCAL_ORDERS_STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeLocalOrders(orders) {
  try {
    localStorage.setItem(LOCAL_ORDERS_STORAGE_KEY, JSON.stringify(orders.slice(0, 20)));
  } catch {
    // ignore storage quota errors
  }
}

function getRecentWeddingId() {
  try {
    const raw =
      sessionStorage.getItem("everweb_pending_wedding") ||
      localStorage.getItem("everweb_recent_wedding");
    return raw ? JSON.parse(raw)?.id || "" : "";
  } catch {
    return "";
  }
}

function formatDateTime(value, isEnglish = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleString(isEnglish ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function getOrderStatusMeta(status, isEnglish = false) {
  const normalized = String(status || "pending").toLowerCase();
  if (normalized === "paid" || normalized === "completed" || normalized === "active") {
    return {
      key: "paid",
      label: isEnglish ? "Paid & Activated" : "Đã thanh toán",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (normalized === "cancelled" || normalized === "expired" || normalized === "failed") {
    return {
      key: "cancelled",
      label: isEnglish ? "Cancelled" : "Đã hủy",
      badge: "bg-stone-100 text-stone-600 border-stone-200",
    };
  }
  return {
    key: "pending",
    label: isEnglish ? "Pending Payment" : "Chờ thanh toán",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
  };
}

export default function PricingShowcase({ onOpenDashboard }) {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const toast = useToast();
  const { user, isAuthenticated } = useAuth();
  const { language, isEnglish, t } = useLanguage();

  const localizedPricing = useMemo(
    () => getLocalizedPricingData(language),
    [language]
  );
  const {
    billingCycles,
    comparisonGroups,
    faqs,
  } = localizedPricing;

  const [serverPlansData, setServerPlansData] = useState(null);
  const [billingCycle, setBillingCycle] = useState(BILLING_CYCLES.EVENT.id);
  const [showComparison, setShowComparison] = useState(false);
  const [openFaqIdx, setOpenFaqIdx] = useState(0);

  // Per-event & Subscription state
  const [weddings, setWeddings] = useState([]);
  const [selectedWeddingId, setSelectedWeddingId] = useState(
    () =>
      searchParams.get("weddingId") ||
      location.state?.wedding?.id ||
      getRecentWeddingId() ||
      ""
  );
  const [activeSub, setActiveSub] = useState(() => getActiveSubscription());
  const [orders, setOrders] = useState(() => readLocalOrders());
  const [orderFilter, setOrderFilter] = useState("all"); // all | pending | paid
  const [loadingOrders, setLoadingOrders] = useState(false);
  const [showOrdersSection, setShowOrdersSection] = useState(true);

  // Checkout Modal State
  const [checkoutPlan, setCheckoutPlan] = useState(null);
  const [currentOrder, setCurrentOrder] = useState(null);
  const [promoInput, setPromoInput] = useState(PROMO_CONFIG.code);
  const [appliedPromo, setAppliedPromo] = useState(
    PROMO_CONFIG.extraCodes[PROMO_CONFIG.code]
  );
  const [isCreatingOrder, setIsCreatingOrder] = useState(false);
  const [isActivating, setIsActivating] = useState(false);
  const [activatingFree, setActivatingFree] = useState(false);

  // Merge live BE plan prices/promos with localized FE plan metadata
  const plans = useMemo(() => {
    const serverPlans = Array.isArray(serverPlansData?.plans)
      ? serverPlansData.plans
      : [];
    if (serverPlans.length === 0) return localizedPricing.plans;
    return localizedPricing.plans.map((plan) => {
      const remote = serverPlans.find((item) => item.id === plan.id);
      if (!remote) return plan;
      return {
        ...plan,
        basePrice:
          remote.basePrice !== undefined ? Number(remote.basePrice) : plan.basePrice,
      };
    });
  }, [localizedPricing, serverPlansData]);

  const promoConfig = useMemo(() => {
    const basePromo = localizedPricing.promoConfig;
    const remotePromo = serverPlansData?.defaultPromo;
    if (!remotePromo?.code) return basePromo;
    const nextExtra = {
      ...basePromo.extraCodes,
      [remotePromo.code]: {
        ...(basePromo.extraCodes[remotePromo.code] || {}),
        code: remotePromo.code,
        discountPercent:
          remotePromo.discountPercent ?? basePromo.discountPercent,
        label:
          remotePromo.label ||
          basePromo.extraCodes[remotePromo.code]?.label ||
          `-${remotePromo.discountPercent}%`,
      },
    };
    return {
      ...basePromo,
      code: remotePromo.code,
      discountPercent:
        remotePromo.discountPercent ?? basePromo.discountPercent,
      extraCodes: nextExtra,
    };
  }, [localizedPricing, serverPlansData]);

  // Fetch public plans once
  useEffect(() => {
    let cancelled = false;
    subscriptionApi
      .getPublicPlans()
      .then((data) => {
        if (!cancelled && data) setServerPlansData(data);
      })
      .catch(() => {
        // Fallback silently to local constants if BE endpoint is unavailable
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch user's weddings when authenticated
  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    weddingApi
      .getAll()
      .then((items) => {
        if (cancelled || !Array.isArray(items)) return;
        setWeddings(items);
        setSelectedWeddingId((prev) => {
          if (prev && items.some((w) => w.id === prev)) return prev;
          return items[0]?.id || "";
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const syncSubscriptionFromServer = useCallback(
    async (weddingIdParam = selectedWeddingId) => {
      if (!isAuthenticated) return;
      setLoadingOrders(true);
      try {
        const res = await subscriptionApi.getMySubscription(
          weddingIdParam || null
        );
        if (res?.subscription) {
          saveActiveSubscription(res.subscription);
          setActiveSub(res.subscription);
          window.dispatchEvent(new Event("everweb:subscription-updated"));
        }
        if (Array.isArray(res?.orders)) {
          setOrders(res.orders);
          writeLocalOrders(res.orders);
        }
      } catch {
        // Keep local fallback state if BE subscription routes are not yet deployed
      } finally {
        setLoadingOrders(false);
      }
    },
    [isAuthenticated, selectedWeddingId]
  );

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    subscriptionApi
      .getMySubscription(selectedWeddingId || null)
      .then((res) => {
        if (cancelled) return;
        if (res?.subscription) {
          saveActiveSubscription(res.subscription);
          setActiveSub(res.subscription);
          window.dispatchEvent(new Event("everweb:subscription-updated"));
        }
        if (Array.isArray(res?.orders)) {
          setOrders(res.orders);
          writeLocalOrders(res.orders);
        }
      })
      .catch(() => {
        // Keep local fallback state if BE subscription routes are not yet deployed
      });
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated, selectedWeddingId]);

  useEffect(() => {
    const syncSub = () => setActiveSub(getActiveSubscription());
    window.addEventListener("everweb:subscription-updated", syncSub);
    return () =>
      window.removeEventListener("everweb:subscription-updated", syncSub);
  }, []);

  // Scroll to #pricing when navigated with hash or ?weddingId
  useEffect(() => {
    if (location.hash === "#pricing" || searchParams.get("weddingId")) {
      const el = document.getElementById("pricing");
      if (el) {
        setTimeout(() => el.scrollIntoView({ behavior: "smooth" }), 120);
      }
    }
  }, [location.hash, searchParams]);

  const selectedWedding = useMemo(
    () => weddings.find((w) => w.id === selectedWeddingId) || null,
    [weddings, selectedWeddingId]
  );

  const getWeddingLabel = useCallback(
    (weddingId) => {
      if (!weddingId) return t("Tài khoản mặc định", "Default account");
      const found = weddings.find((w) => w.id === weddingId);
      if (!found) return t("Sự kiện đã chọn", "Selected event");
      if (found.title) return found.title;
      if (found.groom_name && found.bride_name) {
        return `${found.groom_name} & ${found.bride_name}`;
      }
      return found.slug || found.id.slice(0, 8);
    },
    [weddings, t]
  );

  const getPlanDisplayName = useCallback(
    (planId) => {
      const found = plans.find((p) => p.id === planId);
      return found?.name || String(planId || "free").toUpperCase();
    },
    [plans]
  );

  const handleCopyPromo = (code) => {
    navigator.clipboard?.writeText(code);
    toast.success(
      t(
        `Đã sao chép mã ưu đãi ${code} (-${promoConfig.discountPercent}%)!`,
        `Copied promo code ${code} (-${promoConfig.discountPercent}%)!`
      )
    );
  };

  const createServerOrder = useCallback(
    async (plan, cycleId, promoCode, weddingIdValue) => {
      if (!isAuthenticated) {
        setCurrentOrder(null);
        return null;
      }
      setIsCreatingOrder(true);
      try {
        const order = await subscriptionApi.createOrder({
          planId: plan.id,
          cycleId,
          promoCode: promoCode || null,
          weddingId: weddingIdValue || null,
        });
        setCurrentOrder(order);
        if (order) {
          setOrders((prev) => {
            const next = [order, ...prev.filter((item) => item.id !== order.id)];
            writeLocalOrders(next);
            return next;
          });
        }
        return order;
      } catch (err) {
        setCurrentOrder(null);
        const status = err?.response?.status;
        if (status && status !== 404) {
          toast.error(
            extractApiError(
              err,
              t("Không thể tạo đơn hàng lúc này.", "Failed to create order.")
            ).message
          );
        }
        return null;
      } finally {
        setIsCreatingOrder(false);
      }
    },
    [isAuthenticated, toast, t]
  );

  const handleSelectPlan = async (plan) => {
    if (plan.id === "free") {
      if (isAuthenticated) {
        setActivatingFree(true);
        try {
          const remoteSub = await subscriptionApi.activateFreePlan({
            cycleId: billingCycle,
            weddingId: selectedWeddingId || null,
          });
          const nextSub = remoteSub || {
            planId: "free",
            planName: plan.name,
            cycleId: billingCycle,
            weddingId: selectedWeddingId || null,
            pricePaid: 0,
            status: "active",
            userEmail: user?.email || null,
          };
          saveActiveSubscription(nextSub);
          setActiveSub(nextSub);
          window.dispatchEvent(new Event("everweb:subscription-updated"));
          toast.success(
            t(
              "Đã kích hoạt Gói Cơ Bản miễn phí!",
              "Free Basic plan activated!"
            )
          );
          navigate(ROUTE_PATHS.EVENT_HUB, {
            state: selectedWedding ? { wedding: selectedWedding } : undefined,
          });
        } catch {
          const fallbackSub = {
            planId: "free",
            planName: plan.name,
            cycleId: billingCycle,
            weddingId: selectedWeddingId || null,
            pricePaid: 0,
            status: "active",
            userEmail: user?.email || null,
          };
          saveActiveSubscription(fallbackSub);
          setActiveSub(fallbackSub);
          window.dispatchEvent(new Event("everweb:subscription-updated"));
          toast.success(
            t(
              "Đã kích hoạt Gói Cơ Bản miễn phí!",
              "Free Basic plan activated!"
            )
          );
          navigate(ROUTE_PATHS.EVENT_HUB, {
            state: selectedWedding ? { wedding: selectedWedding } : undefined,
          });
        } finally {
          setActivatingFree(false);
        }
      } else if (onOpenDashboard) {
        onOpenDashboard();
      } else {
        navigate(ROUTE_PATHS.LOGIN);
      }
      return;
    }

    if (!isAuthenticated) {
      toast.info(
        t(
          "Vui lòng đăng nhập để tạo đơn nâng cấp gói dịch vụ.",
          "Please log in to create an upgrade order."
        )
      );
      navigate(ROUTE_PATHS.LOGIN, { state: { from: "/#pricing" } });
      return;
    }

    setPromoInput(promoConfig.code);
    setAppliedPromo(promoConfig.extraCodes[promoConfig.code]);
    setCheckoutPlan(plan);
    setCurrentOrder(null);
    await createServerOrder(
      plan,
      billingCycle,
      promoConfig.code,
      selectedWeddingId
    );
  };

  const handleOpenPendingOrder = (order) => {
    const targetPlan =
      plans.find((p) => p.id === order.plan_id) || plans[1] || plans[0];
    setCheckoutPlan(targetPlan);
    setCurrentOrder(order);
    if (order.cycle_id) setBillingCycle(order.cycle_id);
    if (order.wedding_id) setSelectedWeddingId(order.wedding_id);
    if (order.promo_code && promoConfig.extraCodes[order.promo_code]) {
      setPromoInput(order.promo_code);
      setAppliedPromo(promoConfig.extraCodes[order.promo_code]);
    } else {
      setPromoInput(order.promo_code || "");
      setAppliedPromo(null);
    }
  };

  const handleApplyPromoCode = async (e) => {
    e?.preventDefault();
    const normalized = promoInput.trim().toUpperCase();
    if (!normalized) {
      setAppliedPromo(null);
      toast.info(t("Đã bỏ mã giảm giá.", "Promo code removed."));
      if (checkoutPlan) {
        await createServerOrder(checkoutPlan, billingCycle, null, selectedWeddingId);
      }
      return;
    }
    const found = promoConfig.extraCodes[normalized];
    if (!found) {
      toast.error(
        t(
          `Mã "${normalized}" không hợp lệ. Thử dùng mã ${promoConfig.code} để giảm ${promoConfig.discountPercent}%!`,
          `Code "${normalized}" is invalid. Try ${promoConfig.code} for ${promoConfig.discountPercent}% off!`
        )
      );
      return;
    }
    setAppliedPromo(found);
    toast.success(
      t(
        `Đã áp dụng mã ${found.code} (${found.label})!`,
        `Applied code ${found.code} (${found.label})!`
      )
    );
    if (checkoutPlan) {
      await createServerOrder(
        checkoutPlan,
        billingCycle,
        found.code,
        selectedWeddingId
      );
    }
  };

  const handleChangeCheckoutWedding = async (nextWeddingId) => {
    setSelectedWeddingId(nextWeddingId);
    if (checkoutPlan) {
      await createServerOrder(
        checkoutPlan,
        billingCycle,
        appliedPromo?.code || null,
        nextWeddingId
      );
    }
  };

  const checkoutPricing = useMemo(() => {
    if (!checkoutPlan) return null;
    if (currentOrder) {
      const listPrice = Number(currentOrder.original_amount ?? 0);
      const finalPrice = Number(currentOrder.final_amount ?? 0);
      const transferNote =
        currentOrder.transfer_note ||
        `EVERWEDDING ${checkoutPlan.id.toUpperCase()} ${currentOrder.order_code || ""}`.trim();
      return {
        listPrice,
        discountPercent: Number(currentOrder.discount_percent ?? 0),
        finalPrice,
        savedAmount: Math.max(0, listPrice - finalPrice),
        transferNote,
        orderCode: currentOrder.order_code || null,
        qrUrl:
          currentOrder.qr_url ||
          `https://img.vietqr.io/image/VCB-1028472918-compact2.png?amount=${finalPrice}&addInfo=${encodeURIComponent(
            transferNote
          )}&accountName=${encodeURIComponent("EVERWEDDING VIETNAM")}`,
        isServerBacked: Boolean(currentOrder.id && !String(currentOrder.id).startsWith("local-")),
      };
    }

    const listPrice = getCyclePrice(checkoutPlan.basePrice, billingCycle);
    const discountPercent = appliedPromo?.discountPercent || 0;
    const finalPrice = calculateDiscountedPrice(listPrice, discountPercent);
    const savedAmount = Math.max(0, listPrice - finalPrice);
    const transferNote = `EVERWEDDING ${checkoutPlan.id.toUpperCase()} ${
      appliedPromo?.code || "STD"
    }`;
    const qrUrl = `https://img.vietqr.io/image/VCB-1028472918-compact2.png?amount=${finalPrice}&addInfo=${encodeURIComponent(
      transferNote
    )}&accountName=${encodeURIComponent("EVERWEDDING VIETNAM")}`;

    return {
      listPrice,
      discountPercent,
      finalPrice,
      savedAmount,
      transferNote,
      orderCode: null,
      qrUrl,
      isServerBacked: false,
    };
  }, [checkoutPlan, currentOrder, billingCycle, appliedPromo]);

  const handleConfirmUpgrade = async () => {
    if (!checkoutPlan || !checkoutPricing) return;
    setIsActivating(true);

    try {
      let savedSub = null;
      let confirmedOrder = null;

      if (
        isAuthenticated &&
        currentOrder?.id &&
        !String(currentOrder.id).startsWith("local-")
      ) {
        const res = await subscriptionApi.confirmOrderPayment(currentOrder.id);
        savedSub = res?.subscription || res;
        confirmedOrder = res?.order || null;
      }

      const nextSub = savedSub || {
        planId: checkoutPlan.id,
        planName: checkoutPlan.name,
        cycleId: billingCycle,
        weddingId: selectedWeddingId || null,
        promoCode: appliedPromo?.code || null,
        discountPercent: checkoutPricing.discountPercent,
        pricePaid: checkoutPricing.finalPrice,
        status: "active",
        userEmail: user?.email || null,
      };

      const orderRecord = confirmedOrder || {
        id: currentOrder?.id || `local-${Date.now()}`,
        order_code:
          checkoutPricing.orderCode ||
          `EW${String(Date.now()).slice(-8)}`,
        plan_id: checkoutPlan.id,
        cycle_id: billingCycle,
        wedding_id: selectedWeddingId || null,
        promo_code: appliedPromo?.code || null,
        discount_percent: checkoutPricing.discountPercent,
        original_amount: checkoutPricing.listPrice,
        final_amount: checkoutPricing.finalPrice,
        payment_method: "vietqr",
        transfer_note: checkoutPricing.transferNote,
        qr_url: checkoutPricing.qrUrl,
        status: "paid",
        paid_at: new Date().toISOString(),
        created_at: currentOrder?.created_at || new Date().toISOString(),
      };

      saveActiveSubscription(nextSub);
      setActiveSub(nextSub);
      setOrders((prev) => {
        const next = [
          orderRecord,
          ...prev.filter((item) => item.id !== orderRecord.id),
        ];
        writeLocalOrders(next);
        return next;
      });
      window.dispatchEvent(new Event("everweb:subscription-updated"));
      setCheckoutPlan(null);
      setCurrentOrder(null);
      toast.success(
        t(
          `Chúc mừng! Đã kích hoạt ${checkoutPlan.name} thành công.`,
          `Congratulations! ${checkoutPlan.name} has been activated.`
        )
      );
      if (isAuthenticated && checkoutPricing.isServerBacked) {
        syncSubscriptionFromServer(selectedWeddingId);
      }
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t(
            "Không thể xác nhận thanh toán lúc này. Vui lòng thử lại!",
            "Could not confirm payment right now. Please try again!"
          )
        ).message
      );
    } finally {
      setIsActivating(false);
    }
  };

  const pendingOrdersCount = useMemo(
    () => orders.filter((o) => getOrderStatusMeta(o.status).key === "pending").length,
    [orders]
  );

  const filteredOrders = useMemo(() => {
    if (orderFilter === "all") return orders;
    return orders.filter((o) => getOrderStatusMeta(o.status).key === orderFilter);
  }, [orders, orderFilter]);

  return (
    <section
      id="pricing"
      className="relative scroll-mt-28 py-20 sm:py-28 px-4 sm:px-8 lg:px-10 bg-[#FAF8F5] overflow-hidden border-t border-[#EAE3DB]"
    >
      {/* Background Glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-[860px] h-[420px] rounded-full bg-gradient-to-r from-[#3B52DE]/10 via-[#C5A059]/10 to-[#5239D8]/10 blur-3xl"
      />

      <div className="max-w-6xl mx-auto relative z-10">
        {/* Header + Seasonal Promo Badge */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.25 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="text-center max-w-3xl mx-auto space-y-4"
        >
          <div className="inline-flex items-center gap-2 rounded-full border border-[#3B52DE]/20 bg-white px-3.5 py-1.5 shadow-xs">
            <span className="inline-flex items-center gap-1 rounded-full bg-[#3446EB] px-2.5 py-0.5 text-[11px] font-bold text-white">
              <Sparkles className="w-3 h-3" />
              -{promoConfig.discountPercent}%
            </span>
            <span className="text-xs font-semibold text-[#231F1C]">
              {promoConfig.label} · {t("Mã:", "Code:")}
            </span>
            <button
              type="button"
              onClick={() => handleCopyPromo(promoConfig.code)}
              className="inline-flex items-center gap-1 rounded-md bg-[#F2EFE9] hover:bg-[#E7E0D5] px-2 py-0.5 font-mono-num text-xs font-bold text-[#3446EB] transition cursor-pointer"
              title={t("Nhấn để sao chép mã giảm giá 25%", "Click to copy 25% promo code")}
            >
              <span>{promoConfig.code}</span>
              <Copy className="w-3 h-3" />
            </button>
          </div>

          <h2 className="font-display text-4xl sm:text-5xl lg:text-6xl font-normal text-[#231F1C] tracking-tight leading-[1.1]">
            {language === "en" ? (
              <>
                A small investment for your{" "}
                <span className="italic text-[#C5A059]">perfect wedding day</span>
              </>
            ) : (
              <>
                Đầu tư nhỏ cho{" "}
                <span className="italic text-[#C5A059]">ngày trọng đại</span> hoàn
                hảo
              </>
            )}
          </h2>

          <p className="text-sm sm:text-base text-[#6B5E52] leading-relaxed max-w-2xl mx-auto">
            {t(
              "Thanh toán một lần duy nhất, không gia hạn ẩn. Dùng thử miễn phí toàn bộ luồng cơ bản trước khi nâng cấp bất kỳ lúc nào.",
              "Simple one-time payment with zero hidden renewals. Explore every core tool for free and upgrade anytime."
            )}
          </p>

          {/* Animated Billing Cycle Switcher */}
          <div className="pt-3 flex justify-center">
            <div className="inline-flex items-center p-1.5 rounded-full bg-white border border-[#EAE3DB] shadow-xs">
              {Object.values(billingCycles).map((cycle) => {
                const isActive = billingCycle === cycle.id;
                return (
                  <button
                    key={cycle.id}
                    type="button"
                    onClick={() => setBillingCycle(cycle.id)}
                    className={`relative px-4 sm:px-5 py-2 rounded-full text-xs sm:text-sm font-semibold transition-colors cursor-pointer ${
                      isActive
                        ? "text-white"
                        : "text-[#6B5E52] hover:text-[#231F1C]"
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="pricing-cycle-pill"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 34,
                        }}
                        className="absolute inset-0 rounded-full bg-[#231F1C] shadow-sm"
                      />
                    )}
                    <span className="relative z-10 flex items-center gap-1.5">
                      <span>{cycle.label}</span>
                      <span
                        className={`text-[10px] px-1.5 py-0.5 rounded-full font-medium ${
                          isActive
                            ? "bg-white/15 text-[#F5E6D3]"
                            : "bg-[#F6F4F0] text-[#8C7A68]"
                        }`}
                      >
                        {cycle.sublabel}
                      </span>
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </motion.div>

        {/* Active Subscription & Event Selector Bar (when signed in) */}
        {isAuthenticated && (
          <div className="mt-8 rounded-2xl border border-[#EAE3DB] bg-white px-4 py-3.5 sm:px-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-2 rounded-xl bg-[#FAF8F5] border border-[#EAE3DB] px-3 py-1.5">
                <CalendarHeart className="w-4 h-4 text-[#3446EB] shrink-0" />
                <span className="text-[11px] font-semibold text-[#6B5E52]">
                  {t("Sự kiện áp dụng:", "Target event:")}
                </span>
                {weddings.length > 0 ? (
                  <select
                    value={selectedWeddingId}
                    onChange={(e) => setSelectedWeddingId(e.target.value)}
                    className="bg-transparent text-xs font-bold text-[#231F1C] outline-none cursor-pointer max-w-[200px] truncate"
                  >
                    {weddings.map((w) => (
                      <option key={w.id} value={w.id}>
                        {w.title ||
                          (w.groom_name && w.bride_name
                            ? `${w.groom_name} & ${w.bride_name}`
                            : w.slug)}
                      </option>
                    ))}
                  </select>
                ) : (
                  <span className="text-xs font-medium text-[#8C7A68]">
                    {t("Chưa có sự kiện (sẽ gắn theo tài khoản)", "No events yet (account level)")}
                  </span>
                )}
              </div>

              <div className="inline-flex items-center gap-1.5 text-xs">
                <span className="text-[#6B5E52]">{t("Gói hiện tại:", "Active plan:")}</span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 font-bold text-emerald-700">
                  <CheckCircle2 className="w-3 h-3" />
                  {activeSub?.planName || getPlanDisplayName(activeSub?.planId || "free")}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowOrdersSection(true);
                  document
                    .getElementById("subscription-orders-panel")
                    ?.scrollIntoView({ behavior: "smooth", block: "center" });
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#DFD7CC] bg-[#FAF8F5] hover:bg-[#F2ECE4] px-3.5 py-1.5 text-xs font-bold text-[#231F1C] transition cursor-pointer"
              >
                <Receipt className="w-3.5 h-3.5 text-[#3446EB]" />
                <span>
                  {t("Đơn hàng kích hoạt", "Activation Orders")} ({orders.length})
                </span>
                {pendingOrdersCount > 0 && (
                  <span className="rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-extrabold text-white">
                    {pendingOrdersCount}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => syncSubscriptionFromServer(selectedWeddingId)}
                disabled={loadingOrders}
                className="inline-flex items-center justify-center rounded-full border border-[#EAE3DB] p-2 text-[#6B5E52] hover:bg-[#FAF8F5] hover:text-[#231F1C] disabled:opacity-50 transition cursor-pointer"
                title={t("Làm mới trạng thái gói & đơn hàng", "Refresh plan & order status")}
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${loadingOrders ? "animate-spin" : ""}`}
                />
              </button>
            </div>
          </div>
        )}

        {/* 3 Pricing Tier Cards */}
        <div className="mt-10 grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-7 items-stretch">
          {plans.map((plan, index) => {
            const cyclePrice = getCyclePrice(plan.basePrice, billingCycle);
            const finalPrice = calculateDiscountedPrice(
              cyclePrice,
              plan.basePrice > 0 ? promoConfig.discountPercent : 0
            );
            const saved = Math.max(0, cyclePrice - finalPrice);
            const isCurrentPlan = activeSub?.planId === plan.id;

            return (
              <motion.div
                key={plan.id}
                initial={{ opacity: 0, y: 28 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{
                  duration: 0.5,
                  delay: index * 0.1,
                  ease: "easeOut",
                }}
                whileHover={{ y: -6 }}
                className={`relative flex flex-col rounded-3xl p-7 sm:p-8 transition-shadow duration-300 ${
                  plan.popular
                    ? "bg-[#1F1A17] text-white shadow-2xl ring-2 ring-[#3B52DE]/80"
                    : "bg-white text-[#231F1C] border border-[#EAE3DB] shadow-sm hover:shadow-xl"
                }`}
              >
                {/* Floating Popular / Active Badge */}
                <div className="flex items-center justify-between gap-2 mb-4">
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-flex items-center justify-center w-9 h-9 rounded-2xl ${
                        plan.popular
                          ? "bg-[#3B52DE] text-white"
                          : plan.id === "vip"
                          ? "bg-[#C5A059]/15 text-[#9F7B34]"
                          : "bg-[#F6F4F0] text-[#6B5E52]"
                      }`}
                    >
                      {plan.id === "vip" ? (
                        <Crown className="w-4 h-4" />
                      ) : plan.popular ? (
                        <Zap className="w-4 h-4" />
                      ) : (
                        <Gift className="w-4 h-4" />
                      )}
                    </span>
                    <div>
                      <h3 className="text-lg font-bold tracking-tight">
                        {plan.name}
                      </h3>
                    </div>
                  </div>

                  {isCurrentPlan ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 text-emerald-500 border border-emerald-500/30 px-2.5 py-1 text-[11px] font-bold">
                      <CheckCircle2 className="w-3 h-3" />
                      {t("Đang dùng", "Active")}
                    </span>
                  ) : plan.badge ? (
                    <span
                      className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                        plan.popular
                          ? "bg-gradient-to-r from-[#3B52DE] to-[#6366F1] text-white shadow-md"
                          : "bg-[#FBF6EC] text-[#9F7B34] border border-[#C5A059]/30"
                      }`}
                    >
                      {plan.badge}
                    </span>
                  ) : null}
                </div>

                <p
                  className={`text-xs leading-relaxed min-h-[34px] ${
                    plan.popular ? "text-stone-300" : "text-[#6B5E52]"
                  }`}
                >
                  {plan.tagline}
                </p>

                {/* Animated Price Block */}
                <div
                  className={`my-6 pb-6 border-b ${
                    plan.popular ? "border-white/15" : "border-[#F0EAE1]"
                  }`}
                >
                  <AnimatePresence mode="wait">
                    <motion.div
                      key={`${plan.id}-${billingCycle}`}
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                    >
                      {plan.basePrice === 0 ? (
                        <div className="flex items-baseline gap-2">
                          <span className="font-mono-num text-4xl font-extrabold tracking-tight">
                            {t("0đ", "$0")}
                          </span>
                          <span
                            className={`text-xs ${
                              plan.popular ? "text-stone-400" : "text-[#8C7A68]"
                            }`}
                          >
                            {t(
                              "/ dùng thử không giới hạn thời gian",
                              "/ free forever trial"
                            )}
                          </span>
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`font-mono-num text-sm line-through ${
                                plan.popular
                                  ? "text-stone-400"
                                  : "text-[#8C7A68]"
                              }`}
                            >
                              {formatVnd(cyclePrice)}
                            </span>
                            <span className="inline-flex items-center gap-0.5 rounded-full bg-rose-500/15 text-rose-400 px-2 py-0.5 text-[11px] font-bold">
                              <Tag className="w-2.5 h-2.5" />-
                              {promoConfig.discountPercent}%
                            </span>
                          </div>
                          <div className="flex items-baseline gap-2">
                            <span className="font-mono-num text-4xl font-extrabold tracking-tight">
                              {formatVnd(finalPrice)}
                            </span>
                            <span
                              className={`text-xs ${
                                plan.popular
                                  ? "text-stone-300"
                                  : "text-[#6B5E52]"
                              }`}
                            >
                              /{" "}
                              {billingCycle === BILLING_CYCLES.EVENT.id
                                ? t("1 sự kiện", "per event")
                                : t("vĩnh viễn", "lifetime")}
                            </span>
                          </div>
                          <p
                            className={`text-[11px] font-medium ${
                              plan.popular
                                ? "text-emerald-300"
                                : "text-emerald-700"
                            }`}
                          >
                            {t(
                              `Tiết kiệm ngay ${formatVnd(saved)} với mã ${promoConfig.code}`,
                              `Save ${formatVnd(saved)} with code ${promoConfig.code}`
                            )}
                          </p>
                        </div>
                      )}
                    </motion.div>
                  </AnimatePresence>
                </div>

                {/* Highlights */}
                <ul className="space-y-3 text-xs sm:text-[13px] flex-1">
                  {plan.highlights.map((item, idx) => (
                    <li key={idx} className="flex items-start gap-2.5">
                      <span
                        className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full ${
                          plan.popular
                            ? "bg-[#3B52DE]/30 text-indigo-300"
                            : plan.id === "vip"
                            ? "bg-[#C5A059]/20 text-[#9F7B34]"
                            : "bg-[#F2EFE9] text-[#6B5E52]"
                        }`}
                      >
                        <Check className="w-2.5 h-2.5 stroke-[3]" />
                      </span>
                      <span
                        className={
                          plan.popular ? "text-stone-200" : "text-[#3D352E]"
                        }
                      >
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>

                {/* CTA Button */}
                <div className="mt-8 pt-2">
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.97 }}
                    disabled={plan.id === "free" && activatingFree}
                    onClick={() => handleSelectPlan(plan)}
                    className={`w-full rounded-2xl py-3.5 px-5 text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition cursor-pointer shadow-sm disabled:opacity-60 ${
                      plan.popular
                        ? "bg-[#3446EB] hover:bg-[#2939D6] text-white shadow-indigo-900/40 shadow-lg"
                        : plan.id === "vip"
                        ? "bg-[#231F1C] hover:bg-black text-white"
                        : "bg-[#F4F0EA] hover:bg-[#EAE3DB] text-[#231F1C]"
                    }`}
                  >
                    <span>
                      {plan.id === "free" && activatingFree
                        ? t("Đang kích hoạt...", "Activating...")
                        : isCurrentPlan
                        ? plan.id === "free"
                          ? t("Vào Trung tâm sự kiện", "Open Event Hub")
                          : t("Gia hạn / Đổi chu kỳ", "Renew / Switch cycle")
                        : plan.ctaText}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            );
          })}
        </div>

        {/* Subscription & Order Activation Tracker Panel (when authenticated) */}
        {isAuthenticated && (
          <div
            id="subscription-orders-panel"
            className="mt-12 rounded-3xl border border-[#EAE3DB] bg-white p-5 sm:p-7 shadow-xs"
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-2xl bg-[#3446EB]/10 text-[#3446EB]">
                  <Receipt className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#231F1C]">
                    {t(
                      "Theo dõi đơn hàng & kích hoạt gói dịch vụ",
                      "Subscription Orders & Activation Tracker"
                    )}
                  </h3>
                  <p className="text-xs text-[#6B5E52]">
                    {t(
                      "Theo dõi trạng thái chuyển khoản VietQR, mã đơn hàng và kích hoạt gói theo từng sự kiện.",
                      "Track VietQR transfer status, order codes, and plan activation per event."
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {[
                  { key: "all", label: t("Tất cả", "All") },
                  { key: "pending", label: t("Chờ thanh toán", "Pending") },
                  { key: "paid", label: t("Đã thanh toán", "Paid") },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => setOrderFilter(tab.key)}
                    className={`rounded-full px-3 py-1 text-xs font-semibold transition cursor-pointer ${
                      orderFilter === tab.key
                        ? "bg-[#231F1C] text-white"
                        : "border border-[#EAE3DB] bg-[#FAF8F5] text-[#6B5E52] hover:text-[#231F1C]"
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
                <button
                  type="button"
                  onClick={() => setShowOrdersSection((prev) => !prev)}
                  className="rounded-full border border-[#EAE3DB] p-1.5 text-[#6B5E52] hover:bg-[#FAF8F5] cursor-pointer"
                  aria-label={t("Thu gọn / Mở rộng", "Toggle orders panel")}
                >
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      showOrdersSection ? "rotate-180" : ""
                    }`}
                  />
                </button>
              </div>
            </div>

            {showOrdersSection && (
              <div className="mt-5">
                {loadingOrders && orders.length === 0 ? (
                  <div className="flex items-center justify-center py-8 text-xs text-[#6B5E52] gap-2">
                    <Loader2 className="w-4 h-4 animate-spin text-[#3446EB]" />
                    <span>{t("Đang đồng bộ danh sách đơn hàng...", "Syncing your orders...")}</span>
                  </div>
                ) : filteredOrders.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-[#DFD7CC] bg-[#FAF8F5] py-8 px-4 text-center text-xs text-[#6B5E52]">
                    {orders.length === 0
                      ? t(
                          "Bạn chưa có đơn hàng nâng cấp nào. Hãy chọn gói Pro hoặc VIP phía trên để tạo mã VietQR thanh toán.",
                          "No upgrade orders yet. Pick a Pro or VIP plan above to generate a VietQR checkout order."
                        )
                      : t(
                          "Không có đơn hàng nào khớp với trạng thái đang lọc.",
                          "No orders match the selected status filter."
                        )}
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-[700px] border-collapse text-left text-xs">
                      <thead>
                        <tr className="border-b border-[#EAE3DB] text-[11px] font-bold text-[#8C7A68]">
                          <th className="py-2.5 pr-3">{t("Mã đơn hàng", "Order Code")}</th>
                          <th className="px-2.5 py-2.5">{t("Gói & Chu kỳ", "Plan & Cycle")}</th>
                          <th className="px-2.5 py-2.5">{t("Sự kiện áp dụng", "Event")}</th>
                          <th className="px-2.5 py-2.5 text-right">{t("Số tiền", "Amount")}</th>
                          <th className="px-2.5 py-2.5 text-center">{t("Trạng thái", "Status")}</th>
                          <th className="px-2.5 py-2.5">{t("Thời gian", "Time")}</th>
                          <th className="py-2.5 pl-2.5 text-right">{t("Thao tác", "Action")}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#F3EEE7]">
                        {filteredOrders.map((order) => {
                          const statusMeta = getOrderStatusMeta(order.status, isEnglish);
                          const cycleLabel =
                            Object.values(billingCycles).find(
                              (c) => c.id === order.cycle_id
                            )?.label || order.cycle_id || "—";
                          return (
                            <tr
                              key={order.id || order.order_code}
                              className="hover:bg-[#FAF8F5]/70 transition"
                            >
                              <td className="py-3 pr-3 font-mono-num font-bold text-[#231F1C]">
                                {order.order_code || "—"}
                              </td>
                              <td className="px-2.5 py-3">
                                <p className="font-bold text-[#231F1C]">
                                  {getPlanDisplayName(order.plan_id)}
                                </p>
                                <p className="text-[11px] text-[#6B5E52]">
                                  {cycleLabel}
                                  {order.promo_code ? ` · ${order.promo_code}` : ""}
                                </p>
                              </td>
                              <td className="px-2.5 py-3 text-[#6B5E52] max-w-[180px] truncate">
                                {getWeddingLabel(order.wedding_id)}
                              </td>
                              <td className="px-2.5 py-3 text-right font-mono-num">
                                <p className="font-bold text-[#231F1C]">
                                  {formatVnd(Number(order.final_amount || 0))}
                                </p>
                                {Number(order.discount_percent || 0) > 0 && (
                                  <p className="text-[10px] text-emerald-700 font-semibold">
                                    -{order.discount_percent}%
                                  </p>
                                )}
                              </td>
                              <td className="px-2.5 py-3 text-center whitespace-nowrap">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[10px] font-bold ${statusMeta.badge}`}
                                >
                                  {statusMeta.key === "paid" ? (
                                    <CheckCircle2 className="w-3 h-3" />
                                  ) : (
                                    <Clock className="w-3 h-3" />
                                  )}
                                  {statusMeta.label}
                                </span>
                              </td>
                              <td className="px-2.5 py-3 text-[11px] text-[#6B5E52] whitespace-nowrap">
                                {formatDateTime(
                                  order.paid_at || order.created_at,
                                  isEnglish
                                )}
                              </td>
                              <td className="py-3 pl-2.5 text-right whitespace-nowrap">
                                {statusMeta.key === "pending" ? (
                                  <button
                                    type="button"
                                    onClick={() => handleOpenPendingOrder(order)}
                                    className="inline-flex items-center gap-1 rounded-full bg-[#3446EB] hover:bg-[#2939D6] px-3 py-1 text-[11px] font-bold text-white transition cursor-pointer"
                                  >
                                    <QrCode className="w-3 h-3" />
                                    {t("Thanh toán / Xác nhận", "Pay / Confirm")}
                                  </button>
                                ) : (
                                  <span className="text-[11px] font-semibold text-emerald-700">
                                    {t("Đã kích hoạt", "Activated")}
                                  </span>
                                )}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Toggle Feature Comparison Table */}
        <div className="mt-12 text-center">
          <button
            type="button"
            onClick={() => setShowComparison((prev) => !prev)}
            className="inline-flex items-center gap-2 rounded-full border border-[#DFD7CC] bg-white hover:bg-[#F6F4F0] px-6 py-3 text-xs sm:text-sm font-bold text-[#231F1C] shadow-xs transition cursor-pointer"
          >
            <span>
              {showComparison
                ? t("Thu gọn bảng so sánh chi tiết", "Hide full feature comparison")
                : t(
                    "Xem bảng so sánh chi tiết toàn bộ tính năng",
                    "Compare all plan features"
                  )}
            </span>
            <ChevronDown
              className={`w-4 h-4 transition-transform duration-300 ${
                showComparison ? "rotate-180" : ""
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {showComparison && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.32, ease: "easeInOut" }}
                className="overflow-hidden mt-6 text-left"
              >
                <div className="rounded-3xl border border-[#EAE3DB] bg-white shadow-sm overflow-x-auto">
                  <table className="w-full min-w-[640px] border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-[#EAE3DB] bg-[#FAF8F5]">
                        <th className="py-4 px-5 font-bold text-[#231F1C] w-[46%]">
                          {t("Tính năng hệ thống EverWedding", "EverWedding Features")}
                        </th>
                        <th className="py-4 px-4 text-center font-bold text-[#6B5E52]">
                          {plans[0].name}
                        </th>
                        <th className="py-4 px-4 text-center font-bold text-[#3446EB]">
                          {plans[1].name}
                        </th>
                        <th className="py-4 px-4 text-center font-bold text-[#9F7B34]">
                          {plans[2].name}
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {comparisonGroups.map((group) => (
                        <GroupRows key={group.category} group={group} />
                      ))}
                    </tbody>
                  </table>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Trust Bar + FAQ */}
        <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-5 rounded-3xl bg-white border border-[#EAE3DB] p-6 sm:p-8 space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full bg-emerald-50 text-emerald-700 px-3 py-1 text-xs font-bold">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {t(
                  "Cam kết minh bạch từ EverWedding",
                  "Transparent pricing by EverWedding"
                )}
              </span>
            </div>
            <h3 className="font-display text-3xl text-[#231F1C] leading-snug">
              {t("Câu hỏi thường gặp về Bảng giá", "Pricing Frequently Asked Questions")}
            </h3>
            <p className="text-xs sm:text-sm text-[#6B5E52] leading-relaxed">
              {t(
                "Mọi thay đổi gói dịch vụ đều đồng bộ tức thì với sự kiện cưới của bạn trên Hub, Website cưới và Thiệp mời số — không bao giờ làm mất dữ liệu khách mời đã nhập.",
                "Every plan upgrade syncs instantly across your Event Hub, Wedding Website, and Digital Invitations—never losing a single guest record."
              )}
            </p>
            <div className="pt-2 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.INVITATION + "?view=true")}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#FAF8F5] hover:bg-[#F0EAE1] border border-[#EAE3DB] px-3.5 py-2 text-xs font-semibold text-[#231F1C] transition cursor-pointer"
              >
                <span>
                  {t(
                    "Xem thử Thiệp số mẫu N00",
                    "Preview sample N00 digital invite"
                  )}
                </span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 space-y-3">
            {faqs.map((faq, idx) => {
              const isOpen = openFaqIdx === idx;
              return (
                <div
                  key={idx}
                  className="rounded-2xl border border-[#EAE3DB] bg-white overflow-hidden transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => setOpenFaqIdx(isOpen ? -1 : idx)}
                    className="w-full flex items-center justify-between gap-4 px-5 py-4 text-left text-xs sm:text-sm font-bold text-[#231F1C] hover:bg-[#FAF8F5] transition cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-4 h-4 shrink-0 text-[#8C7A68] transition-transform duration-200 ${
                        isOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>
                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        transition={{ duration: 0.24 }}
                        className="overflow-hidden"
                      >
                        <div className="px-5 pb-4 text-xs sm:text-sm text-[#6B5E52] leading-relaxed border-t border-[#F4EFE8] pt-3">
                          {faq.a}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Checkout & VietQR Upgrade Modal */}
      <Modal
        isOpen={Boolean(checkoutPlan)}
        onClose={() => !isActivating && setCheckoutPlan(null)}
        title={t(
          `Nâng cấp ${checkoutPlan?.name || ""}`,
          `Upgrade to ${checkoutPlan?.name || ""}`
        )}
        size="lg"
      >
        {checkoutPlan && checkoutPricing && (
          <div className="space-y-4 text-xs text-stone-700">
            {/* Summary Card */}
            <div className="p-4 rounded-2xl bg-[#FAF8F5] border border-[#EAE3DB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#8C7A68]">
                  {t("Gói dịch vụ đã chọn", "Selected plan")}
                </p>
                <p className="text-base font-bold text-[#231F1C] mt-0.5">
                  {checkoutPlan.name} ·{" "}
                  <span className="text-[#3446EB]">
                    {
                      Object.values(billingCycles).find(
                        (c) => c.id === billingCycle
                      )?.label
                    }
                  </span>
                </p>
                {checkoutPricing.orderCode && (
                  <p className="mt-1 text-[11px] text-stone-500">
                    {t("Mã đơn hàng:", "Order code:")}{" "}
                    <strong className="font-mono-num text-[#231F1C]">
                      {checkoutPricing.orderCode}
                    </strong>
                  </p>
                )}
              </div>
              <div className="text-left sm:text-right">
                {checkoutPricing.savedAmount > 0 && (
                  <p className="font-mono-num text-xs line-through text-stone-400">
                    {formatVnd(checkoutPricing.listPrice)}
                  </p>
                )}
                <p className="font-mono-num text-2xl font-extrabold text-[#3446EB]">
                  {formatVnd(checkoutPricing.finalPrice)}
                </p>
              </div>
            </div>

            {/* Event selector inside checkout */}
            {weddings.length > 0 && (
              <div className="p-3.5 rounded-2xl border border-[#EAE3DB] bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <label className="font-bold text-stone-800 flex items-center gap-1.5">
                  <CalendarHeart className="w-3.5 h-3.5 text-[#3446EB]" />
                  <span>{t("Sự kiện áp dụng gói:", "Apply plan to event:")}</span>
                </label>
                <select
                  value={selectedWeddingId}
                  onChange={(e) => handleChangeCheckoutWedding(e.target.value)}
                  disabled={isCreatingOrder || isActivating}
                  className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-xs font-semibold text-stone-900 outline-none focus:border-[#3446EB]"
                >
                  {weddings.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.title ||
                        (w.groom_name && w.bride_name
                          ? `${w.groom_name} & ${w.bride_name}`
                          : w.slug)}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Promo Code Form */}
            <form
              onSubmit={handleApplyPromoCode}
              className="p-3.5 rounded-2xl border border-[#EAE3DB] bg-white space-y-2"
            >
              <label className="font-bold text-stone-800 flex items-center gap-1.5">
                <Tag className="w-3.5 h-3.5 text-[#3446EB]" />
                <span>{t("Mã ưu đãi mùa cưới:", "Wedding promo code:")}</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={promoInput}
                  onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                  placeholder={t("Nhập mã (VD: MUACUOI25)", "Enter code (e.g. MUACUOI25)")}
                  className="flex-1 rounded-xl border border-stone-300 px-3 py-2 text-xs font-mono-num font-bold uppercase text-stone-900 outline-none focus:border-[#3446EB]"
                />
                <button
                  type="submit"
                  disabled={isCreatingOrder}
                  className="rounded-xl bg-[#231F1C] hover:bg-black disabled:opacity-60 text-white px-4 py-2 font-bold cursor-pointer transition"
                >
                  {t("Áp dụng", "Apply")}
                </button>
              </div>
              {appliedPromo && (
                <p className="text-[11px] text-emerald-700 font-semibold">
                  {t(
                    `Đang áp dụng ${appliedPromo.code}: Giảm ${appliedPromo.discountPercent}% (Tiết kiệm ${formatVnd(checkoutPricing.savedAmount)})`,
                    `Applied ${appliedPromo.code}: ${appliedPromo.discountPercent}% off (Save ${formatVnd(checkoutPricing.savedAmount)})`
                  )}
                </p>
              )}
            </form>

            {/* VietQR Payment Block */}
            <div className="p-4 rounded-2xl border border-[#EAE3DB] bg-white text-center space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-[#3446EB]">
                <QrCode className="w-3.5 h-3.5" />
                <span>
                  {t(
                    "Quét mã VietQR để thanh toán nhanh",
                    "Scan VietQR for instant payment"
                  )}
                </span>
              </div>
              <div className="inline-flex items-center justify-center p-3 rounded-2xl bg-[#FAF8F5] border border-[#EAE3DB] min-w-[200px] min-h-[200px]">
                {isCreatingOrder ? (
                  <div className="flex flex-col items-center gap-2 text-stone-500">
                    <Loader2 className="w-6 h-6 animate-spin text-[#3446EB]" />
                    <span className="text-[11px]">
                      {t("Đang tạo đơn hàng & mã VietQR...", "Generating order & VietQR...")}
                    </span>
                  </div>
                ) : (
                  <img
                    src={checkoutPricing.qrUrl}
                    alt="Mã VietQR thanh toán EverWedding"
                    className="w-44 h-44 object-contain mx-auto rounded-lg bg-white p-1.5"
                  />
                )}
              </div>
              <div className="text-[11px] text-stone-600 space-y-1">
                <p>
                  {t("Số tiền:", "Amount:")}{" "}
                  <strong className="font-mono-num text-stone-900">
                    {formatVnd(checkoutPricing.finalPrice)}
                  </strong>{" "}
                  · {t("Nội dung CK:", "Transfer note:")}{" "}
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard?.writeText(
                        checkoutPricing.transferNote
                      );
                      toast.success(
                        t(
                          "Đã sao chép nội dung chuyển khoản!",
                          "Transfer note copied!"
                        )
                      );
                    }}
                    className="font-mono-num font-bold text-[#3446EB] hover:underline cursor-pointer"
                  >
                    {checkoutPricing.transferNote}
                  </button>
                </p>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row justify-end gap-2 pt-1">
              <button
                type="button"
                disabled={isActivating}
                onClick={() => setCheckoutPlan(null)}
                className="rounded-xl border border-stone-200 px-4 py-2.5 font-semibold text-stone-600 hover:bg-stone-50 transition cursor-pointer"
              >
                {t("Để sau", "Maybe later")}
              </button>
              <button
                type="button"
                disabled={isActivating || isCreatingOrder}
                onClick={handleConfirmUpgrade}
                className="rounded-xl bg-[#3446EB] hover:bg-[#2939D6] disabled:opacity-60 text-white px-5 py-2.5 font-bold shadow-md transition cursor-pointer inline-flex items-center justify-center gap-2"
              >
                {isActivating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4" />
                )}
                <span>
                  {isActivating
                    ? t("Đang kích hoạt gói...", "Activating plan...")
                    : t(
                        "Xác nhận đã chuyển khoản & Kích hoạt ngay",
                        "Confirm transfer & Activate now"
                      )}
                </span>
              </button>
            </div>
          </div>
        )}
      </Modal>
    </section>
  );
}

function GroupRows({ group }) {
  return (
    <>
      <tr className="bg-[#FAF8F5]/70 border-b border-[#EAE3DB]">
        <td
          colSpan={4}
          className="py-2.5 px-5 text-[11px] font-bold uppercase tracking-wider text-[#8C7A68]"
        >
          {group.category}
        </td>
      </tr>
      {group.rows.map((row) => (
        <tr
          key={row.label}
          className="border-b border-[#F3EEE7] last:border-b-0 hover:bg-[#FAF8F5]/50 transition-colors"
        >
          <td className="py-3.5 px-5 font-medium text-[#231F1C]">
            {row.label}
          </td>
          <ComparisonCell value={row.free} />
          <ComparisonCell value={row.pro} highlight />
          <ComparisonCell value={row.vip} />
        </tr>
      ))}
    </>
  );
}

function ComparisonCell({ value, highlight = false }) {
  if (typeof value === "boolean") {
    return (
      <td className="py-3.5 px-4 text-center">
        {value ? (
          <span
            className={`inline-flex h-5 w-5 items-center justify-center rounded-full ${
              highlight
                ? "bg-[#3446EB]/15 text-[#3446EB]"
                : "bg-emerald-100 text-emerald-700"
            }`}
          >
            <Check className="w-3.5 h-3.5 stroke-[2.5]" />
          </span>
        ) : (
          <span className="inline-flex h-5 w-5 items-center justify-center text-stone-300">
            <Minus className="w-3.5 h-3.5" />
          </span>
        )}
      </td>
    );
  }
  return (
    <td
      className={`py-3.5 px-4 text-center text-xs font-semibold ${
        highlight ? "text-[#3446EB]" : "text-[#6B5E52]"
      }`}
    >
      {value}
    </td>
  );
}
