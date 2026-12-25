import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Camera,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  FolderPlus,
  Globe,
  Image as ImageIcon,
  Link2,
  Loader2,
  Maximize2,
  Pencil,
  Play,
  Plus,
  Printer,
  QrCode,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { CLOUD_ASSETS } from "../../constants/cloudAssets";
import { useLanguage } from "../../hooks/useLanguage";
import albumApi from "../../services/albumApi";
import {
  buildPublicWeddingUrl,
  buildQrCodeUrl,
} from "../../utils/weddingHelpers";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024;
const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

const STARTER_ALBUM_TEMPLATES = [
  {
    vi: "Ảnh Pre-Wedding & Đính hôn",
    en: "Pre-Wedding & Engagement",
  },
  {
    vi: "Khoảnh khắc tiệc cưới (Khách gửi qua QR)",
    en: "Wedding Day Moments (Guest QR)",
  },
  {
    vi: "Không gian trang trí & Hậu trường",
    en: "Decor & Behind the Scenes",
  },
];

const SAMPLE_PHOTO_PRESETS = [
  {
    vi: "Bàn tiệc tối lung linh",
    en: "Evening banquet table",
    url: CLOUD_ASSETS.GALLERY_DINING,
  },
  {
    vi: "Cổng hoa lễ đường",
    en: "Floral ceremony arch",
    url: CLOUD_ASSETS.GALLERY_CEREMONY,
  },
  {
    vi: "Hoa cưới cầm tay",
    en: "Bridal bouquet",
    url: CLOUD_ASSETS.GALLERY_BOUQUET,
  },
  {
    vi: "Cô dâu chú rể hạnh phúc",
    en: "Happy couple portrait",
    url: CLOUD_ASSETS.WEDDING_COUPLE,
  },
  {
    vi: "Ảnh kỷ niệm ngoài trời",
    en: "Outdoor wedding portrait",
    url: CLOUD_ASSETS.HERO_WEDDING,
  },
];

function getApiErrorMessage(err, fallback) {
  return (
    err?.response?.data?.message ||
    err?.response?.data?.errors?.[0]?.message ||
    err?.message ||
    fallback
  );
}

function formatDateTime(value, isEnglish) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleString(isEnglish ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function PhotoMomentsPage() {
  const toast = useToast();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const weddingId = wedding?.id || "";
  const coupleNames = (wedding?.title || "EverWedding").normalize("NFC");
  const publicBaseUrl = buildPublicWeddingUrl(wedding?.slug);
  const shareUrl = `${publicBaseUrl}#albums`;
  const qrImgUrl = buildQrCodeUrl(shareUrl, 300);

  // Server data
  const [albums, setAlbums] = useState([]);
  const [moderationQueue, setModerationQueue] = useState(null);
  const [reports, setReports] = useState([]);
  const [loading, setLoading] = useState(Boolean(weddingId));
  const [refreshing, setRefreshing] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  // Navigation & filters
  const [activeTab, setActiveTab] = useState("all"); // all | albums | moderation | qr
  const [selectedAlbumId, setSelectedAlbumId] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // all | approved | pending | reported
  const [reportStatusFilter, setReportStatusFilter] = useState("open"); // open | resolved | dismissed | all

  // Album modals
  const [isAddAlbumOpen, setIsAddAlbumOpen] = useState(false);
  const [newAlbumTitle, setNewAlbumTitle] = useState("");
  const [submittingAlbum, setSubmittingAlbum] = useState(false);
  const [editingAlbum, setEditingAlbum] = useState(null);
  const [editAlbumTitle, setEditAlbumTitle] = useState("");
  const [deletingAlbum, setDeletingAlbum] = useState(null);
  const [initializingStarters, setInitializingStarters] = useState(false);

  // Add / Upload photo modal
  const [isAddPhotoOpen, setIsAddPhotoOpen] = useState(false);
  const [uploadMode, setUploadMode] = useState("file"); // file | url
  const [targetAlbumId, setTargetAlbumId] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [photoCaption, setPhotoCaption] = useState("");
  const [approveOnUpload, setApproveOnUpload] = useState(true);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);

  // Lightbox, caption editing, slideshow & action states
  const [activeLightboxPhoto, setActiveLightboxPhoto] = useState(null);
  const [editingCaption, setEditingCaption] = useState("");
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [busyPhotoId, setBusyPhotoId] = useState("");
  const [busyReportId, setBusyReportId] = useState("");
  const [isSlideshowOpen, setIsSlideshowOpen] = useState(false);
  const [slideshowIndex, setSlideshowIndex] = useState(0);

  // Derived object URL preview with clean unmount revocation
  const previewUrl = useMemo(
    () => (selectedFile ? URL.createObjectURL(selectedFile) : ""),
    [selectedFile]
  );

  useEffect(() => {
    if (!previewUrl) return undefined;
    return () => {
      URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const fetchAllAlbumData = useCallback(async (id) => {
    const [albumList, queueData, reportList] = await Promise.all([
      albumApi.getAlbums(id),
      albumApi.getModerationQueue(id, "all"),
      albumApi.getPhotoReports(id),
    ]);
    return {
      albumList: Array.isArray(albumList) ? albumList : [],
      queueData: queueData || null,
      reportList: Array.isArray(reportList) ? reportList : [],
    };
  }, []);

  // Initial load from real PostgreSQL & Cloudinary backend
  useEffect(() => {
    if (!weddingId) return undefined;
    let active = true;

    fetchAllAlbumData(weddingId)
      .then(({ albumList, queueData, reportList }) => {
        if (!active) return;
        setAlbums(albumList);
        setModerationQueue(queueData);
        setReports(reportList);
        setErrorMessage("");
        setTargetAlbumId((prev) =>
          albumList.some((a) => a.id === prev) ? prev : albumList[0]?.id || ""
        );
      })
      .catch((err) => {
        if (!active) return;
        setErrorMessage(
          getApiErrorMessage(
            err,
            "Không thể tải dữ liệu album ảnh từ máy chủ."
          )
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [weddingId, fetchAllAlbumData]);

  const reloadData = useCallback(
    async ({ silent = false } = {}) => {
      if (!weddingId) return;
      if (!silent) setRefreshing(true);
      try {
        const { albumList, queueData, reportList } =
          await fetchAllAlbumData(weddingId);
        setAlbums(albumList);
        setModerationQueue(queueData);
        setReports(reportList);
        setErrorMessage("");
        setTargetAlbumId((prev) =>
          albumList.some((a) => a.id === prev) ? prev : albumList[0]?.id || ""
        );
      } catch (err) {
        const msg = getApiErrorMessage(
          err,
          t("Không thể làm mới danh sách album.", "Failed to refresh albums.")
        );
        setErrorMessage(msg);
        toast.error(msg);
      } finally {
        setRefreshing(false);
      }
    },
    [weddingId, fetchAllAlbumData, t, toast]
  );

  // Derived photo lists
  const allPhotos = useMemo(
    () =>
      albums.flatMap((album) =>
        (album.photos || []).map((photo) => ({
          ...photo,
          albumId: album.id,
          albumTitle: album.title,
        }))
      ),
    [albums]
  );

  const approvedPhotos = useMemo(
    () => allPhotos.filter((p) => p.is_approved),
    [allPhotos]
  );

  const pendingPhotos = useMemo(() => {
    const queueItems = moderationQueue?.items;
    if (Array.isArray(queueItems)) {
      return queueItems
        .filter((p) => !p.is_approved)
        .map((p) => ({
          ...p,
          albumId: p.album_id,
          albumTitle:
            p.album?.title ||
            albums.find((a) => a.id === p.album_id)?.title ||
            "Album",
        }));
    }
    return allPhotos.filter((p) => !p.is_approved);
  }, [moderationQueue, albums, allPhotos]);

  const openReportsCount = useMemo(
    () => reports.filter((r) => r.status === "open").length,
    [reports]
  );

  const moderationBadgeCount = pendingPhotos.length + openReportsCount;

  const displayedPhotos = useMemo(() => {
    return allPhotos.filter((p) => {
      if (selectedAlbumId !== "all" && p.albumId !== selectedAlbumId) {
        return false;
      }
      if (statusFilter === "approved") return Boolean(p.is_approved);
      if (statusFilter === "pending") return !p.is_approved;
      if (statusFilter === "reported") return (p.openReportsCount || 0) > 0;
      return true;
    });
  }, [allPhotos, selectedAlbumId, statusFilter]);

  const displayedReports = useMemo(() => {
    if (reportStatusFilter === "all") return reports;
    return reports.filter((r) => r.status === reportStatusFilter);
  }, [reports, reportStatusFilter]);

  // Handlers
  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(t(`Đã sao chép ${label}`, `Copied ${label}`));
  };

  const handleInitStarterAlbums = async () => {
    if (!weddingId) {
      toast.error(t("Chưa xác định hồ sơ cưới.", "Wedding profile not found."));
      return;
    }
    setInitializingStarters(true);
    try {
      for (const tpl of STARTER_ALBUM_TEMPLATES) {
        await albumApi.createAlbum(weddingId, isEnglish ? tpl.en : tpl.vi);
      }
      await reloadData({ silent: true });
      toast.success(
        t(
          "Đã khởi tạo 3 album cưới gợi ý vào cơ sở dữ liệu.",
          "Created 3 starter wedding albums."
        )
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể khởi tạo album mẫu.", "Failed to create starter albums.")
        )
      );
    } finally {
      setInitializingStarters(false);
    }
  };

  const handleCreateAlbum = async (e) => {
    e.preventDefault();
    const title = newAlbumTitle.trim();
    if (!title || !weddingId) return;
    setSubmittingAlbum(true);
    try {
      const created = await albumApi.createAlbum(weddingId, title);
      setNewAlbumTitle("");
      setIsAddAlbumOpen(false);
      await reloadData({ silent: true });
      if (created?.id) setTargetAlbumId(created.id);
      toast.success(
        t(`Đã tạo album mới: "${title}"`, `Created new album: "${title}"`)
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể tạo album mới.", "Failed to create album.")
        )
      );
    } finally {
      setSubmittingAlbum(false);
    }
  };

  const handleUpdateAlbum = async (e) => {
    e.preventDefault();
    const title = editAlbumTitle.trim();
    if (!editingAlbum?.id || !title) return;
    setSubmittingAlbum(true);
    try {
      await albumApi.updateAlbum(editingAlbum.id, title);
      setEditingAlbum(null);
      setEditAlbumTitle("");
      await reloadData({ silent: true });
      toast.success(t("Đã cập nhật tên album.", "Album renamed."));
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể đổi tên album.", "Failed to rename album.")
        )
      );
    } finally {
      setSubmittingAlbum(false);
    }
  };

  const handleConfirmDeleteAlbum = async () => {
    if (!deletingAlbum?.id) return;
    setSubmittingAlbum(true);
    try {
      await albumApi.deleteAlbum(deletingAlbum.id);
      if (selectedAlbumId === deletingAlbum.id) setSelectedAlbumId("all");
      setDeletingAlbum(null);
      await reloadData({ silent: true });
      toast.success(
        t(
          "Đã xóa album và dọn ảnh Cloudinary liên quan.",
          "Deleted album and cleaned up Cloudinary images."
        )
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể xóa album.", "Failed to delete album.")
        )
      );
    } finally {
      setSubmittingAlbum(false);
    }
  };

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      toast.error(
        t(
          "Chỉ hỗ trợ định dạng ảnh JPG, PNG, WEBP hoặc GIF.",
          "Only JPG, PNG, WEBP, or GIF images are supported."
        )
      );
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      toast.error(
        t("Dung lượng ảnh tối đa 5MB.", "Maximum image size is 5MB.")
      );
      return;
    }
    setSelectedFile(file);
  };

  const resetUploadModal = () => {
    setSelectedFile(null);
    setPhotoUrl("");
    setPhotoCaption("");
    setApproveOnUpload(true);
    setIsAddPhotoOpen(false);
  };

  const handleOpenAddPhoto = (albumId = "") => {
    if (albums.length === 0) {
      toast.info(
        t(
          "Vui lòng tạo ít nhất 1 album trước khi tải ảnh lên.",
          "Please create an album before uploading photos."
        )
      );
      setIsAddAlbumOpen(true);
      return;
    }
    setTargetAlbumId(albumId || albums[0]?.id || "");
    setIsAddPhotoOpen(true);
  };

  const handleAddPhoto = async (e) => {
    e.preventDefault();
    const destId = targetAlbumId || albums[0]?.id;
    if (!destId) {
      toast.error(t("Vui lòng chọn album đích.", "Please choose an album."));
      return;
    }

    if (uploadMode === "file") {
      if (!selectedFile) {
        toast.error(
          t(
            "Vui lòng chọn tệp ảnh từ thiết bị để tải lên Cloudinary.",
            "Please select an image file to upload to Cloudinary."
          )
        );
        return;
      }
    } else {
      const trimmedUrl = photoUrl.trim();
      if (!trimmedUrl) {
        toast.error(
          t(
            "Vui lòng nhập đường dẫn ảnh hoặc chọn ảnh mẫu.",
            "Please enter an image URL or pick a preset."
          )
        );
        return;
      }
      if (trimmedUrl.length > 255) {
        toast.error(
          t(
            "Đường dẫn ảnh tối đa 255 ký tự.",
            "Image URL must be at most 255 characters."
          )
        );
        return;
      }
    }

    setUploadingPhoto(true);
    try {
      await albumApi.addPhotoToAlbum(destId, {
        file: uploadMode === "file" ? selectedFile : null,
        url: uploadMode === "url" ? photoUrl.trim() : null,
        caption: photoCaption.trim(),
        is_approved: approveOnUpload,
      });
      resetUploadModal();
      await reloadData({ silent: true });
      toast.success(
        uploadMode === "file"
          ? t(
              "Đã tải ảnh lên Cloudinary và lưu vào album.",
              "Uploaded photo to Cloudinary and saved to album."
            )
          : t("Đã lưu ảnh vào album.", "Photo added to album.")
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể tải ảnh lên album.", "Failed to upload photo.")
        )
      );
    } finally {
      setUploadingPhoto(false);
    }
  };

  const handleModeratePhoto = async (photo, nextApproved, nextCaption) => {
    setBusyPhotoId(photo.id);
    try {
      const updated = await albumApi.moderatePhoto(photo.id, {
        is_approved: nextApproved,
        ...(nextCaption !== undefined ? { caption: nextCaption } : {}),
      });
      await reloadData({ silent: true });
      if (activeLightboxPhoto?.id === photo.id && updated) {
        setActiveLightboxPhoto((prev) =>
          prev
            ? {
                ...prev,
                is_approved: updated.is_approved,
                caption: updated.caption,
              }
            : null
        );
      }
      setIsEditingCaption(false);
      toast.success(
        nextCaption !== undefined
          ? t("Đã cập nhật chú thích ảnh.", "Photo caption updated.")
          : nextApproved
          ? t(
              "Đã duyệt hiển thị ảnh trên album công khai.",
              "Photo approved for public gallery."
            )
          : t(
              "Đã ẩn ảnh khỏi album công khai.",
              "Photo hidden from public gallery."
            )
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể cập nhật trạng thái ảnh.", "Failed to moderate photo.")
        )
      );
    } finally {
      setBusyPhotoId("");
    }
  };

  const handleDeletePhoto = async (photoId) => {
    setBusyPhotoId(photoId);
    try {
      await albumApi.deletePhoto(photoId);
      if (activeLightboxPhoto?.id === photoId) {
        setActiveLightboxPhoto(null);
      }
      await reloadData({ silent: true });
      toast.success(
        t(
          "Đã xóa ảnh khỏi album và Cloudinary.",
          "Photo deleted from album and Cloudinary."
        )
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể xóa ảnh.", "Failed to delete photo.")
        )
      );
    } finally {
      setBusyPhotoId("");
    }
  };

  const handleResolveReport = async (
    reportId,
    { status, hidePhoto = false, deletePhoto = false }
  ) => {
    setBusyReportId(reportId);
    try {
      const res = await albumApi.resolvePhotoReport(reportId, {
        status,
        hidePhoto,
        deletePhoto,
      });
      await reloadData({ silent: true });
      toast.success(
        res?.message ||
          t("Đã xử lý báo cáo vi phạm.", "Photo report has been processed.")
      );
    } catch (err) {
      toast.error(
        getApiErrorMessage(
          err,
          t("Không thể xử lý báo cáo ảnh.", "Failed to resolve photo report.")
        )
      );
    } finally {
      setBusyReportId("");
    }
  };

  const openLightbox = (photo) => {
    setActiveLightboxPhoto(photo);
    setEditingCaption(photo.caption || "");
    setIsEditingCaption(false);
  };

  const openSlideshow = () => {
    if (approvedPhotos.length === 0) {
      toast.info(
        t(
          "Chưa có ảnh đã duyệt để trình chiếu màn hình LED.",
          "No approved photos available for LED slideshow."
        )
      );
      return;
    }
    setSlideshowIndex(0);
    setIsSlideshowOpen(true);
  };

  return (
    <FeatureShell
      title={t("Album ảnh & QR Khoảnh khắc", "Photo Albums & QR Moments")}
      subtitle={t(
        `${allPhotos.length} ảnh · ${pendingPhotos.length} chờ duyệt · ${openReportsCount} báo cáo mở`,
        `${allPhotos.length} photos · ${pendingPhotos.length} pending · ${openReportsCount} open reports`
      )}
      wedding={wedding}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => reloadData()}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer disabled:opacity-60"
            title={t("Làm mới dữ liệu", "Refresh data")}
          >
            <RefreshCw
              size={13}
              className={refreshing ? "animate-spin" : ""}
            />
            <span className="hidden xl:inline">
              {t("Làm mới", "Refresh")}
            </span>
          </button>

          <button
            type="button"
            onClick={openSlideshow}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition cursor-pointer"
          >
            <Play size={13} className="text-[#3B52DE]" />
            {t("Chiếu màn hình LED", "LED Slideshow")}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("qr")}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition cursor-pointer"
          >
            <QrCode size={13} />
            <span className="hidden sm:inline">
              {t("QR bàn tiệc", "Table QR")}
            </span>
          </button>

          <button
            type="button"
            onClick={() => handleOpenAddPhoto()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Upload size={13} />
            {t("Tải ảnh lên", "Upload Photo")}
          </button>
        </div>
      }
    >
      {/* HERO OVERVIEW */}
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Public QR Photo Stream card */}
        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold tracking-wider text-stone-700 uppercase">
                <Camera size={13} className="text-[#3B52DE]" />
                {t(
                  "Album Cloudinary & Kiểm duyệt trực tiếp",
                  "Cloudinary Albums & Live Moderation"
                )}
              </span>
              <a
                href={shareUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B52DE] hover:underline"
              >
                <span>{t("Mở trang Album công khai", "Open Public Gallery")}</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <h2 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-[#1F1A17]">
              {t(
                "Lưu giữ khoảnh khắc tiệc cưới an toàn & kiểm duyệt tức thì",
                "Capture wedding memories safely with instant moderation"
              )}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
              {t(
                "Khách quét mã QR tại bàn tiệc để tải ảnh trực tiếp lên Cloudinary. Mọi ảnh khách gửi mặc định ở trạng thái Chờ duyệt để cô dâu & chú rể kiểm duyệt trước khi hiển thị công khai hoặc chiếu màn hình LED.",
                "Guests scan table QR codes to upload photos directly to Cloudinary. Guest uploads start as Pending Approval so you stay in full control before publishing or showing on LED screens."
              )}
            </p>

            {/* Quick copy link */}
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-2 sm:p-2.5">
              <div className="flex items-center gap-2 pl-2 overflow-hidden">
                <Globe size={16} className="text-stone-400 shrink-0" />
                <span className="font-mono text-xs font-semibold text-[#1F1A17] truncate">
                  {shareUrl}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(shareUrl, t("link album ảnh", "album link"))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition shrink-0 cursor-pointer"
              >
                <Copy size={13} />
                <span>{t("Sao chép link", "Copy Link")}</span>
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-stone-100 text-xs">
            <button
              type="button"
              onClick={openSlideshow}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              <Play size={13} className="text-[#3B52DE]" />
              {t(
                `Live Slideshow (${approvedPhotos.length} ảnh đã duyệt)`,
                `Live Slideshow (${approvedPhotos.length} approved)`
              )}
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("moderation")}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-1.5 font-semibold transition cursor-pointer ${
                moderationBadgeCount > 0
                  ? "border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100"
                  : "border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100"
              }`}
            >
              <ShieldAlert size={13} />
              {t(
                `Hàng đợi kiểm duyệt (${moderationBadgeCount})`,
                `Moderation Queue (${moderationBadgeCount})`
              )}
            </button>
          </div>
        </div>

        {/* Real DB Stats Card */}
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-stone-50/70 p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {t("Tổng quan kho ảnh thật (DB)", "Live Album Statistics")}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                Cloudinary Sync
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 gap-2.5 pt-1">
              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 uppercase">
                    {t("Đã hiển thị", "Approved")}
                  </span>
                  <CheckCircle2 size={15} className="text-emerald-600" />
                </div>
                <span className="mt-1 block text-xl font-bold text-[#1F1A17] tabular-nums">
                  {approvedPhotos.length}
                </span>
                <span className="text-[10px] text-stone-400">
                  {t(`trên ${allPhotos.length} tổng ảnh`, `of ${allPhotos.length} total`)}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 uppercase">
                    {t("Chờ duyệt", "Pending")}
                  </span>
                  <EyeOff size={15} className="text-amber-600" />
                </div>
                <span className="mt-1 block text-xl font-bold text-amber-700 tabular-nums">
                  {pendingPhotos.length}
                </span>
                <span className="text-[10px] text-stone-400">
                  {t("cần xác nhận", "awaiting review")}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 uppercase">
                    {t("Báo cáo mở", "Open Reports")}
                  </span>
                  <Flag size={15} className="text-rose-600" />
                </div>
                <span className="mt-1 block text-xl font-bold text-rose-700 tabular-nums">
                  {openReportsCount}
                </span>
                <span className="text-[10px] text-stone-400">
                  {t("báo cáo vi phạm", "violation flags")}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] font-bold text-stone-500 uppercase">
                    {t("Số Album", "Albums")}
                  </span>
                  <FolderPlus size={15} className="text-[#3B52DE]" />
                </div>
                <span className="mt-1 block text-xl font-bold text-[#1F1A17] tabular-nums">
                  {albums.length}
                </span>
                <span className="text-[10px] text-stone-400">
                  {t("chủ đề cưới", "categories")}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-xs space-y-1">
              <span className="font-semibold text-[#1F1A17] flex items-center gap-1.5">
                <Sparkles size={14} className="text-amber-500" />
                {t("Bảo mật & Dọn rác Cloudinary:", "Cloudinary Storage & Safety:")}
              </span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                {t(
                  "Khi bạn ẩn ảnh, ảnh sẽ biến mất ngay trên trang công khai. Khi bạn xóa ảnh hoặc xóa album, hệ thống tự động dọn luôn tệp gốc trên Cloudinary.",
                  "Hiding a photo immediately removes it from the public site. Deleting a photo or album automatically cleans up original files on Cloudinary."
                )}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-stone-200/60 flex items-center justify-between text-xs">
            <span className="text-stone-500">
              {t("Tối đa 5MB / ảnh (JPG, PNG, WEBP, GIF)", "Max 5MB / photo (JPG, PNG, WEBP, GIF)")}
            </span>
            <button
              type="button"
              onClick={() => setIsAddAlbumOpen(true)}
              className="font-semibold text-[#3B52DE] hover:underline cursor-pointer"
            >
              + {t("Tạo album mới", "New album")} →
            </button>
          </div>
        </div>
      </div>

      {/* Error banner */}
      {errorMessage && (
        <div className="mb-6 flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700">
          <div className="flex items-center gap-2">
            <AlertTriangle size={15} className="shrink-0" />
            <span>{errorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => reloadData()}
            className="rounded-lg border border-rose-300 bg-white px-3 py-1 font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
          >
            {t("Thử lại", "Retry")}
          </button>
        </div>
      )}

      {/* TAB NAVIGATION */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            {
              key: "all",
              label: t("Tất cả khoảnh khắc", "All Photos"),
              count: allPhotos.length,
              icon: ImageIcon,
            },
            {
              key: "albums",
              label: t("Danh sách Album", "Albums"),
              count: albums.length,
              icon: FolderPlus,
            },
            {
              key: "moderation",
              label: t("Kiểm duyệt & Báo cáo", "Moderation & Reports"),
              count: moderationBadgeCount,
              highlight: moderationBadgeCount > 0,
              icon: ShieldCheck,
            },
            {
              key: "qr",
              label: t("Mã QR & Standee bàn tiệc", "QR & Table Standee"),
              count: null,
              icon: QrCode,
            },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key)}
                className={`flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? "bg-[#1F1A17] text-white shadow-xs"
                    : "bg-stone-100 text-stone-600 hover:bg-stone-200/70 hover:text-stone-900"
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
                {tab.count !== null && (
                  <span
                    className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      active
                        ? "bg-white/20 text-white"
                        : tab.highlight
                        ? "bg-rose-600 text-white"
                        : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "all" && albums.length > 0 && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <select
              value={selectedAlbumId}
              onChange={(e) => setSelectedAlbumId(e.target.value)}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] outline-none"
            >
              <option value="all">
                {t(`Tất cả Album (${allPhotos.length})`, `All Albums (${allPhotos.length})`)}
              </option>
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title} ({a.photoCount ?? a.photos?.length ?? 0})
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] outline-none"
            >
              <option value="all">{t("Mọi trạng thái", "All statuses")}</option>
              <option value="approved">
                {t(`Đã duyệt (${approvedPhotos.length})`, `Approved (${approvedPhotos.length})`)}
              </option>
              <option value="pending">
                {t(`Chờ duyệt (${pendingPhotos.length})`, `Pending (${pendingPhotos.length})`)}
              </option>
              <option value="reported">
                {t("Có báo cáo vi phạm", "Flagged / Reported")}
              </option>
            </select>
          </div>
        )}
      </div>

      {/* LOADING STATE */}
      {loading ? (
        <div className="flex flex-col items-center justify-center py-20 text-stone-500 gap-2">
          <Loader2 size={24} className="animate-spin text-[#3B52DE]" />
          <span className="text-xs font-medium">
            {t("Đang tải album & kho ảnh cưới...", "Loading wedding albums...")}
          </span>
        </div>
      ) : (
        <>
          {/* TAB 1: ALL PHOTOS */}
          {activeTab === "all" && (
            <div className="space-y-6">
              {albums.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50/70 p-10 text-center space-y-4">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-white border border-stone-200 text-[#3B52DE]">
                    <Camera size={22} />
                  </div>
                  <div className="space-y-1 max-w-md mx-auto">
                    <h3 className="text-base font-bold text-[#1F1A17]">
                      {t("Chưa có album ảnh nào cho đám cưới này", "No photo albums yet")}
                    </h3>
                    <p className="text-xs text-stone-500 leading-relaxed">
                      {t(
                        "Tạo album đầu tiên hoặc khởi tạo nhanh 3 bộ album gợi ý để bắt đầu tải ảnh lên Cloudinary và cho phép khách quét mã QR gửi ảnh.",
                        "Create your first album or initialize 3 suggested wedding albums to upload photos to Cloudinary and enable guest QR uploads."
                      )}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <button
                      type="button"
                      onClick={() => setIsAddAlbumOpen(true)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
                    >
                      <FolderPlus size={14} />
                      {t("Tạo Album đầu tiên", "Create First Album")}
                    </button>
                    <button
                      type="button"
                      onClick={handleInitStarterAlbums}
                      disabled={initializingStarters}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:bg-stone-100 transition cursor-pointer disabled:opacity-60"
                    >
                      {initializingStarters ? (
                        <Loader2 size={14} className="animate-spin" />
                      ) : (
                        <Sparkles size={14} className="text-amber-500" />
                      )}
                      {t("Khởi tạo 3 Album gợi ý", "Initialize 3 Starter Albums")}
                    </button>
                  </div>
                </div>
              ) : displayedPhotos.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50/70 p-10 text-center space-y-3">
                  <ImageIcon size={28} className="mx-auto text-stone-400" />
                  <p className="text-sm font-semibold text-[#1F1A17]">
                    {t(
                      "Chưa có ảnh nào khớp với bộ lọc hiện tại",
                      "No photos match the selected filter"
                    )}
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      handleOpenAddPhoto(
                        selectedAlbumId !== "all" ? selectedAlbumId : ""
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
                  >
                    <Upload size={13} />
                    {t("Tải ảnh lên ngay", "Upload Photo Now")}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
                  {displayedPhotos.map((p) => {
                    const isBusy = busyPhotoId === p.id;
                    return (
                      <div
                        key={p.id}
                        className={`group relative rounded-3xl border bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all duration-300 flex flex-col justify-between ${
                          p.openReportsCount > 0
                            ? "border-rose-300"
                            : !p.is_approved
                            ? "border-amber-300"
                            : "border-stone-200"
                        }`}
                      >
                        {/* Image frame */}
                        <div
                          className="relative h-56 w-full bg-stone-100 overflow-hidden cursor-pointer"
                          onClick={() => openLightbox(p)}
                        >
                          <img
                            src={p.url}
                            alt={p.caption || p.albumTitle}
                            className={`h-full w-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                              !p.is_approved ? "opacity-80" : ""
                            }`}
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-black/65 via-transparent to-black/15 opacity-65 group-hover:opacity-85 transition-opacity" />

                          {/* Expand icon */}
                          <div className="absolute top-3 right-3 opacity-0 group-hover:opacity-100 transition-opacity">
                            <span className="flex h-8 w-8 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur-xs shadow-xs">
                              <Maximize2 size={14} />
                            </span>
                          </div>

                          {/* Album tag */}
                          <div className="absolute top-3 left-3 max-w-[75%]">
                            <span className="inline-block truncate max-w-full rounded-full bg-black/55 backdrop-blur-xs text-white px-2.5 py-0.5 text-[10px] font-semibold">
                              {p.albumTitle}
                            </span>
                          </div>

                          {/* Status badges */}
                          <div className="absolute bottom-3 left-3 right-3 flex flex-wrap items-center justify-between gap-1.5">
                            <span
                              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[10px] font-bold backdrop-blur-xs ${
                                p.is_approved
                                  ? "bg-emerald-600/90 text-white"
                                  : "bg-amber-500/95 text-white"
                              }`}
                            >
                              {p.is_approved ? (
                                <>
                                  <Check size={10} />
                                  {t("Đã duyệt", "Approved")}
                                </>
                              ) : (
                                <>
                                  <EyeOff size={10} />
                                  {t("Chờ duyệt / Đang ẩn", "Pending / Hidden")}
                                </>
                              )}
                            </span>

                            {p.openReportsCount > 0 && (
                              <span className="inline-flex items-center gap-1 rounded-full bg-rose-600/95 px-2 py-0.5 text-[10px] font-bold text-white">
                                <Flag size={10} />
                                {p.openReportsCount}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Footer */}
                        <div className="p-3.5 space-y-2 border-t border-stone-100">
                          <div>
                            <p
                              className="text-xs font-medium text-[#1F1A17] line-clamp-1"
                              title={p.caption || ""}
                            >
                              {p.caption ||
                                t("Khoảnh khắc đám cưới", "Wedding moment")}
                            </p>
                            <p className="text-[10px] text-stone-400 mt-0.5 truncate">
                              {p.uploadedByName
                                ? t(
                                    `Khách: ${p.uploadedByName}`,
                                    `Guest: ${p.uploadedByName}`
                                  )
                                : t("Cô dâu & Chú rể / Quản trị", "Couple / Host")}
                              {p.created_at
                                ? ` · ${formatDateTime(p.created_at, isEnglish)}`
                                : ""}
                            </p>
                          </div>

                          <div className="flex items-center justify-between gap-1.5 pt-1 border-t border-stone-100">
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() =>
                                handleModeratePhoto(p, !p.is_approved)
                              }
                              className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer disabled:opacity-50 ${
                                p.is_approved
                                  ? "bg-stone-100 text-stone-700 hover:bg-amber-50 hover:text-amber-800"
                                  : "bg-emerald-600 text-white hover:bg-emerald-700"
                              }`}
                            >
                              {p.is_approved ? (
                                <>
                                  <EyeOff size={12} />
                                  {t("Ẩn ảnh", "Hide")}
                                </>
                              ) : (
                                <>
                                  <Eye size={12} />
                                  {t("Duyệt hiển thị", "Approve")}
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleDeletePhoto(p.id)}
                              className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                              title={t("Xóa ảnh vĩnh viễn", "Delete photo")}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ALBUMS MANAGER */}
          {activeTab === "albums" && (
            <div className="space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17]">
                    {t("Quản lý bộ sưu tập Album cưới", "Manage Wedding Albums")}
                  </h3>
                  <p className="text-xs text-stone-500">
                    {t(
                      "Mỗi album đều đồng bộ tức thì với trang công khai và cổng tải ảnh của khách mời.",
                      "Each album syncs live with your public wedding page and guest QR upload portal."
                    )}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAddAlbumOpen(true)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
                >
                  <Plus size={14} />
                  {t("Tạo Album mới", "New Album")}
                </button>
              </div>

              {albums.length === 0 ? (
                <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50 p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-[#1F1A17]">
                    {t("Chưa có album nào", "No albums created yet")}
                  </p>
                  <button
                    type="button"
                    onClick={handleInitStarterAlbums}
                    disabled={initializingStarters}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 cursor-pointer"
                  >
                    <Sparkles size={13} />
                    {t("Khởi tạo 3 Album gợi ý", "Initialize 3 Starter Albums")}
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {albums.map((a) => (
                    <div
                      key={a.id}
                      className="rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-2xs flex flex-col justify-between"
                    >
                      <div className="relative h-44 w-full bg-stone-100 overflow-hidden">
                        <img
                          src={a.coverUrl || CLOUD_ASSETS.HERO_WEDDING}
                          alt={a.title}
                          className="h-full w-full object-cover"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-black/65 to-transparent" />
                        <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-white">
                          <span className="rounded-md bg-white/20 backdrop-blur-xs px-2 py-0.5 text-[10px] font-bold">
                            {t(
                              `${a.approvedCount ?? 0} công khai`,
                              `${a.approvedCount ?? 0} public`
                            )}
                          </span>
                          <span className="text-xs font-semibold">
                            {t(
                              `${a.photoCount ?? a.photos?.length ?? 0} ảnh`,
                              `${a.photoCount ?? a.photos?.length ?? 0} photos`
                            )}
                          </span>
                        </div>
                      </div>

                      <div className="p-5 space-y-4">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <h3 className="text-base font-bold text-[#1F1A17] truncate">
                              {a.title}
                            </h3>
                            <div className="mt-1.5 flex flex-wrap gap-1.5 text-[10px] font-semibold">
                              <span className="rounded-full bg-emerald-50 text-emerald-700 px-2 py-0.5">
                                {t(
                                  `${a.approvedCount ?? 0} đã duyệt`,
                                  `${a.approvedCount ?? 0} approved`
                                )}
                              </span>
                              {(a.pendingCount ?? 0) > 0 && (
                                <span className="rounded-full bg-amber-50 text-amber-700 px-2 py-0.5">
                                  {t(
                                    `${a.pendingCount} chờ duyệt`,
                                    `${a.pendingCount} pending`
                                  )}
                                </span>
                              )}
                              {(a.reportedCount ?? 0) > 0 && (
                                <span className="rounded-full bg-rose-50 text-rose-700 px-2 py-0.5">
                                  {t(
                                    `${a.reportedCount} báo cáo`,
                                    `${a.reportedCount} reported`
                                  )}
                                </span>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-1 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAlbum(a);
                                setEditAlbumTitle(a.title);
                              }}
                              className="p-1.5 rounded-lg text-stone-400 hover:bg-stone-100 hover:text-stone-800 cursor-pointer"
                              title={t("Đổi tên album", "Rename album")}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeletingAlbum(a)}
                              className="p-1.5 rounded-lg text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                              title={t("Xóa album", "Delete album")}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </div>

                        <div className="border-t border-stone-100 pt-3 flex items-center justify-between text-xs">
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAlbumId(a.id);
                              setStatusFilter("all");
                              setActiveTab("all");
                            }}
                            className="font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                          >
                            {t("Xem ảnh trong album", "Open album")} →
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenAddPhoto(a.id)}
                            className="inline-flex items-center gap-1 font-semibold text-stone-700 hover:text-black cursor-pointer"
                          >
                            <Upload size={13} />
                            {t("Tải ảnh", "Upload")}
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: MODERATION QUEUE & VIOLATION REPORTS */}
          {activeTab === "moderation" && (
            <div className="space-y-8">
              {/* Section A: Pending Approval Queue */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                      <EyeOff size={17} className="text-amber-600" />
                      {t(
                        `Ảnh chờ kiểm duyệt / Đang ẩn (${pendingPhotos.length})`,
                        `Pending Approval / Hidden Photos (${pendingPhotos.length})`
                      )}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {t(
                        "Ảnh do khách tải lên qua mã QR bàn tiệc hoặc ảnh đang bị ẩn khỏi trang công khai.",
                        "Photos uploaded by guests via QR code or currently hidden from the public wedding page."
                      )}
                    </p>
                  </div>
                </div>

                {pendingPhotos.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50/70 p-6 text-center text-xs text-stone-500 flex flex-col items-center gap-2">
                    <ShieldCheck size={24} className="text-emerald-600" />
                    <span>
                      {t(
                        "Tuyệt vời! Không có ảnh nào đang chờ duyệt.",
                        "All caught up! No photos are waiting for approval."
                      )}
                    </span>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                    {pendingPhotos.map((photo) => {
                      const isBusy = busyPhotoId === photo.id;
                      return (
                        <div
                          key={photo.id}
                          className="rounded-2xl border border-amber-200 bg-amber-50/30 overflow-hidden flex flex-col justify-between"
                        >
                          <div
                            className="relative h-48 bg-stone-100 cursor-pointer"
                            onClick={() => openLightbox(photo)}
                          >
                            <img
                              src={photo.url}
                              alt={photo.caption || ""}
                              className="h-full w-full object-cover"
                            />
                            <span className="absolute top-2.5 left-2.5 rounded-full bg-black/60 text-white px-2.5 py-0.5 text-[10px] font-semibold">
                              {photo.albumTitle}
                            </span>
                          </div>
                          <div className="p-4 space-y-3">
                            <div>
                              <p className="text-xs font-semibold text-[#1F1A17] line-clamp-2">
                                {photo.caption ||
                                  t("Chưa có chú thích", "No caption")}
                              </p>
                              <p className="text-[11px] text-stone-500 mt-0.5">
                                {photo.uploadedByName
                                  ? t(
                                      `Gửi bởi khách: ${photo.uploadedByName}`,
                                      `Uploaded by: ${photo.uploadedByName}`
                                    )
                                  : t("Khách mời (ẩn danh / QR)", "Guest (QR Upload)")}
                                {photo.created_at
                                  ? ` · ${formatDateTime(photo.created_at, isEnglish)}`
                                  : ""}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleModeratePhoto(photo, true)}
                                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition cursor-pointer disabled:opacity-50"
                              >
                                <Check size={13} />
                                {t("Duyệt hiển thị", "Approve")}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeletePhoto(photo.id)}
                                className="inline-flex items-center justify-center gap-1 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 size={13} />
                                {t("Xóa", "Delete")}
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Section B: Photo Violation Reports */}
              <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-bold text-[#1F1A17] flex items-center gap-2">
                      <Flag size={17} className="text-rose-600" />
                      {t(
                        `Báo cáo vi phạm hình ảnh (${reports.length})`,
                        `Photo Violation Reports (${reports.length})`
                      )}
                    </h3>
                    <p className="text-xs text-stone-500 mt-0.5">
                      {t(
                        "Xử lý các báo cáo ảnh không phù hợp từ khách mời: bỏ qua, ẩn ảnh hoặc xóa vĩnh viễn khỏi Cloudinary.",
                        "Handle inappropriate photo flags submitted by guests: dismiss, hide photo, or permanently delete from Cloudinary."
                      )}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {[
                      { key: "open", label: t("Đang mở", "Open") },
                      { key: "resolved", label: t("Đã xử lý", "Resolved") },
                      { key: "dismissed", label: t("Đã bỏ qua", "Dismissed") },
                      { key: "all", label: t("Tất cả", "All") },
                    ].map((f) => (
                      <button
                        key={f.key}
                        type="button"
                        onClick={() => setReportStatusFilter(f.key)}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                          reportStatusFilter === f.key
                            ? "bg-[#1F1A17] text-white"
                            : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                        }`}
                      >
                        {f.label}
                      </button>
                    ))}
                  </div>
                </div>

                {displayedReports.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-stone-200 bg-stone-50/70 p-6 text-center text-xs text-stone-500">
                    {t(
                      "Không có báo cáo vi phạm nào trong mục này.",
                      "No violation reports in this filter."
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {displayedReports.map((report) => {
                      const photo = report.photos;
                      const isBusy = busyReportId === report.id;
                      const statusStyle =
                        report.status === "open"
                          ? "bg-rose-100 text-rose-700"
                          : report.status === "resolved"
                          ? "bg-emerald-100 text-emerald-700"
                          : "bg-stone-200 text-stone-700";

                      return (
                        <div
                          key={report.id}
                          className="rounded-2xl border border-stone-200 bg-stone-50/50 p-4 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between"
                        >
                          <div className="flex items-start gap-3.5 min-w-0">
                            {photo?.url ? (
                              <img
                                src={photo.url}
                                alt={photo.caption || ""}
                                className="h-20 w-20 rounded-xl object-cover border border-stone-200 shrink-0 cursor-pointer"
                                onClick={() =>
                                  openLightbox({
                                    ...photo,
                                    albumId: photo.album_id,
                                    albumTitle: photo.albums?.title || "Album",
                                  })
                                }
                              />
                            ) : (
                              <div className="h-20 w-20 rounded-xl bg-stone-200 flex items-center justify-center text-stone-400 shrink-0">
                                <ImageIcon size={20} />
                              </div>
                            )}

                            <div className="space-y-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span
                                  className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold uppercase ${statusStyle}`}
                                >
                                  {report.status === "open"
                                    ? t("Đang mở", "Open")
                                    : report.status === "resolved"
                                    ? t("Đã xử lý", "Resolved")
                                    : t("Đã bỏ qua", "Dismissed")}
                                </span>
                                {photo?.albums?.title && (
                                  <span className="text-[11px] font-semibold text-stone-600">
                                    {photo.albums.title}
                                  </span>
                                )}
                                {report.created_at && (
                                  <span className="text-[10px] text-stone-400">
                                    {formatDateTime(report.created_at, isEnglish)}
                                  </span>
                                )}
                              </div>

                              <p className="text-xs font-semibold text-[#1F1A17]">
                                {t("Lý do:", "Reason:")} {report.reason}
                              </p>
                              <p className="text-[11px] text-stone-500">
                                {t("Người báo cáo:", "Reporter:")}{" "}
                                <span className="font-medium text-stone-700">
                                  {report.reporter_name ||
                                    t("Khách ẩn danh", "Anonymous guest")}
                                </span>
                                {photo && (
                                  <>
                                    {" · "}
                                    {photo.is_approved
                                      ? t("Ảnh đang hiển thị", "Photo currently public")
                                      : t("Ảnh đang bị ẩn", "Photo currently hidden")}
                                  </>
                                )}
                              </p>
                            </div>
                          </div>

                          {report.status === "open" && (
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleResolveReport(report.id, {
                                    status: "dismissed",
                                  })
                                }
                                className="rounded-xl border border-stone-300 bg-white px-3 py-1.5 text-[11px] font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer disabled:opacity-50"
                              >
                                {t("Bỏ qua", "Dismiss")}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleResolveReport(report.id, {
                                    status: "resolved",
                                    hidePhoto: true,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-amber-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-amber-700 transition cursor-pointer disabled:opacity-50"
                              >
                                <EyeOff size={12} />
                                {t("Xử lý & Ẩn ảnh", "Resolve & Hide")}
                              </button>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() =>
                                  handleResolveReport(report.id, {
                                    status: "resolved",
                                    deletePhoto: true,
                                  })
                                }
                                className="inline-flex items-center gap-1 rounded-xl bg-rose-600 px-3 py-1.5 text-[11px] font-semibold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-50"
                              >
                                <Trash2 size={12} />
                                {t("Xử lý & Xóa ảnh", "Resolve & Delete")}
                              </button>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: QR & TABLE STANDEE */}
          {activeTab === "qr" && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              <div className="lg:col-span-6 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs space-y-5">
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17]">
                    {t(
                      "Mã QR chia sẻ Album cho khách mời",
                      "Guest Photo Upload QR Code"
                    )}
                  </h3>
                  <p className="mt-0.5 text-xs text-stone-500">
                    {t(
                      "In Standee đặt tại mỗi bàn tiệc hoặc quầy đón khách để khách quét mã tải ảnh trực tiếp vào album.",
                      "Print table standees for every reception table so guests can scan and upload candid photos straight to your wedding albums."
                    )}
                  </p>
                </div>

                <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 text-xs space-y-2">
                  <span className="font-semibold text-[#1F1A17] flex items-center gap-1.5">
                    <Check size={14} className="text-emerald-600" />
                    {t("Quy trình tải ảnh an toàn:", "Safe upload workflow:")}
                  </span>
                  <ul className="space-y-1.5 text-stone-600 list-disc pl-4 text-[11px]">
                    <li>
                      {t(
                        "Khách dùng Camera điện thoại hoặc Zalo quét mã QR tại bàn tiệc.",
                        "Guests scan the QR code with their phone camera or Zalo."
                      )}
                    </li>
                    <li>
                      {t(
                        "Chọn album và tải ảnh lên Cloudinary (tối đa 5MB) không cần đăng nhập.",
                        "Pick an album and upload to Cloudinary (up to 5MB) without signing in."
                      )}
                    </li>
                    <li>
                      {t(
                        "Ảnh tự động vào Hàng đợi kiểm duyệt để cô dâu & chú rể duyệt trước khi hiển thị công khai.",
                        "Photos enter your Moderation Queue so you approve them before going public."
                      )}
                    </li>
                  </ul>
                </div>

                <div className="flex flex-wrap gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleCopy(shareUrl, t("link album", "album link"))
                    }
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <Copy size={13} />
                    {t("Sao chép link album", "Copy Album Link")}
                  </button>
                  <a
                    href={qrImgUrl}
                    download={`QR-Album-${wedding?.slug || "everwedding"}.png`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1A17] px-4 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition"
                  >
                    <Download size={13} />
                    {t("Tải mã QR (PNG)", "Download QR (PNG)")}
                  </a>
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
                  >
                    <Printer size={13} />
                    {t("In Standee", "Print Standee")}
                  </button>
                </div>
              </div>

              {/* Table Standee Preview */}
              <div className="lg:col-span-6 flex justify-center">
                <div className="w-full max-w-xs rounded-3xl border-2 border-stone-300 bg-white p-7 text-center shadow-lg space-y-4">
                  <span className="font-display italic text-2xl font-bold text-[#1F1A17] block">
                    .EverWedding
                  </span>
                  <h4 className="text-base font-bold text-[#1F1A17]">
                    {t("Cùng lưu giữ khoảnh khắc!", "Share Your Wedding Moments!")}
                  </h4>
                  <p className="text-[11px] text-stone-500 leading-relaxed">
                    {t(
                      "Hãy mở camera quét mã QR bên dưới để tải ảnh chụp cùng cô dâu & chú rể lên album tiệc cưới nhé!",
                      "Scan the QR code below to upload your favorite photos with the couple directly to our wedding album!"
                    )}
                  </p>

                  <div className="p-3 rounded-2xl border border-stone-200 bg-stone-50 inline-block shadow-inner">
                    <img
                      src={qrImgUrl}
                      alt="Wedding Album QR Code"
                      className="h-44 w-44 rounded-xl"
                    />
                  </div>

                  <div className="pt-2">
                    <p className="font-display italic text-sm font-bold text-[#1F1A17]">
                      {coupleNames}
                    </p>
                    <p className="text-[10px] text-stone-400 mt-0.5">
                      {wedding?.venue_name ||
                        t("Cảm ơn bạn đã chung vui!", "Thank you for celebrating with us!")}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* MODAL: UPLOAD / ADD PHOTO */}
      <Modal
        isOpen={isAddPhotoOpen}
        onClose={resetUploadModal}
        title={t("Tải ảnh lên Album cưới (Cloudinary)", "Upload Photo to Album (Cloudinary)")}
        size="md"
      >
        <form onSubmit={handleAddPhoto} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Chọn Album lưu ảnh", "Target Album")}
            </label>
            <select
              value={targetAlbumId}
              onChange={(e) => setTargetAlbumId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              required
            >
              {albums.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.title}
                </option>
              ))}
            </select>
          </div>

          {/* Mode switch: File upload vs URL */}
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-stone-100 p-1">
            <button
              type="button"
              onClick={() => setUploadMode("file")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                uploadMode === "file"
                  ? "bg-white text-[#1F1A17] shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <Upload size={13} />
              {t("Tải file (Cloudinary)", "Upload File (Cloudinary)")}
            </button>
            <button
              type="button"
              onClick={() => setUploadMode("url")}
              className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                uploadMode === "url"
                  ? "bg-white text-[#1F1A17] shadow-2xs"
                  : "text-stone-500 hover:text-stone-800"
              }`}
            >
              <Link2 size={13} />
              {t("Dán URL / Ảnh mẫu", "Image URL / Presets")}
            </button>
          </div>

          {uploadMode === "file" ? (
            <div className="space-y-2">
              <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/70 p-5 text-center hover:border-[#3B52DE] transition cursor-pointer">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt="Preview"
                    className="max-h-48 rounded-xl object-contain mb-2"
                  />
                ) : (
                  <Upload size={24} className="text-stone-400 mb-2" />
                )}
                <span className="font-semibold text-[#1F1A17]">
                  {selectedFile
                    ? selectedFile.name
                    : t(
                        "Nhấn để chọn ảnh từ máy tính hoặc điện thoại",
                        "Click to choose an image file"
                      )}
                </span>
                <span className="text-[11px] text-stone-400 mt-0.5">
                  JPG, PNG, WEBP, GIF · {t("Tối đa 5MB", "Max 5MB")}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Chọn nhanh ảnh cưới mẫu", "Quick sample presets")}
                </label>
                <div className="grid grid-cols-5 gap-2">
                  {SAMPLE_PHOTO_PRESETS.map((preset) => (
                    <button
                      key={preset.url}
                      type="button"
                      onClick={() => {
                        setPhotoUrl(preset.url);
                        setPhotoCaption(isEnglish ? preset.en : preset.vi);
                      }}
                      className={`relative rounded-xl overflow-hidden border h-16 transition cursor-pointer ${
                        photoUrl === preset.url
                          ? "border-[#1F1A17] ring-2 ring-[#1F1A17]"
                          : "border-stone-200 hover:border-stone-400"
                      }`}
                    >
                      <img
                        src={preset.url}
                        alt={isEnglish ? preset.en : preset.vi}
                        className="h-full w-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Đường dẫn ảnh (HTTP/HTTPS, tối đa 255 ký tự)", "Image URL (HTTP/HTTPS, max 255 chars)")}
                </label>
                <input
                  type="url"
                  maxLength={255}
                  value={photoUrl}
                  onChange={(e) => setPhotoUrl(e.target.value)}
                  placeholder="https://res.cloudinary.com/..."
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
                />
              </div>
            </div>
          )}

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Chú thích ảnh (Caption)", "Photo Caption")}
            </label>
            <input
              type="text"
              maxLength={255}
              value={photoCaption}
              onChange={(e) => setPhotoCaption(e.target.value)}
              placeholder={t(
                "VD: Khoảnh khắc nâng ly cùng bạn thân tại Sảnh Hoa Mai",
                "e.g., Toasting with close friends at the reception"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            />
          </div>

          <label className="flex items-center gap-2 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={approveOnUpload}
              onChange={(e) => setApproveOnUpload(e.target.checked)}
              className="h-4 w-4 accent-[#1F1A17]"
            />
            <span className="font-medium text-stone-700">
              {t(
                "Duyệt hiển thị công khai ngay sau khi tải lên",
                "Approve and show publicly right after upload"
              )}
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={resetUploadModal}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={uploadingPhoto}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
            >
              {uploadingPhoto && <Loader2 size={13} className="animate-spin" />}
              {uploadingPhoto
                ? t("Đang tải lên...", "Uploading...")
                : t("Lưu vào Album", "Save to Album")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: CREATE ALBUM */}
      <Modal
        isOpen={isAddAlbumOpen}
        onClose={() => setIsAddAlbumOpen(false)}
        title={t("Tạo Album chủ đề mới", "Create New Photo Album")}
        size="sm"
      >
        <form onSubmit={handleCreateAlbum} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên Album", "Album Name")}
            </label>
            <input
              type="text"
              required
              maxLength={255}
              value={newAlbumTitle}
              onChange={(e) => setNewAlbumTitle(e.target.value)}
              placeholder={t(
                "VD: Tiệc After-Party, Lễ Gia Tiên...",
                "e.g., After-Party, Tea Ceremony..."
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              autoFocus
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddAlbumOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submittingAlbum}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
            >
              {submittingAlbum && <Loader2 size={13} className="animate-spin" />}
              {t("Tạo Album", "Create Album")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: RENAME ALBUM */}
      <Modal
        isOpen={Boolean(editingAlbum)}
        onClose={() => setEditingAlbum(null)}
        title={t("Đổi tên Album", "Rename Album")}
        size="sm"
      >
        <form onSubmit={handleUpdateAlbum} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên Album mới", "New Album Name")}
            </label>
            <input
              type="text"
              required
              maxLength={255}
              value={editAlbumTitle}
              onChange={(e) => setEditAlbumTitle(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              autoFocus
            />
          </div>
          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setEditingAlbum(null)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={submittingAlbum}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
            >
              {t("Lưu thay đổi", "Save Changes")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: CONFIRM DELETE ALBUM */}
      <Modal
        isOpen={Boolean(deletingAlbum)}
        onClose={() => setDeletingAlbum(null)}
        title={t("Xác nhận xóa Album", "Confirm Album Deletion")}
        size="sm"
      >
        <div className="space-y-4 text-xs">
          <p className="text-stone-600 leading-relaxed">
            {t(
              `Bạn có chắc chắn muốn xóa album "${deletingAlbum?.title || ""}"? Toàn bộ ảnh trong album này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu và Cloudinary.`,
              `Are you sure you want to delete "${deletingAlbum?.title || ""}"? All photos inside will be permanently removed from the database and Cloudinary.`
            )}
          </p>
          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setDeletingAlbum(null)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="button"
              disabled={submittingAlbum}
              onClick={handleConfirmDeleteAlbum}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition cursor-pointer disabled:opacity-60"
            >
              <Trash2 size={13} />
              {t("Xóa vĩnh viễn", "Delete Permanently")}
            </button>
          </div>
        </div>
      </Modal>

      {/* LIGHTBOX MODAL */}
      {activeLightboxPhoto && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-xs"
          onClick={() => setActiveLightboxPhoto(null)}
        >
          <div
            className="relative w-full max-w-4xl rounded-3xl bg-[#181615] overflow-hidden border border-white/10 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => setActiveLightboxPhoto(null)}
              className="absolute top-4 right-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-black/60 text-white hover:bg-black transition cursor-pointer"
              aria-label={t("Đóng", "Close")}
            >
              <X size={18} />
            </button>

            <div className="flex items-center justify-center bg-black max-h-[68vh]">
              <img
                src={activeLightboxPhoto.url}
                alt={activeLightboxPhoto.caption || ""}
                className="max-h-[68vh] w-auto object-contain"
              />
            </div>

            <div className="p-5 text-white space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 flex-1 min-w-[200px]">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold">
                      {activeLightboxPhoto.albumTitle}
                    </span>
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        activeLightboxPhoto.is_approved
                          ? "bg-emerald-500/25 text-emerald-300"
                          : "bg-amber-500/25 text-amber-300"
                      }`}
                    >
                      {activeLightboxPhoto.is_approved
                        ? t("Đang hiển thị công khai", "Publicly Approved")
                        : t("Đang ẩn / Chờ duyệt", "Hidden / Pending")}
                    </span>
                  </div>

                  {isEditingCaption ? (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={255}
                        value={editingCaption}
                        onChange={(e) => setEditingCaption(e.target.value)}
                        className="flex-1 rounded-xl border border-white/20 bg-white/10 px-3 py-1.5 text-xs text-white outline-none focus:border-white"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          handleModeratePhoto(
                            activeLightboxPhoto,
                            Boolean(activeLightboxPhoto.is_approved),
                            editingCaption.trim()
                          )
                        }
                        className="rounded-xl bg-white px-3 py-1.5 text-xs font-semibold text-black hover:bg-stone-200 cursor-pointer"
                      >
                        {t("Lưu", "Save")}
                      </button>
                      <button
                        type="button"
                        onClick={() => setIsEditingCaption(false)}
                        className="rounded-xl border border-white/20 px-3 py-1.5 text-xs text-stone-300 hover:bg-white/10 cursor-pointer"
                      >
                        {t("Hủy", "Cancel")}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2">
                      <p className="text-sm font-medium text-white">
                        {activeLightboxPhoto.caption ||
                          t("Chưa có chú thích", "No caption")}
                      </p>
                      <button
                        type="button"
                        onClick={() => setIsEditingCaption(true)}
                        className="text-stone-400 hover:text-white cursor-pointer"
                        title={t("Sửa chú thích", "Edit caption")}
                      >
                        <Edit3 size={13} />
                      </button>
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      handleModeratePhoto(
                        activeLightboxPhoto,
                        !activeLightboxPhoto.is_approved
                      )
                    }
                    className={`inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold transition cursor-pointer ${
                      activeLightboxPhoto.is_approved
                        ? "bg-amber-500 text-white hover:bg-amber-600"
                        : "bg-emerald-600 text-white hover:bg-emerald-700"
                    }`}
                  >
                    {activeLightboxPhoto.is_approved ? (
                      <>
                        <EyeOff size={13} />
                        {t("Ẩn khỏi công khai", "Hide Photo")}
                      </>
                    ) : (
                      <>
                        <Eye size={13} />
                        {t("Duyệt hiển thị", "Approve Photo")}
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => handleDeletePhoto(activeLightboxPhoto.id)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 transition cursor-pointer"
                  >
                    <Trash2 size={13} />
                    {t("Xóa ảnh", "Delete")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* LIVE LED SLIDESHOW MODAL */}
      {isSlideshowOpen && approvedPhotos.length > 0 && (
        <div className="fixed inset-0 z-50 flex flex-col bg-black text-white">
          <div className="flex items-center justify-between px-6 py-4 bg-black/70 border-b border-white/10">
            <div>
              <span className="font-display italic font-bold text-lg">
                .EverWedding
              </span>
              <span className="mx-2 text-white/30">|</span>
              <span className="text-xs font-semibold text-stone-200">
                {coupleNames} ·{" "}
                {t(
                  `Ảnh ${slideshowIndex + 1} / ${approvedPhotos.length}`,
                  `Photo ${slideshowIndex + 1} / ${approvedPhotos.length}`
                )}
              </span>
            </div>
            <button
              type="button"
              onClick={() => setIsSlideshowOpen(false)}
              className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-4 py-1.5 text-xs font-semibold hover:bg-white/20 transition cursor-pointer"
            >
              <X size={14} />
              {t("Thoát trình chiếu", "Exit Slideshow")}
            </button>
          </div>

          <div className="relative flex-1 flex items-center justify-center p-6 overflow-hidden">
            <img
              src={approvedPhotos[slideshowIndex % approvedPhotos.length].url}
              alt={
                approvedPhotos[slideshowIndex % approvedPhotos.length]
                  .caption || ""
              }
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />

            {approvedPhotos.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    setSlideshowIndex(
                      (prev) =>
                        (prev - 1 + approvedPhotos.length) %
                        approvedPhotos.length
                    )
                  }
                  className="absolute left-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition cursor-pointer"
                  aria-label={t("Ảnh trước", "Previous photo")}
                >
                  <ChevronLeft size={22} />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setSlideshowIndex((prev) => (prev + 1) % approvedPhotos.length)
                  }
                  className="absolute right-6 flex h-11 w-11 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/30 transition cursor-pointer"
                  aria-label={t("Ảnh tiếp theo", "Next photo")}
                >
                  <ChevronRight size={22} />
                </button>
              </>
            )}
          </div>

          <div className="px-6 py-4 text-center bg-black/70 border-t border-white/10">
            <p className="text-sm font-medium text-white">
              {approvedPhotos[slideshowIndex % approvedPhotos.length].caption ||
                coupleNames}
            </p>
            <p className="text-[11px] text-stone-400 mt-0.5">
              {approvedPhotos[slideshowIndex % approvedPhotos.length].albumTitle}
            </p>
          </div>
        </div>
      )}
    </FeatureShell>
  );
}
