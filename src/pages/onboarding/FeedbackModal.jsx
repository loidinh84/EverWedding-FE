import { useState } from "react";
import {
  Bug,
  CheckCircle2,
  Clock,
  Copy,
  History,
  Lightbulb,
  MessageCircle,
  Palette,
  Send,
  Star,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import feedbackApi from "../../services/feedbackApi";

const MAX_MESSAGE_LENGTH = 1000;
const FEEDBACK_HISTORY_KEY = "everwedding_feedback_history_v1";

const FEEDBACK_CATEGORIES = [
  {
    id: "feature",
    icon: Lightbulb,
    labelVi: "Góp ý tính năng mới",
    labelEn: "Feature suggestion",
    descVi: "Đề xuất tiện ích giúp lập kế hoạch cưới tốt hơn",
    descEn: "Propose a feature to improve wedding planning",
    chipsVi: [
      "Thêm mẫu thiệp truyền thống Việt Nam",
      "Gợi ý nhắc lịch gửi thiệp tự động",
    ],
    chipsEn: [
      "Add more traditional wedding card templates",
      "Add automated invitation reminder schedule",
    ],
  },
  {
    id: "ux",
    icon: Palette,
    labelVi: "Trải nghiệm giao diện",
    labelEn: "UI / UX experience",
    descVi: "Góp ý bố cục, màu sắc, hiển thị trên điện thoại",
    descEn: "Share thoughts on layout, visuals, or mobile UX",
    chipsVi: [
      "Giao diện trực quan, dễ thao tác trên điện thoại",
      "Cần hướng dẫn ngắn gọn hơn ở bước đầu",
    ],
    chipsEn: [
      "Clean and intuitive layout on mobile",
      "Clearer onboarding tips would be helpful",
    ],
  },
  {
    id: "bug",
    icon: Bug,
    labelVi: "Báo lỗi hệ thống",
    labelEn: "Bug report",
    descVi: "Phản ánh lỗi tải trang, lưu dữ liệu hoặc hiển thị",
    descEn: "Report a technical issue or unexpected behavior",
    chipsVi: [
      "Trang tải chậm khi mở danh sách đông khách",
      "Lỗi hiển thị trên trình duyệt điện thoại",
    ],
    chipsEn: [
      "Page loads slowly with a large guest list",
      "Display issue on mobile browser",
    ],
  },
  {
    id: "other",
    icon: MessageCircle,
    labelVi: "Khác",
    labelEn: "Other",
    descVi: "Lời nhắn, câu hỏi hoặc góp ý chung cho đội ngũ",
    descEn: "General comments or questions for our team",
    chipsVi: [
      "Rất hài lòng với Dashboard tổng hợp và xuất Excel!",
      "Mong sớm có thêm gói ưu đãi mùa cưới",
    ],
    chipsEn: [
      "Love the master dashboard and Excel export!",
      "Looking forward to more seasonal bundles",
    ],
  },
];

const RATING_LABELS = {
  vi: [
    "",
    "Rất chưa hài lòng",
    "Chưa hài lòng",
    "Bình thường",
    "Hài lòng",
    "Rất hài lòng",
  ],
  en: [
    "",
    "Very dissatisfied",
    "Dissatisfied",
    "Neutral",
    "Satisfied",
    "Very satisfied",
  ],
};

function readFeedbackHistory() {
  try {
    const raw = localStorage.getItem(FEEDBACK_HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveFeedbackHistory(items) {
  try {
    localStorage.setItem(
      FEEDBACK_HISTORY_KEY,
      JSON.stringify(items.slice(0, 10))
    );
  } catch {
    // ignore storage quota errors
  }
}

function createFeedbackHistoryEntry(res, { category, rating, message }) {
  const nowIso = new Date().toISOString();
  return {
    id: res?.data?.id || `fb-${nowIso}`,
    category,
    rating,
    message,
    createdAt: res?.data?.createdAt || nowIso,
  };
}

export default function FeedbackModal({
  isOpen,
  onClose,
  wedding = null,
  defaultCategory = "",
}) {
  const { isEnglish, language, t } = useLanguage();
  const toast = useToast();
  const [viewMode, setViewMode] = useState("form"); // form | history
  const [selectedId, setSelectedId] = useState(defaultCategory);
  const [rating, setRating] = useState(0);
  const [hoveredRating, setHoveredRating] = useState(0);
  const [message, setMessage] = useState("");
  const [includeContext, setIncludeContext] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [lastSubmitted, setLastSubmitted] = useState(null);
  const [history, setHistory] = useState(() => readFeedbackHistory());

  const selectedCategory = FEEDBACK_CATEGORIES.find((c) => c.id === selectedId);
  const activeRating = hoveredRating || rating;
  const ratingText =
    (RATING_LABELS[language] || RATING_LABELS.vi)[activeRating] || "";

  const currentPath =
    typeof window !== "undefined" ? window.location.pathname : "";
  const weddingTitle = wedding?.title || "";

  const resetForm = () => {
    setSelectedId(defaultCategory);
    setRating(0);
    setHoveredRating(0);
    setMessage("");
    setLastSubmitted(null);
    setViewMode("form");
  };

  const handleClose = () => {
    if (isSubmitting) return;
    resetForm();
    onClose?.();
  };

  const handleChipClick = (chipText) => {
    setMessage((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return chipText;
      if (trimmed.includes(chipText)) return prev;
      return `${trimmed}\n- ${chipText}`.slice(0, MAX_MESSAGE_LENGTH);
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedCategory || !message.trim()) {
      toast.error(
        t(
          "Vui lòng chọn loại góp ý và nhập nội dung",
          "Please select a category and enter your feedback"
        )
      );
      return;
    }

    const categoryLabel = isEnglish
      ? selectedCategory.labelEn
      : selectedCategory.labelVi;
    const ratingPrefix =
      rating > 0 ? `[${t("Đánh giá", "Rating")}: ${rating}/5 ★] ` : "";
    const contextParts = [];
    if (includeContext) {
      if (weddingTitle) contextParts.push(`Wedding: ${weddingTitle}`);
      if (currentPath) contextParts.push(`Page: ${currentPath}`);
    }
    const contextSuffix =
      contextParts.length > 0 ? `\n[${contextParts.join(" | ")}]` : "";

    const composedMessage = `${ratingPrefix}${message.trim()}${contextSuffix}`;

    setIsSubmitting(true);
    try {
      const res = await feedbackApi.submit({
        category: categoryLabel,
        message: composedMessage,
      });

      const entry = createFeedbackHistoryEntry(res, {
        category: categoryLabel,
        rating,
        message: message.trim(),
      });
      const nextHistory = [entry, ...history].slice(0, 10);
      setHistory(nextHistory);
      saveFeedbackHistory(nextHistory);
      setLastSubmitted(entry);

      toast.success(
        t(
          res?.message || "Cảm ơn bạn đã gửi góp ý!",
          "Thank you for your feedback!"
        )
      );
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t(
            "Không thể gửi góp ý lúc này",
            "Could not submit feedback right now"
          )
        ).message
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={t(
        "Chúng tôi rất mong nhận được góp ý từ bạn!",
        "We'd love to hear your feedback!"
      )}
      size="md"
    >
      {/* Switch Form / Sent History */}
      {!lastSubmitted && history.length > 0 && (
        <div className="mb-4 flex items-center gap-1 rounded-xl bg-stone-100 p-1 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("form")}
            className={`flex-1 rounded-lg py-1.5 font-semibold transition cursor-pointer ${
              viewMode === "form"
                ? "bg-white text-[#1F1A17] shadow-2xs"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            {t("Gửi góp ý mới", "New Feedback")}
          </button>
          <button
            type="button"
            onClick={() => setViewMode("history")}
            className={`flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg py-1.5 font-semibold transition cursor-pointer ${
              viewMode === "history"
                ? "bg-white text-[#1F1A17] shadow-2xs"
                : "text-stone-500 hover:text-stone-800"
            }`}
          >
            <History className="h-3.5 w-3.5" />
            {t(`Lịch sử đã gửi (${history.length})`, `Sent History (${history.length})`)}
          </button>
        </div>
      )}

      {lastSubmitted ? (
        <div className="py-6 text-center space-y-4">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-[#1F1A17]">
              {t("Đã ghi nhận góp ý của bạn!", "Feedback received!")}
            </h3>
            <p className="text-xs text-stone-600 max-w-sm mx-auto leading-relaxed">
              {t(
                "Đội ngũ EverWedding trân trọng mọi ý kiến đóng góp để hoàn thiện nền tảng tốt hơn mỗi ngày.",
                "The EverWedding team truly appreciates your input as we continue making the platform better."
              )}
            </p>
          </div>

          <div className="mx-auto max-w-xs rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 flex items-center justify-between gap-2 text-[11px]">
            <span className="text-stone-500 truncate">
              {t("Mã tiếp nhận:", "Ref ID:")}{" "}
              <strong className="font-mono text-[#1F1A17]">
                {String(lastSubmitted.id).slice(0, 12)}
              </strong>
            </span>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(String(lastSubmitted.id));
                toast.success(t("Đã sao chép mã tiếp nhận", "Copied ref ID"));
              }}
              className="inline-flex items-center gap-1 text-[#3B52DE] font-semibold hover:underline cursor-pointer shrink-0"
            >
              <Copy className="h-3 w-3" />
              {t("Chép", "Copy")}
            </button>
          </div>

          <div className="flex justify-center gap-2 pt-1">
            <button
              type="button"
              onClick={resetForm}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              {t("Gửi thêm góp ý khác", "Send another")}
            </button>
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              {t("Đóng", "Close")}
            </button>
          </div>
        </div>
      ) : viewMode === "history" ? (
        <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
          {history.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-stone-200 bg-stone-50/60 p-3.5 text-xs space-y-1.5"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-[#1F1A17]">
                  {item.category}
                </span>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                  {t("Đã gửi", "Submitted")}
                </span>
              </div>
              <p className="text-stone-600 leading-relaxed whitespace-pre-line">
                {item.message}
              </p>
              <div className="flex items-center justify-between text-[10px] text-stone-400 pt-1">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3 w-3" />
                  {new Date(item.createdAt).toLocaleString(
                    isEnglish ? "en-US" : "vi-VN"
                  )}
                </span>
                {item.rating > 0 && (
                  <span className="font-semibold text-amber-600">
                    {item.rating}/5 ★
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Step 1: Visual Category Selector */}
          <div>
            <label className="mb-2 block text-xs font-semibold text-[#1F1A17]">
              {t(
                "1. Loại góp ý của bạn là gì?*",
                "1. What is your feedback about?*"
              )}
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {FEEDBACK_CATEGORIES.map((cat) => {
                const Icon = cat.icon;
                const active = selectedId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedId(cat.id)}
                    className={`flex items-start gap-2.5 rounded-xl border p-3 text-left transition cursor-pointer ${
                      active
                        ? "border-[#3B52DE] bg-[#EEF2FF]/60 ring-1 ring-[#3B52DE]/30"
                        : "border-stone-200 bg-white hover:border-stone-300 hover:bg-stone-50/70"
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg ${
                        active
                          ? "bg-[#3B52DE] text-white"
                          : "bg-stone-100 text-stone-600"
                      }`}
                    >
                      <Icon className="h-3.5 w-3.5" />
                    </div>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-[#1F1A17]">
                        {isEnglish ? cat.labelEn : cat.labelVi}
                      </p>
                      <p className="mt-0.5 text-[11px] leading-snug text-stone-500">
                        {isEnglish ? cat.descEn : cat.descVi}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 2: Optional 5-Star Quick Rating */}
          <div className="rounded-xl border border-stone-200/80 bg-stone-50/70 px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold text-[#1F1A17]">
                {t(
                  "2. Mức độ hài lòng (tuỳ chọn)",
                  "2. Experience rating (optional)"
                )}
              </p>
              <p className="text-[11px] text-stone-500">
                {ratingText ||
                  t("Chạm chọn từ 1 đến 5 sao", "Tap to rate from 1 to 5 stars")}
              </p>
            </div>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => {
                const filled = star <= activeRating;
                return (
                  <button
                    key={star}
                    type="button"
                    onMouseEnter={() => setHoveredRating(star)}
                    onMouseLeave={() => setHoveredRating(0)}
                    onClick={() => setRating(star === rating ? 0 : star)}
                    aria-label={`${star} stars`}
                    className="p-1 transition-transform hover:scale-110 cursor-pointer"
                  >
                    <Star
                      className={`h-5 w-5 transition-colors ${
                        filled
                          ? "fill-amber-400 text-amber-400"
                          : "text-stone-300"
                      }`}
                    />
                  </button>
                );
              })}
            </div>
          </div>

          {/* Step 3: Feedback Message + Quick Chips */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label className="block text-xs font-semibold text-[#1F1A17]">
                {t(
                  "3. Nội dung bạn muốn nhắn gửi*",
                  "3. What would you like to share with us?*"
                )}
              </label>
              <span className="text-[11px] text-stone-400 tabular-nums">
                {message.length}/{MAX_MESSAGE_LENGTH}
              </span>
            </div>

            {selectedCategory && (
              <div className="mb-2 flex flex-wrap gap-1.5">
                {(isEnglish
                  ? selectedCategory.chipsEn
                  : selectedCategory.chipsVi
                ).map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => handleChipClick(chip)}
                    className="rounded-full border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-medium text-stone-600 hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
                  >
                    + {chip}
                  </button>
                ))}
              </div>
            )}

            <textarea
              rows={4}
              maxLength={MAX_MESSAGE_LENGTH}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={t(
                "Mô tả chi tiết góp ý hoặc bước gặp lỗi (nếu có) để đội ngũ hỗ trợ nhanh nhất...",
                "Describe your feedback or steps to reproduce an issue so we can help quickly..."
              )}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-[#1F1A17] placeholder-[#A8A29E] outline-none focus:border-[#3B52DE]"
            />
          </div>

          {/* Optional diagnostic context */}
          <label className="flex items-center gap-2 rounded-xl border border-stone-200/80 bg-stone-50/70 px-3 py-2 text-[11px] text-stone-600 cursor-pointer">
            <input
              type="checkbox"
              checked={includeContext}
              onChange={(e) => setIncludeContext(e.target.checked)}
              className="h-3.5 w-3.5 accent-[#3B52DE]"
            />
            <span className="truncate">
              {t(
                `Đính kèm ngữ cảnh trang hiện tại (${currentPath || "/hub"}) để hỗ trợ nhanh hơn`,
                `Attach current page context (${currentPath || "/hub"}) for faster triage`
              )}
            </span>
          </label>

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={handleClose}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700 hover:bg-stone-50 transition cursor-pointer"
            >
              {t("Huỷ", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={isSubmitting || !selectedCategory || !message.trim()}
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white transition hover:bg-[#2F43C2] disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>
                {isSubmitting
                  ? t("Đang gửi...", "Sending...")
                  : t("Gửi góp ý", "Submit Feedback")}
              </span>
            </button>
          </div>
        </form>
      )}
    </Modal>
  );
}
