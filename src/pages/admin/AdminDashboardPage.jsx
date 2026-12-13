import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  CheckCircle2,
  Home,
  LayoutDashboard,
  LogOut,
  RefreshCw,
  ShieldCheck,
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
import { extractApiError } from "../../services/api";
import authApi from "../../services/authApi";

const RBAC_MATRIX = [
  {
    route: "/, /w/:slug",
    scope: "Công khai (Public)",
    scopeEn: "Public",
    guard: "Không yêu cầu đăng nhập",
    guardEn: "No login required",
    allowed: "Tất cả khách truy cập",
    allowedEn: "All visitors",
  },
  {
    route: "/login, /register, /forgot-password",
    scope: "Khách chưa đăng nhập",
    scopeEn: "Guest only",
    guard: "PublicOnlyRoute",
    guardEn: "PublicOnlyRoute",
    allowed: "Tự điều hướng vào workspace nếu đã đăng nhập",
    allowedEn: "Redirects to workspace if signed in",
  },
  {
    route: "/hub, /create-event, /website-design, /event-settings",
    scope: "Quản trị sự kiện cưới",
    scopeEn: "Wedding Workspace",
    guard: "ProtectedRoute (couple, admin) + JWT Bearer",
    guardEn: "ProtectedRoute (couple, admin) + JWT Bearer",
    allowed: "Cặp đôi (couple), Quản trị viên (admin)",
    allowedEn: "Couple (couple), Administrator (admin)",
  },
  {
    route: "/admin, /admin/*",
    scope: "Quản trị hệ thống",
    scopeEn: "System Administration",
    guard: "ProtectedRoute (admin) + BE authorize('admin')",
    guardEn: "ProtectedRoute (admin) + BE authorize('admin')",
    allowed: "Chỉ Quản trị viên (admin) — vai trò khác trả 403",
    allowedEn: "Admin only — other roles return 403",
  },
];

export default function AdminDashboardPage() {
  const { user, logout } = useAuth();
  const { isEnglish, t } = useLanguage();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [verification, setVerification] = useState({
    status: "checking",
    errorMessage: "",
    verifiedEmail: "",
  });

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
        });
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
        });
      });

    return () => {
      cancelled = true;
    };
  }, [navigate, location, user?.email, user?.role]);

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
      });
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
      });
      toast.error(parsed.message);
    }
  };

  const handleLogout = () => {
    logout();
    navigate(ROUTE_PATHS.LOGIN, { replace: true });
  };

  const verificationMessage =
    verification.status === "verified"
      ? t(
          "BE xác nhận JWT hợp lệ & vai trò Quản trị viên.",
          "Backend confirmed valid JWT & Administrator role."
        )
      : verification.status === "error"
      ? verification.errorMessage ||
        t(
          "Không thể kiểm tra endpoint /api/auth/admin-only.",
          "Could not verify endpoint /api/auth/admin-only."
        )
      : t(
          "Đang đối chiếu quyền với /api/auth/admin-only...",
          "Verifying permissions with /api/auth/admin-only..."
        );

  const displayRole =
    user?.role === "admin"
      ? t("Quản trị viên", "Administrator")
      : user?.role === "couple"
      ? t("Cặp đôi", "Couple")
      : ROLE_LABELS[user?.role] || user?.role;

  return (
    <div className="min-h-screen bg-[#FAF8F5] text-[#1F1A17] flex flex-col">
      <header className="sticky top-0 z-20 bg-white border-b border-stone-200">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 min-h-16 py-2 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-display italic font-bold text-2xl text-[#1F1A17]">
              .EverWedding
            </span>
            <span className="h-4 w-px bg-stone-300" />
            <span className="text-sm font-medium text-stone-600">
              {t("Cổng Quản trị (Admin)", "Admin Portal")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />
            <button
              type="button"
              onClick={() => navigate(ROUTE_PATHS.EVENT_HUB)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              Event Hub
            </button>
            <button
              type="button"
              onClick={() => navigate(ROUTE_PATHS.HOME)}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-stone-700 hover:bg-stone-100 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              {t("Trang chủ", "Home")}
            </button>
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-medium text-rose-700 hover:bg-rose-50 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
              {t("Đăng xuất", "Sign out")}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h1 className="font-display text-3xl font-semibold text-[#1F1A17]">
              {t("Quản trị hệ thống EverWedding", "EverWedding System Admin")}
            </h1>
            <p className="mt-1 text-sm text-stone-600">
              {t("Tài khoản đang đăng nhập:", "Signed in as:")}{" "}
              <strong>{user?.full_name || user?.email}</strong> ({displayRole})
            </p>
          </div>

          <button
            type="button"
            onClick={handleReverify}
            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-sm font-medium bg-white border border-stone-300 hover:bg-stone-50 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="w-4 h-4" />
            {t("Kiểm tra lại quyền BE", "Re-verify BE Access")}
          </button>
        </div>

        <section className="bg-white rounded-2xl border border-stone-200 p-5 flex items-center gap-3">
          {verification.status === "verified" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : verification.status === "error" ? (
            <XCircle className="w-5 h-5 text-rose-600 shrink-0" />
          ) : (
            <ShieldCheck className="w-5 h-5 text-amber-600 shrink-0" />
          )}
          <div className="text-sm">
            <div className="font-medium text-[#1F1A17]">
              {verificationMessage}
            </div>
            {verification.verifiedEmail && (
              <div className="text-xs text-stone-500 mt-0.5">
                {t(
                  "Xác thực từ /api/auth/admin-only:",
                  "Verified via /api/auth/admin-only:"
                )}{" "}
                {verification.verifiedEmail}
              </div>
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-stone-200 overflow-hidden">
          <div className="px-6 py-4 border-b border-stone-200">
            <h2 className="text-base font-semibold text-[#1F1A17]">
              {t(
                "Ma trận phân quyền RBAC (v0.2)",
                "RBAC Access Control Matrix (v0.2)"
              )}
            </h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200 text-xs text-stone-600">
                  <th className="py-3 px-6 font-semibold">
                    {t("Tuyến đường", "Route")}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t("Phạm vi", "Scope")}
                  </th>
                  <th className="py-3 px-4 font-semibold">
                    {t("Lớp bảo vệ", "Guard")}
                  </th>
                  <th className="py-3 px-6 font-semibold">
                    {t("Vai trò cho phép", "Allowed Roles")}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {RBAC_MATRIX.map((row) => (
                  <tr key={row.route}>
                    <td className="py-3.5 px-6 font-mono text-xs font-medium text-[#1F1A17]">
                      {row.route}
                    </td>
                    <td className="py-3.5 px-4 text-stone-700">
                      {isEnglish ? row.scopeEn : row.scope}
                    </td>
                    <td className="py-3.5 px-4 text-stone-600">
                      {isEnglish ? row.guardEn : row.guard}
                    </td>
                    <td className="py-3.5 px-6 text-stone-700">
                      {isEnglish ? row.allowedEn : row.allowed}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}

