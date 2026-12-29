import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  BedDouble,
  Calendar,
  CalendarPlus,
  Camera,
  Clock,
  Download,
  ExternalLink,
  Flag,
  Gift,
  Globe,
  Heart,
  Image as ImageIcon,
  Loader2,
  Lock,
  MapPin,
  Megaphone,
  Share2,
  Upload,
  X,
} from "lucide-react";
import { Modal, useToast } from "../components/common";
import { useLanguage } from "../hooks/useLanguage";
import albumApi from "../services/albumApi";
import weddingApi from "../services/weddingApi";
import {
  applyOpenGraphMeta,
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from "../utils/calendarIcs";
import {
  COLOR_THEMES,
  COVER_IMAGES,
  FONT_OPTIONS,
} from "./features/website-design/constants";
import CornerArtwork from "./features/website-design/CornerArtwork";

const MAX_GUEST_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_GUEST_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

function computeDaysLeft(dateStr) {
  if (!dateStr) return null;
  const target = new Date(dateStr);
  if (Number.isNaN(target.getTime())) return null;
  const diff = Math.ceil(
    (target.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
  );
  return diff;
}

function toAbsoluteAssetUrl(url) {
  if (!url) return "";
  if (/^https?:\/\//i.test(url)) return url;
  if (typeof window === "undefined") return url;
  return new URL(url, window.location.origin).href;
}

export default function PublicWeddingPage() {
  const { slug } = useParams();
  const toast = useToast();
  const { language, setLanguage } = useLanguage();
  const [siteLangOverride, setSiteLangOverride] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [siteData, setSiteData] = useState(null);

  const [unlocked, setUnlocked] = useState(false);
  const [pwdInput, setPwdInput] = useState("");
  const [pwdError, setPwdError] = useState("");
  const [verifyingPwd, setVerifyingPwd] = useState(false);

  // Public Albums & Guest interactions
  const [publicAlbums, setPublicAlbums] = useState([]);
  const [selectedPublicAlbumId, setSelectedPublicAlbumId] = useState("all");
  const [lightboxPhoto, setLightboxPhoto] = useState(null);

  // Guest Cloudinary Upload modal
  const [isGuestUploadOpen, setIsGuestUploadOpen] = useState(false);
  const [guestAlbumId, setGuestAlbumId] = useState("");
  const [guestFile, setGuestFile] = useState(null);
  const [guestCaption, setGuestCaption] = useState("");
  const [uploadingGuestPhoto, setUploadingGuestPhoto] = useState(false);

  // Report inappropriate photo modal
  const [reportingPhoto, setReportingPhoto] = useState(null);
  const [reporterName, setReporterName] = useState("");
  const [reportReason, setReportReason] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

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

  const guestPreviewUrl = useMemo(
    () => (guestFile ? URL.createObjectURL(guestFile) : ""),
    [guestFile]
  );

  useEffect(() => {
    if (!guestPreviewUrl) return undefined;
    return () => URL.revokeObjectURL(guestPreviewUrl);
  }, [guestPreviewUrl]);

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

  const loadedWedding = siteData?.wedding || null;
  const loadedWebConfig = siteData?.features?.website_config || null;
  const isSiteLocked = Boolean(
    loadedWebConfig?.passwordProtectSite &&
      loadedWebConfig?.hasEventPassword &&
      !unlocked
  );
  const isPublicReady = Boolean(
    loadedWedding && loadedWedding.status !== "draft" && !isSiteLocked
  );

  // YC10: Dynamic Open Graph tags for Zalo / Messenger / Facebook link previews
  useEffect(() => {
    if (!isPublicReady || !loadedWedding) return;
    const ogCouple =
      loadedWedding.title ||
      [loadedWedding.groom_name, loadedWedding.bride_name]
        .filter(Boolean)
        .join(" & ") ||
      "EverWedding";
    const coverCandidate =
      loadedWebConfig?.customCoverUrl ||
      (
        COVER_IMAGES.find((c) => c.id === loadedWebConfig?.coverId) ||
        COVER_IMAGES[1]
      ).src;
    const datePart = loadedWedding.wedding_date
      ? new Date(loadedWedding.wedding_date).toLocaleDateString("vi-VN")
      : "";
    const venuePart = loadedWedding.venue_name || "";
    const descParts = [
      `Trân trọng kính mời tham dự lễ thành hôn của ${ogCouple}.`,
      datePart ? `Ngày cưới: ${datePart}.` : "",
      venuePart ? `Địa điểm: ${venuePart}.` : "",
      "Xem lịch trình (.ics), xác nhận tham dự RSVP và gửi ảnh kỷ niệm tại EverWedding.",
    ].filter(Boolean);

    applyOpenGraphMeta({
      title: `${ogCouple} · Lễ Thành Hôn | EverWedding`,
      description: descParts.join(" "),
      image: toAbsoluteAssetUrl(coverCandidate),
      url: typeof window !== "undefined" ? window.location.href : "",
      siteName: "EverWedding",
    });
  }, [isPublicReady, loadedWedding, loadedWebConfig]);

  // Fetch public approved albums from real BE API
  useEffect(() => {
    if (!isPublicReady || !slug) return undefined;
    let active = true;
    albumApi
      .getPublicAlbums(slug)
      .then((res) => {
        if (!active) return;
        const list = Array.isArray(res?.albums) ? res.albums : [];
        setPublicAlbums(list);
        setGuestAlbumId((prev) =>
          list.some((a) => a.id === prev) ? prev : list[0]?.id || ""
        );
      })
      .catch(() => {
        if (active) setPublicAlbums([]);
      });
    return () => {
      active = false;
    };
  }, [isPublicReady, slug]);

  const publicApprovedPhotos = useMemo(() => {
    const flat = publicAlbums.flatMap((album) =>
      (album.photos || []).map((photo) => ({
        ...photo,
        albumId: album.id,
        albumTitle: album.title,
      }))
    );
    if (selectedPublicAlbumId === "all") return flat;
    return flat.filter((p) => p.albumId === selectedPublicAlbumId);
  }, [publicAlbums, selectedPublicAlbumId]);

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
          <span>
            {t("Đang tải Website cưới...", "Loading wedding website...")}
          </span>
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
              : t(
                  "Website cưới chưa sẵn sàng",
                  "Wedding website is not ready yet"
                )}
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
  if (isSiteLocked) {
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
            placeholder={t(
              "Nhập mật khẩu sự kiện...",
              "Enter event password..."
            )}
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
    COLOR_THEMES.find((item) => item.id === webConfig.themeId) ||
    COLOR_THEMES[0];
  const font =
    FONT_OPTIONS.find((item) => item.id === webConfig.fontId) ||
    FONT_OPTIONS[0];
  const coverSrc =
    webConfig.customCoverUrl ||
    (COVER_IMAGES.find((c) => c.id === webConfig.coverId) || COVER_IMAGES[1])
      .src;

  const hideDate =
    webConfig.dateDisplayMode === "hidden" ||
    (webConfig.passwordProtectDate && !unlocked && webConfig.hasEventPassword);
  const hideLocation =
    webConfig.passwordProtectLocation &&
    !unlocked &&
    webConfig.hasEventPassword;

  const displayDate = wedding.wedding_date
    ? new Date(wedding.wedding_date).toLocaleDateString(
        activeLang === "en" ? "en-US" : "vi-VN",
        activeLang === "en"
          ? { year: "numeric", month: "long", day: "numeric" }
          : undefined
      )
    : t("Đang cập nhật", "To be announced");
  const displayVenue =
    wedding.venue_name ||
    t("Đang cập nhật địa điểm", "Venue to be announced");
  const daysLeft = computeDaysLeft(wedding.wedding_date);

  const scheduleEvents = Array.isArray(webConfig.scheduleEvents)
    ? webConfig.scheduleEvents
    : [];
  const publicUrl =
    typeof window !== "undefined" ? window.location.href.split("#")[0] : "";

  const pages = Array.isArray(webConfig.pages) ? webConfig.pages : [];
  const visiblePages = pages.filter((p) => p.visible !== false);

  const handleShareSite = async () => {
    const shareTitle = `${coupleName} · Lễ Thành Hôn`;
    const shareText = t(
      `Trân trọng kính mời bạn xem website cưới của ${coupleName}.`,
      `You are invited to view the wedding website of ${coupleName}.`
    );
    if (navigator.share) {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: publicUrl,
        });
        return;
      } catch {
        // fallback to copy
      }
    }
    navigator.clipboard?.writeText(publicUrl);
    toast.success(
      t(
        "Đã sao chép liên kết Website cưới (hỗ trợ xem trước Open Graph trên Zalo/Messenger).",
        "Copied wedding website link (Open Graph preview ready for Zalo/Messenger)."
      )
    );
  };

  const handleDownloadScheduleIcs = (eventsList, customFilename) => {
    downloadIcsFile({
      events: eventsList,
      wedding,
      coupleNames: coupleName,
      siteUrl: publicUrl,
      filename: customFilename,
    });
    toast.success(
      t(
        "Đã tải tệp lịch .ics (hỗ trợ Google Calendar, Apple Calendar, Outlook).",
        "Downloaded .ics calendar file (Google, Apple, and Outlook compatible)."
      )
    );
  };

  const handleSelectGuestFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_GUEST_IMAGE_TYPES.has(file.type)) {
      toast.error(
        t(
          "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WEBP hoặc GIF.",
          "Only JPG, PNG, WEBP, or GIF files are supported."
        )
      );
      return;
    }
    if (file.size > MAX_GUEST_UPLOAD_BYTES) {
      toast.error(t("Ảnh tối đa 5MB.", "Maximum image size is 5MB."));
      return;
    }
    setGuestFile(file);
  };

  const handleGuestPhotoUpload = async (e) => {
    e.preventDefault();
    const targetAlbum = guestAlbumId || publicAlbums[0]?.id;
    if (!targetAlbum) {
      toast.error(
        t("Chưa có album nào để nhận ảnh.", "No album available for uploads.")
      );
      return;
    }
    if (!guestFile) {
      toast.error(
        t("Vui lòng chọn một tấm ảnh để gửi.", "Please choose a photo first.")
      );
      return;
    }
    setUploadingGuestPhoto(true);
    try {
      await albumApi.uploadPublicGuestPhoto(slug, targetAlbum, {
        file: guestFile,
        caption: guestCaption.trim(),
      });
      setGuestFile(null);
      setGuestCaption("");
      setIsGuestUploadOpen(false);
      toast.success(
        t(
          "Cảm ơn bạn! Ảnh đã được gửi lên Cloudinary và đang chờ cô dâu & chú rể duyệt hiển thị.",
          "Thank you! Your photo was uploaded and is awaiting approval from the couple."
        )
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          t("Không thể gửi ảnh lúc này.", "Failed to upload photo right now.")
      );
    } finally {
      setUploadingGuestPhoto(false);
    }
  };

  const handleSubmitPhotoReport = async (e) => {
    e.preventDefault();
    if (!reportingPhoto?.id) return;
    if (reportReason.trim().length < 3) {
      toast.error(
        t(
          "Vui lòng nhập lý do báo cáo (tối thiểu 3 ký tự).",
          "Please enter a reason (at least 3 characters)."
        )
      );
      return;
    }
    setSubmittingReport(true);
    try {
      await albumApi.reportPublicPhoto(reportingPhoto.id, {
        reporter_name: reporterName.trim() || undefined,
        reason: reportReason.trim(),
      });
      setReportingPhoto(null);
      setReporterName("");
      setReportReason("");
      toast.success(
        t(
          "Đã gửi báo cáo đến cô dâu & chú rể để kiểm duyệt.",
          "Report sent to the couple for review."
        )
      );
    } catch (err) {
      toast.error(
        err?.response?.data?.message ||
          t("Không thể gửi báo cáo ảnh.", "Failed to submit photo report.")
      );
    } finally {
      setSubmittingReport(false);
    }
  };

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
                <p className="mt-0.5 text-stone-200">
                  {webConfig.announcementMessage}
                </p>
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
            {webConfig.showCountdown !== false &&
              !hideDate &&
              daysLeft !== null && (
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

            <div className="pt-4 flex flex-wrap items-center justify-center gap-2.5">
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
              {!hideDate && (
                <button
                  type="button"
                  onClick={() => handleDownloadScheduleIcs(scheduleEvents)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-4 py-2.5 text-xs font-semibold transition hover:bg-black/5 cursor-pointer"
                >
                  <Download size={13} />
                  {t("Lưu lịch (.ics)", "Save .ics")}
                </button>
              )}
              <button
                type="button"
                onClick={handleShareSite}
                className="inline-flex items-center gap-1.5 rounded-full border border-current/25 px-4 py-2.5 text-xs font-semibold transition hover:bg-black/5 cursor-pointer"
              >
                <Share2 size={13} />
                {t("Chia sẻ", "Share")}
              </button>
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

        {/* Schedule & YC10 .ics / Google Calendar Export */}
        {!hideDate && scheduleEvents.length > 0 && (
          <div
            id="schedule"
            className="border-t border-black/10 px-6 sm:px-10 py-8 space-y-5"
          >
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-semibold inline-flex items-center justify-center gap-2">
                <Calendar size={20} />
                {t("Lịch trình ngày cưới", "Wedding Schedule")}
              </h2>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => handleDownloadScheduleIcs(scheduleEvents)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-black/85 text-white px-4 py-1.5 text-xs font-semibold hover:bg-black transition cursor-pointer"
                >
                  <Download size={13} />
                  {t(
                    "Tải toàn bộ lịch (.ics)",
                    "Download Full Schedule (.ics)"
                  )}
                </button>
              </div>
            </div>

            <div className="space-y-3">
              {scheduleEvents.map((ev, idx) => (
                <div
                  key={ev.id || idx}
                  className="rounded-2xl bg-white/75 border border-black/10 p-4 text-left space-y-2"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      {ev.day && (
                        <span className="text-[10px] font-bold uppercase tracking-wider opacity-65 block">
                          {ev.day}
                        </span>
                      )}
                      <h3 className="font-semibold text-sm">{ev.title}</h3>
                    </div>
                    {ev.time && (
                      <span className="rounded-full bg-black/5 px-2.5 py-0.5 text-[11px] font-semibold">
                        {ev.time}
                      </span>
                    )}
                  </div>
                  {ev.venue && (
                    <p className="text-xs opacity-75 inline-flex items-center gap-1">
                      <MapPin size={12} />
                      {ev.venue}
                    </p>
                  )}
                  {ev.description && (
                    <p className="text-xs opacity-80 leading-relaxed">
                      {ev.description}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px]">
                    <a
                      href={buildGoogleCalendarUrl({
                        event: ev,
                        wedding,
                        coupleNames: coupleName,
                        siteUrl: publicUrl,
                      })}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-white px-3 py-1 font-semibold hover:bg-black/5 transition"
                    >
                      <CalendarPlus size={12} />
                      Google Calendar
                      <ExternalLink size={10} />
                    </a>
                    <button
                      type="button"
                      onClick={() =>
                        handleDownloadScheduleIcs(
                          [ev],
                          `${wedding.slug || "everwedding"}-${idx + 1}.ics`
                        )
                      }
                      className="inline-flex items-center gap-1 rounded-full border border-black/15 bg-white px-3 py-1 font-semibold hover:bg-black/5 transition cursor-pointer"
                    >
                      <Download size={12} />
                      {t("Lưu .ics", "Save .ics")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Hotels if configured */}
        {Array.isArray(travelConfig.hotels) &&
          travelConfig.hotels.length > 0 && (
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
                    {h.distance && (
                      <p className="text-xs opacity-70">{h.distance}</p>
                    )}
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

        {/* Public Photo Albums & Guest QR Upload (#albums) */}
        {publicAlbums.length > 0 && (
          <div
            id="albums"
            className="border-t border-black/10 px-6 sm:px-10 py-8 space-y-5"
          >
            <div className="text-center space-y-2">
              <h2 className="text-2xl font-semibold inline-flex items-center justify-center gap-2">
                <Camera size={20} />
                {t("Album Khoảnh Khắc", "Photo Moments")}
              </h2>
              <p className="text-xs opacity-75">
                {t(
                  "Cùng xem ảnh kỷ niệm và gửi tặng ảnh chụp tại tiệc cưới lên album chung!",
                  "Browse wedding memories and share your photos directly into our wedding album!"
                )}
              </p>
              <div className="pt-1 flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsGuestUploadOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full px-5 py-2 text-xs font-semibold text-white shadow-sm hover:opacity-90 transition cursor-pointer"
                  style={{ backgroundColor: theme.accent }}
                >
                  <Upload size={13} />
                  {t("Gửi ảnh khoảnh khắc", "Upload Your Photo")}
                </button>
              </div>
            </div>

            {/* Album filter chips */}
            <div className="flex flex-wrap items-center justify-center gap-1.5">
              <button
                type="button"
                onClick={() => setSelectedPublicAlbumId("all")}
                className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                  selectedPublicAlbumId === "all"
                    ? "bg-black/85 text-white"
                    : "bg-black/5 hover:bg-black/10"
                }`}
              >
                {t("Tất cả", "All")}
              </button>
              {publicAlbums.map((alb) => (
                <button
                  key={alb.id}
                  type="button"
                  onClick={() => setSelectedPublicAlbumId(alb.id)}
                  className={`rounded-full px-3.5 py-1 text-xs font-semibold transition cursor-pointer ${
                    selectedPublicAlbumId === alb.id
                      ? "bg-black/85 text-white"
                      : "bg-black/5 hover:bg-black/10"
                  }`}
                >
                  {alb.title} ({alb.photoCount ?? alb.photos?.length ?? 0})
                </button>
              ))}
            </div>

            {publicApprovedPhotos.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-black/15 bg-white/60 p-6 text-center text-xs opacity-75 space-y-2">
                <ImageIcon size={22} className="mx-auto opacity-60" />
                <p>
                  {t(
                    "Album chưa có ảnh công khai. Hãy là người đầu tiên gửi ảnh kỷ niệm!",
                    "No public photos yet. Be the first to share a wedding memory!"
                  )}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {publicApprovedPhotos.map((photo) => (
                  <div
                    key={photo.id}
                    className="group relative rounded-2xl overflow-hidden bg-white/80 border border-black/10 shadow-xs"
                  >
                    <div
                      className="h-40 w-full cursor-pointer overflow-hidden"
                      onClick={() => setLightboxPhoto(photo)}
                    >
                      <img
                        src={photo.url}
                        alt={photo.caption || photo.albumTitle}
                        className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-300"
                      />
                    </div>
                    <div className="p-2.5 flex items-center justify-between gap-2 text-left">
                      <p className="text-[11px] font-medium truncate flex-1">
                        {photo.caption || photo.albumTitle}
                      </p>
                      <button
                        type="button"
                        onClick={() => setReportingPhoto(photo)}
                        className="p-1 rounded-md opacity-55 hover:opacity-100 hover:text-rose-600 transition cursor-pointer"
                        title={t("Báo cáo ảnh vi phạm", "Report photo")}
                      >
                        <Flag size={12} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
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

      {/* Public Lightbox */}
      {lightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
          onClick={() => setLightboxPhoto(null)}
        >
          <div
            className="relative max-w-3xl w-full rounded-3xl bg-[#181615] overflow-hidden text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setLightboxPhoto(null)}
              className="absolute top-3.5 right-3.5 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black cursor-pointer"
            >
              <X size={18} />
            </button>
            <div className="bg-black flex items-center justify-center max-h-[70vh]">
              <img
                src={lightboxPhoto.url}
                alt={lightboxPhoto.caption || ""}
                className="max-h-[70vh] w-auto object-contain"
              />
            </div>
            <div className="p-4 flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold">
                  {lightboxPhoto.caption || lightboxPhoto.albumTitle}
                </p>
                <p className="text-[11px] text-stone-400">
                  {lightboxPhoto.albumTitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  const target = lightboxPhoto;
                  setLightboxPhoto(null);
                  setReportingPhoto(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3.5 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
              >
                <Flag size={13} />
                {t("Báo cáo vi phạm", "Report")}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Guest Upload Photo to Cloudinary */}
      <Modal
        isOpen={isGuestUploadOpen}
        onClose={() => {
          setIsGuestUploadOpen(false);
          setGuestFile(null);
        }}
        title={t("Gửi ảnh khoảnh khắc tiệc cưới", "Share a Wedding Photo")}
        size="sm"
      >
        <form onSubmit={handleGuestPhotoUpload} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Chọn Album", "Choose Album")}
            </label>
            <select
              value={guestAlbumId}
              onChange={(e) => setGuestAlbumId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              required
            >
              {publicAlbums.map((alb) => (
                <option key={alb.id} value={alb.id}>
                  {alb.title}
                </option>
              ))}
            </select>
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50 p-5 text-center cursor-pointer hover:border-[#3B52DE] transition">
            {guestPreviewUrl ? (
              <img
                src={guestPreviewUrl}
                alt="Preview"
                className="max-h-44 rounded-xl object-contain mb-2"
              />
            ) : (
              <Upload size={22} className="text-stone-400 mb-2" />
            )}
            <span className="font-semibold text-[#1F1A17]">
              {guestFile
                ? guestFile.name
                : t("Nhấn để chọn ảnh từ điện thoại", "Tap to select a photo")}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5">
              JPG, PNG, WEBP, GIF · {t("Tối đa 5MB", "Max 5MB")}
            </span>
            <input
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif"
              onChange={handleSelectGuestFile}
              className="hidden"
            />
          </label>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Lời nhắn / Chú thích ảnh", "Caption / Message")}
            </label>
            <input
              type="text"
              maxLength={255}
              value={guestCaption}
              onChange={(e) => setGuestCaption(e.target.value)}
              placeholder={t(
                "VD: Chúc hai bạn trăm năm hạnh phúc!",
                "e.g., Wishing you a lifetime of happiness!"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            />
          </div>

          <p className="text-[11px] text-stone-500">
            {t(
              "Ảnh của bạn sẽ được cô dâu & chú rể kiểm duyệt trước khi hiển thị công khai trên album.",
              "Your photo will be reviewed by the couple before appearing publicly."
            )}
          </p>

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => {
                setIsGuestUploadOpen(false);
                setGuestFile(null);
              }}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={uploadingGuestPhoto}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer disabled:opacity-60"
            >
              {uploadingGuestPhoto && (
                <Loader2 size={13} className="animate-spin" />
              )}
              {uploadingGuestPhoto
                ? t("Đang gửi...", "Uploading...")
                : t("Gửi ảnh", "Upload Photo")}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Report Inappropriate Photo */}
      <Modal
        isOpen={Boolean(reportingPhoto)}
        onClose={() => setReportingPhoto(null)}
        title={t("Báo cáo ảnh vi phạm", "Report Photo")}
        size="sm"
      >
        <form onSubmit={handleSubmitPhotoReport} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên của bạn (tùy chọn)", "Your Name (optional)")}
            </label>
            <input
              type="text"
              maxLength={255}
              value={reporterName}
              onChange={(e) => setReporterName(e.target.value)}
              placeholder={t("VD: Minh Anh", "e.g., Alex")}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Lý do báo cáo *", "Reason for reporting *")}
            </label>
            <textarea
              required
              minLength={3}
              maxLength={255}
              rows={3}
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder={t(
                "VD: Ảnh bị mờ, trùng lặp hoặc nội dung không phù hợp...",
                "e.g., Blurry, duplicate, or inappropriate content..."
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setReportingPhoto(null)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submittingReport}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer disabled:opacity-60"
            >
              {submittingReport && (
                <Loader2 size={13} className="animate-spin" />
              )}
              {t("Gửi báo cáo", "Submit Report")}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
