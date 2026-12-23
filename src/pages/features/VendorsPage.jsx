import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  Bell,
  BellRing,
  Briefcase,
  Building2,
  CalendarClock,
  Camera,
  Car,
  CheckCircle2,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  FolderPlus,
  Gem,
  Loader2,
  Mail,
  MapPin,
  Music,
  Pencil,
  Phone,
  Plus,
  RefreshCw,
  Search,
  Shirt,
  Sparkles,
  Trash2,
  Upload,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import budgetApi from "../../services/budgetApi";
import uploadApi from "../../services/uploadApi";
import vendorApi from "../../services/vendorApi";
import {
  formatMoneyInput,
  formatVnd,
  parseMoneyInput,
} from "../../utils/budgetHelpers";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";
import {
  CATEGORY_ICON_OPTIONS,
  CONTRACT_STATUS_LIST,
  CONTRACT_STATUS_META,
  PAYMENT_STATUS_META,
  URGENCY_META,
  VENDOR_STATUS_LIST,
  VENDOR_STATUS_META,
  formatDueCountdown,
  formatVendorDate,
  getCategoryDisplayName,
} from "./vendors/constants";

const ICON_COMPONENTS = {
  utensils: UtensilsCrossed,
  sparkles: Sparkles,
  camera: Camera,
  shirt: Shirt,
  music: Music,
  mail: Mail,
  car: Car,
  gem: Gem,
  briefcase: Briefcase,
};

function CategoryIcon({ icon, size = 14, className = "" }) {
  const IconComp = ICON_COMPONENTS[icon] || Building2;
  return <IconComp size={size} className={className} />;
}

const EMPTY_VENDOR_FORM = {
  name: "",
  service_category_id: "",
  phone: "",
  email: "",
  address: "",
  status: "considering",
  note: "",
  // Optional inline contract fields when adding vendor
  includeContract: false,
  contract_code: "",
  contact_person: "",
  contract_value: "",
  deposit_amount: "",
  deposit_due_date: "",
  final_due_date: "",
  contract_url: "",
  contract_status: "negotiating",
};

const EMPTY_CONTRACT_FORM = {
  contract_code: "",
  signed_date: "",
  contract_value: "",
  deposit_amount: "",
  deposit_due_date: "",
  final_due_date: "",
  contract_url: "",
  contact_person: "",
  terms: "",
  status: "negotiating",
};

const EMPTY_PAYMENT_FORM = {
  category_id: "",
  title: "",
  estimated_amount: "",
  actual_amount: "",
  paid_amount: "",
  due_date: "",
  payment_status: "unpaid",
};

export default function VendorsPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();
  const weddingId = wedding?.id;

  // Data from real BE APIs (/api/vendors/* & /api/budgets/categories)
  const [categories, setCategories] = useState([]);
  const [vendors, setVendors] = useState([]);
  const [summary, setSummary] = useState(null);
  const [reminderData, setReminderData] = useState(null);
  const [budgetCategories, setBudgetCategories] = useState([]);

  const [isLoading, setIsLoading] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [isUploadingContract, setIsUploadingContract] = useState(false);
  const [isNotifying, setIsNotifying] = useState(false);
  const [loadError, setLoadError] = useState("");

  // Filters & navigation state
  const [selectedCategoryId, setSelectedCategoryId] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [reminderDays, setReminderDays] = useState(14);
  const [isReminderPanelOpen, setIsReminderPanelOpen] = useState(false);

  // Modals
  const [isVendorModalOpen, setIsVendorModalOpen] = useState(false);
  const [editingVendor, setEditingVendor] = useState(null);
  const [vendorForm, setVendorForm] = useState(EMPTY_VENDOR_FORM);

  const [contractVendor, setContractVendor] = useState(null);
  const [contractForm, setContractForm] = useState(EMPTY_CONTRACT_FORM);

  const [paymentVendor, setPaymentVendor] = useState(null);
  const [editingPayment, setEditingPayment] = useState(null);
  const [paymentForm, setPaymentForm] = useState(EMPTY_PAYMENT_FORM);

  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [newCategoryIcon, setNewCategoryIcon] = useState("briefcase");

  const contractFileInputRef = useRef(null);
  const vendorContractFileInputRef = useRef(null);

  const fetchAllData = useCallback(
    async ({ silent = false } = {}) => {
      if (!weddingId) return;
      if (!silent) setIsLoading(true);
      setLoadError("");
      try {
        const [catsRes, vendorsRes, summaryRes, remindersRes, budgetCatsRes] =
          await Promise.all([
            vendorApi.getServiceCategories(),
            vendorApi.getVendors(weddingId, { limit: 100 }),
            vendorApi.getVendorSummary(weddingId),
            vendorApi.getPaymentReminders(weddingId, {
              days: reminderDays,
              include_overdue: true,
            }),
            budgetApi.getCategories(weddingId).catch(() => []),
          ]);

        setCategories(Array.isArray(catsRes) ? catsRes : []);
        setVendors(Array.isArray(vendorsRes?.items) ? vendorsRes.items : []);
        setSummary(summaryRes || null);
        setReminderData(remindersRes || null);
        setBudgetCategories(Array.isArray(budgetCatsRes) ? budgetCatsRes : []);
      } catch (err) {
        const apiErr = extractApiError(
          err,
          t(
            "Không thể tải dữ liệu danh bạ nhà cung cấp.",
            "Could not load vendors directory data."
          )
        );
        setLoadError(apiErr.message);
        if (!silent) toast.error(apiErr.message);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [weddingId, reminderDays, t, toast]
  );

  useEffect(() => {
    if (!weddingId) return undefined;
    let cancelled = false;
    Promise.all([
      vendorApi.getServiceCategories(),
      vendorApi.getVendors(weddingId, { limit: 100 }),
      vendorApi.getVendorSummary(weddingId),
      vendorApi.getPaymentReminders(weddingId, {
        days: reminderDays,
        include_overdue: true,
      }),
      budgetApi.getCategories(weddingId).catch(() => []),
    ])
      .then(([catsRes, vendorsRes, summaryRes, remindersRes, budgetCatsRes]) => {
        if (cancelled) return;
        setCategories(Array.isArray(catsRes) ? catsRes : []);
        setVendors(Array.isArray(vendorsRes?.items) ? vendorsRes.items : []);
        setSummary(summaryRes || null);
        setReminderData(remindersRes || null);
        setBudgetCategories(Array.isArray(budgetCatsRes) ? budgetCatsRes : []);
        setLoadError("");
      })
      .catch((err) => {
        if (cancelled) return;
        const apiErr = extractApiError(
          err,
          t(
            "Không thể tải dữ liệu danh bạ nhà cung cấp.",
            "Could not load vendors directory data."
          )
        );
        setLoadError(apiErr.message);
      });

    return () => {
      cancelled = true;
    };
  }, [weddingId, reminderDays, t]);

  // Derived category counts & filtered vendors
  const categoryCountMap = useMemo(() => {
    const map = {};
    for (const v of vendors) {
      const catId = v.service_category_id || "__none__";
      map[catId] = (map[catId] || 0) + 1;
    }
    return map;
  }, [vendors]);

  const filteredVendors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return vendors.filter((v) => {
      if (selectedCategoryId !== "all") {
        if (selectedCategoryId === "__none__") {
          if (v.service_category_id) return false;
        } else if (v.service_category_id !== selectedCategoryId) {
          return false;
        }
      }
      if (selectedStatus !== "all" && v.status !== selectedStatus) {
        return false;
      }
      if (q) {
        const haystack = [
          v.name,
          v.phone,
          v.email,
          v.address,
          v.note,
          v.service_categories?.name,
          v.contract?.contract_code,
          v.contract?.contact_person,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [vendors, selectedCategoryId, selectedStatus, searchQuery]);

  const reminders = useMemo(
    () => (Array.isArray(reminderData?.reminders) ? reminderData.reminders : []),
    [reminderData]
  );

  const urgentReminderCount = useMemo(
    () =>
      (reminderData?.overdueCount || 0) +
      (reminderData?.dueTodayCount || 0) +
      (reminderData?.urgentCount || 0),
    [reminderData]
  );

  const totalReminderCount = reminderData?.totalReminders ?? reminders.length;

  const activePaymentVendor = useMemo(
    () =>
      paymentVendor
        ? vendors.find((v) => v.id === paymentVendor.id) || paymentVendor
        : null,
    [paymentVendor, vendors]
  );

  // =========================================================================
  // HANDLERS: UPLOAD HỢP ĐỒNG / BÁO GIÁ (CLOUDINARY)
  // =========================================================================
  const handleUploadContractImage = async (file, onUrlReady) => {
    if (!file) return;
    const allowedTypes = ["image/jpeg", "image/png", "image/webp", "image/gif"];
    if (!allowedTypes.includes(file.type)) {
      toast.error(
        t(
          "Cloudinary hiện hỗ trợ ảnh chụp báo giá/hợp đồng (JPG, PNG, WEBP, GIF ≤ 5MB). Với file PDF/Google Drive, hãy dán đường dẫn trực tiếp vào ô Link.",
          "Image upload supports JPG, PNG, WEBP, GIF (≤ 5MB). For PDF/Google Drive contracts, paste the link directly."
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        t("Kích thước ảnh tối đa là 5MB!", "Maximum image size is 5MB!")
      );
      return;
    }

    setIsUploadingContract(true);
    try {
      const uploaded = await uploadApi.uploadImage(file, "everweb/contracts");
      const url = uploaded?.url || uploaded?.secure_url || "";
      if (!url) {
        throw new Error(
          t("Không nhận được đường dẫn ảnh sau khi tải lên.", "Upload returned no URL.")
        );
      }
      onUrlReady(url);
      toast.success(
        t(
          "Đã tải ảnh báo giá/hợp đồng lên Cloudinary!",
          "Uploaded quote/contract image to Cloudinary!"
        )
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Tải tệp báo giá/hợp đồng thất bại.", "Failed to upload quote/contract.")
        ).message
      );
    } finally {
      setIsUploadingContract(false);
    }
  };

  // =========================================================================
  // HANDLERS: THÊM / SỬA / XÓA NHÀ CUNG CẤP
  // =========================================================================
  const openCreateVendorModal = () => {
    setEditingVendor(null);
    setVendorForm({
      ...EMPTY_VENDOR_FORM,
      service_category_id:
        selectedCategoryId !== "all" && selectedCategoryId !== "__none__"
          ? selectedCategoryId
          : categories[0]?.id || "",
    });
    setIsVendorModalOpen(true);
  };

  const openEditVendorModal = (vendor) => {
    setEditingVendor(vendor);
    setVendorForm({
      name: vendor.name || "",
      service_category_id: vendor.service_category_id || "",
      phone: vendor.phone || "",
      email: vendor.email || "",
      address: vendor.address || "",
      status: vendor.status || "considering",
      note: vendor.note || "",
      includeContract: false,
      contract_code: vendor.contract?.contract_code || "",
      contact_person: vendor.contract?.contact_person || "",
      contract_value: formatMoneyInput(vendor.contract?.contract_value),
      deposit_amount: formatMoneyInput(vendor.contract?.deposit_amount),
      deposit_due_date: vendor.contract?.deposit_due_date || "",
      final_due_date: vendor.contract?.final_due_date || "",
      contract_url: vendor.contract?.contract_url || "",
      contract_status: vendor.contract?.status || "negotiating",
    });
    setIsVendorModalOpen(true);
  };

  const handleSubmitVendor = async (e) => {
    e.preventDefault();
    if (!weddingId || !vendorForm.name.trim() || isBusy) return;

    const payload = {
      service_category_id: vendorForm.service_category_id || null,
      name: vendorForm.name.trim(),
      phone: vendorForm.phone.trim() || null,
      email: vendorForm.email.trim() || null,
      address: vendorForm.address.trim() || null,
      status: vendorForm.status,
      note: vendorForm.note.trim() || null,
    };

    if (!editingVendor && vendorForm.includeContract) {
      payload.contract = {
        contract_code: vendorForm.contract_code.trim() || null,
        contact_person: vendorForm.contact_person.trim() || null,
        contract_value: parseMoneyInput(vendorForm.contract_value),
        deposit_amount: parseMoneyInput(vendorForm.deposit_amount),
        deposit_due_date: vendorForm.deposit_due_date || null,
        final_due_date: vendorForm.final_due_date || null,
        contract_url: vendorForm.contract_url.trim() || null,
        status: vendorForm.contract_status || "negotiating",
      };
    }

    setIsBusy(true);
    try {
      if (editingVendor) {
        await vendorApi.updateVendor(editingVendor.id, payload);
        toast.success(
          t("Đã cập nhật thông tin nhà cung cấp.", "Updated vendor details.")
        );
      } else {
        await vendorApi.createVendor(weddingId, payload);
        toast.success(
          t(
            `Đã thêm nhà cung cấp "${payload.name}"`,
            `Added vendor "${payload.name}"`
          )
        );
      }
      setIsVendorModalOpen(false);
      await fetchAllData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleQuickStatusChange = async (vendor, nextStatus) => {
    if (!vendor || vendor.status === nextStatus || isBusy) return;
    setIsBusy(true);
    try {
      await vendorApi.updateVendor(vendor.id, { status: nextStatus });
      await fetchAllData({ silent: true });
      toast.success(
        t("Đã cập nhật trạng thái đối tác.", "Updated vendor status.")
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteVendor = async (vendor) => {
    if (!vendor || isBusy) return;
    const confirmed = window.confirm(
      t(
        `Xóa nhà cung cấp "${vendor.name}"? Các khoản chi đã ghi trong Ngân sách vẫn được giữ lại.`,
        `Delete vendor "${vendor.name}"? Linked budget expenses will remain preserved.`
      )
    );
    if (!confirmed) return;

    setIsBusy(true);
    try {
      await vendorApi.deleteVendor(vendor.id);
      await fetchAllData({ silent: true });
      toast.info(
        t(`Đã xóa "${vendor.name}"`, `Deleted "${vendor.name}"`)
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  // =========================================================================
  // HANDLERS: HỢP ĐỒNG & BÁO GIÁ (PUT /api/vendors/:id/contract)
  // =========================================================================
  const openContractModal = (vendor) => {
    setContractVendor(vendor);
    const c = vendor.contract || {};
    setContractForm({
      contract_code: c.contract_code || "",
      signed_date: c.signed_date || "",
      contract_value: formatMoneyInput(c.contract_value),
      deposit_amount: formatMoneyInput(c.deposit_amount),
      deposit_due_date: c.deposit_due_date || "",
      final_due_date: c.final_due_date || "",
      contract_url: c.contract_url || "",
      contact_person: c.contact_person || "",
      terms: c.terms || "",
      status: c.status || "negotiating",
    });
  };

  const handleSaveContract = async (e) => {
    e.preventDefault();
    if (!contractVendor || isBusy) return;
    setIsBusy(true);
    try {
      await vendorApi.upsertVendorContract(contractVendor.id, {
        contract_code: contractForm.contract_code.trim() || null,
        signed_date: contractForm.signed_date || null,
        contract_value: parseMoneyInput(contractForm.contract_value),
        deposit_amount: parseMoneyInput(contractForm.deposit_amount),
        deposit_due_date: contractForm.deposit_due_date || null,
        final_due_date: contractForm.final_due_date || null,
        contract_url: contractForm.contract_url.trim() || null,
        contact_person: contractForm.contact_person.trim() || null,
        terms: contractForm.terms.trim() || null,
        status: contractForm.status || "negotiating",
      });
      setContractVendor(null);
      await fetchAllData({ silent: true });
      toast.success(
        t(
          "Đã lưu báo giá/hợp đồng & cập nhật lịch nhắc đặt cọc!",
          "Saved quote/contract and updated deposit reminders!"
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  // =========================================================================
  // HANDLERS: ĐỢT ĐẶT CỌC & THANH TOÁN (/api/vendors/:id/payments)
  // =========================================================================
  const openPaymentsModal = (vendor) => {
    setPaymentVendor(vendor);
    setEditingPayment(null);
    const defaultDeposit = vendor.contract?.deposit_amount || 0;
    const hasPayments = (vendor.payments || []).length > 0;
    setPaymentForm({
      category_id: budgetCategories[0]?.id || "",
      title: hasPayments
        ? t("Thanh toán đợt tiếp theo", "Next payment installment")
        : t("Đặt cọc lần 1", "First deposit"),
      estimated_amount: formatMoneyInput(!hasPayments ? defaultDeposit : 0),
      actual_amount: formatMoneyInput(!hasPayments ? defaultDeposit : 0),
      paid_amount: "",
      due_date: !hasPayments
        ? vendor.contract?.deposit_due_date || ""
        : vendor.contract?.final_due_date || "",
      payment_status: "unpaid",
    });
  };

  const startEditPayment = (payment) => {
    setEditingPayment(payment);
    setPaymentForm({
      category_id: payment.category_id || budgetCategories[0]?.id || "",
      title: payment.title || "",
      estimated_amount: formatMoneyInput(payment.estimated_amount),
      actual_amount: formatMoneyInput(payment.actual_amount),
      paid_amount: formatMoneyInput(payment.paid_amount),
      due_date: payment.due_date || "",
      payment_status: payment.payment_status || "unpaid",
    });
  };

  const handleSavePayment = async (e) => {
    e.preventDefault();
    if (!activePaymentVendor || !paymentForm.title.trim() || isBusy) return;

    const payload = {
      ...(paymentForm.category_id ? { category_id: paymentForm.category_id } : {}),
      title: paymentForm.title.trim(),
      estimated_amount: parseMoneyInput(paymentForm.estimated_amount),
      actual_amount: parseMoneyInput(paymentForm.actual_amount),
      paid_amount: parseMoneyInput(paymentForm.paid_amount),
      due_date: paymentForm.due_date || null,
      payment_status: paymentForm.payment_status,
    };

    setIsBusy(true);
    try {
      const res = editingPayment
        ? await vendorApi.updateVendorPayment(editingPayment.id, payload)
        : await vendorApi.createVendorPayment(activePaymentVendor.id, payload);

      setEditingPayment(null);
      setPaymentForm({
        ...EMPTY_PAYMENT_FORM,
        category_id: budgetCategories[0]?.id || "",
      });
      await fetchAllData({ silent: true });

      toast.success(
        editingPayment
          ? t("Đã cập nhật đợt thanh toán.", "Updated payment installment.")
          : t(
              "Đã thêm đợt thanh toán & đồng bộ sang Ngân sách!",
              "Added payment installment and synced to Budget!"
            )
      );

      if (Array.isArray(res?.budgetAlerts) && res.budgetAlerts.length > 0) {
        const topAlert = res.budgetAlerts[0];
        toast.info(
          topAlert.message ||
            t(
              "Cảnh báo: Chi tiêu ngân sách đã vượt ngưỡng cảnh báo!",
              "Warning: Budget spending crossed the alert threshold!"
            )
        );
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleMarkPaymentPaid = async (payment) => {
    if (!payment || isBusy) return;
    const fullAmount = Math.max(
      Number(payment.effective_amount) || 0,
      Number(payment.actual_amount) || 0,
      Number(payment.estimated_amount) || 0
    );
    setIsBusy(true);
    try {
      await vendorApi.updateVendorPayment(payment.id, {
        paid_amount: fullAmount,
        payment_status: "paid",
      });
      await fetchAllData({ silent: true });
      toast.success(
        t(
          `Đã đánh dấu đã thanh toán "${payment.title}"`,
          `Marked "${payment.title}" as paid`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  // =========================================================================
  // HANDLERS: DANH MỤC DỊCH VỤ & THÔNG BÁO NHẮC CỌC
  // =========================================================================
  const handleCreateCategory = async (e) => {
    e.preventDefault();
    if (!newCategoryName.trim() || isBusy) return;
    setIsBusy(true);
    try {
      const created = await vendorApi.createServiceCategory({
        name: newCategoryName.trim(),
        icon: newCategoryIcon,
      });
      setNewCategoryName("");
      setIsCategoryModalOpen(false);
      await fetchAllData({ silent: true });
      if (created?.id) setSelectedCategoryId(created.id);
      toast.success(
        t(
          `Đã thêm danh mục "${created?.name || newCategoryName.trim()}"`,
          `Created category "${created?.name || newCategoryName.trim()}"`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDispatchReminderNotifications = async () => {
    if (!weddingId || isNotifying) return;
    setIsNotifying(true);
    try {
      const res = await vendorApi.notifyPaymentReminders(weddingId, {
        days: reminderDays,
      });
      const matched = res?.data?.matchedRemindersCount ?? 0;
      const created = res?.data?.createdNotificationsCount ?? 0;
      toast.success(
        t(
          `Đã quét ${matched} hạn đặt cọc/thanh toán và tạo ${created} thông báo nhắc việc mới.`,
          `Scanned ${matched} due reminders and sent ${created} new notification(s).`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsNotifying(false);
    }
  };

  // Summary metrics
  const totalVendors = summary?.totalVendors ?? vendors.length;
  const bookedOrCompleted =
    (summary?.countsByStatus?.booked || 0) +
    (summary?.countsByStatus?.completed || 0);
  const signedContracts = summary?.signedContractsCount ?? 0;
  const totalContractValue = summary?.totalContractValue ?? 0;
  const totalPaid = summary?.totalPaid ?? 0;
  const totalRemaining = summary?.totalRemaining ?? 0;
  const paidPercent =
    totalContractValue > 0
      ? Math.min(100, Math.round((totalPaid / totalContractValue) * 100))
      : 0;

  return (
    <FeatureShell
      title={t("Nhà cung cấp & Hợp đồng", "Vendors & Contracts")}
      subtitle={t(
        `${totalVendors} đối tác · ${signedContracts} hợp đồng đã ký · ${totalReminderCount} hạn cọc sắp tới`,
        `${totalVendors} vendors · ${signedContracts} signed contracts · ${totalReminderCount} upcoming deposit alerts`
      )}
      badgeText={t("ĐỐI TÁC+", "VENDORS+")}
      wedding={wedding}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          {/* Chuông nhắc hạn đặt cọc sắp tới */}
          <button
            type="button"
            onClick={() => setIsReminderPanelOpen((prev) => !prev)}
            className={`relative inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              urgentReminderCount > 0
                ? "border-rose-300 bg-rose-50 text-rose-700 hover:bg-rose-100"
                : totalReminderCount > 0
                  ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
            }`}
            title={t(
              "Xem danh sách nhắc hạn đặt cọc & thanh toán sắp tới",
              "View upcoming deposit & payment reminders"
            )}
          >
            {urgentReminderCount > 0 ? (
              <BellRing size={14} className="animate-pulse text-rose-600" />
            ) : (
              <Bell size={14} />
            )}
            <span>{t("Nhắc hạn cọc", "Deposit Alerts")}</span>
            {totalReminderCount > 0 && (
              <span
                className={`inline-flex min-w-5 h-5 items-center justify-center rounded-full px-1.5 text-[10px] font-bold text-white tabular-nums ${
                  urgentReminderCount > 0 ? "bg-rose-600" : "bg-amber-600"
                }`}
              >
                {totalReminderCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.BUDGET)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#1F1A17] hover:bg-stone-50 transition cursor-pointer"
          >
            <Wallet size={13} /> {t("Ngân sách →", "Budget →")}
          </button>

          <button
            type="button"
            onClick={openCreateVendorModal}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus size={14} /> {t("Thêm nhà cung cấp", "Add Vendor")}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* =====================================================================
            1. THẺ THỐNG KÊ TỔNG QUAN NHÀ CUNG CẤP & CÔNG NỢ HỢP ĐỒNG
           ===================================================================== */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Tổng nhà cung cấp", "Total Vendors")}
            </span>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">
              {totalVendors}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {bookedOrCompleted} {t("đã chốt / hoàn thành", "booked / completed")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-indigo-700 block">
              {t("Hợp đồng đã ký", "Signed Contracts")}
            </span>
            <span className="text-2xl font-bold text-indigo-700 tabular-nums mt-1 block">
              {signedContracts}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t("Tổng giá trị:", "Total value:")} {formatVnd(totalContractValue, isEnglish)}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-emerald-700 block">
              {t("Đã đặt cọc / Trả", "Total Paid")}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-emerald-700 tabular-nums mt-1 block truncate">
              {formatVnd(totalPaid, isEnglish)}
            </span>
            <div className="h-1.5 w-full bg-stone-100 rounded-full mt-2 overflow-hidden">
              <div
                className="h-full bg-emerald-600 rounded-full transition-all"
                style={{ width: `${paidPercent}%` }}
              />
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-amber-700 block">
              {t("Còn phải thanh toán", "Remaining Balance")}
            </span>
            <span className="text-xl sm:text-2xl font-bold text-amber-700 tabular-nums mt-1 block truncate">
              {formatVnd(totalRemaining, isEnglish)}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {paidPercent}% {t("giá trị hợp đồng đã trả", "of contracts paid")}
            </span>
          </div>

          <button
            type="button"
            onClick={() => setIsReminderPanelOpen((prev) => !prev)}
            className={`col-span-2 sm:col-span-4 lg:col-span-1 rounded-2xl border p-4 shadow-2xs text-left transition cursor-pointer ${
              urgentReminderCount > 0
                ? "border-rose-200 bg-rose-50/70 hover:bg-rose-50"
                : "border-stone-200 bg-white hover:bg-stone-50"
            }`}
          >
            <div className="flex items-center justify-between">
              <span
                className={`text-xs font-semibold ${
                  urgentReminderCount > 0 ? "text-rose-700" : "text-stone-500"
                }`}
              >
                {t("Cảnh báo hạn cọc", "Deposit Alerts")}
              </span>
              <BellRing
                size={15}
                className={
                  urgentReminderCount > 0 ? "text-rose-600" : "text-stone-400"
                }
              />
            </div>
            <span
              className={`text-2xl font-bold tabular-nums mt-1 block ${
                urgentReminderCount > 0 ? "text-rose-700" : "text-[#1F1A17]"
              }`}
            >
              {totalReminderCount} {t("mốc", "due")}
            </span>
            <span className="text-[11px] text-stone-500 mt-0.5 block">
              {reminderData?.overdueCount || 0} {t("quá hạn", "overdue")} ·{" "}
              {reminderData?.urgentCount || 0} {t("gấp ≤ 3 ngày", "urgent")}
            </span>
          </button>
        </div>

        {/* =====================================================================
            2. BẢNG CHUÔNG NHẮC HẠN ĐẶT CỌC & THANH TOÁN SẮP TỚI
           ===================================================================== */}
        {(isReminderPanelOpen || urgentReminderCount > 0) && (
          <div className="rounded-3xl border border-amber-200 bg-gradient-to-br from-amber-50/70 via-white to-rose-50/40 p-5 shadow-2xs space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-800 flex items-center justify-center shrink-0">
                  <BellRing size={19} />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-[#1F1A17]">
                    {t(
                      "Chuông nhắc hạn đặt cọc & thanh toán nhà cung cấp",
                      "Vendor Deposit & Payment Due Reminders"
                    )}
                  </h3>
                  <p className="text-xs text-stone-600">
                    {t(
                      `Đang theo dõi các khoản quá hạn và sắp đến hạn trong ${reminderDays} ngày tới · Tổng cần trả: ${formatVnd(reminderData?.totalRemainingDue || 0, false)}`,
                      `Tracking overdue and upcoming payments within ${reminderDays} days · Total due: ${formatVnd(reminderData?.totalRemainingDue || 0, true)}`
                    )}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={reminderDays}
                  onChange={(e) => setReminderDays(Number(e.target.value))}
                  className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 outline-none focus:border-[#3B52DE]"
                >
                  <option value={7}>{t("Trong 7 ngày tới", "Next 7 days")}</option>
                  <option value={14}>{t("Trong 14 ngày tới", "Next 14 days")}</option>
                  <option value={30}>{t("Trong 30 ngày tới", "Next 30 days")}</option>
                  <option value={60}>{t("Trong 60 ngày tới", "Next 60 days")}</option>
                </select>

                <button
                  type="button"
                  disabled={isNotifying || totalReminderCount === 0}
                  onClick={handleDispatchReminderNotifications}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 transition cursor-pointer"
                >
                  {isNotifying ? (
                    <Loader2 size={13} className="animate-spin" />
                  ) : (
                    <Bell size={13} />
                  )}
                  {t("Gửi thông báo nhắc việc", "Send Alert Notifications")}
                </button>
              </div>
            </div>

            {reminders.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-200 bg-white/80 py-5 px-4 text-center text-xs text-stone-500 flex items-center justify-center gap-2">
                <CheckCircle2 size={16} className="text-emerald-600" />
                <span>
                  {t(
                    `Không có khoản đặt cọc hay thanh toán nào quá hạn hoặc đến hạn trong ${reminderDays} ngày tới.`,
                    `No overdue or upcoming deposit payments in the next ${reminderDays} days.`
                  )}
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                {reminders.map((rem, idx) => {
                  const uMeta = URGENCY_META[rem.urgency] || URGENCY_META.upcoming;
                  const targetVendor = vendors.find((v) => v.id === rem.vendorId);
                  return (
                    <div
                      key={`${rem.vendorId}-${rem.expenseId || rem.reminderType}-${idx}`}
                      className={`rounded-2xl border p-3.5 space-y-2 ${uMeta.cardClass}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-[#1F1A17] truncate">
                            {rem.vendorName}
                          </p>
                          <p className="text-[11px] text-stone-600 truncate">
                            {rem.title}
                          </p>
                        </div>
                        <span
                          className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold ${uMeta.badgeClass}`}
                        >
                          {formatDueCountdown(rem.daysUntilDue, isEnglish)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] text-stone-600">
                        <span className="inline-flex items-center gap-1">
                          <CalendarClock size={12} />
                          {formatVendorDate(rem.dueDate, isEnglish)}
                        </span>
                        <span className="font-bold text-[#1F1A17] tabular-nums">
                          {formatVnd(rem.remainingAmount, isEnglish)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-stone-200/70">
                        <span className="text-[10px] font-medium text-stone-500">
                          {rem.source === "contract"
                            ? t("Từ hạn hợp đồng", "Contract milestone")
                            : t("Đợt thanh toán", "Payment schedule")}
                        </span>
                        {targetVendor && (
                          <button
                            type="button"
                            onClick={() => openPaymentsModal(targetVendor)}
                            className="text-[11px] font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                          >
                            {t("Ghi nhận thanh toán →", "Record payment →")}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span className="inline-flex items-center gap-2">
              <AlertTriangle size={14} /> {loadError}
            </span>
            <button
              type="button"
              onClick={() => fetchAllData()}
              className="inline-flex items-center gap-1 rounded-full bg-amber-700 px-3 py-1 text-white font-semibold hover:bg-amber-800 cursor-pointer"
            >
              <RefreshCw size={12} /> {t("Thử lại", "Retry")}
            </button>
          </div>
        )}

        {/* =====================================================================
            3. BỘ LỌC DANH MỤC DỊCH VỤ (NHÀ HÀNG, STUDIO, VÁY CƯỚI, TRANG TRÍ, MC, XE HOA...)
           ===================================================================== */}
        <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-[#1F1A17]">
                {t("Danh mục dịch vụ đối tác", "Vendor Service Categories")}
              </h2>
              <p className="text-xs text-stone-500">
                {t(
                  "Lọc nhanh đối tác theo nhà hàng, studio, váy cưới, trang trí, MC, xe hoa hoặc tạo danh mục riêng",
                  "Filter partners by venue, studio, attire, decor, MC, wedding car or add custom categories"
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-dashed border-[#3B52DE]/50 bg-[#EEF2FF]/60 px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:bg-[#EEF2FF] transition cursor-pointer"
            >
              <FolderPlus size={13} /> {t("Thêm danh mục", "New Category")}
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedCategoryId("all")}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                selectedCategoryId === "all"
                  ? "bg-[#1F1A17] text-white shadow-2xs"
                  : "border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
              }`}
            >
              <span>{t("Tất cả danh mục", "All Categories")}</span>
              <span className="opacity-75">({vendors.length})</span>
            </button>

            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedCategoryId === cat.id
                    ? "bg-[#1F1A17] text-white shadow-2xs"
                    : "border border-stone-200 bg-white text-stone-700 hover:border-stone-400 hover:bg-stone-50"
                }`}
              >
                <CategoryIcon icon={cat.icon} size={13} />
                <span>{getCategoryDisplayName(cat.name, isEnglish)}</span>
                <span className="opacity-70">({categoryCountMap[cat.id] || 0})</span>
              </button>
            ))}
          </div>

          {/* Thanh tìm kiếm & lọc trạng thái */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 pt-2 border-t border-stone-100">
            <div className="relative flex-1 max-w-md">
              <Search
                size={14}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  "Tìm tên đối tác, SĐT, mã hợp đồng, người phụ trách...",
                  "Search vendor name, phone, contract code, contact person..."
                )}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/60 pl-9 pr-3 py-2 text-xs outline-none focus:border-[#3B52DE] focus:bg-white"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedStatus("all")}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                  selectedStatus === "all"
                    ? "bg-stone-900 text-white"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                }`}
              >
                {t("Mọi trạng thái", "All Statuses")}
              </button>
              {VENDOR_STATUS_LIST.map((st) => (
                <button
                  key={st.value}
                  type="button"
                  onClick={() => setSelectedStatus(st.value)}
                  className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    selectedStatus === st.value
                      ? "bg-stone-900 text-white"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                  }`}
                >
                  {isEnglish ? st.labelEn : st.labelVi}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* =====================================================================
            4. DANH SÁCH THẺ NHÀ CUNG CẤP, HỢP ĐỒNG & TIẾN ĐỘ ĐẶT CỌC
           ===================================================================== */}
        {isLoading ? (
          <div className="rounded-3xl border border-stone-200 bg-white py-16 flex items-center justify-center gap-2.5 text-xs text-stone-500">
            <Loader2 size={18} className="animate-spin text-[#1F1A17]" />
            <span>{t("Đang tải danh bạ nhà cung cấp...", "Loading vendors directory...")}</span>
          </div>
        ) : filteredVendors.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-12 text-center space-y-3">
            <div className="mx-auto w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-600">
              <Building2 size={22} />
            </div>
            <div>
              <h3 className="text-base font-bold text-[#1F1A17]">
                {vendors.length === 0
                  ? t(
                      "Chưa có nhà cung cấp nào trong danh bạ cưới",
                      "No wedding vendors added yet"
                    )
                  : t(
                      "Không tìm thấy đối tác phù hợp bộ lọc",
                      "No vendors match the current filter"
                    )}
              </h3>
              <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                {vendors.length === 0
                  ? t(
                      "Thêm các đối tác Nhà hàng, Studio chụp ảnh, Váy cưới, Trang trí, MC, Xe hoa để lưu báo giá/hợp đồng và nhận chuông nhắc hạn đặt cọc tự động.",
                      "Add your venue, studio, attire, decor, MC, and transport vendors to store quotes/contracts and get automatic deposit alerts."
                    )
                  : t(
                      "Thử xóa từ khóa tìm kiếm hoặc chọn 'Tất cả danh mục' để xem toàn bộ đối tác.",
                      "Try clearing your search or selecting 'All Categories'."
                    )}
              </p>
            </div>
            {vendors.length === 0 && (
              <button
                type="button"
                onClick={openCreateVendorModal}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
              >
                <Plus size={14} /> {t("Thêm nhà cung cấp đầu tiên", "Add First Vendor")}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {filteredVendors.map((vendor) => {
              const statusMeta =
                VENDOR_STATUS_META[vendor.status] || VENDOR_STATUS_META.considering;
              const contract = vendor.contract;
              const contractMeta = contract?.status
                ? CONTRACT_STATUS_META[contract.status] || CONTRACT_STATUS_META.draft
                : null;
              const paySum = vendor.paymentSummary || {
                contractValue: 0,
                totalPaid: 0,
                totalRemaining: 0,
                paymentStatus: "unpaid",
                overdueCount: 0,
                upcomingCount: 0,
                nextDueDate: null,
              };
              const payBadge =
                PAYMENT_STATUS_META[paySum.paymentStatus] ||
                PAYMENT_STATUS_META.unpaid;
              const payRatio =
                paySum.contractValue > 0
                  ? Math.min(
                      100,
                      Math.round((paySum.totalPaid / paySum.contractValue) * 100)
                    )
                  : 0;

              return (
                <div
                  key={vendor.id}
                  className={`rounded-3xl border bg-white p-5 shadow-2xs flex flex-col justify-between gap-4 transition hover:shadow-sm ${
                    paySum.overdueCount > 0
                      ? "border-rose-300 ring-1 ring-rose-100"
                      : "border-stone-200"
                  }`}
                >
                  <div className="space-y-3.5">
                    {/* Header: Category chip + Status + Actions */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0 space-y-1">
                        <span className="inline-flex items-center gap-1 rounded-full bg-stone-100 px-2.5 py-0.5 text-[10px] font-semibold text-stone-700">
                          <CategoryIcon
                            icon={vendor.service_categories?.icon}
                            size={11}
                          />
                          {getCategoryDisplayName(
                            vendor.service_categories?.name,
                            isEnglish
                          )}
                        </span>
                        <h3 className="text-base font-bold text-[#1F1A17] leading-snug">
                          {vendor.name}
                        </h3>
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => openEditVendorModal(vendor)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-[#1F1A17] hover:bg-stone-100 transition cursor-pointer"
                          title={t("Sửa thông tin đối tác", "Edit vendor")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVendor(vendor)}
                          className="p-1.5 rounded-lg text-stone-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                          title={t("Xóa nhà cung cấp", "Delete vendor")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Trạng thái nhanh + cảnh báo quá hạn */}
                    <div className="flex flex-wrap items-center gap-1.5">
                      <select
                        value={vendor.status}
                        disabled={isBusy}
                        onChange={(e) =>
                          handleQuickStatusChange(vendor, e.target.value)
                        }
                        className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold outline-none cursor-pointer ${statusMeta.badgeClass}`}
                      >
                        {VENDOR_STATUS_LIST.map((st) => (
                          <option key={st.value} value={st.value}>
                            {isEnglish ? st.labelEn : st.labelVi}
                          </option>
                        ))}
                      </select>

                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-[10px] font-semibold ${payBadge.badgeClass}`}
                      >
                        {isEnglish ? payBadge.labelEn : payBadge.labelVi}
                      </span>

                      {paySum.overdueCount > 0 && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-rose-600 px-2 py-0.5 text-[10px] font-bold text-white">
                          <BellRing size={10} />
                          {paySum.overdueCount} {t("quá hạn", "overdue")}
                        </span>
                      )}
                    </div>

                    {/* Thông tin liên hệ */}
                    <div className="space-y-1 text-xs text-stone-600">
                      {vendor.phone && (
                        <p className="flex items-center gap-2">
                          <Phone size={12} className="text-stone-400 shrink-0" />
                          <span>{vendor.phone}</span>
                        </p>
                      )}
                      {vendor.email && (
                        <p className="flex items-center gap-2 truncate">
                          <Mail size={12} className="text-stone-400 shrink-0" />
                          <span className="truncate">{vendor.email}</span>
                        </p>
                      )}
                      {vendor.address && (
                        <p className="flex items-start gap-2">
                          <MapPin
                            size={12}
                            className="text-stone-400 shrink-0 mt-0.5"
                          />
                          <span className="line-clamp-2">{vendor.address}</span>
                        </p>
                      )}
                    </div>

                    {/* Khối Hợp đồng & Báo giá */}
                    <div className="rounded-2xl border border-stone-200/80 bg-stone-50/70 p-3.5 space-y-2 text-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-semibold text-[#1F1A17]">
                          <FileText size={13} className="text-[#3B52DE]" />
                          {contract?.contract_code
                            ? `${t("HĐ", "Contract")}: ${contract.contract_code}`
                            : t("Báo giá & Hợp đồng", "Quote & Contract")}
                        </span>
                        {contractMeta ? (
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${contractMeta.badgeClass}`}
                          >
                            {isEnglish
                              ? contractMeta.labelEn
                              : contractMeta.labelVi}
                          </span>
                        ) : (
                          <span className="text-[10px] text-stone-400">
                            {t("Chưa cập nhật", "Not added")}
                          </span>
                        )}
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px]">
                        <div>
                          <span className="text-stone-400 block">
                            {t("Giá trị HĐ", "Contract Value")}
                          </span>
                          <span className="font-bold text-[#1F1A17] tabular-nums">
                            {formatVnd(paySum.contractValue, isEnglish)}
                          </span>
                        </div>
                        <div>
                          <span className="text-stone-400 block">
                            {t("Đã trả / Còn lại", "Paid / Left")}
                          </span>
                          <span className="font-semibold text-emerald-700 tabular-nums">
                            {formatVnd(paySum.totalPaid, isEnglish)}
                          </span>
                        </div>
                      </div>

                      {paySum.contractValue > 0 && (
                        <div className="h-1.5 w-full bg-stone-200/70 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full ${
                              payRatio >= 100
                                ? "bg-emerald-600"
                                : payRatio > 0
                                  ? "bg-[#3B52DE]"
                                  : "bg-stone-300"
                            }`}
                            style={{ width: `${payRatio}%` }}
                          />
                        </div>
                      )}

                      {(contract?.deposit_due_date || paySum.nextDueDate) && (
                        <div className="flex items-center justify-between text-[11px] pt-1 text-stone-600">
                          <span className="inline-flex items-center gap-1">
                            <CalendarClock size={12} className="text-amber-600" />
                            {t("Hạn cọc / kế tiếp:", "Next due:")}
                          </span>
                          <span className="font-semibold text-[#1F1A17]">
                            {formatVendorDate(
                              paySum.nextDueDate || contract?.deposit_due_date,
                              isEnglish
                            )}
                          </span>
                        </div>
                      )}

                      {contract?.contract_url && (
                        <a
                          href={contract.contract_url}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#3B52DE] hover:underline pt-0.5"
                        >
                          <ExternalLink size={11} />
                          {t("Xem tệp báo giá / hợp đồng", "View quote / contract file")}
                        </a>
                      )}
                    </div>

                    {vendor.note && (
                      <p className="text-[11px] text-stone-500 italic line-clamp-2">
                        “{vendor.note}”
                      </p>
                    )}
                  </div>

                  {/* Action Footer */}
                  <div className="grid grid-cols-2 gap-2 pt-3 border-t border-stone-100">
                    <button
                      type="button"
                      onClick={() => openContractModal(vendor)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
                    >
                      <FileCheck2 size={13} />
                      {contract
                        ? t("Hợp đồng / Báo giá", "Contract / Quote")
                        : t("Tải báo giá / HĐ", "Add Quote / Contract")}
                    </button>

                    <button
                      type="button"
                      onClick={() => openPaymentsModal(vendor)}
                      className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-stone-900 px-3 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
                    >
                      <CreditCard size={13} />
                      {t("Đặt cọc", "Payments")} ({vendor.payments?.length || 0})
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* =======================================================================
          MODAL 1: THÊM / SỬA NHÀ CUNG CẤP
         ======================================================================= */}
      <Modal
        isOpen={isVendorModalOpen}
        onClose={() => setIsVendorModalOpen(false)}
        title={
          editingVendor
            ? t("Chỉnh sửa nhà cung cấp", "Edit Vendor")
            : t("Thêm nhà cung cấp mới", "Add New Vendor")
        }
        size="md"
      >
        <form onSubmit={handleSubmitVendor} className="space-y-4 text-xs">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="sm:col-span-2">
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Tên nhà cung cấp / Đối tác *", "Vendor / Partner Name *")}
              </label>
              <input
                type="text"
                required
                maxLength={255}
                value={vendorForm.name}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, name: e.target.value }))
                }
                placeholder={t(
                  "VD: Trung tâm tiệc cưới GEM Center, TuArt Studio...",
                  "e.g. GEM Center Venue, TuArt Wedding Studio..."
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
                autoFocus
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Danh mục dịch vụ", "Service Category")}
              </label>
              <select
                value={vendorForm.service_category_id}
                onChange={(e) =>
                  setVendorForm((prev) => ({
                    ...prev,
                    service_category_id: e.target.value,
                  }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
              >
                <option value="">{t("-- Chọn danh mục --", "-- Select category --")}</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {getCategoryDisplayName(c.name, isEnglish)}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Trạng thái hợp tác", "Vendor Status")}
              </label>
              <select
                value={vendorForm.status}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, status: e.target.value }))
                }
                className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
              >
                {VENDOR_STATUS_LIST.map((st) => (
                  <option key={st.value} value={st.value}>
                    {isEnglish ? st.labelEn : st.labelVi}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Số điện thoại", "Phone Number")}
              </label>
              <input
                type="tel"
                value={vendorForm.phone}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, phone: e.target.value }))
                }
                placeholder="0901 234 567"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                Email
              </label>
              <input
                type="email"
                value={vendorForm.email}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, email: e.target.value }))
                }
                placeholder="sales@vendor.vn"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Địa chỉ / Sảnh / Showroom", "Address / Venue / Showroom")}
              </label>
              <input
                type="text"
                maxLength={255}
                value={vendorForm.address}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, address: e.target.value }))
                }
                placeholder={t("Nhập địa chỉ đối tác...", "Enter partner address...")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Ghi chú đánh giá / Ưu đãi", "Notes / Package Perks")}
              </label>
              <textarea
                rows={2}
                value={vendorForm.note}
                onChange={(e) =>
                  setVendorForm((prev) => ({ ...prev, note: e.target.value }))
                }
                placeholder={t(
                  "VD: Tặng gói hoa bàn gallery, giảm 10% nếu đặt cọc trước ngày 30...",
                  "e.g. Complimentary gallery flowers, 10% off early deposit..."
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          {/* Tùy chọn nhập nhanh báo giá / hợp đồng ngay khi tạo mới */}
          {!editingVendor && (
            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5 space-y-3">
              <label className="inline-flex items-center gap-2 font-semibold text-[#1F1A17] cursor-pointer">
                <input
                  type="checkbox"
                  checked={vendorForm.includeContract}
                  onChange={(e) =>
                    setVendorForm((prev) => ({
                      ...prev,
                      includeContract: e.target.checked,
                    }))
                  }
                  className="accent-[#1F1A17]"
                />
                {t(
                  "Đính kèm luôn thông tin báo giá / hợp đồng & hạn đặt cọc",
                  "Attach quote / contract details & deposit due date now"
                )}
              </label>

              {vendorForm.includeContract && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">
                      {t("Mã hợp đồng", "Contract Code")}
                    </label>
                    <input
                      type="text"
                      value={vendorForm.contract_code}
                      onChange={(e) =>
                        setVendorForm((prev) => ({
                          ...prev,
                          contract_code: e.target.value,
                        }))
                      }
                      placeholder="HD-2026-01"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">
                      {t("Giá trị hợp đồng (VNĐ)", "Contract Value (VND)")}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={vendorForm.contract_value}
                      onChange={(e) =>
                        setVendorForm((prev) => ({
                          ...prev,
                          contract_value: formatMoneyInput(e.target.value),
                        }))
                      }
                      placeholder="50.000.000"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">
                      {t("Số tiền cần đặt cọc (VNĐ)", "Deposit Amount (VND)")}
                    </label>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={vendorForm.deposit_amount}
                      onChange={(e) =>
                        setVendorForm((prev) => ({
                          ...prev,
                          deposit_amount: formatMoneyInput(e.target.value),
                        }))
                      }
                      placeholder="15.000.000"
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <div>
                    <label className="font-medium text-stone-600 block mb-1">
                      {t("Hạn đặt cọc (nhắc chuông)", "Deposit Due Date")}
                    </label>
                    <input
                      type="date"
                      value={vendorForm.deposit_due_date}
                      onChange={(e) =>
                        setVendorForm((prev) => ({
                          ...prev,
                          deposit_due_date: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <div className="sm:col-span-2 space-y-1.5">
                    <label className="font-medium text-stone-600 block">
                      {t(
                        "Tải ảnh báo giá/hợp đồng hoặc dán link PDF/Drive",
                        "Upload quote/contract photo or paste PDF/Drive link"
                      )}
                    </label>
                    <div className="flex gap-2">
                      <input
                        type="url"
                        value={vendorForm.contract_url}
                        onChange={(e) =>
                          setVendorForm((prev) => ({
                            ...prev,
                            contract_url: e.target.value,
                          }))
                        }
                        placeholder="https://..."
                        className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                      />
                      <input
                        ref={vendorContractFileInputRef}
                        type="file"
                        accept="image/jpeg,image/png,image/webp,image/gif"
                        className="hidden"
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          e.target.value = "";
                          if (file) {
                            handleUploadContractImage(file, (url) =>
                              setVendorForm((prev) => ({
                                ...prev,
                                contract_url: url,
                              }))
                            );
                          }
                        }}
                      />
                      <button
                        type="button"
                        disabled={isUploadingContract}
                        onClick={() => vendorContractFileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3 py-2 font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] disabled:opacity-50 cursor-pointer"
                      >
                        {isUploadingContract ? (
                          <Loader2 size={13} className="animate-spin" />
                        ) : (
                          <Upload size={13} />
                        )}
                        {t("Tải ảnh", "Upload")}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsVendorModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={isBusy || isUploadingContract}
              className="rounded-full bg-[#1F1A17] px-5 py-2 font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {editingVendor
                ? t("Lưu thay đổi", "Save Changes")
                : t("Thêm nhà cung cấp", "Create Vendor")}
            </button>
          </div>
        </form>
      </Modal>

      {/* =======================================================================
          MODAL 2: HỢP ĐỒNG, BÁO GIÁ & MỐC HẠN ĐẶT CỌC
         ======================================================================= */}
      <Modal
        isOpen={Boolean(contractVendor)}
        onClose={() => setContractVendor(null)}
        title={`${t("Hợp đồng & Báo giá", "Contract & Quote")} · ${
          contractVendor?.name || ""
        }`}
        size="md"
      >
        {contractVendor && (
          <form onSubmit={handleSaveContract} className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Mã hợp đồng / Báo giá", "Contract / Quote Code")}
                </label>
                <input
                  type="text"
                  maxLength={80}
                  value={contractForm.contract_code}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      contract_code: e.target.value,
                    }))
                  }
                  placeholder="HD-EVERWED-01"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Trạng thái hợp đồng", "Contract Status")}
                </label>
                <select
                  value={contractForm.status}
                  onChange={(e) =>
                    setContractForm((prev) => ({ ...prev, status: e.target.value }))
                  }
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 outline-none focus:border-[#3B52DE]"
                >
                  {CONTRACT_STATUS_LIST.map((st) => (
                    <option key={st.value} value={st.value}>
                      {isEnglish ? st.labelEn : st.labelVi}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Tổng giá trị hợp đồng (VNĐ)", "Total Contract Value (VND)")}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={contractForm.contract_value}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      contract_value: formatMoneyInput(e.target.value),
                    }))
                  }
                  placeholder="120.000.000"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Số tiền đặt cọc cam kết (VNĐ)", "Deposit Amount (VND)")}
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  value={contractForm.deposit_amount}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      deposit_amount: formatMoneyInput(e.target.value),
                    }))
                  }
                  placeholder="30.000.000"
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Ngày ký hợp đồng", "Signed Date")}
                </label>
                <input
                  type="date"
                  value={contractForm.signed_date}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      signed_date: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Người phụ trách (Sales / Quản lý)", "Contact Person")}
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={contractForm.contact_person}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      contact_person: e.target.value,
                    }))
                  }
                  placeholder={t("VD: Chị Lan – Quản lý sảnh", "e.g. Ms. Lan – Venue Manager")}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-amber-800 block mb-1">
                  {t("Hạn đặt cọc (kích hoạt chuông nhắc)", "Deposit Due Date (Alert)")}
                </label>
                <input
                  type="date"
                  value={contractForm.deposit_due_date}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      deposit_due_date: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-amber-300 bg-amber-50/40 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Hạn thanh toán tất toán", "Final Payment Due Date")}
                </label>
                <input
                  type="date"
                  value={contractForm.final_due_date}
                  onChange={(e) =>
                    setContractForm((prev) => ({
                      ...prev,
                      final_due_date: e.target.value,
                    }))
                  }
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>

              {/* Tải ảnh báo giá / hợp đồng lên Cloudinary hoặc dán URL */}
              <div className="sm:col-span-2 space-y-2 rounded-2xl border border-stone-200 bg-stone-50/70 p-3.5">
                <label className="font-semibold text-[#1F1A17] block">
                  {t(
                    "Tệp báo giá / Hợp đồng đính kèm (Ảnh Cloudinary hoặc Link PDF/Drive)",
                    "Attached Quote / Contract (Cloudinary Image or PDF/Drive URL)"
                  )}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="url"
                    value={contractForm.contract_url}
                    onChange={(e) =>
                      setContractForm((prev) => ({
                        ...prev,
                        contract_url: e.target.value,
                      }))
                    }
                    placeholder="https://res.cloudinary.com/... hoặc link Google Drive / PDF"
                    className="flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                  <input
                    ref={contractFileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      e.target.value = "";
                      if (file) {
                        handleUploadContractImage(file, (url) =>
                          setContractForm((prev) => ({
                            ...prev,
                            contract_url: url,
                          }))
                        );
                      }
                    }}
                  />
                  <button
                    type="button"
                    disabled={isUploadingContract}
                    onClick={() => contractFileInputRef.current?.click()}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#3B52DE] px-3.5 py-2 font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 cursor-pointer"
                  >
                    {isUploadingContract ? (
                      <Loader2 size={13} className="animate-spin" />
                    ) : (
                      <Upload size={13} />
                    )}
                    {t("Tải ảnh lên", "Upload Image")}
                  </button>
                </div>

                {contractForm.contract_url && (
                  <div className="flex items-center justify-between text-[11px] pt-1">
                    <a
                      href={contractForm.contract_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#3B52DE] hover:underline truncate max-w-[320px]"
                    >
                      <ExternalLink size={12} />
                      {contractForm.contract_url}
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        setContractForm((prev) => ({ ...prev, contract_url: "" }))
                      }
                      className="text-rose-600 font-semibold hover:underline cursor-pointer"
                    >
                      {t("Gỡ tệp", "Remove")}
                    </button>
                  </div>
                )}
              </div>

              <div className="sm:col-span-2">
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Điều khoản chính & Cam kết phạt cọc", "Key Terms & Cancellation Policy")}
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={contractForm.terms}
                  onChange={(e) =>
                    setContractForm((prev) => ({ ...prev, terms: e.target.value }))
                  }
                  placeholder={t(
                    "VD: Cọc 30% giữ sảnh, miễn phí đổi ngày trước 30 ngày, thanh toán 70% còn lại sau tiệc...",
                    "e.g. 30% deposit to hold date, free reschedule 30 days prior, 70% balance after event..."
                  )}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setContractVendor(null)}
                className="rounded-full border border-stone-200 px-4 py-2 font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                {t("Đóng", "Close")}
              </button>
              <button
                type="submit"
                disabled={isBusy || isUploadingContract}
                className="rounded-full bg-[#1F1A17] px-5 py-2 font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
              >
                {t("Lưu hợp đồng", "Save Contract")}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* =======================================================================
          MODAL 3: LỊCH ĐẶT CỌC & CÁC ĐỢT THANH TOÁN (LIÊN THÔNG NGÂN SÁCH)
         ======================================================================= */}
      <Modal
        isOpen={Boolean(activePaymentVendor)}
        onClose={() => {
          setPaymentVendor(null);
          setEditingPayment(null);
        }}
        title={`${t("Đợt đặt cọc & Thanh toán", "Deposits & Payments")} · ${
          activePaymentVendor?.name || ""
        }`}
        size="lg"
      >
        {activePaymentVendor && (
          <div className="space-y-5 text-xs">
            {/* Tổng quan thanh toán của đối tác */}
            <div className="grid grid-cols-3 gap-3 rounded-2xl bg-stone-50 border border-stone-200 p-3.5">
              <div>
                <span className="text-[11px] text-stone-500 block">
                  {t("Giá trị hợp đồng", "Contract Value")}
                </span>
                <span className="text-sm font-bold text-[#1F1A17] tabular-nums">
                  {formatVnd(
                    activePaymentVendor.paymentSummary?.contractValue || 0,
                    isEnglish
                  )}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-emerald-700 block">
                  {t("Đã thanh toán", "Paid")}
                </span>
                <span className="text-sm font-bold text-emerald-700 tabular-nums">
                  {formatVnd(
                    activePaymentVendor.paymentSummary?.totalPaid || 0,
                    isEnglish
                  )}
                </span>
              </div>
              <div>
                <span className="text-[11px] text-amber-700 block">
                  {t("Còn lại", "Remaining")}
                </span>
                <span className="text-sm font-bold text-amber-700 tabular-nums">
                  {formatVnd(
                    activePaymentVendor.paymentSummary?.totalRemaining || 0,
                    isEnglish
                  )}
                </span>
              </div>
            </div>

            {/* Danh sách các đợt đã tạo */}
            <div className="space-y-2">
              <h4 className="font-bold text-[#1F1A17]">
                {t("Danh sách các đợt thanh toán", "Payment Schedule")} (
                {activePaymentVendor.payments?.length || 0})
              </h4>

              {!activePaymentVendor.payments ||
              activePaymentVendor.payments.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-stone-200 py-5 text-center text-stone-400">
                  {t(
                    "Chưa có đợt đặt cọc / thanh toán nào. Tạo đợt mới bên dưới để tự động đồng bộ vào Ngân sách.",
                    "No payment installments yet. Add one below to sync automatically with Budget."
                  )}
                </div>
              ) : (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {activePaymentVendor.payments.map((pay) => {
                    const pMeta =
                      PAYMENT_STATUS_META[pay.payment_status] ||
                      PAYMENT_STATUS_META.unpaid;
                    const uMeta = pay.urgency ? URGENCY_META[pay.urgency] : null;
                    return (
                      <div
                        key={pay.id}
                        className="rounded-2xl border border-stone-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-bold text-[#1F1A17]">
                              {pay.title}
                            </span>
                            <span
                              className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${pMeta.badgeClass}`}
                            >
                              {isEnglish ? pMeta.labelEn : pMeta.labelVi}
                            </span>
                            {uMeta && pay.payment_status !== "paid" && (
                              <span
                                className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${uMeta.badgeClass}`}
                              >
                                {formatDueCountdown(pay.days_until_due, isEnglish)}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-stone-500">
                            {t("Số tiền:", "Amount:")}{" "}
                            <strong className="text-[#1F1A17]">
                              {formatVnd(pay.effective_amount, isEnglish)}
                            </strong>{" "}
                            · {t("Đã trả:", "Paid:")}{" "}
                            <strong className="text-emerald-700">
                              {formatVnd(pay.paid_amount, isEnglish)}
                            </strong>
                            {pay.due_date && (
                              <>
                                {" "}
                                · {t("Hạn:", "Due:")}{" "}
                                {formatVendorDate(pay.due_date, isEnglish)}
                              </>
                            )}
                          </p>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0">
                          {pay.payment_status !== "paid" && (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleMarkPaymentPaid(pay)}
                              className="rounded-lg bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-[11px] font-semibold text-emerald-700 hover:bg-emerald-100 cursor-pointer"
                            >
                              {t("Đã trả đủ", "Mark Paid")}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => startEditPayment(pay)}
                            className="rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
                          >
                            {t("Sửa", "Edit")}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Form thêm / cập nhật đợt thanh toán */}
            <form
              onSubmit={handleSavePayment}
              className="rounded-2xl border border-stone-200 bg-stone-50/70 p-4 space-y-3"
            >
              <div className="flex items-center justify-between">
                <h4 className="font-bold text-[#1F1A17]">
                  {editingPayment
                    ? t("Cập nhật đợt thanh toán", "Update Payment Installment")
                    : t(
                        "Thêm đợt đặt cọc / thanh toán mới",
                        "Add New Deposit / Payment"
                      )}
                </h4>
                {editingPayment && (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPayment(null);
                      setPaymentForm({
                        ...EMPTY_PAYMENT_FORM,
                        category_id: budgetCategories[0]?.id || "",
                      });
                    }}
                    className="text-[11px] font-semibold text-stone-500 hover:text-[#1F1A17] cursor-pointer"
                  >
                    {t("Hủy sửa", "Cancel Edit")}
                  </button>
                )}
              </div>

              {budgetCategories.length === 0 && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800 flex items-center justify-between gap-2">
                  <span>
                    {t(
                      "Bạn chưa khởi tạo danh mục Ngân sách cưới. Hãy mở trang Ngân sách khởi tạo trước khi ghi nhận đợt thanh toán.",
                      "No budget categories initialized yet. Initialize Budget categories first to record payments."
                    )}
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate(ROUTE_PATHS.BUDGET)}
                    className="shrink-0 font-bold text-amber-900 underline cursor-pointer"
                  >
                    {t("Mở Ngân sách →", "Open Budget →")}
                  </button>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="sm:col-span-2">
                  <label className="font-semibold text-stone-700 block mb-1">
                    {t("Tên đợt thanh toán *", "Payment Title *")}
                  </label>
                  <input
                    type="text"
                    required
                    value={paymentForm.title}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({ ...prev, title: e.target.value }))
                    }
                    placeholder={t(
                      "VD: Đặt cọc đợt 1 giữ sảnh, Thanh toán lần 2...",
                      "e.g. 1st Deposit, Final Settlement..."
                    )}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                </div>

                {budgetCategories.length > 0 && (
                  <div>
                    <label className="font-semibold text-stone-700 block mb-1">
                      {t("Liên kết hạng mục Ngân sách", "Linked Budget Category")}
                    </label>
                    <select
                      value={paymentForm.category_id}
                      onChange={(e) =>
                        setPaymentForm((prev) => ({
                          ...prev,
                          category_id: e.target.value,
                        }))
                      }
                      className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                    >
                      <option value="">
                        {t("Tự động khớp theo dịch vụ", "Auto-match by service")}
                      </option>
                      {budgetCategories.map((bc) => (
                        <option key={bc.id} value={bc.id}>
                          {bc.name}
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    {t("Hạn thanh toán / đặt cọc", "Due Date")}
                  </label>
                  <input
                    type="date"
                    value={paymentForm.due_date}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({
                        ...prev,
                        due_date: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    {t("Số tiền dự kiến / phải trả (VNĐ)", "Amount Due (VND)")}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={paymentForm.actual_amount || paymentForm.estimated_amount}
                    onChange={(e) => {
                      const formatted = formatMoneyInput(e.target.value);
                      setPaymentForm((prev) => ({
                        ...prev,
                        estimated_amount: formatted,
                        actual_amount: formatted,
                      }));
                    }}
                    placeholder="15.000.000"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                </div>

                <div>
                  <label className="font-semibold text-stone-700 block mb-1">
                    {t("Số tiền đã thanh toán (VNĐ)", "Paid Amount (VND)")}
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    value={paymentForm.paid_amount}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({
                        ...prev,
                        paid_amount: formatMoneyInput(e.target.value),
                      }))
                    }
                    placeholder="0"
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="font-semibold text-stone-700 block mb-1">
                    {t("Trạng thái thanh toán", "Payment Status")}
                  </label>
                  <select
                    value={paymentForm.payment_status}
                    onChange={(e) =>
                      setPaymentForm((prev) => ({
                        ...prev,
                        payment_status: e.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-stone-200 bg-white px-3 py-2 outline-none focus:border-[#3B52DE]"
                  >
                    <option value="unpaid">{t("Chưa thanh toán", "Unpaid")}</option>
                    <option value="deposit">{t("Đã đặt cọc một phần", "Deposited")}</option>
                    <option value="paid">{t("Đã thanh toán đủ", "Paid in Full")}</option>
                  </select>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="submit"
                  disabled={isBusy}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
                >
                  <Plus size={13} />
                  {editingPayment
                    ? t("Lưu cập nhật", "Save Update")
                    : t("Thêm đợt thanh toán", "Add Payment")}
                </button>
              </div>
            </form>
          </div>
        )}
      </Modal>

      {/* =======================================================================
          MODAL 4: TẠO DANH MỤC DỊCH VỤ MỚI
         ======================================================================= */}
      <Modal
        isOpen={isCategoryModalOpen}
        onClose={() => setIsCategoryModalOpen(false)}
        title={t("Thêm danh mục dịch vụ mới", "Create New Service Category")}
        size="sm"
      >
        <form onSubmit={handleCreateCategory} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên danh mục *", "Category Name *")}
            </label>
            <input
              type="text"
              required
              maxLength={100}
              autoFocus
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={t("VD: Ban nhạc sống, Tráp lễ ăn hỏi...", "e.g. Live Band, Catering...")}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Biểu tượng đại diện", "Category Icon")}
            </label>
            <select
              value={newCategoryIcon}
              onChange={(e) => setNewCategoryIcon(e.target.value)}
              className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
            >
              {CATEGORY_ICON_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {isEnglish ? opt.labelEn : opt.labelVi}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsCategoryModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-full bg-[#3B52DE] px-5 py-2 font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 cursor-pointer"
            >
              {t("Tạo danh mục", "Create Category")}
            </button>
          </div>
        </form>
      </Modal>
    </FeatureShell>
  );
}
