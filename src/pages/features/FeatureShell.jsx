import { useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { LanguageSwitcher } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";

/**
 * Suy luận metadata thương hiệu .EverWedding từ tiêu đề trang
 */
function getFeatureMeta(title = "", isEnglish = false) {
  const t = title.toLowerCase();
  if (t.includes("khách") || t.includes("guest")) {
    return { badge: isEnglish ? "GUESTS+" : "KHÁCH MỜI+" };
  }
  if (t.includes("liên hệ") || t.includes("contact")) {
    return { badge: isEnglish ? "CONTACTS+" : "LIÊN HỆ+" };
  }
  if (t.includes("rsvp")) {
    return { badge: "RSVP+" };
  }
  if (t.includes("quà") || t.includes("registry")) {
    return { badge: isEnglish ? "REGISTRY+" : "QUÀ MỪNG+" };
  }
  if (t.includes("ngân sách") || t.includes("budget")) {
    return { badge: isEnglish ? "BUDGET+" : "NGÂN SÁCH+" };
  }
  if (t.includes("nhà cung cấp") || t.includes("đối tác") || t.includes("vendor")) {
    return { badge: isEnglish ? "VENDORS+" : "ĐỐI TÁC+" };
  }
  if (t.includes("checklist") || t.includes("công việc") || t.includes("phân công")) {
    return { badge: "CHECKLIST+" };
  }
  if (t.includes("lưu trú") || t.includes("di chuyển") || t.includes("travel")) {
    return { badge: isEnglish ? "TRAVEL+" : "LƯU TRÚ+" };
  }
  if (t.includes("thiệp") || t.includes("invitation") || t.includes("stationery")) {
    return { badge: isEnglish ? "STATIONERY+" : "THIỆP CƯỚI+" };
  }
  if (t.includes("album") || t.includes("photo") || t.includes("khoảnh khắc")) {
    return { badge: "ALBUM+" };
  }
  if (t.includes("lịch") || t.includes("schedule")) {
    return { badge: isEnglish ? "SCHEDULE+" : "LỊCH TRÌNH+" };
  }
  if (t.includes("dashboard") || t.includes("tổng hợp") || t.includes("kpi")) {
    return { badge: "DASHBOARD+" };
  }
  if (t.includes("bàn") || t.includes("seating")) {
    return { badge: isEnglish ? "SEATING+" : "BÀN TIỆC+" };
  }
  return { badge: isEnglish ? "FEATURE+" : "TÍNH NĂNG+" };
}

/**
 * Khung layout chuẩn .EverWedding toàn màn hình cho các trang chức năng mở từ Trung tâm sự kiện (/hub).
 * Giữ nguyên không gian rộng rãi, header chuyên nghiệp với 1 nút quay lại duy nhất và badge nhận diện.
 */
export default function FeatureShell({
  title,
  subtitle,
  badgeText,
  wedding,
  actions,
  children,
}) {
  const navigate = useNavigate();
  const { isEnglish, t } = useLanguage();
  const meta = useMemo(
    () => getFeatureMeta(title, isEnglish),
    [title, isEnglish]
  );
  const displayBadge = badgeText || meta.badge;

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1F1A17] font-sans antialiased">
      {/* Top Header: 1 nút quay lại duy nhất, căn thẳng lề tuyệt đối với nội dung <main> (max-w-[1440px]) */}
      <header className="sticky top-0 z-20 border-b border-stone-200 bg-white shadow-2xs">
        <div className="mx-auto w-full max-w-[1440px] min-h-14 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-10 py-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            {/* Nút quay lại Trung tâm sự kiện duy nhất */}
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.EVENT_HUB, { state: { wedding } })
              }
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-black transition cursor-pointer shrink-0"
              title={t("Quay lại Trung tâm sự kiện", "Back to Event Hub")}
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">
                {t("Trung tâm sự kiện", "Event Hub")}
              </span>
            </button>

            <span className="hidden sm:block h-4 w-px bg-stone-200 shrink-0" />

            {/* Logo thương hiệu .EverWedding */}
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden md:inline font-display italic font-bold text-lg text-[#1F1A17] shrink-0">
                .EverWedding
              </span>
              <span className="hidden md:inline text-stone-300 shrink-0">|</span>
              <h1 className="text-xs sm:text-sm font-semibold text-[#1F1A17] truncate max-w-[180px] sm:max-w-none">
                {title}
              </h1>
            </div>

            {/* Pill Badge */}
            <span className="hidden md:inline-block rounded-md border border-stone-300 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-stone-500 uppercase shrink-0">
              {displayBadge}
            </span>

            {/* Subtitle nếu có */}
            {subtitle && (
              <span className="hidden lg:inline text-xs text-stone-400 truncate max-w-[320px]">
                · {subtitle}
              </span>
            )}
          </div>

          {/* Action buttons của trang (Thêm mới, Lưu, Bộ lọc...) */}
          <div className="flex flex-wrap items-center gap-1.5 sm:gap-2.5 shrink-0">
            <LanguageSwitcher />
            {actions}
          </div>
        </div>
      </header>

      {/* Nội dung chính toàn màn hình, thẳng lề 100% với header */}
      <main className="ew-slide-up mx-auto w-full max-w-[1440px] flex-1 px-4 sm:px-6 lg:px-10 py-5 sm:py-8 bg-white text-[#1F1A17]">
        {children}
      </main>
    </div>
  );
}
