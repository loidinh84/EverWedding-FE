import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle2, Heart, Loader2, Send } from "lucide-react";
import { LanguageSwitcher } from "../components/common";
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

export default function PublicContactPage() {
  const { slug } = useParams();
  const { isEnglish, t } = useLanguage();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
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

  const handleSubmit = async (e) => {
    e.preventDefault();
    const resolvedName = String(values.name || values.fullName || "").trim();
    if (!resolvedName) {
      setError(
        t("Vui lòng nhập họ và tên của bạn.", "Please enter your full name.")
      );
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await weddingApi.submitPublicContactForm(slug, {
        ...values,
        name: resolvedName,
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
        : normalized.label || (def ? (isEnglish ? def.labelEn : def.label) : normalized.key);
    const resolvedPlaceholder =
      isEnglish &&
      def &&
      (!normalized.placeholder || normalized.placeholder === def.placeholder)
        ? def.placeholderEn
        : normalized.placeholder || (def ? (isEnglish ? def.placeholderEn : def.placeholder) : "");
    return {
      ...normalized,
      label: resolvedLabel,
      placeholder: resolvedPlaceholder,
    };
  });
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

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-stone-200 shadow-lg overflow-hidden">
        <div className="relative bg-[#1F1A17] text-white px-6 py-7 text-center">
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
          <p className="mt-2 text-xs sm:text-sm text-stone-300 leading-relaxed">
            {coverNote}
          </p>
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
            </div>
          ) : submitted ? (
            <div className="text-center py-6 space-y-3">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-[#1F1A17]">
                {t(
                  "Cảm ơn bạn đã gửi thông tin!",
                  "Thank you for sharing your details!"
                )}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {t(
                  "Thông tin của bạn đã được lưu vào danh bạ khách mời của",
                  "Your information has been saved to the guest list of"
                )}{" "}
                <span className="font-semibold text-[#1F1A17]">
                  {config?.coupleNames || t("cô dâu & chú rể", "the couple")}
                </span>
                .
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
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
                  return (
                    <div key={key} className="space-y-1">
                      <label className="block text-xs font-semibold text-stone-700">
                        {field.label}
                        {field.required && (
                          <span className="text-rose-600 ml-1">*</span>
                        )}
                      </label>
                      {isTextarea ? (
                        <textarea
                          rows={key === "wishes" ? 3 : 2}
                          required={Boolean(field.required)}
                          value={values[key] || ""}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder || ""}
                          className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                        />
                      ) : (
                        <input
                          type={key === "email" ? "email" : "text"}
                          required={Boolean(field.required)}
                          value={values[key] || ""}
                          onChange={(e) =>
                            setValues((prev) => ({
                              ...prev,
                              [key]: e.target.value,
                            }))
                          }
                          placeholder={field.placeholder || ""}
                          className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                        />
                      )}
                    </div>
                  );
                })}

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
    </div>
  );
}
