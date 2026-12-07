import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BedDouble,
  Calendar,
  Clock,
  Gift,
  Globe,
  Heart,
  Loader2,
  Lock,
  MapPin,
  Megaphone,
} from "lucide-react";
import { useLanguage } from "../hooks/useLanguage";
import weddingApi from "../services/weddingApi";
import {
  COLOR_THEMES,
  COVER_IMAGES,
  FONT_OPTIONS,
} from "./features/website-design/constants";
import CornerArtwork from "./features/website-design/CornerArtwork";

function computeDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const diff = Math.ceil((target.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
  return diff;
}

export default function PublicWeddingPage() {
  const { slug } = useParams();
  const { language, setLanguage } = useLanguage();
  const [siteLangOverride, setSiteLangOverride] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [siteData, setSiteData] = useState(null);

  const [unlocked, setUnlocked] = useState(false);
  const [pwdInput, setPwdInput] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [verifyingPwd, setVerifyingPwd] = useState(false);

  const activeLang =
    siteLangOverride ||
    (siteData?.features?.website_config?.defaultLanguage === "en"
      ? "en"
      : language);
  const t = (viText, enText) => (activeLang === "en" ? enText : viText);
  const handleToggleSiteLang = () => {
    const next = activeLang === "en" ? "vi" : "en";
    setSiteLangOverride(next);
    setLanguage(next);
  };

  useEffect(() => {
    let active = true;
    weddingApi
      .getPublicWeddingSite(slug)
      .then((data) => {
        if (!active) return;
        setSiteData(data);
        setError("");
      })
      .catch(() => {
        if (!active) return;
        setError("Không tìm thấy trang đám cưới cho đường dẫn này.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const handleUnlock = async (e) => {
    e.preventDefault();
    if (!pwdInput.trim()) {
      setPwdError(
        t("Vui lòng nhập mật khẩu sự kiện.", "Please enter the event password.")
      );
      return;
    }
    setPwdError("");
    setVerifyingPwd(true);
    try {
      const unlockedData = await weddingApi.verifyPublicSitePassword(
        slug,
        pwdInput.trim()
      );
      if (unlockedData?.wedding && unlockedData?.features) {
        setSiteData({
          wedding: unlockedData.wedding,
          features: unlockedData.features,
          locked: false,
        });
      }
      setUnlocked(true);
    } catch (err) {
      setPwdError(
        err?.response?.data?.message ||
          t(
            "Mật khẩu sự kiện không chính xác.",
            "Incorrect event password. Please try again."
          )
      );
    } finally {
      setVerifyingPwd(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-stone-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{t("Đang tải Website cưới...", "Loading wedding website...")}</span>
        </div>
      </div>
    );
  }

  if (error || !siteData?.wedding) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-3 shadow-sm">
          <h1 className="text-lg font-bold text-[#1F1A17]">
            {error
              ? t(error, "Wedding website not found for this link.")
              : t("Website cưới chưa sẵn sàng", "Wedding website is not ready yet")}
          </h1>
          <p className="text-xs text-stone-500">
            {t(
              "Vui lòng kiểm tra lại đường dẫn hoặc liên hệ cô dâu & chú rể.",
              "Please double-check the URL or contact the couple."
            )}
          </p>
        </div>
      </div>
    );
  }

  const { wedding, features } = siteData;
  const webConfig = features?.website_config || {};
  const rsvpConfig = features?.rsvp_config || {};
  const travelConfig = features?.travel_config || {};
  const registryConfig = features?.registry_config || {};

  const coupleName =
    wedding.title ||
    [wedding.groom_name, wedding.bride_name].filter(Boolean).join(" & ") ||
    "EverWedding";

  // Unpublished site gate
  if (wedding.status === "draft") {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-3 shadow-sm">
          <Heart className="w-8 h-8 text-rose-500 mx-auto" />
          <h1 className="text-xl font-bold text-[#1F1A17]">{coupleName}</h1>
          <p className="text-xs text-stone-600 leading-relaxed">
            {t(
              "Website cưới đang trong quá trình chuẩn bị và chưa được xuất bản công khai. Vui lòng quay lại sau nhé!",
              "This wedding website is still being prepared and has not been published yet. Please check back soon!"
            )}
          </p>
        </div>
      </div>
    );
  }

  // Site password gate
  if (webConfig.passwordProtectSite && webConfig.hasEventPassword && !unlocked) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <form
          onSubmit={handleUnlock}
          className="max-w-md w-full rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-4 shadow-sm"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#EEF2FF] text-[#3B52DE]">
            <Lock size={22} />
          </div>
          <div>
            <h1 className="text-xl font-bold text-[#1F1A17]">{coupleName}</h1>
            <p className="mt-1 text-xs text-stone-500">
              {t(
                "Sự kiện này được bảo vệ bằng mật khẩu. Vui lòng nhập mật khẩu từ thiệp mời.",
                "This wedding site is password protected. Please enter the password from your invitation."
              )}
            </p>
          </div>
          {pwdError && (
            <div className="rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-xs text-rose-700">
              {pwdError}
            </div>
          )}
          <input
            type="password"
            value={pwdInput}
            onChange={(e) => setPwdInput(e.target.value)}
            placeholder={t("Nhập mật khẩu sự kiện...", "Enter event password...")}
            className="w-full rounded-xl border border-stone-200 px-4 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            autoFocus
          />
          <button
            type="submit"
            disabled={verifyingPwd}
            className="w-full rounded-full bg-[#3B52DE] py-2.5 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60 cursor-pointer"
          >
            {verifyingPwd
              ? t("Đang xác thực...", "Verifying...")
              : t("Mở Website cưới", "Unlock Wedding Website")}
          </button>
        </form>
      </div>
    );
  }

  const theme =
    COLOR_THEMES.find((t) => t.id === webConfig.themeId) || COLOR_THEMES[0];
  const font =
    FONT_OPTIONS.find((f) => f.id === webConfig.fontId) || FONT_OPTIONS[0];
  const coverSrc =
    webConfig.customCoverUrl ||
    (COVER_IMAGES.find((c) => c.id === webConfig.coverId) || COVER_IMAGES[1]).src;

  const hideDate =
    webConfig.dateDisplayMode === "hidden" ||
    (webConfig.passwordProtectDate && !unlocked && webConfig.hasEventPassword);
  const hideLocation =
    webConfig.passwordProtectLocation && !unlocked && webConfig.hasEventPassword;

  const displayDate = wedding.wedding_date
    ? new Date(wedding.wedding_date).toLocaleDateString(
        activeLang === "en" ? "en-US" : "vi-VN",
        activeLang === "en"
          ? { year: "numeric", month: "long", day: "numeric" }
          : undefined
      )
    : t("Đang cập nhật", "To be announced");
  const displayVenue =
    wedding.venue_name || t("Đang cập nhật địa điểm", "Venue to be announced");
  const daysLeft = computeDaysLeft(wedding.wedding_date);

  const pages = Array.isArray(webConfig.pages) ? webConfig.pages : [];
  const visiblePages = pages.filter((p) => p.visible !== false);

  return (
    <div
      className="min-h-screen py-8 px-4 sm:px-6"
      style={{
        background: theme.outerPattern || theme.outerBg,
        fontFamily: font.style,
      }}
    >
      <div
        className="max-w-3xl mx-auto rounded-3xl overflow-hidden shadow-2xl border border-black/10 relative"
        style={{ backgroundColor: theme.bg, color: theme.text }}
      >
        <button
          type="button"
          onClick={handleToggleSiteLang}
          className="absolute top-3.5 right-3.5 z-30 inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 text-white px-3 py-1.5 text-[11px] font-semibold backdrop-blur-md border border-white/20 shadow-md transition cursor-pointer"
          title={t("Chuyển sang tiếng Anh (EN)", "Switch to Vietnamese (VI)")}
        >
          <Globe size={13} />
          <span>{activeLang === "en" ? "EN · VI" : "VI · EN"}</span>
        </button>
        <CornerArtwork
          artId={webConfig.artId || "lace"}
          color={webConfig.artColor || "#FFFFFF"}
          opacity={webConfig.artOpacity ?? 80}
        />
        <CornerArtwork
          artId={webConfig.artId || "lace"}
          color={webConfig.artColor || "#FFFFFF"}
          opacity={webConfig.artOpacity ?? 80}
          flip
        />

        {/* Announcement Banner */}
        {webConfig.announcementEnabled &&
          (webConfig.announcementTitle || webConfig.announcementMessage) && (
            <div className="bg-[#1F1A17] text-white px-5 py-3 text-center text-xs">
              <div className="inline-flex items-center gap-1.5 font-semibold text-amber-200">
                <Megaphone size={13} />
                <span>
                  {webConfig.announcementTitle ||
                    t("Thông báo quan trọng", "Important Announcement")}
                </span>
              </div>
              {webConfig.announcementMessage && (
                <p className="mt-0.5 text-stone-200">{webConfig.announcementMessage}</p>
              )}
            </div>
          )}

        {/* Hero */}
        <div className="relative">
          <img
            src={coverSrc}
            alt={coupleName}
            className="w-full h-72 sm:h-96 object-cover"
          />
          <div className="p-8 sm:p-10 text-center space-y-3">
            <p className="text-[11px] uppercase tracking-[0.25em] opacity-75">
              {t(
                "TRÂN TRỌNG BÁO TIN LỄ THÀNH HÔN",
                "JOYFULLY INVITE YOU TO CELEBRATE"
              )}
            </p>
            <h1 className="text-3xl sm:text-5xl font-bold">{coupleName}</h1>

            {(!hideDate || !hideLocation) && (
              <div className="flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm opacity-80">
                {!hideDate && (
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar size={14} />
                    {displayDate}
                  </span>
                )}
                {!hideDate && !hideLocation && <span>•</span>}
                {!hideLocation && (
                  <span className="inline-flex items-center gap-1.5">
                    <MapPin size={14} />
                    {displayVenue}
                    {wedding.venue_address ? ` — ${wedding.venue_address}` : ""}
                  </span>
                )}
              </div>
            )}

            {/* Countdown pill */}
            {webConfig.showCountdown !== false && !hideDate && daysLeft !== null && (
              <div className="pt-1">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-black/5 px-3.5 py-1 text-xs font-semibold">
                  <Clock size={13} />
                  {daysLeft > 0
                    ? t(
                        `Còn ${daysLeft} ngày đến lễ thành hôn`,
                        `${daysLeft} days until the wedding`
                      )
                    : daysLeft === 0
                    ? t("Hôm nay là ngày trọng đại!", "Today is the big day!")
                    : t(
                        "Cảm ơn bạn đã chung vui cùng tụi mình",
                        "Thank you for celebrating with us"
                      )}
                </span>
              </div>
            )}

            <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
              {rsvpConfig.isRsvpOpen !== false && (
                <Link
                  to={`/rsvp/${wedding.slug}`}
                  className="inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-xs sm:text-sm font-semibold text-white shadow-md transition hover:opacity-90"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Heart size={14} />
                  {t("Xác nhận tham dự (RSVP)", "RSVP Now")}
                </Link>
              )}
              <Link
                to={`/contact/${wedding.slug}`}
                className="inline-flex items-center gap-2 rounded-full border border-current/25 px-5 py-2.5 text-xs sm:text-sm font-semibold transition hover:bg-black/5"
              >
                {t("Gửi thông tin liên hệ", "Share Contact Info")}
              </Link>
            </div>
          </div>
        </div>

        {/* Story */}
        <div className="border-t border-black/10 px-6 sm:px-10 py-8 text-center space-y-3">
          <h2 className="text-2xl font-semibold">
            {t("Chuyện tình yêu", "Our Love Story")}
          </h2>
          <p className="text-sm opacity-80 leading-relaxed max-w-xl mx-auto">
            {webConfig.storyText ||
              t(
                "Từ những buổi chiều cà phê tình cờ đến lời hẹn ước trăm năm, tụi mình rất hạnh phúc được chia sẻ khoảnh khắc đặc biệt này cùng gia đình và những người bạn thân thương nhất.",
                "From serendipitous afternoon coffees to a lifetime promise, we are overjoyed to share this special day with our family and dearest friends."
              )}
          </p>
        </div>

        {/* Hotels if configured */}
        {Array.isArray(travelConfig.hotels) && travelConfig.hotels.length > 0 && (
          <div className="border-t border-black/10 px-6 sm:px-10 py-8 space-y-4">
            <h2 className="text-2xl font-semibold text-center inline-flex items-center justify-center gap-2 w-full">
              <BedDouble size={20} />
              {t("Lưu trú & Khách sạn", "Travel & Stay")}
            </h2>
            {travelConfig.showGroupCodeBanner !== false &&
              travelConfig.groupCodeText && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-4 py-2.5 text-center text-xs font-medium text-amber-900">
                  {travelConfig.groupCodeText}
                </div>
              )}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {travelConfig.hotels.map((h, idx) => (
                <div
                  key={h.id || idx}
                  className="rounded-2xl bg-white/75 border border-black/10 p-4 space-y-1 text-left"
                >
                  <p className="font-semibold text-sm">{h.name}</p>
                  {h.distance && <p className="text-xs opacity-70">{h.distance}</p>}
                  {h.price && <p className="text-xs font-medium">{h.price}</p>}
                  {h.code && (
                    <p className="text-[11px] opacity-80">
                      {t("Mã ưu đãi:", "Promo code:")}{" "}
                      <span className="font-bold">{h.code}</span>
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Registry if configured & enabled */}
        {registryConfig.showRegistry !== false &&
          Array.isArray(registryConfig.gifts) &&
          registryConfig.gifts.length > 0 && (
            <div className="border-t border-black/10 px-6 sm:px-10 py-8 space-y-4">
              <h2 className="text-2xl font-semibold text-center inline-flex items-center justify-center gap-2 w-full">
                <Gift size={20} />
                {t("Quà mừng", "Gift Registry")}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {registryConfig.gifts.map((g, idx) => (
                  <div
                    key={g.id || idx}
                    className="rounded-2xl bg-white/75 border border-black/10 p-4 space-y-1 text-left"
                  >
                    <p className="font-semibold text-sm">{g.title}</p>
                    {g.category && (
                      <p className="text-xs opacity-70">{g.category}</p>
                    )}
                    {g.target && (
                      <p className="text-xs font-medium">{g.target}</p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

        {/* Footer */}
        {visiblePages.length > 0 && (
          <div className="border-t border-black/10 px-6 py-6 text-center text-[11px] opacity-65">
            {t(
              `Được tạo với tất cả yêu thương trên EverWedding · ${coupleName}`,
              `Crafted with love on EverWedding · ${coupleName}`
            )}
          </div>
        )}
      </div>
    </div>
  );
}
