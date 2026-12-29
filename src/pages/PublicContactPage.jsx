import { useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import {
  ArrowRight,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Heart,
  HelpCircle,
  Loader2,
  MapPin,
  Search,
  Send,
  ShieldCheck,
} from "lucide-react";
import { LanguageSwitcher } from "../components/common";
import {
  WEDDING_FAQ_CATEGORIES,
  searchWeddingFaqs,
} from "../constants/weddingFaqs";
import { useLanguage } from "../hooks/useLanguage";
import weddingApi from "../services/weddingApi";

const DEFAULT_FIELDS = [
  {
    key: "name",
    label: "Họ và tên",
    labelEn: "Full Name",
    enabled: true,
    required: true,
    placeholder: "Nguyễn Văn A",
    placeholderEn: "John Doe",
  },
  {
    key: "phone",
    label: "Số điện thoại",
    labelEn: "Phone Number",
    enabled: true,
    required: true,
    placeholder: "0901 234 567",
    placeholderEn: "0901 234 567",
  },
  {
    key: "email",
    label: "Địa chỉ Email",
    labelEn: "Email Address",
    enabled: true,
    required: false,
    placeholder: "email@example.com",
    placeholderEn: "email@example.com",
  },
  {
    key: "address",
    label: "Địa chỉ nhận thiệp giấy",
    labelEn: "Mailing Address",
    enabled: true,
    required: true,
    placeholder: "Số nhà, tên đường, phường/xã, quận/huyện, tỉnh/TP",
    placeholderEn: "Street address, ward, district, city",
  },
  {
    key: "wishes",
    label: "Lời chúc gửi đến cô dâu chú rể",
    labelEn: "Wishes for the Couple",
    enabled: true,
    required: false,
    placeholder: "Chúc hai bạn trăm năm hạnh phúc!",
    placeholderEn: "Wishing you a lifetime of love and happiness!",
  },
];

const FIELD_FALLBACK_BY_KEY = DEFAULT_FIELDS.reduce((acc, item) => {
  acc[item.key] = item;
  return acc;
}, {});

const MAX_WISHES_LENGTH = 500;
const VN_PHONE_REGEX = /^(0|\+?84)[3|5|7|8|9][0-9]{8}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function formatWeddingDate(dateValue, isEnglish) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return String(dateValue);
  return parsed.toLocaleDateString(isEnglish ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "long",
    year: "numeric",
  });
}

export default function PublicContactPage() {
  const { slug } = useParams();
  const { isEnglish, language, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fieldErrors, setFieldErrors] = useState({});
  const [config, setConfig] = useState(null);
  const [values, setValues] = useState({
    name: "",
    phone: "",
    email: "",
    address: "",
    wishes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Interactive Wedding FAQ state
  const [faqCategory, setFaqCategory] = useState("all");
  const [faqQuery, setFaqQuery] = useState("");
  const [openFaqId, setOpenFaqId] = useState("faq-paper-invitation-address");

  useEffect(() => {
    let active = true;
    weddingApi
      .getPublicContactForm(slug)
      .then((data) => {
        if (!active) return;
        setConfig(data);
        setError("");
      })
      .catch(() => {
        if (!active) return;
        setError("NOT_FOUND");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const filteredFaqs = useMemo(
    () =>
      searchWeddingFaqs({
        query: faqQuery,
        category: faqCategory,
        language,
      }),
    [faqQuery, faqCategory, language]
  );

  const validateBeforeSubmit = (activeFields) => {
    const nextErrors = {};
    const resolvedName = String(values.name || values.fullName || "").trim();
    const cleanPhone = String(values.phone || "").replace(/[\s.-]/g, "");
    const cleanEmail = String(values.email || "").trim();

    if (!resolvedName || resolvedName.length < 2) {
      nextErrors.name = t(
        "Vui lòng nhập họ và tên đầy đủ (tối thiểu 2 ký tự).",
        "Please enter your full name (at least 2 characters)."
      );
    }

    const phoneField = activeFields.find((f) => f.key === "phone");
    if (phoneField?.enabled !== false) {
      if (phoneField?.required && !cleanPhone) {
        nextErrors.phone = t(
          "Vui lòng nhập số điện thoại liên hệ.",
          "Please enter your phone number."
        );
      } else if (cleanPhone && !VN_PHONE_REGEX.test(cleanPhone)) {
        nextErrors.phone = t(
          "Số điện thoại chưa đúng định dạng Việt Nam (VD: 0901 234 567).",
          "Please enter a valid Vietnamese phone number (e.g. 0901 234 567)."
        );
      }
    }

    const emailField = activeFields.find((f) => f.key === "email");
    if (emailField?.enabled !== false) {
      if (emailField?.required && !cleanEmail) {
        nextErrors.email = t(
          "Vui lòng nhập địa chỉ email.",
          "Please enter your email address."
        );
      } else if (cleanEmail && !EMAIL_REGEX.test(cleanEmail)) {
        nextErrors.email = t(
          "Địa chỉ email chưa hợp lệ.",
          "Please enter a valid email address."
        );
      }
    }

    const addressField = activeFields.find((f) => f.key === "address");
    if (
      addressField?.enabled !== false &&
      addressField?.required &&
      !String(values.address || "").trim()
    ) {
      nextErrors.address = t(
        "Vui lòng nhập địa chỉ để gia đình gửi thiệp mời.",
        "Please enter your mailing address for the invitation."
      );
    }

    setFieldErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="flex items-center gap-2 text-sm text-stone-600">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>{t("Đang tải biểu mẫu...", "Loading form...")}</span>
        </div>
      </div>
    );
  }

  if (!config) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-3xl bg-white border border-stone-200 p-8 text-center space-y-3 shadow-sm">
          <div className="flex justify-end">
            <LanguageSwitcher />
          </div>
          <h1 className="text-lg font-bold text-[#1F1A17]">
            {error && error !== "NOT_FOUND"
              ? error
              : t(
                  "Không tìm thấy trang thu thập thông tin cho đường dẫn này.",
                  "Contact collection page not found for this link."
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

  const cc = config?.collectContacts || {};
  const isCollectorClosed = cc.isCollectorOn === false || cc.isActive === false;
  const rawFields =
    Array.isArray(cc.fields) && cc.fields.length > 0 ? cc.fields : DEFAULT_FIELDS;
  const fields = rawFields.map((f) => {
    const normalized = f.key === "fullName" ? { ...f, key: "name" } : f;
    const def = FIELD_FALLBACK_BY_KEY[normalized.key];
    const resolvedLabel =
      isEnglish && def && (!normalized.label || normalized.label === def.label)
        ? def.labelEn
        : normalized.label ||
          (def ? (isEnglish ? def.labelEn : def.label) : normalized.key);
    const resolvedPlaceholder =
      isEnglish &&
      def &&
      (!normalized.placeholder || normalized.placeholder === def.placeholder)
        ? def.placeholderEn
        : normalized.placeholder ||
          (def ? (isEnglish ? def.placeholderEn : def.placeholder) : "");
    return {
      ...normalized,
      label: resolvedLabel,
      placeholder: resolvedPlaceholder,
    };
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!validateBeforeSubmit(fields)) {
      setError(
        t(
          "Vui lòng kiểm tra lại các trường được đánh dấu bên dưới.",
          "Please review the highlighted fields below."
        )
      );
      return;
    }

    const resolvedName = String(values.name || values.fullName || "").trim();
    setError("");
    setSubmitting(true);
    try {
      await weddingApi.submitPublicContactForm(slug, {
        ...values,
        name: resolvedName,
        phone: String(values.phone || "").trim(),
        email: String(values.email || "").trim(),
        address: String(values.address || "").trim(),
        wishes: String(values.wishes || "").trim(),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          t(
            "Không thể gửi thông tin, vui lòng thử lại.",
            "Could not submit your details. Please try again."
          )
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetForAnotherGuest = () => {
    setValues({ name: "", phone: "", email: "", address: "", wishes: "" });
    setFieldErrors({});
    setError("");
    setSubmitted(false);
  };

  const coverTitle =
    cc.formCoverTitle ||
    t(
      `Mừng Hôn Lễ ${config?.coupleNames || "EverWedding"}`,
      `Celebrating ${config?.coupleNames || "EverWedding"}`
    );
  const coverNote =
    cc.formCoverNote ||
    t(
      "Sự hiện diện của bạn là niềm vinh hạnh lớn nhất của gia đình chúng mình. Vui lòng cập nhật thông tin liên hệ để nhận thiệp mời trang trọng.",
      "Your presence means the world to us. Please share your contact details so we can send you our official wedding invitation."
    );
  const formattedDate = formatWeddingDate(
    config?.weddingDate || config?.wedding_date,
    isEnglish
  );
  const venueLabel = config?.venueName || config?.venue_name || "";

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-8 sm:py-12 px-4">
      <div className="mx-auto w-full max-w-2xl space-y-6">
        {/* MAIN CONTACT CARD */}
        <div className="rounded-3xl bg-white border border-stone-200 shadow-lg overflow-hidden">
          <div className="relative bg-[#1F1A17] text-white px-6 py-7 sm:px-8 text-center">
            <div className="absolute top-4 right-4">
              <LanguageSwitcher variant="dark" />
            </div>
            <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-amber-200/90 mb-2">
              <Heart className="w-3.5 h-3.5 fill-amber-200/90" />
              <span>
                {t("EverWedding · Thiệp & Liên hệ", "EverWedding · Invites & Contacts")}
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-bold">{coverTitle}</h1>
            <p className="mt-2 mx-auto max-w-lg text-xs sm:text-sm text-stone-300 leading-relaxed">
              {coverNote}
            </p>

            {(formattedDate || venueLabel) && (
              <div className="mt-4 flex flex-wrap items-center justify-center gap-2 text-[11px] text-amber-100/95">
                {formattedDate && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                    <Calendar className="w-3.5 h-3.5" />
                    {formattedDate}
                  </span>
                )}
                {venueLabel && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1">
                    <MapPin className="w-3.5 h-3.5" />
                    {venueLabel}
                  </span>
                )}
              </div>
            )}
          </div>

          <div className="p-6 sm:p-8">
            {isCollectorClosed ? (
              <div className="text-center py-6 space-y-3">
                <Heart className="w-10 h-10 text-stone-400 mx-auto" />
                <h2 className="text-lg font-bold text-[#1F1A17]">
                  {t(
                    "Cổng thu thập thông tin liên hệ hiện đang tạm đóng",
                    "Contact collection is currently closed"
                  )}
                </h2>
                <p className="text-xs sm:text-sm text-stone-600">
                  {t("Vui lòng liên hệ trực tiếp với", "Please contact")}{" "}
                  <span className="font-semibold text-[#1F1A17]">
                    {config?.coupleNames || t("cô dâu & chú rể", "the couple")}
                  </span>{" "}
                  {t(
                    "nếu bạn cần cập nhật địa chỉ nhận thiệp.",
                    "directly if you need to update your mailing address."
                  )}
                </p>
                {slug && (
                  <div className="pt-2">
                    <Link
                      to={`/w/${slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition"
                    >
                      <span>{t("Xem Website cưới", "View Wedding Website")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  </div>
                )}
              </div>
            ) : submitted ? (
              <div className="text-center py-6 space-y-4">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <div className="space-y-1.5">
                  <h2 className="text-lg font-bold text-[#1F1A17]">
                    {t(
                      "Cảm ơn bạn đã gửi thông tin!",
                      "Thank you for sharing your details!"
                    )}
                  </h2>
                  <p className="text-xs sm:text-sm text-stone-600 max-w-md mx-auto">
                    {t(
                      "Thông tin của bạn đã được lưu an toàn vào danh bạ khách mời của",
                      "Your information has been safely saved to the guest list of"
                    )}{" "}
                    <span className="font-semibold text-[#1F1A17]">
                      {config?.coupleNames || t("cô dâu & chú rể", "the couple")}
                    </span>
                    .
                  </p>
                </div>

                {slug && (
                  <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
                    <Link
                      to={`/w/${slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition"
                    >
                      <span>{t("Khám phá Website cưới", "Visit Wedding Website")}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                    <Link
                      to={`/rsvp/${slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:text-[#3B52DE] transition"
                    >
                      <span>{t("Xác nhận tham dự (RSVP)", "Confirm Attendance (RSVP)")}</span>
                    </Link>
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleResetForAnotherGuest}
                  className="text-xs font-medium text-stone-500 hover:text-[#1F1A17] underline cursor-pointer"
                >
                  {t("Gửi thông tin cho người thân khác", "Submit for another guest")}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                {error && error !== "NOT_FOUND" && (
                  <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                    {error}
                  </div>
                )}

                {fields
                  .filter((f) => f.enabled !== false)
                  .map((field) => {
                    const key = field.key;
                    const isTextarea = key === "address" || key === "wishes";
                    const hasFieldError = Boolean(fieldErrors[key]);
                    const currentVal = values[key] || "";

                    return (
                      <div key={key} className="space-y-1">
                        <div className="flex items-center justify-between">
                          <label className="block text-xs font-semibold text-stone-700">
                            {field.label}
                            {field.required && (
                              <span className="text-rose-600 ml-1">*</span>
                            )}
                          </label>
                          {key === "wishes" && (
                            <span className="text-[11px] text-stone-400 tabular-nums">
                              {currentVal.length}/{MAX_WISHES_LENGTH}
                            </span>
                          )}
                        </div>
                        {isTextarea ? (
                          <textarea
                            rows={key === "wishes" ? 3 : 2}
                            maxLength={key === "wishes" ? MAX_WISHES_LENGTH : 300}
                            required={Boolean(field.required)}
                            value={currentVal}
                            onChange={(e) => {
                              setValues((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }));
                              if (hasFieldError) {
                                setFieldErrors((prev) => ({ ...prev, [key]: "" }));
                              }
                            }}
                            placeholder={field.placeholder || ""}
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none transition ${
                              hasFieldError
                                ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                                : "border-stone-200 focus:border-[#3B52DE]"
                            }`}
                          />
                        ) : (
                          <input
                            type={
                              key === "email"
                                ? "email"
                                : key === "phone"
                                  ? "tel"
                                  : "text"
                            }
                            required={Boolean(field.required)}
                            value={currentVal}
                            onChange={(e) => {
                              setValues((prev) => ({
                                ...prev,
                                [key]: e.target.value,
                              }));
                              if (hasFieldError) {
                                setFieldErrors((prev) => ({ ...prev, [key]: "" }));
                              }
                            }}
                            placeholder={field.placeholder || ""}
                            className={`w-full rounded-xl border px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none transition ${
                              hasFieldError
                                ? "border-rose-400 bg-rose-50/40 focus:border-rose-500"
                                : "border-stone-200 focus:border-[#3B52DE]"
                            }`}
                          />
                        )}
                        {hasFieldError && (
                          <p className="text-[11px] text-rose-600">
                            {fieldErrors[key]}
                          </p>
                        )}
                      </div>
                    );
                  })}

                <div className="flex items-start gap-2 rounded-xl bg-stone-50 border border-stone-200/80 px-3.5 py-2.5 text-[11px] text-stone-600">
                  <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <span>
                    {t(
                      "Thông tin liên hệ của bạn được bảo mật và chỉ phục vụ việc gửi thiệp mời, sắp xếp đón tiếp cho lễ cưới.",
                      "Your contact details are kept private and used solely for sending wedding invitations and event hospitality."
                    )}
                  </span>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full mt-2 inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1F1A17] py-3 text-xs sm:text-sm font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>{t("Đang gửi thông tin...", "Submitting...")}</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>
                        {t("Gửi thông tin liên hệ", "Submit Contact Details")}
                      </span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* WEDDING FAQ ACCORDION SECTION (Synced with weddingFaqs.js for AI Chatbot & Guests) */}
        <section className="rounded-3xl bg-white border border-stone-200 shadow-sm p-6 sm:p-7 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <div className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-[#8C6D3F]">
                <HelpCircle className="w-3.5 h-3.5" />
                <span>{t("Cẩm nang khách mời", "Guest Guide")}</span>
              </div>
              <h2 className="mt-1 text-base sm:text-lg font-bold text-[#1F1A17]">
                {t("Câu hỏi thường gặp về lễ cưới (FAQ)", "Wedding Frequently Asked Questions")}
              </h2>
              <p className="mt-0.5 text-xs text-stone-500">
                {t(
                  "Tra cứu nhanh về giờ đón khách, trang phục, gửi xe, RSVP và quà mừng cưới.",
                  "Quick answers about arrival time, dress code, parking, RSVP, and wedding gifts."
                )}
              </p>
            </div>
            <div className="relative w-full sm:w-56">
              <Search className="w-3.5 h-3.5 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder={t("Tìm câu hỏi (VD: gửi xe, ăn chay)...", "Search FAQ (e.g. parking, RSVP)...")}
                className="w-full rounded-full border border-stone-200 bg-stone-50 py-1.5 pl-8 pr-3 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE] focus:bg-white"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {WEDDING_FAQ_CATEGORIES.map((cat) => {
              const active = faqCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setFaqCategory(cat.id)}
                  className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    active
                      ? "bg-[#1F1A17] text-white"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200/80"
                  }`}
                >
                  {isEnglish ? cat.labelEn : cat.label}
                </button>
              );
            })}
          </div>

          {filteredFaqs.length === 0 ? (
            <div className="rounded-2xl bg-stone-50 border border-stone-200/70 p-5 text-center text-xs text-stone-500">
              {t(
                "Không tìm thấy câu hỏi phù hợp. Bạn có thể hỏi trực tiếp Trợ lý AI ở góc dưới màn hình!",
                "No matching questions found. Try asking our AI Assistant in the bottom corner!"
              )}
            </div>
          ) : (
            <div className="divide-y divide-stone-100 rounded-2xl border border-stone-200/80 overflow-hidden">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div key={faq.id} className="bg-white">
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full flex items-center justify-between gap-3 px-4 py-3.5 text-left hover:bg-stone-50/80 transition cursor-pointer"
                    >
                      <span className="text-xs sm:text-sm font-semibold text-[#1F1A17]">
                        {faq.question}
                      </span>
                      <ChevronDown
                        className={`w-4 h-4 text-stone-400 shrink-0 transition-transform duration-200 ${
                          isOpen ? "rotate-180 text-[#3B52DE]" : ""
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 text-xs sm:text-[13px] leading-relaxed text-stone-600 bg-stone-50/40">
                        {faq.answer}
                      </div>
                    )}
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
