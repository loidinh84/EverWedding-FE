import { useState } from "react";
import { Check, Lock, Minus, Shield } from "lucide-react";
import { useLanguage } from "../../../hooks/useLanguage";

const RBAC_MATRIX = [
  {
    id: "public",
    category: "public",
    route: "/, /w/:slug, /rsvp/:slug, /contact/:slug, /invitation/:token",
    scopeVi: "Trang chủ, Thiệp cưới & RSVP công khai",
    scopeEn: "Landing, Public Wedding & Guest RSVP",
    guardVi: "Công khai (Không cần JWT) · Rate Limit",
    guardEn: "Public (No JWT) · Rate Limited",
    guest: "full",
    couple: "full",
    coorganizer: "full",
    admin: "full",
  },
  {
    id: "auth-guest",
    category: "auth",
    route: "/login, /register, /forgot-password, /reset-password",
    scopeVi: "Xác thực tài khoản",
    scopeEn: "Authentication Flow",
    guardVi: "PublicOnlyRoute (Tự chuyển về Hub nếu đã đăng nhập)",
    guardEn: "PublicOnlyRoute (Redirects signed-in users)",
    guest: "full",
    couple: "redirect",
    coorganizer: "redirect",
    admin: "redirect",
  },
  {
    id: "workspace-core",
    category: "workspace",
    route: "/hub, /create-event, /onboarding/wedding, /website-design, /invitations-studio",
    scopeVi: "Không gian quản trị sự kiện & Thiết kế thiệp",
    scopeEn: "Wedding Workspace & Invitation Studio",
    guardVi: "ProtectedRoute (couple, admin) + JWT + Ownership Check",
    guardEn: "ProtectedRoute (couple, admin) + JWT + Ownership Check",
    guest: "none",
    couple: "full",
    coorganizer: "limited",
    admin: "full",
  },
  {
    id: "workspace-planning",
    category: "workspace",
    route: "/guest-list, /seating-chart, /budget, /vendors, /registry, /checklist",
    scopeVi: "Khách mời, Bàn tiệc, Ngân sách, Nhà cung cấp, Checklist",
    scopeEn: "Guests, Seating, Budget, Vendors, Registry & Checklist",
    guardVi: "ProtectedRoute + BE authenticate + Chống IDOR theo wedding_id",
    guardEn: "ProtectedRoute + BE authenticate + wedding_id IDOR Guard",
    guest: "none",
    couple: "full",
    coorganizer: "limited",
    admin: "full",
  },
  {
    id: "ai-endpoints",
    category: "ai",
    route: "/api/ai/chat, /api/ai/session-chat, /api/ai/tools/execute",
    scopeVi: "Trợ lý AI (Khách mời & Chủ tiệc) + Tool Calling",
    scopeEn: "AI Assistant (Guest & Owner) + Tool Calling",
    guardVi: "requireAiEnabled (Kill-Switch 503) + PII Masking + Owner Write Check",
    guardEn: "requireAiEnabled (Kill-Switch 503) + PII Masking + Owner Write Check",
    guest: "limited",
    couple: "full",
    coorganizer: "limited",
    admin: "full",
  },
  {
    id: "admin-portal",
    category: "admin",
    route: "/admin, /admin/*, /api/auth/admin-only, /api/admin/*",
    scopeVi: "Cổng Quản trị hệ thống, Audit Logs & Kill-Switch",
    scopeEn: "System Admin Portal, Audit Logs & Emergency Kill-Switch",
    guardVi: "Xác thực 2 lớp: ProtectedRoute(admin) + BE authorize('admin') → 403",
    guardEn: "2-Layer Guard: ProtectedRoute(admin) + BE authorize('admin') → 403",
    guest: "none",
    couple: "none",
    coorganizer: "none",
    admin: "full",
  },
];

function PermissionBadge({ level, t }) {
  if (level === "full") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 text-[#2F6F52] border border-emerald-200/80">
        <Check className="w-3 h-3" />
        {t("Toàn quyền", "Full")}
      </span>
    );
  }
  if (level === "limited") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200/80">
        {t("Theo vai trò", "Scoped")}
      </span>
    );
  }
  if (level === "redirect") {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-stone-100 text-stone-600">
        {t("Chuyển hướng", "Redirect")}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200/70">
      <Minus className="w-3 h-3" />
      {t("403 Chặn", "403 Denied")}
    </span>
  );
}

export default function RbacMatrixSection() {
  const { isEnglish, t } = useLanguage();
  const [filter, setFilter] = useState("all");

  const categories = [
    { id: "all", label: t("Tất cả", "All") },
    { id: "public", label: t("Công khai", "Public") },
    { id: "workspace", label: t("Sự kiện cưới", "Workspace") },
    { id: "ai", label: t("AI & Tools", "AI & Tools") },
    { id: "admin", label: t("Quản trị", "Admin") },
  ];

  const rows =
    filter === "all"
      ? RBAC_MATRIX
      : RBAC_MATRIX.filter((item) => item.category === filter);

  return (
    <div className="space-y-6">
      {/* Security Architecture Summary */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white rounded-2xl border border-[#E7E1D8] p-5">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1F1A17]">
            <Shield className="w-4 h-4 text-[#2F6F52]" />
            {t("Xác thực 2 lớp Admin", "2-Layer Admin Verification")}
          </div>
          <p className="mt-2 text-[13px] text-[#6E645C] leading-relaxed">
            {t(
              "Lớp 1 kiểm tra JWT & role tại ProtectedRoute trên FE; Lớp 2 đối chiếu trực tiếp với BE qua GET /api/auth/admin-only (authorize('admin')).",
              "Layer 1 checks JWT & role in FE ProtectedRoute; Layer 2 verifies live against BE via GET /api/auth/admin-only (authorize('admin'))."
            )}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E1D8] p-5">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1F1A17]">
            <Lock className="w-4 h-4 text-[#9F584A]" />
            {t("Chống truy cập chéo (IDOR)", "Cross-Tenant IDOR Guard")}
          </div>
          <p className="mt-2 text-[13px] text-[#6E645C] leading-relaxed">
            {t(
              "Mọi API khách mời, ngân sách, checklist đều xác minh quyền sở hữu wedding_id hoặc vai trò đồng tổ chức (Editor/Viewer).",
              "All guest, budget, and checklist APIs validate wedding_id ownership or co-organizer membership (Editor/Viewer)."
            )}
          </p>
        </div>

        <div className="bg-white rounded-2xl border border-[#E7E1D8] p-5">
          <div className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#1F1A17]">
            <Shield className="w-4 h-4 text-[#1F1A17]" />
            {t("Bảo vệ AI & PII", "AI Kill-Switch & PII Shield")}
          </div>
          <p className="mt-2 text-[13px] text-[#6E645C] leading-relaxed">
            {t(
              "Chế độ Guest chỉ đọc thông tin công khai; thao tác ghi từ Tool Calling yêu cầu chủ tiệc xác nhận và bị chặn ngay khi tắt Kill-Switch.",
              "Guest mode is strictly read-only; Tool Calling writes require owner confirmation and halt immediately when Kill-Switch is OFF."
            )}
          </p>
        </div>
      </section>

      {/* Matrix Table */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="px-6 py-4 border-b border-[#EFEAE2] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-[16px] font-semibold text-[#1F1A17]">
              {t(
                "Ma trận phân quyền RBAC (EverWedding v1.0)",
                "RBAC Access Control Matrix (EverWedding v1.0)"
              )}
            </h2>
            <p className="text-[12px] text-[#6E645C] mt-0.5">
              {t(
                "Quy định quyền truy cập theo 4 nhóm vai trò cho cả Frontend Routes và Backend APIs",
                "Role permissions across all 4 roles for Frontend Routes and Backend APIs"
              )}
            </p>
          </div>

          <div className="inline-flex flex-wrap rounded-xl bg-[#F5F1EC] p-1 self-start sm:self-center">
            {categories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setFilter(c.id)}
                className={`px-3 py-1 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                  filter === c.id
                    ? "bg-white text-[#1F1A17] shadow-xs"
                    : "text-[#6E645C] hover:text-[#1F1A17]"
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-[13px] border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#EFEAE2] text-[12px] text-[#6E645C]">
                <th className="py-3.5 px-6 font-semibold">
                  {t("Tuyến đường / Endpoint", "Route / Endpoint")}
                </th>
                <th className="py-3.5 px-4 font-semibold">
                  {t("Phạm vi & Lớp bảo vệ", "Scope & Guard")}
                </th>
                <th className="py-3.5 px-3 font-semibold text-center">
                  {t("Khách", "Guest")}
                </th>
                <th className="py-3.5 px-3 font-semibold text-center">
                  {t("Cặp đôi", "Couple")}
                </th>
                <th className="py-3.5 px-3 font-semibold text-center">
                  {t("Đồng tổ chức", "Co-org")}
                </th>
                <th className="py-3.5 px-4 font-semibold text-center">Admin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F1ECE5]">
              {rows.map((row) => (
                <tr key={row.id} className="hover:bg-[#FCFBF9]">
                  <td className="py-4 px-6 font-mono text-[12px] font-medium text-[#1F1A17] max-w-xs">
                    {row.route}
                  </td>
                  <td className="py-4 px-4">
                    <div className="font-medium text-[#1F1A17]">
                      {isEnglish ? row.scopeEn : row.scopeVi}
                    </div>
                    <div className="text-[12px] text-[#6E645C] mt-0.5">
                      {isEnglish ? row.guardEn : row.guardVi}
                    </div>
                  </td>
                  <td className="py-4 px-3 text-center whitespace-nowrap">
                    <PermissionBadge level={row.guest} t={t} />
                  </td>
                  <td className="py-4 px-3 text-center whitespace-nowrap">
                    <PermissionBadge level={row.couple} t={t} />
                  </td>
                  <td className="py-4 px-3 text-center whitespace-nowrap">
                    <PermissionBadge level={row.coorganizer} t={t} />
                  </td>
                  <td className="py-4 px-4 text-center whitespace-nowrap">
                    <PermissionBadge level={row.admin} t={t} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
