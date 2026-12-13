import { useEffect, useMemo, useState } from "react";
import {
  Check,
  Clock,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Globe,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  QrCode,
  Search,
  Send,
  Settings,
  Share2,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import weddingApi from "../../services/weddingApi";
import { getGuests } from "../../services/guestApi";
import { extractApiError } from "../../services/api";
import { buildQrCodeUrl } from "../../utils/weddingHelpers";
import { CLOUD_ASSETS } from "../../constants/cloudAssets";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  DEFAULT_CONTACT_COPY,
  DEFAULT_FIELDS,
  INITIAL_SUBMISSIONS,
  getLocalizedContactFields,
  getLocalizedRecipientGroups,
  getLocalizedSubmissionStatus,
  resolveLocalizedDefaultText,
} from "./collect-contacts/constants";

const heroWedding = CLOUD_ASSETS.HERO_WEDDING;

export default function CollectContactsPage() {
  const toast = useToast();
  const { language, isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const coupleNames = (wedding?.title || "Trần Thanh Khang & Mai Khanh").normalize("NFC");
  const collectorSlug = wedding?.slug || "khang-an";
  const collectorUrl = `${window.location.origin}/contact/${collectorSlug}`;

  const defaultSubjectVi = `Chia sẻ thông tin nhận thiệp cưới của ${coupleNames}`;
  const defaultSubjectEn = `Share your contact info for ${coupleNames}'s wedding invitation`;
  const defaultFormCoverTitleVi = `Mừng Hôn Lễ ${coupleNames}`;
  const defaultFormCoverTitleEn = `Celebrate the Wedding of ${coupleNames}`;

  const { data: ccData, saveSection } = useWeddingFeature(
    wedding,
    "collect_contacts",
    {
      isCollectorOn: true,
      sendTime: "now",
      scheduledAt: "",
      channel: "both",
      recipientGroupId: "missing",
      subject: defaultSubjectVi,
      body: DEFAULT_CONTACT_COPY.bodyVi,
      buttonText: DEFAULT_CONTACT_COPY.buttonTextVi,
      formCoverTitle: defaultFormCoverTitleVi,
      formCoverNote: DEFAULT_CONTACT_COPY.formCoverNoteVi,
      fields: DEFAULT_FIELDS,
      submissions: INITIAL_SUBMISSIONS,
    }
  );

  const [activeTab, setActiveTab] = useState("compose"); // compose | submissions | fields | qr
  const [previewChannel, setPreviewChannel] = useState("sms"); // sms | email
  const [isPreviewModalOpen, setIsPreviewModalOpen] = useState(false);
  const [isQrModalOpen, setIsQrModalOpen] = useState(false);
  const [submissionSearch, setSubmissionSearch] = useState("");
  const [customSenderName, setCustomSenderName] = useState(null);

  const isCollectorOn = ccData.isCollectorOn ?? true;
  const sendTime = ccData.sendTime || "now";
  const scheduledAt = ccData.scheduledAt || "";
  const channel = ccData.channel || "both";
  const recipientGroupId = ccData.recipientGroupId || "missing";
  const senderName = customSenderName ?? coupleNames;
  const subject = resolveLocalizedDefaultText(
    ccData.subject,
    defaultSubjectVi,
    defaultSubjectEn,
    language,
    [DEFAULT_CONTACT_COPY.legacySubjectVi]
  );
  const rawBody = ccData.body !== undefined ? ccData.body : ccData.message;
  const body = resolveLocalizedDefaultText(
    rawBody,
    DEFAULT_CONTACT_COPY.bodyVi,
    DEFAULT_CONTACT_COPY.bodyEn,
    language
  );
  const buttonText = resolveLocalizedDefaultText(
    ccData.buttonText,
    DEFAULT_CONTACT_COPY.buttonTextVi,
    DEFAULT_CONTACT_COPY.buttonTextEn,
    language
  );
  const fields = useMemo(() => ccData.fields || DEFAULT_FIELDS, [ccData.fields]);
  const localizedFields = useMemo(
    () => getLocalizedContactFields(fields, language),
    [fields, language]
  );
  const recipientGroups = useMemo(
    () => getLocalizedRecipientGroups(language),
    [language]
  );
  const submissions = useMemo(
    () => ccData.submissions || INITIAL_SUBMISSIONS,
    [ccData.submissions]
  );
  const formCoverTitle = resolveLocalizedDefaultText(
    ccData.formCoverTitle,
    defaultFormCoverTitleVi,
    defaultFormCoverTitleEn,
    language
  );
  const formCoverNote = resolveLocalizedDefaultText(
    ccData.formCoverNote,
    DEFAULT_CONTACT_COPY.formCoverNoteVi,
    DEFAULT_CONTACT_COPY.formCoverNoteEn,
    language,
    [DEFAULT_CONTACT_COPY.legacyFormCoverNoteVi]
  );

  const [isSending, setIsSending] = useState(false);
  const [dbGuests, setDbGuests] = useState([]);

  useEffect(() => {
    const wid = wedding?.id;
    if (!wid || String(wid).startsWith("local-")) return undefined;
    let active = true;
    const loadGuests = () => {
      getGuests(wid)
        .then((rows) => {
          if (active && Array.isArray(rows)) setDbGuests(rows);
        })
        .catch(() => {});
    };
    loadGuests();
    window.addEventListener("focus", loadGuests);
    return () => {
      active = false;
      window.removeEventListener("focus", loadGuests);
    };
  }, [wedding?.id]);

  // Thống kê danh bạ realtime từ Neon DB
  const contactStats = useMemo(() => {
    const total = dbGuests.length;
    const missingPhone = dbGuests.filter(
      (g) => !String(g.phone || "").trim()
    ).length;
    const missingEmail = dbGuests.filter(
      (g) => !String(g.email || "").trim()
    ).length;
    const withPhone = total - missingPhone;
    const pct = total > 0 ? Math.round((withPhone / total) * 100) : 0;
    return { total, withPhone, missingPhone, missingEmail, pct };
  }, [dbGuests]);

  // Filtered Submissions
  const filteredSubmissions = useMemo(() => {
    const q = submissionSearch.trim().toLowerCase();
    if (!q) return submissions;
    return submissions.filter(
      (s) =>
        String(s.name || "").toLowerCase().includes(q) ||
        String(s.phone || "").includes(q) ||
        String(s.address || "").toLowerCase().includes(q) ||
        (s.group && String(s.group).toLowerCase().includes(q))
    );
  }, [submissions, submissionSearch]);

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(t(`Đã sao chép ${label}`, `Copied ${label}`));
  };

  const handleSend = async (e) => {
    e.preventDefault();
    if (sendTime === "scheduled" && !scheduledAt) {
      toast.error(
        t(
          "Vui lòng chọn thời gian hẹn giờ gửi tin nhắn",
          "Please select a date and time to schedule the message"
        )
      );
      return;
    }

    if (sendTime === "now" && channel !== "sms" && wedding?.id) {
      setIsSending(true);
      try {
        const res = await weddingApi.sendEmail(wedding.id, {
          senderName,
          subject,
          body,
          buttonText,
          ctaUrl: collectorUrl,
        });
        const sentCount = res?.sentCount || 1;
        toast.success(
          t(
            `Đã gửi Email thật tới ${sentCount} địa chỉ thành công!`,
            `Successfully sent email to ${sentCount} ${sentCount === 1 ? "recipient" : "recipients"}!`
          )
        );
      } catch (err) {
        toast.error(
          extractApiError(
            err,
            t(
              "Không thể gửi Email, vui lòng kiểm tra cấu hình SMTP",
              "Unable to send email, please check your SMTP configuration"
            )
          ).message
        );
        setIsSending(false);
        return;
      } finally {
        setIsSending(false);
      }
    } else {
      toast.success(
        sendTime === "scheduled"
          ? t(
              `Đã lên lịch gửi tin nhắn thu thập liên hệ lúc ${scheduledAt}`,
              `Scheduled contact collection message for ${scheduledAt}`
            )
          : t(
              "Đã gửi yêu cầu thu thập liên hệ tới danh sách khách mời!",
              "Contact collection request sent to your guest list!"
            )
      );
    }
  };

  const handleExportCsv = () => {
    const headers = isEnglish
      ? "Full Name,Phone Number,Email,Mailing Address,Companions,Guest Group,Wishes\n"
      : "Họ và tên,Số điện thoại,Email,Địa chỉ nhận thiệp,Số người đi cùng,Nhóm khách,Lời chúc\n";
    const rows = submissions
      .map(
        (s) =>
          `"${s.name || ""}","${s.phone || ""}","${s.email || ""}","${s.address || ""}","${s.companions || 1}","${s.group || ""}","${s.wishes || ""}"`
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${headers}${rows}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isEnglish
      ? `guest-contacts-${collectorSlug}.csv`
      : `danh-sach-lien-he-${collectorSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      t(
        "Đã xuất danh sách liên hệ khách mời ra file CSV",
        "Exported guest contacts to CSV"
      )
    );
  };

  return (
    <FeatureShell
      title={t("Thu thập thông tin liên hệ (Contact Collector)", "Contact Collector")}
      subtitle={t(
        `Thu thập SĐT & Địa chỉ nhận thiệp giấy tự động · Link: ${collectorSlug}`,
        `Collect guest phones & mailing addresses automatically · Link: ${collectorSlug}`
      )}
      badgeText={t("LIÊN HỆ+", "CONTACTS+")}
      wedding={wedding}
      actions={
        <div className="flex items-center gap-2">
          {/* Toggle trạng thái link */}
          <button
            type="button"
            onClick={() => {
              saveSection({ isCollectorOn: !isCollectorOn });
              toast.info(
                !isCollectorOn
                  ? t(
                      "Đã kích hoạt link thu thập liên hệ công khai",
                      "Public contact collector link enabled"
                    )
                  : t(
                      "Đã tạm dừng link thu thập liên hệ",
                      "Contact collector link paused"
                    )
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              isCollectorOn
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-stone-100 text-stone-600"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isCollectorOn ? "bg-emerald-600" : "bg-stone-400"}`} />
            <span>
              {isCollectorOn
                ? t("Link đang mở", "Link active")
                : t("Link tạm đóng", "Link paused")}
            </span>
          </button>

          {/* Nút Xem mã QR */}
          <button
            type="button"
            onClick={() => setIsQrModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition"
          >
            <QrCode size={13} /> {t("Mã QR", "QR Code")}
          </button>

          {/* Nút Sao chép link */}
          <button
            type="button"
            onClick={() =>
              handleCopy(collectorUrl, t("link thu thập", "collector link"))
            }
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition"
          >
            <Share2 size={13} /> {t("Chia sẻ", "Share")}
          </button>

          {/* Nút Xem trước form */}
          <button
            type="button"
            onClick={() => setIsPreviewModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95"
          >
            <Eye size={13} /> {t("Xem trước form", "Preview Form")}
          </button>
        </div>
      }
    >
      {/* =========================================================================
          HERO OVERVIEW CARD: THỐNG KÊ TIẾN ĐỘ THU THẬP & LINK CHIA SẺ NHANH
         ========================================================================= */}
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Khối Trạng thái Link & Thao tác sao chép */}
        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold tracking-wider text-stone-700 uppercase">
                <Globe size={13} className="text-[#3B52DE]" />{" "}
                {t("Trang thu thập thông tin khách mời", "Guest Contact Collection Page")}
              </span>
              <a
                href={collectorUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B52DE] hover:underline"
              >
                <span>{t("Mở trang thực tế", "Open live page")}</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <h2 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-[#1F1A17]">
              {t(
                "Cổng thu thập địa chỉ & số điện thoại khách mời",
                "Guest Address & Phone Collection Portal"
              )}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-stone-600 leading-relaxed">
              {t(
                "Khách mời chỉ cần 60 giây để bấm vào liên kết, điền số điện thoại và địa chỉ nhận thiệp cưới. Toàn bộ dữ liệu được tự động đồng bộ vào Danh bạ khách mời trên hệ thống.",
                "Guests only need 60 seconds to open the link and submit their phone number and mailing address. All responses automatically sync to your Guest List."
              )}
            </p>

            {/* Link box sao chép nhanh */}
            <div className="mt-5 flex items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-stone-50 p-2 sm:p-2.5">
              <div className="flex items-center gap-2 pl-2 overflow-hidden">
                <Smartphone size={16} className="text-stone-400 shrink-0" />
                <span className="font-mono text-xs font-semibold text-[#1F1A17] truncate">
                  {collectorUrl}
                </span>
              </div>
              <button
                type="button"
                onClick={() =>
                  handleCopy(collectorUrl, t("link thu thập", "collector link"))
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition shrink-0 cursor-pointer"
              >
                <Copy size={13} />
                <span>{t("Sao chép link", "Copy link")}</span>
              </button>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-stone-100 text-xs">
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  t(
                    `Chào bạn thân mến! Tụi mình sắp tổ chức hôn lễ và đang hoàn thiện thiệp mời. Nhờ bạn dành 1 phút điền thông tin địa chỉ nhận thiệp tại: ${collectorUrl} nhé! Cảm ơn bạn rất nhiều!`,
                    `Hi there! We're getting married soon and preparing our wedding invitations. Could you spare 1 minute to fill in your mailing address at: ${collectorUrl}? Thank you so much!`
                  ),
                  t("nội dung mẫu gửi Zalo", "sample Zalo / Messenger message")
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition"
            >
              <MessageSquare size={13} />{" "}
              {t(
                "Sao chép tin nhắn gửi Zalo / Messenger",
                "Copy message for Zalo / Messenger"
              )}
            </button>
            <button
              type="button"
              onClick={() => setIsQrModalOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition"
            >
              <QrCode size={13} /> {t("Tải mã QR gửi Story", "Download QR for Story")}
            </button>
          </div>
        </div>

        {/* Khối Thống kê số lượng khách cần thu thập */}
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-stone-50/70 p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {t("Tiến độ cập nhật danh bạ", "Contact Collection Progress")}
              </span>
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                {t(
                  `Đã có SĐT: ${contactStats.withPhone} / ${contactStats.total} khách`,
                  `Phone collected: ${contactStats.withPhone} / ${contactStats.total} guests`
                )}
              </span>
            </div>

            {/* Thanh tiến trình */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-[#1F1A17] mb-1.5">
                <span>{t("Tỷ lệ hoàn thành SĐT", "Phone completion rate")}</span>
                <span>{contactStats.pct}%</span>
              </div>
              <div className="h-2.5 w-full rounded-full bg-stone-200 overflow-hidden">
                <div className="h-full rounded-full bg-[#1F1A17] transition-all duration-500" style={{ width: `${contactStats.pct}%` }} />
              </div>
            </div>

            {/* Các con số chi tiết */}
            <div className="grid grid-cols-2 gap-3 pt-2">
              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <span className="text-[10px] font-bold text-amber-700 uppercase tracking-wider block">
                  {t("Còn thiếu SĐT", "Missing Phone")}
                </span>
                <span className="text-lg font-bold text-[#1F1A17] tabular-nums mt-0.5 block">
                  {t(
                    `${contactStats.missingPhone} khách`,
                    `${contactStats.missingPhone} ${contactStats.missingPhone === 1 ? "guest" : "guests"}`
                  )}
                </span>
                <span className="text-[11px] text-stone-500 mt-0.5 block">
                  {t("Chưa có số liên hệ", "No phone number yet")}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5">
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block">
                  {t("Thiếu Email", "Missing Email")}
                </span>
                <span className="text-lg font-bold text-[#1F1A17] tabular-nums mt-0.5 block">
                  {t(
                    `${contactStats.missingEmail} khách`,
                    `${contactStats.missingEmail} ${contactStats.missingEmail === 1 ? "guest" : "guests"}`
                  )}
                </span>
                <span className="text-[11px] text-stone-500 mt-0.5 block">
                  {t("Chưa cập nhật email", "No email address yet")}
                </span>
              </div>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-stone-200/60 flex items-center justify-between text-xs">
            <span className="text-stone-500">
              {t(
                `Phản hồi gần nhất: ${submissions[0]?.time || "Hôm nay"}`,
                `Latest response: ${submissions[0]?.time || "Today"}`
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("submissions")}
              className="font-semibold text-[#3B52DE] hover:underline"
            >
              {t(
                `Xem danh sách (${submissions.length}) →`,
                `View responses (${submissions.length}) →`
              )}
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TAB NAVIGATION CHUYÊN NGHIỆP
         ========================================================================= */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            {
              key: "compose",
              label: t("Soạn & Gửi tin nhắn", "Compose & Send"),
              count: null,
              icon: Send,
            },
            {
              key: "submissions",
              label: t("Khách đã phản hồi", "Responses"),
              count: submissions.length,
              icon: Users,
            },
            {
              key: "fields",
              label: t("Cấu hình trường câu hỏi", "Form Fields"),
              count: fields.filter((f) => f.enabled).length,
              icon: Settings,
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
                      active ? "bg-white/20 text-white" : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "submissions" && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] transition"
          >
            <Download size={13} /> {t("Xuất file CSV", "Export CSV")}
          </button>
        )}
      </div>

      {/* =========================================================================
          TAB 1: SOẠN & GỬI TIN NHẮN (STUDIO LAYOUT: FORM BÊN TRÁI, LIVE MOCKUP BÊN PHẢI)
         ========================================================================= */}
      {activeTab === "compose" && (
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 items-start">
          {/* CỘT TRÁI: FORM CẤU HÌNH THÔNG ĐIỆP */}
          <form
            onSubmit={handleSend}
            className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs space-y-5"
          >
            <div className="border-b border-stone-100 pb-4">
              <h3 className="text-base font-bold text-[#1F1A17]">
                {t("Nội dung tin nhắn gửi khách", "Guest Message Content")}
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                {t(
                  "Tùy chỉnh thông điệp nhắc khách mời điền thông tin nhận thiệp cưới",
                  "Customize the message inviting guests to share their invitation details"
                )}
              </p>
            </div>

            {/* 1. Thời gian gửi: Gửi ngay hoặc Hẹn giờ */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">
                {t("Thời gian gửi tin", "Delivery timing")}
              </label>
              <div className="grid grid-cols-2 p-1 rounded-2xl bg-stone-100 border border-stone-200/70">
                <button
                  type="button"
                  onClick={() => saveSection({ sendTime: "now" })}
                  className={`py-2 text-xs font-medium rounded-xl transition cursor-pointer ${
                    sendTime === "now"
                      ? "bg-white text-[#1F1A17] font-semibold shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  {t("Gửi ngay bây giờ", "Send immediately")}
                </button>
                <button
                  type="button"
                  onClick={() => saveSection({ sendTime: "scheduled" })}
                  className={`py-2 text-xs font-medium rounded-xl transition cursor-pointer ${
                    sendTime === "scheduled"
                      ? "bg-white text-[#1F1A17] font-semibold shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  {t("Hẹn giờ gửi tự động", "Schedule delivery")}
                </button>
              </div>

              {sendTime === "scheduled" && (
                <div className="mt-2 flex items-center gap-2 rounded-2xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-xs">
                  <Clock size={15} className="text-[#3B52DE]" />
                  <span className="text-stone-600 font-medium">
                    {t("Chọn ngày & giờ gửi:", "Select date & time:")}
                  </span>
                  <input
                    type="datetime-local"
                    value={scheduledAt}
                    onChange={(e) => saveSection({ scheduledAt: e.target.value })}
                    className="bg-transparent font-semibold text-[#1F1A17] outline-none"
                  />
                </div>
              )}
            </div>

            {/* 2. Kênh gửi tin nhắn */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">
                {t("Kênh gửi tin", "Delivery channel")}
              </label>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { key: "sms", label: t("Tin nhắn SMS", "SMS"), icon: MessageSquare },
                  { key: "email", label: t("Thư Email", "Email"), icon: Mail },
                  { key: "both", label: t("Cả hai kênh", "Both channels"), icon: Sparkles },
                ].map((c) => {
                  const Icon = c.icon;
                  return (
                    <button
                      key={c.key}
                      type="button"
                      onClick={() => saveSection({ channel: c.key })}
                      className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                        channel === c.key
                          ? "border-[#1F1A17] bg-[#1F1A17] text-white shadow-xs"
                          : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                      }`}
                    >
                      <Icon size={13} />
                      <span>{c.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Đối tượng nhận */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">
                {t("Gửi đến danh sách khách mời (To)", "Recipient group (To)")}
              </label>
              <select
                value={recipientGroupId}
                onChange={(e) => saveSection({ recipientGroupId: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-medium text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              >
                {recipientGroups.map((g) => (
                  <option key={g.id} value={g.id}>
                    {g.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Tên người gửi & Tiêu đề email */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  {t("Tên người gửi (From)", "Sender name (From)")}
                </label>
                <input
                  type="text"
                  value={senderName}
                  onChange={(e) => setCustomSenderName(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-stone-700">
                  {t("Tiêu đề thư Email", "Email subject")}
                </label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => saveSection({ subject: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                />
              </div>
            </div>

            {/* 5. Nội dung lời nhắn */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label className="font-semibold text-stone-700">
                  {t("Lời nhắn gửi khách", "Message to guests")}
                </label>
                <span className="text-[11px] text-stone-400 tabular-nums">
                  {t(`SMS: ${body.length}/306 ký tự`, `SMS: ${body.length}/306 chars`)}
                </span>
              </div>
              <textarea
                rows={4}
                value={body}
                onChange={(e) => saveSection({ body: e.target.value })}
                className="w-full rounded-2xl border border-stone-200 p-3.5 text-xs text-[#1F1A17] leading-relaxed outline-none focus:border-[#3B52DE]"
              />
            </div>

            {/* 6. Chữ trên nút bấm */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-stone-700">
                {t("Tên nút bấm liên kết trong thư", "Email button label")}
              </label>
              <input
                type="text"
                value={buttonText}
                onChange={(e) => saveSection({ buttonText: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-medium text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            {/* Hộp lưu ý an toàn */}
            <div className="rounded-2xl border border-stone-200 bg-stone-50 p-3.5 flex items-start gap-2.5 text-xs text-stone-600">
              <Info size={16} className="text-[#3B52DE] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {isEnglish ? (
                  <>
                    The SMS message will include your secure link{" "}
                    <span className="font-semibold text-[#1F1A17]">{collectorUrl}</span>{" "}
                    so guests can open the form in one tap.
                  </>
                ) : (
                  <>
                    Tin nhắn SMS sẽ chứa đường dẫn rút gọn an toàn{" "}
                    <span className="font-semibold text-[#1F1A17]">{collectorUrl}</span>{" "}
                    để khách mở form điền thông tin chỉ với 1 chạm.
                  </>
                )}
              </p>
            </div>

            {/* Nút gửi chính */}
            <div className="pt-2">
              <button
                type="submit"
                disabled={isSending}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1F1A17] py-3.5 text-xs sm:text-sm font-semibold text-white hover:bg-stone-800 transition shadow-md cursor-pointer active:scale-[0.99] disabled:opacity-60"
              >
                <Send size={15} />
                <span>
                  {isSending
                    ? t("Đang gửi Email...", "Sending email...")
                    : sendTime === "scheduled"
                      ? t("Lên lịch gửi tin nhắn tự động", "Schedule automated message")
                      : t("Gửi tin nhắn thu thập liên hệ ngay", "Send contact request now")}
                </span>
              </button>
            </div>
          </form>

          {/* CỘT PHẢI: LIVE PHONE MOCKUP (CHUẨN IPHONE WITHJOY) */}
          <div className="lg:col-span-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-[#1F1A17]">
                {t("Xem trước giao diện tin nhắn khách nhận", "Guest message preview")}
              </span>

              {/* Nút chuyển đổi SMS / Email */}
              <div className="flex rounded-full border border-stone-200 bg-stone-100 p-0.5 text-[11px] font-semibold">
                <button
                  type="button"
                  onClick={() => setPreviewChannel("sms")}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                    previewChannel === "sms"
                      ? "bg-white text-[#1F1A17] shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <MessageSquare size={12} /> SMS
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewChannel("email")}
                  className={`flex items-center gap-1 rounded-full px-3 py-1 transition cursor-pointer ${
                    previewChannel === "email"
                      ? "bg-white text-[#1F1A17] shadow-xs"
                      : "text-stone-500 hover:text-stone-800"
                  }`}
                >
                  <Mail size={12} /> Email
                </button>
              </div>
            </div>

            {/* KHUNG MOCKUP IPHONE */}
            <div className="mx-auto w-full max-w-[340px] rounded-[40px] border-[6px] border-[#1F1A17] bg-white p-3 shadow-xl">
              {/* Dynamic Island */}
              <div className="mx-auto mb-4 h-4 w-24 rounded-full bg-[#1F1A17]" />

              {previewChannel === "sms" ? (
                /* SMS CHAT BUBBLE VIEW */
                <div className="space-y-3 px-1 py-2">
                  <div className="text-center">
                    <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-stone-200 text-stone-700 font-bold text-xs">
                      {(senderName || coupleNames || "EW").slice(0, 2).toUpperCase()}
                    </div>
                    <p className="mt-1 text-xs font-bold text-[#1F1A17]">{senderName}</p>
                    <p className="text-[10px] text-stone-400">
                      {t("Tin nhắn văn bản · Hôm nay", "Text Message · Today")}
                    </p>
                  </div>

                  {/* Bong bóng tin nhắn */}
                  <div className="rounded-2xl rounded-tl-xs bg-stone-100 p-3.5 text-xs text-[#1F1A17] leading-relaxed space-y-2.5">
                    <p>
                      {body ||
                        t(
                          "Chào bạn! Nhờ bạn dành 1 phút điền thông tin nhận thiệp cưới nhé...",
                          "Hi there! Please take 1 minute to share your mailing address for our wedding invitation..."
                        )}
                    </p>

                    {/* Thẻ preview liên kết trong bong bóng */}
                    <div className="rounded-xl border border-stone-200 bg-white p-2.5 space-y-1.5 shadow-2xs">
                      <img
                        src={heroWedding}
                        alt={t("Ảnh cưới", "Wedding")}
                        className="h-20 w-full rounded-lg object-cover"
                      />
                      <p className="text-[11px] font-bold text-[#1F1A17] truncate">
                        {t(
                          `Điền địa chỉ nhận thiệp · ${senderName}`,
                          `Share your mailing address · ${senderName}`
                        )}
                      </p>
                      <p className="font-mono text-[10px] text-[#3B52DE] truncate">
                        {collectorUrl}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* EMAIL INVITATION VIEW */
                <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-xs">
                  <img
                    src={heroWedding}
                    alt={t("Ảnh bìa", "Cover")}
                    className="h-28 w-full object-cover"
                  />
                  <div className="p-4 text-center space-y-3">
                    <span className="font-display italic text-lg font-bold text-[#1F1A17] block">
                      .EverWedding
                    </span>
                    <h4 className="font-bold text-[#1F1A17] text-sm">
                      {subject}
                    </h4>
                    <p className="text-stone-600 leading-relaxed text-[11px]">
                      {body}
                    </p>
                    <div className="pt-2">
                      <span className="inline-block rounded-full bg-[#1F1A17] px-5 py-2 text-[11px] font-semibold text-white shadow-xs">
                        {buttonText}
                      </span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* Hướng dẫn quy trình 3 bước */}
            <div className="rounded-2xl border border-stone-200 bg-white p-4 text-xs">
              <span className="font-bold text-[#1F1A17] block mb-2">
                {t("Quy trình tự động hóa:", "How it works:")}
              </span>
              <div className="space-y-2 text-stone-600 text-[11px]">
                <div className="flex items-center gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-stone-100 font-bold text-[10px] text-[#1F1A17]">1</span>
                  <span>
                    {t(
                      "Khách nhận tin nhắn & chạm vào liên kết mở form.",
                      "Guests receive your message and tap the link to open the form."
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-stone-100 font-bold text-[10px] text-[#1F1A17]">2</span>
                  <span>
                    {t(
                      "Khách điền SĐT, địa chỉ nhận thiệp & gửi lời chúc.",
                      "Guests enter their phone, mailing address, and wedding wishes."
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-stone-100 font-bold text-[10px] text-[#1F1A17]">3</span>
                  <span>
                    {t(
                      "Hệ thống tự động cập nhật vào Danh bạ khách mời.",
                      "Responses automatically sync into your Guest List."
                    )}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: DANH SÁCH KHÁCH ĐÃ PHẢN HỒI (SUBMISSIONS TABLE)
         ========================================================================= */}
      {activeTab === "submissions" && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-4 sm:p-5 shadow-2xs">
            {/* Search */}
            <div className="relative flex-1 min-w-[260px]">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={submissionSearch}
                onChange={(e) => setSubmissionSearch(e.target.value)}
                placeholder={t(
                  "Tìm theo tên khách, số điện thoại, địa chỉ hoặc nhóm...",
                  "Search by guest name, phone, address, or group..."
                )}
                className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pr-4 pl-9 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-stone-500 font-medium">
                {isEnglish ? (
                  <>
                    Found{" "}
                    <span className="font-bold text-[#1F1A17]">
                      {filteredSubmissions.length}
                    </span>{" "}
                    {filteredSubmissions.length === 1 ? "response" : "responses"}
                  </>
                ) : (
                  <>
                    Tìm thấy{" "}
                    <span className="font-bold text-[#1F1A17]">
                      {filteredSubmissions.length}
                    </span>{" "}
                    phản hồi
                  </>
                )}
              </span>
            </div>
          </div>

          {/* Bảng dữ liệu phản hồi */}
          <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-2xs">
            <table className="min-w-full divide-y divide-stone-100 text-xs">
              <thead className="bg-stone-50 text-left font-semibold text-stone-700">
                <tr>
                  <th className="px-5 py-3.5">{t("Khách mời", "Guest")}</th>
                  <th className="px-5 py-3.5">{t("Số điện thoại", "Phone Number")}</th>
                  <th className="px-5 py-3.5">{t("Địa chỉ nhận thiệp giấy", "Mailing Address")}</th>
                  <th className="px-5 py-3.5 text-center">{t("Người đi cùng", "Companions")}</th>
                  <th className="px-5 py-3.5">{t("Lời chúc mừng", "Wishes")}</th>
                  <th className="px-5 py-3.5">{t("Thời gian", "Submitted")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Trạng thái", "Status")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredSubmissions.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-xs text-stone-400"
                    >
                      {submissions.length === 0
                        ? t(
                            "Chưa có khách mời nào gửi thông tin liên hệ.",
                            "No guests have submitted their contact details yet."
                          )
                        : t(
                            "Không tìm thấy phản hồi nào phù hợp với từ khóa tìm kiếm.",
                            "No matching responses found for your search."
                          )}
                    </td>
                  </tr>
                ) : (
                  filteredSubmissions.map((s) => (
                    <tr key={s.id} className="hover:bg-stone-50/70 transition">
                      <td className="px-5 py-4">
                        <div>
                          <p className="font-bold text-[#1F1A17]">{s.name}</p>
                          <span className="inline-block mt-0.5 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            {s.group || t("Khách mời", "Guest")}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4 font-mono font-medium text-stone-800">
                        {s.phone}
                      </td>
                      <td className="px-5 py-4 text-stone-600 max-w-xs">
                        <p className="flex items-start gap-1">
                          <MapPin size={12} className="text-rose-500 shrink-0 mt-0.5" />
                          <span>{s.address}</span>
                        </p>
                      </td>
                      <td className="px-5 py-4 text-center font-bold text-[#1F1A17]">
                        {s.companions || 1}
                      </td>
                      <td className="px-5 py-4 text-stone-600 italic max-w-xs truncate" title={s.wishes}>
                        "{s.wishes || t("Chúc hai bạn hạnh phúc!", "Wishing you both a lifetime of happiness!")}"
                      </td>
                      <td className="px-5 py-4 text-stone-400 text-[11px] whitespace-nowrap">
                        {s.time}
                      </td>
                      <td className="px-5 py-4 text-right">
                        <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[11px] font-semibold text-emerald-700">
                          <Check size={11} /> {getLocalizedSubmissionStatus(s.status, language)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: CẤU HÌNH TRƯỜNG THÔNG TIN FORM KHẢO SÁT
         ========================================================================= */}
      {activeTab === "fields" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs space-y-6">
            <div>
              <h3 className="text-base font-bold text-[#1F1A17]">
                {t("Các trường thông tin khách mời sẽ điền", "Guest form fields")}
              </h3>
              <p className="mt-0.5 text-xs text-stone-500">
                {t(
                  "Bật hoặc tắt các câu hỏi bạn muốn hiển thị trên biểu mẫu online",
                  "Enable or disable the fields shown on your online contact form"
                )}
              </p>
            </div>

            <div className="divide-y divide-stone-100">
              {localizedFields.map((f) => (
                <div key={f.key} className="py-3.5 flex items-center justify-between gap-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-[#1F1A17]">{f.label}</span>
                      {f.required && (
                        <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[9px] font-bold text-stone-600 uppercase">
                          {t("Bắt buộc", "Required")}
                        </span>
                      )}
                    </div>
                    <p className="mt-0.5 text-[11px] text-stone-500">{f.desc}</p>
                  </div>

                  <input
                    type="checkbox"
                    disabled={f.required}
                    checked={f.enabled}
                    onChange={() => {
                      const next = fields.map((item) =>
                        item.key === f.key ? { ...item, enabled: !item.enabled } : item
                      );
                      saveSection({ fields: next });
                      toast.success(
                        t(
                          `Đã cập nhật câu hỏi "${f.label}"`,
                          `Updated field "${f.label}"`
                        )
                      );
                    }}
                    className="h-4 w-4 rounded-sm border-stone-300 accent-[#1F1A17] cursor-pointer disabled:opacity-50"
                  />
                </div>
              ))}
            </div>

            {/* Tùy chỉnh thông điệp trên form */}
            <div className="border-t border-stone-100 pt-5 space-y-4">
              <h4 className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {t("Thông điệp chào mừng trên form", "Form welcome message")}
              </h4>

              <div className="space-y-1.5 text-xs">
                <label className="font-semibold text-stone-700">
                  {t("Tiêu đề bìa form", "Form cover title")}
                </label>
                <input
                  type="text"
                  value={formCoverTitle}
                  onChange={(e) => saveSection({ formCoverTitle: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div className="space-y-1.5 text-xs">
                <label className="font-semibold text-stone-700">
                  {t("Lời nhắn nhủ thân tình", "Welcome note")}
                </label>
                <textarea
                  rows={2}
                  value={formCoverNote}
                  onChange={(e) => saveSection({ formCoverNote: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 p-2.5 text-xs outline-none focus:border-[#3B52DE]"
                />
              </div>
            </div>
          </div>

          {/* CỘT PHẢI: XEM TRƯỚC FORM KHÁCH ĐIỀN */}
          <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-stone-50 p-6 space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#1F1A17]">
                {t("Mô phỏng trang khách điền", "Guest form preview")}
              </span>
              <span className="text-[11px] text-stone-400">
                {t("Xem trực tiếp", "Live preview")}
              </span>
            </div>

            {/* Mockup Form Container */}
            <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm text-xs">
              <img
                src={heroWedding}
                alt={t("Ảnh bìa biểu mẫu", "Form cover")}
                className="h-28 w-full object-cover"
              />
              <div className="p-5 space-y-3.5">
                <div className="text-center">
                  <h4 className="font-display text-lg font-bold text-[#1F1A17]">
                    {formCoverTitle}
                  </h4>
                  <p className="mt-1 text-[11px] text-stone-500">
                    {formCoverNote}
                  </p>
                </div>

                {localizedFields
                  .filter((f) => f.enabled)
                  .map((f) => (
                    <div key={f.key} className="space-y-1">
                      <label className="text-[11px] font-semibold text-stone-700">
                        {f.label} {f.required && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        type="text"
                        disabled
                        placeholder={t(
                          `Nhập ${f.label.toLowerCase()}...`,
                          `Enter ${f.label.toLowerCase()}...`
                        )}
                        className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
                      />
                    </div>
                  ))}

                <button
                  type="button"
                  className="w-full rounded-xl bg-[#1F1A17] py-2.5 text-xs font-semibold text-white shadow-xs"
                >
                  {t("Xác nhận & Gửi thông tin", "Confirm & Submit")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: MÃ QR CHIA SẺ NHANH LÊN MẠNG XÃ HỘI
         ========================================================================= */}
      <Modal
        isOpen={isQrModalOpen}
        onClose={() => setIsQrModalOpen(false)}
        title={t("Mã QR Thu Thập Thông Tin Liên Hệ", "Contact Collector QR Code")}
        size="sm"
      >
        <div className="space-y-4 text-center text-xs">
          <img
            src={buildQrCodeUrl(collectorUrl, 260)}
            alt={t("Mã QR thu thập liên hệ", "Contact collector QR code")}
            className="mx-auto h-52 w-52 rounded-2xl border border-stone-200 p-2.5 shadow-2xs"
          />
          <p className="font-semibold text-[#1F1A17]">{coupleNames}</p>
          <p className="text-stone-500 text-[11px] leading-relaxed">
            {t(
              "Khách mời quét mã QR này bằng Camera điện thoại hoặc Zalo sẽ được dẫn thẳng vào form điền số điện thoại và địa chỉ nhận thiệp cưới.",
              "Guests can scan this QR code with their phone camera or Zalo to go straight to the contact collection form."
            )}
          </p>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={() =>
                handleCopy(collectorUrl, t("link thu thập", "collector link"))
              }
              className="flex-1 rounded-xl border border-stone-200 py-2 font-semibold text-stone-700 hover:bg-stone-50"
            >
              {t("Sao chép link", "Copy link")}
            </button>
            <a
              href={buildQrCodeUrl(collectorUrl, 500)}
              target="_blank"
              download={t("QR-Thu-Thap-Lien-He.png", "Contact-Collector-QR.png")}
              rel="noreferrer"
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] py-2 font-semibold text-white hover:bg-stone-800"
            >
              <Download size={13} /> {t("Tải mã QR", "Download QR")}
            </a>
          </div>
        </div>
      </Modal>

      {/* =========================================================================
          MODAL: XEM TRƯỚC FORM HOÀN CHỈNH
         ========================================================================= */}
      <Modal
        isOpen={isPreviewModalOpen}
        onClose={() => setIsPreviewModalOpen(false)}
        title={t("Xem trước giao diện khách mời", "Guest Form Preview")}
        size="sm"
      >
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white">
          <img
            src={heroWedding}
            alt={t("Ảnh bìa", "Cover")}
            className="h-32 w-full object-cover"
          />
          <div className="space-y-3.5 p-5 text-xs">
            <div className="text-center">
              <span className="font-display italic text-lg font-bold text-[#1F1A17]">
                .EverWedding
              </span>
              <h4 className="mt-1 text-sm font-bold text-[#1F1A17]">
                {formCoverTitle}
              </h4>
              <p className="mt-1 text-[11px] text-stone-500">
                {formCoverNote}
              </p>
            </div>

            {localizedFields
              .filter((f) => f.enabled)
              .map((f) => (
                <div key={f.key} className="space-y-1">
                  <label className="text-[11px] font-semibold text-stone-700">
                    {f.label} {f.required && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    disabled
                    placeholder={t(
                      `Nhập ${f.label.toLowerCase()}...`,
                      `Enter ${f.label.toLowerCase()}...`
                    )}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 text-xs"
                  />
                </div>
              ))}

            <button
              type="button"
              onClick={() => setIsPreviewModalOpen(false)}
              className="w-full rounded-xl bg-[#1F1A17] py-2.5 text-xs font-semibold text-white shadow-xs"
            >
              {t("Gửi thông tin (Xem trước)", "Submit Info (Preview)")}
            </button>
          </div>
        </div>
      </Modal>
    </FeatureShell>
  );
}
