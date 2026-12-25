import { useState } from "react";
import { ArrowUpRight, Activity, Bot, CalendarHeart, Users } from "lucide-react";
import { useLanguage } from "../../../hooks/useLanguage";

const formatVnd = (amount, isEnglish) =>
  new Intl.NumberFormat(isEnglish ? "en-US" : "vi-VN").format(
    Math.round(Number(amount) || 0)
  ) + (isEnglish ? " VND" : " đ");

const formatDate = (iso, isEnglish) => {
  if (!iso) return isEnglish ? "Date TBD" : "Chưa đặt ngày";
  try {
    return new Date(iso).toLocaleDateString(isEnglish ? "en-US" : "vi-VN");
  } catch {
    return "—";
  }
};

export default function SystemStatsSection({
  data,
  loading,
  verificationStatus,
  onNavigateTab,
}) {
  const { isEnglish, t } = useLanguage();
  const [chartMetric, setChartMetric] = useState("users");
  const [hoveredIdx, setHoveredIdx] = useState(null);

  if (loading && !data) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-36 rounded-2xl bg-white border border-[#E7E1D8]" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-8 h-80 rounded-2xl bg-white border border-[#E7E1D8]" />
          <div className="lg:col-span-4 h-80 rounded-2xl bg-white border border-[#E7E1D8]" />
        </div>
      </div>
    );
  }

  const kpis = data?.kpis || {};
  const trend = data?.trend7d || [];
  const systemStatus = data?.systemStatus || { aiChatbotEnabled: true };
  const locale = isEnglish ? "en-US" : "vi-VN";

  const metricMeta = {
    users: {
      label: t("Tài khoản / Sự kiện", "Accounts / Events"),
      fill: "#1F1A17",
    },
    orders: {
      label: t("Đơn VietQR", "VietQR Orders"),
      fill: "#9F584A",
    },
    aiCalls: {
      label: t("Lượt gọi AI", "AI Requests"),
      fill: "#2F6F52",
    },
  };

  const maxVal = Math.max(
    1,
    ...trend.map((d) => Number(d[chartMetric] || 0))
  );
  const rsvpRate = Math.min(100, Math.max(0, Number(kpis.rsvpRate || 0)));
  const ringRadius = 44;
  const ringCirc = 2 * Math.PI * ringRadius;
  const ringOffset = ringCirc * (1 - rsvpRate / 100);

  const metrics = [
    {
      label: t("Tài khoản nền tảng", "Platform Accounts"),
      value: (kpis.totalUsers ?? 0).toLocaleString(locale),
      detail: t(
        `${kpis.activeUsers ?? 0} hoạt động · ${kpis.lockedUsers ?? 0} khóa`,
        `${kpis.activeUsers ?? 0} active · ${kpis.lockedUsers ?? 0} locked`
      ),
      icon: Users,
      tab: "rbac",
    },
    {
      label: t("Sự kiện đám cưới", "Wedding Events"),
      value: (kpis.totalWeddings ?? 0).toLocaleString(locale),
      detail: t(
        `${kpis.publishedInvitations ?? 0} thiệp xuất bản · ${kpis.totalGuests ?? 0} khách`,
        `${kpis.publishedInvitations ?? 0} published · ${kpis.totalGuests ?? 0} guests`
      ),
      icon: CalendarHeart,
      tab: "audit-logs",
    },
    {
      label: t("Doanh thu VietQR", "VietQR Revenue"),
      value: formatVnd(kpis.totalRevenue || 0, isEnglish),
      detail: t(
        `${kpis.pendingOrders ?? 0} chờ duyệt · ${kpis.paidOrders ?? 0} đã thu`,
        `${kpis.pendingOrders ?? 0} pending · ${kpis.paidOrders ?? 0} paid`
      ),
      icon: Activity,
      tab: "audit-logs",
      accent: (kpis.pendingOrders || 0) > 0,
    },
    {
      label: t("Hoạt động Trợ lý AI", "AI Assistant Usage"),
      value: (kpis.aiCalls ?? 0).toLocaleString(locale),
      detail: t(
        `${(kpis.aiTotalTokens ?? 0).toLocaleString(locale)} tokens · ${
          systemStatus.aiChatbotEnabled ? "Đang bật" : "Đã tắt khẩn cấp"
        }`,
        `${(kpis.aiTotalTokens ?? 0).toLocaleString(locale)} tokens · ${
          systemStatus.aiChatbotEnabled ? "Active" : "Kill-Switch OFF"
        }`
      ),
      icon: Bot,
      tab: "ai-control",
      accent: systemStatus.aiChatbotEnabled === false,
    },
  ];

  const orderStatusMap = {
    pending: {
      label: t("Chờ duyệt", "Pending"),
      dot: "bg-amber-500",
      text: "text-amber-800",
    },
    paid: {
      label: t("Đã duyệt", "Paid"),
      dot: "bg-[#2F6F52]",
      text: "text-[#2F6F52]",
    },
    rejected: {
      label: t("Từ chối", "Rejected"),
      dot: "bg-rose-500",
      text: "text-rose-700",
    },
  };

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Band */}
      <section className="bg-white rounded-2xl border border-[#E7E1D8] overflow-hidden">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-[#EFEAE2]">
          {metrics.map((m) => {
            const Icon = m.icon;
            return (
              <button
                key={m.label}
                type="button"
                onClick={() => onNavigateTab(m.tab)}
                className="group text-left p-6 sm:p-7 hover:bg-[#FCFBF9] transition-colors cursor-pointer"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#6E645C]">
                    <Icon className="w-3.5 h-3.5 text-[#8C8178]" />
                    {m.label}
                  </span>
                  <ArrowUpRight className="w-4 h-4 text-[#B5AAA0] group-hover:text-[#1F1A17] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>

                <div
                  className={`mt-3 font-mono text-[26px] sm:text-[30px] font-semibold tracking-tight leading-none ${
                    m.accent ? "text-[#9F584A]" : "text-[#1F1A17]"
                  }`}
                >
                  {m.value}
                </div>

                <p className="mt-3 text-[13px] text-[#6E645C] truncate">
                  {m.detail}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Main Analytics Row: 8 cols Chart + 4 cols RSVP & Health */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 7-Day Activity Chart */}
        <section className="lg:col-span-8 bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-7 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#EFEAE2]">
            <div>
              <h2 className="text-[18px] font-semibold text-[#1F1A17] tracking-tight">
                {t("Nhịp độ hoạt động 7 ngày gần nhất", "7-Day System Activity")}
              </h2>
              <p className="text-[13px] text-[#6E645C] mt-0.5">
                {t(
                  "Phân bố lưu lượng tạo mới và gọi AI theo từng ngày",
                  "Daily distribution of growth, orders, and AI usage"
                )}
              </p>
            </div>

            <div className="inline-flex rounded-xl bg-[#F5F1EC] p-1 self-start sm:self-auto">
              {Object.entries(metricMeta).map(([key, cfg]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setChartMetric(key)}
                  className={`px-3 py-1.5 rounded-lg text-[12px] font-medium transition-all cursor-pointer ${
                    chartMetric === key
                      ? "bg-white text-[#1F1A17] shadow-xs"
                      : "text-[#6E645C] hover:text-[#1F1A17]"
                  }`}
                >
                  {cfg.label}
                </button>
              ))}
            </div>
          </div>

          <div className="mt-7 relative">
            <div className="absolute inset-x-0 top-0 bottom-8 flex flex-col justify-between pointer-events-none">
              {[0, 1, 2, 3].map((line) => (
                <div
                  key={line}
                  className="w-full border-t border-dashed border-[#EFEAE2]"
                />
              ))}
            </div>

            <div className="relative grid grid-cols-7 gap-3 sm:gap-5 items-end h-52 pt-4">
              {trend.map((day, idx) => {
                const val = Number(day[chartMetric] || 0);
                const heightPct =
                  val === 0 ? 4 : Math.max(10, Math.round((val / maxVal) * 100));
                const isHovered = hoveredIdx === idx;

                return (
                  <div
                    key={day.key}
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                    className="flex flex-col items-center justify-end h-full gap-2 cursor-default"
                  >
                    <span
                      className={`font-mono text-[12px] transition-colors ${
                        isHovered || val > 0
                          ? "text-[#1F1A17] font-semibold"
                          : "text-[#A69B91]"
                      }`}
                    >
                      {val}
                    </span>
                    <div className="w-full max-w-[42px] h-36 flex items-end justify-center">
                      <div
                        style={{
                          height: `${heightPct}%`,
                          backgroundColor:
                            val === 0 ? "#EAE4DC" : metricMeta[chartMetric].fill,
                        }}
                        className={`w-full rounded-t-lg transition-all duration-300 ${
                          isHovered ? "opacity-100 scale-x-105" : "opacity-90"
                        }`}
                      />
                    </div>
                    <span className="font-mono text-[12px] text-[#6E645C]">
                      {day.label}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* RSVP Gauge & System Health */}
        <section className="lg:col-span-4 bg-white rounded-2xl border border-[#E7E1D8] p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <h2 className="text-[18px] font-semibold text-[#1F1A17] tracking-tight">
              {t("Tỉ lệ phản hồi & Sức khỏe", "RSVP Rate & System Health")}
            </h2>
            <p className="text-[13px] text-[#6E645C] mt-0.5">
              {t(
                "Tình trạng phản hồi khách mời và các dịch vụ cốt lõi",
                "Guest RSVP engagement and core services status"
              )}
            </p>

            <div className="my-6 flex items-center gap-5">
              <div className="relative w-24 h-24 shrink-0">
                <svg className="w-full h-full -rotate-90" viewBox="0 0 104 104">
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="#F0EAE2"
                    strokeWidth="9"
                  />
                  <circle
                    cx="52"
                    cy="52"
                    r={ringRadius}
                    fill="none"
                    stroke="#2F6F52"
                    strokeWidth="9"
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    className="transition-all duration-500"
                  />
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="font-mono text-lg font-semibold text-[#1F1A17]">
                    {rsvpRate}%
                  </span>
                  <span className="text-[11px] text-[#7A6F66]">RSVP</span>
                </div>
              </div>

              <div className="flex-1 space-y-2 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#2F6F52]" />
                    {t("Tham dự", "Attending")}
                  </span>
                  <span className="font-mono font-semibold text-[#1F1A17]">
                    {kpis.rsvpAttending ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#9F584A]" />
                    {t("Từ chối", "Declined")}
                  </span>
                  <span className="font-mono font-semibold text-[#1F1A17]">
                    {kpis.rsvpDeclined ?? 0}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-[#4A423C]">
                    <span className="w-2 h-2 rounded-full bg-[#D8CFC5]" />
                    {t("Chờ hồi đáp", "Pending")}
                  </span>
                  <span className="font-mono font-semibold text-[#6E645C]">
                    {kpis.rsvpPending ?? 0}
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-[#EFEAE2] space-y-2.5 text-[13px]">
            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">
                {t("Xác thực 2 lớp Admin", "Admin 2-Layer Auth")}
              </span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  verificationStatus === "verified"
                    ? "text-[#2F6F52]"
                    : "text-amber-700"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    verificationStatus === "verified"
                      ? "bg-[#2F6F52]"
                      : "bg-amber-500"
                  }`}
                />
                {verificationStatus === "verified"
                  ? t("Đã xác thực BE", "BE Verified")
                  : t("Đang kiểm tra", "Checking")}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">
                {t("Công tắc Chatbot AI", "AI Chatbot Switch")}
              </span>
              <button
                type="button"
                onClick={() => onNavigateTab("ai-control")}
                className={`inline-flex items-center gap-1.5 font-medium cursor-pointer hover:underline ${
                  systemStatus.aiChatbotEnabled
                    ? "text-[#2F6F52]"
                    : "text-rose-700"
                }`}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    systemStatus.aiChatbotEnabled
                      ? "bg-[#2F6F52]"
                      : "bg-rose-600"
                  }`}
                />
                {systemStatus.aiChatbotEnabled
                  ? t("Đang hoạt động", "Enabled")
                  : t("Tạm khóa khẩn cấp", "Emergency OFF")}
              </button>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-[#6E645C]">
                {t("Quản trị viên (Admin)", "Administrators")}
              </span>
              <span className="font-mono font-semibold text-[#1F1A17]">
                {kpis.adminCount ?? 1}
              </span>
            </div>
          </div>
        </section>
      </div>

      {/* Bottom Feed: Recent Weddings & Latest Orders */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#EFEAE2]">
            <h3 className="text-[16px] font-semibold text-[#1F1A17]">
              {t("Sự kiện đám cưới gần đây", "Recent Wedding Events")}
            </h3>
            <span className="text-[12px] text-[#7A6F66] font-mono">
              {(data?.latestWeddings || []).length} {t("mục", "items")}
            </span>
          </div>

          {(data?.latestWeddings || []).length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#7A6F66]">
              {t(
                "Chưa có sự kiện đám cưới nào được ghi nhận.",
                "No wedding events recorded yet."
              )}
            </p>
          ) : (
            <div className="divide-y divide-[#F1ECE5]">
              {data.latestWeddings.map((w) => (
                <div
                  key={w.id}
                  className="py-3.5 flex items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="font-medium text-[14px] text-[#1F1A17] truncate">
                      {w.title}
                    </div>
                    <div className="text-[12px] text-[#6E645C] font-mono truncate mt-0.5">
                      {w.slug ? `/w/${w.slug}` : `#${String(w.id).slice(0, 8)}`}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 text-[12px] font-medium ${
                        w.is_published ? "text-[#2F6F52]" : "text-[#7A6F66]"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          w.is_published ? "bg-[#2F6F52]" : "bg-[#C9BFB2]"
                        }`}
                      />
                      {w.is_published
                        ? t("Đã xuất bản", "Published")
                        : t("Bản nháp", "Draft")}
                    </span>
                    <div className="text-[12px] text-[#8C8178] mt-0.5">
                      {formatDate(w.event_date || w.created_at, isEnglish)}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bg-white rounded-2xl border border-[#E7E1D8] p-6">
          <div className="flex items-center justify-between pb-3.5 border-b border-[#EFEAE2]">
            <h3 className="text-[16px] font-semibold text-[#1F1A17]">
              {t("Đơn nâng cấp VietQR mới nhất", "Latest VietQR Orders")}
            </h3>
            <button
              type="button"
              onClick={() => onNavigateTab("audit-logs")}
              className="text-[12px] font-medium text-[#9F584A] hover:underline cursor-pointer"
            >
              {t("Xem nhật ký", "View Audit Logs")}
            </button>
          </div>

          {(data?.latestOrders || []).length === 0 ? (
            <p className="py-10 text-center text-[13px] text-[#7A6F66]">
              {t(
                "Chưa có đơn nâng cấp gói dịch vụ nào trong hệ thống.",
                "No subscription upgrade orders recorded yet."
              )}
            </p>
          ) : (
            <div className="divide-y divide-[#F1ECE5]">
              {data.latestOrders.map((order) => {
                const st = orderStatusMap[order.status] || orderStatusMap.pending;
                return (
                  <div
                    key={order.id}
                    className="py-3.5 flex items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[13px] font-semibold text-[#1F1A17]">
                          {order.order_code}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 text-[12px] font-medium ${st.text}`}
                        >
                          <span
                            className={`w-1.5 h-1.5 rounded-full ${st.dot}`}
                          />
                          {st.label}
                        </span>
                      </div>
                      <p className="text-[12px] text-[#6E645C] truncate mt-0.5">
                        {order.user?.full_name || t("Người dùng", "User")} ·{" "}
                        {order.plan_name}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-[13px] font-semibold text-[#1F1A17]">
                        {formatVnd(order.final_amount, isEnglish)}
                      </div>
                      <div className="text-[12px] text-[#8C8178]">
                        {formatDate(order.created_at, isEnglish)}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
