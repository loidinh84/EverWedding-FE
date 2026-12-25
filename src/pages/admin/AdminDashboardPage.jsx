import { useCallback, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Bot,
  CheckCircle2,
  FileClock,
  Home,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  XCircle,
} from "lucide-react";
import { LanguageSwitcher, useToast } from "../../components/common";
import {
  ADMIN_ALLOWED_ROLES,
  ROLE_LABELS,
  ROUTE_PATHS,
} from "../../constants/roles";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import adminApi from "../../services/adminApi";
import { extractApiError } from "../../services/api";
import authApi from "../../services/authApi";
import AiKillSwitchSection from "./components/AiKillSwitchSection";
import AiTrainingPanel from "./AiTrainingPanel";
import AuditLogsSection from "./components/AuditLogsSection";
import RbacMatrixSection from "./components/RbacMatrixSection";
import SystemStatsSection from "./components/SystemStatsSection";

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { isEnglish, t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [activeTab, setActiveTab] = useState("overview");
  const [overviewData, setOverviewData] = useState(null);
  const [overviewLoading, setOverviewLoading] = useState(true);

  const [verification, setVerification] = useState({
    status: "checking",
    errorMessage: "",
    verifiedEmail: "",
    verifiedAt: "",
  });

  const loadOverview = useCallback(async () => {
    setOverviewLoading(true);
    try {
      const data = await adminApi.getOverview();
      setOverviewData(data);
    } catch (err) {
      if (err?.response?.status !== 403) {
        toast.error(
          extractApiError(
            err,
            t(
              "Không thể tải dữ liệu thống kê hệ thống.",
              "Could not load system usage statistics."
            )
          ).message
        );
      }
    } finally {
      setOverviewLoading(false);
    }
  }, [toast, t]);

  useEffect(() => {
    let cancelled = false;

    authApi
      .checkAdminAccess()
      .then((data) => {
        if (cancelled) return;
        setVerification({
          status: "verified",
          errorMessage: "",
          verifiedEmail: data?.user?.email || user?.email || "",
          verifiedAt: new Date().toLocaleTimeString(
            isEnglish ? "en-US" : "vi-VN"
          ),
        });
        loadOverview();
      })
      .catch((error) => {
        if (cancelled) return;
        const status = error?.response?.status;
        if (status === 403) {
          navigate(ROUTE_PATHS.UNAUTHORIZED, {
            replace: true,
            state: {
              from: location,
              requiredRoles: ADMIN_ALLOWED_ROLES,
              currentRole: user?.role || null,
            },
          });
          return;
        }
        const parsed = extractApiError(error, "");
        setVerification({
          status: "error",
          errorMessage: parsed.message,
          verifiedEmail: "",
          verifiedAt: "",
        });
        setOverviewLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, location, user?.email, user?.role, isEnglish, loadOverview]);

  const handleReverify = async () => {
    setVerification((prev) => ({
      ...prev,
      status: "checking",
      errorMessage: "",
    }));
    try {
      const data = await authApi.checkAdminAccess();
      setVerification({
        status: "verified",
        errorMessage: "",
        verifiedEmail: data?.user?.email || user?.email || "",
        verifiedAt: new Date().toLocaleTimeString(
          isEnglish ? "en-US" : "vi-VN"
        ),
      });
      await loadOverview();
      toast.success(
        t(
          "Xác thực quyền Quản trị viên thành công.",
          "Administrator role verified successfully."
        )
      );
    } catch (error) {
      if (error?.response?.status === 403) {
        navigate(ROUTE_PATHS.UNAUTHORIZED, {
          replace: true,
          state: {
            from: location,
            requiredRoles: ADMIN_ALLOWED_ROLES,
            currentRole: user?.role || null,
          },
        });
        return;
      }
      const parsed = extractApiError(
        error,
        t(
          "Không thể xác thực quyền quản trị với máy chủ.",
          "Could not verify admin access with the server."
        )
      );
      setVerification({
        status: "error",
        errorMessage: parsed.message,
        verifiedEmail: "",
        verifiedAt: "",
      });
      toast.error(parsed.message);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const navItems = [
    {
      id: "overview",
      label: t("Thống kê hệ thống", "System Stats"),
      title: t("Thống kê sử dụng hệ thống", "System Usage Statistics"),
      description: t(
        "Theo dõi tăng trưởng người dùng, sự kiện cưới, phản hồi RSVP và lưu lượng sử dụng Trợ lý AI.",
        "Monitor user growth, wedding events, RSVP engagement, and AI Assistant usage."
      ),
      icon: BarChart3,
    },
    {
      id: "ai-control",
      label: t("Công tắc AI", "AI Kill-Switch"),
      title: t("Kiểm soát Chatbot AI khẩn cấp", "Emergency AI Chatbot Control"),
      description: t(
        "Bật/tắt khẩn cấp Chatbot AI toàn hệ thống (HTTP 503), kiểm soát trần ngân sách LLM và theo dõi Tool Calling.",
        "Toggle the system-wide AI Kill-Switch (HTTP 503), enforce LLM monthly caps, and audit Tool Calling."
      ),
      icon: Bot,
    },
    {
      id: "ai-training",
      label: t("Prompt & Tri thức AI", "AI Training"),
      title: t("Quản trị Prompt & Tri thức AI", "AI Prompt & Knowledge Training"),
      description: t(
        "Quản lý phiên bản System Prompt, bổ sung/cập nhật kho tri thức cưới hỏi RAG và xuất dữ liệu hội thoại dạng JSONL.",
        "Manage System Prompt versions, update the wedding RAG knowledge base, and export conversation JSONL datasets."
      ),
      icon: Sparkles,
    },
    {
      id: "audit-logs",
      label: t("Nhật ký audit_logs", "Audit Logs"),
      title: t("Nhật ký hệ thống (audit_logs)", "System Audit Logs"),
      description: t(
        "Tra cứu lịch sử thao tác quản trị, lọc theo hành động/đối tượng, đối chiếu trước-sau và xuất CSV.",
        "Inspect admin operations, filter by action/entity, compare JSON diffs, and export CSV."
      ),
      icon: FileClock,
    },
    {
      id: "rbac",
      label: t("Ma trận RBAC", "RBAC Matrix"),
      title: t("Ma trận phân quyền RBAC", "RBAC Access Control Matrix"),
      description: t(
        "Tổng hợp phạm vi truy cập 4 vai trò (Guest, Couple, Co-organizer, Admin) và cơ chế xác thực 2 lớp.",
        "Access matrix across 4 roles (Guest, Couple, Co-organizer, Admin) and 2-layer security guards."
      ),
      icon: ShieldCheck,
    },
  ];

  const currentNav =
    navItems.find((item) => item.id === activeTab) || navItems[0];
  const aiDisabled = overviewData?.systemStatus?.aiChatbotEnabled === false;

  const verificationMessage =
    verification.status === "verified"
      ? t(
          "Xác thực 2 lớp thành công — BE xác nhận JWT hợp lệ & vai trò Quản trị viên (/api/auth/admin-only).",
          "2-Layer auth verified — Backend confirmed valid JWT & Administrator role (/api/auth/admin-only)."
        )
      : verification.status === "error"
        ? verification.errorMessage ||
          t(
            "Không thể kiểm tra endpoint /api/auth/admin-only.",
            "Could not verify endpoint /api/auth/admin-only."
          )
        : t(
            "Đang đối chiếu quyền lớp 2 với /api/auth/admin-only...",
            "Verifying Layer-2 permissions with /api/auth/admin-only..."
          );

  const displayRole =
    user?.role === "admin"
      ? t("Quản trị viên", "Administrator")
      : user?.role === "couple"
        ? t("Cặp đôi", "Couple")
        : ROLE_LABELS[user?.role] || user?.role;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1A17] flex flex-col">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 bg-white border-b border-[#E7E1D8]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab("overview")}
              className="flex items-center gap-2.5 cursor-pointer"
            >
              <span className="font-display italic font-bold text-2xl text-[#1F1A17]">
                .EverWedding
              </span>
              <span className="h-4 w-px bg-stone-300" />
              <span className="text-[13px] font-medium text-stone-600">
                {t("Quản trị", "Admin Portal")}
              </span>
            </button>
          </div>

          {/* Desktop Navigation Tabs */}
          <nav
            aria-label={t("Điều hướng quản trị", "Admin navigation")}
            className="hidden lg:flex items-center h-full gap-1"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  aria-current={isActive ? "page" : undefined}
                  onClick={() => setActiveTab(item.id)}
                  className={`relative h-full inline-flex items-center gap-2 px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    isActive
                      ? "text-[#1F1A17]"
                      : "text-[#6E645C] hover:text-[#1F1A17]"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                  {item.id === "ai-control" && (
                    <span
                      title={
                        aiDisabled
                          ? t("AI đang tạm tắt", "AI suspended")
                          : t("AI đang bật", "AI active")
                      }
                      className={`w-2 h-2 rounded-full ${
                        aiDisabled ? "bg-rose-500 animate-pulse" : "bg-[#2F6F52]"
                      }`}
                    />
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-3 right-3 h-[2px] bg-[#1F1A17] rounded-t-full" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Right Utilities */}
          <div className="flex items-center gap-2 shrink-0">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => navigate(ROUTE_PATHS.EVENT_HUB)}
              className="hidden sm:inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              Event Hub
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTE_PATHS.HOME)}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
              title={t("Trang chủ", "Home")}
            >
              <Home className="w-4 h-4" />
              <span className="hidden sm:inline">{t("Trang chủ", "Home")}</span>
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-2.5 sm:px-3 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
              title={t("Đăng xuất", "Sign out")}
            >
              <LogOut className="w-4 h-4" />
              <span className="hidden md:inline">
                {t("Đăng xuất", "Sign out")}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile/Tablet Tab Strip */}
        <div className="lg:hidden border-t border-[#EFEAE2] bg-white overflow-x-auto">
          <div className="flex items-center px-4 gap-1 min-w-max">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative inline-flex items-center gap-1.5 px-3 py-3 text-[13px] font-medium whitespace-nowrap ${
                    isActive ? "text-[#1F1A17]" : "text-[#6E645C]"
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  <span>{item.label}</span>
                  {item.id === "ai-control" && (
                    <span
                      className={`w-2 h-2 rounded-full ${
                        aiDisabled ? "bg-rose-500" : "bg-[#2F6F52]"
                      }`}
                    />
                  )}
                  {isActive && (
                    <span className="absolute bottom-0 left-2 right-2 h-[2px] bg-[#1F1A17]" />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">
              {currentNav.title}
            </h1>
            <p className="mt-1 text-sm text-[#5C534C]">
              {currentNav.description}
            </p>
            <p className="mt-1.5 text-xs text-[#7A6F66]">
              {t("Tài khoản đang đăng nhập:", "Signed in as:")}{" "}
              <strong className="text-[#1F1A17]">
                {user?.full_name || user?.email}
              </strong>{" "}
              ({displayRole})
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 self-start sm:self-end">
            <button
              type="button"
              onClick={handleReverify}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-medium bg-white border border-[#DED7CD] text-[#1F1A17] hover:bg-[#FAF8F5] cursor-pointer"
            >
              <RefreshCw
                className={`w-4 h-4 text-[#6E645C] ${
                  verification.status === "checking" || overviewLoading
                    ? "animate-spin"
                    : ""
                }`}
              />
              <span>
                {t("Kiểm tra lại quyền BE", "Re-verify BE Access")}
              </span>
            </button>
          </div>
        </div>

        {/* Layer-2 Verification Strip */}
        <section className="bg-white rounded-2xl border border-[#E7E1D8] px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            {verification.status === "verified" ? (
              <CheckCircle2 className="w-5 h-5 text-[#2F6F52] shrink-0 mt-0.5 sm:mt-0" />
            ) : verification.status === "error" ? (
              <XCircle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5 sm:mt-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0 mt-0.5 sm:mt-0" />
            )}
            <div className="text-[13px]">
              <div className="font-medium text-[#1F1A17]">
                {verificationMessage}
              </div>
              {verification.verifiedEmail && (
                <div className="text-xs text-[#6E645C] mt-0.5">
                  {t("Email xác thực:", "Verified email:")}{" "}
                  <span className="font-mono">{verification.verifiedEmail}</span>
                  {verification.verifiedAt && (
                    <>
                      {" · "}
                      {t("Lúc", "At")} {verification.verifiedAt}
                    </>
                  )}
                </div>
              )}
            </div>
          </div>

          {overviewData?.dataSource === "fallback" && (
            <span className="inline-flex items-center px-2.5 py-1 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200 shrink-0 self-start sm:self-center">
              {t(
                "Chế độ tương thích (chờ BE /api/admin/*)",
                "Compatibility mode (awaiting BE /api/admin/*)"
              )}
            </span>
          )}
        </section>

        {/* Active Tab Content */}
        {activeTab === "overview" && (
          <SystemStatsSection
            data={overviewData}
            loading={overviewLoading}
            verificationStatus={verification.status}
            onNavigateTab={setActiveTab}
          />
        )}

        {activeTab === "ai-control" && (
          <AiKillSwitchSection onAiSettingsChanged={loadOverview} />
        )}

        {activeTab === "ai-training" && verification.status === "verified" && (
          <AiTrainingPanel />
        )}

        {activeTab === "audit-logs" && <AuditLogsSection />}

        {activeTab === "rbac" && <RbacMatrixSection />}
      </main>
    </div>
  );
}
