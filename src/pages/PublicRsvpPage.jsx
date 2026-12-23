import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { CheckCircle2, Heart, Loader2, Send } from "lucide-react";
import { LanguageSwitcher } from "../components/common";
import { useLanguage } from "../hooks/useLanguage";
import weddingApi from "../services/weddingApi";

export default function PublicRsvpPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const { t } = useLanguage();
  const prefillGuest = searchParams.get("guest") || "";

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [siteData, setSiteData] = useState(null);

  const [guestName, setGuestName] = useState(prefillGuest);
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [attending, setAttending] = useState(true);
  const [companions, setCompanions] = useState(0);
  const [meal, setMeal] = useState("Món mặn");
  const [allergy, setAllergy] = useState("");
  const [note, setNote] = useState("");
  const [rsvpPassword, setRsvpPassword] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [mountNow] = useState(() => Date.now());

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
    if (!guestName.trim()) {
      setError(
        t("Vui lòng nhập họ và tên của bạn.", "Please enter your full name.")
      );
      return;
    }
    setError("");
    setSubmitting(true);
    try {
      await weddingApi.submitPublicRsvp(slug, {
        guestName: guestName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        status: attending ? "attending" : "declined",
        attending,
        companions: attending ? Number(companions) || 0 : 0,
        meal: attending ? meal : "",
        allergy: attending ? allergy.trim() : "",
        note: note.trim(),
        ...(rsvpPassword ? { password: rsvpPassword.trim() } : {}),
      });
      setSubmitted(true);
    } catch (err) {
      setError(
        err?.response?.data?.message ||
          t(
            "Không thể gửi xác nhận, vui lòng thử lại.",
            "Could not submit your RSVP. Please try again."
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
          <span>{t("Đang tải biểu mẫu RSVP...", "Loading RSVP form...")}</span>
        </div>
      </div>
    );
  }

  if (!siteData?.wedding) {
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
                  "Không tìm thấy biểu mẫu RSVP cho đường dẫn này.",
                  "RSVP form not found for this link."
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

  const wedding = siteData?.wedding;
  const rsvpCfg = siteData?.features?.rsvp_config || {};
  const isRsvpClosed = rsvpCfg.isRsvpOpen === false;
  const effectiveDeadline =
    (rsvpCfg.hasDeadline && rsvpCfg.rsvpDeadline) || rsvpCfg.deadlineDate || "";
  const isDeadlinePassed = Boolean(
    effectiveDeadline &&
      mountNow > new Date(`${String(effectiveDeadline).slice(0, 10)}T23:59:59`).getTime()
  );
  const allowPlusOne = rsvpCfg.allowPlusOne !== false;
  const requirePassword = Boolean(rsvpCfg.requirePassword && rsvpCfg.hasRsvpPassword);

  const coupleNames =
    wedding?.title ||
    [wedding?.groom_name, wedding?.bride_name].filter(Boolean).join(" & ") ||
    t("Cô dâu & Chú rể", "Bride & Groom");

  return (
    <div className="min-h-screen bg-[#FAF8F5] py-10 px-4 flex items-center justify-center">
      <div className="w-full max-w-lg rounded-3xl bg-white border border-stone-200 shadow-lg overflow-hidden">
        <div className="relative bg-[#1F1A17] text-white px-6 py-7 text-center">
          <div className="absolute top-4 right-4">
            <LanguageSwitcher variant="dark" />
          </div>
          <div className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-widest text-amber-200/90 mb-2">
            <Heart className="w-3.5 h-3.5 fill-amber-200/90" />
            <span>{t("Xác nhận tham dự (RSVP)", "Wedding RSVP")}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-bold">{coupleNames}</h1>
          {wedding?.venue_name && (
            <p className="mt-1.5 text-xs text-stone-300">{wedding.venue_name}</p>
          )}
        </div>

        <div className="p-6 sm:p-8">
          {isRsvpClosed || isDeadlinePassed ? (
            <div className="text-center py-6 space-y-4">
              <Heart className="w-10 h-10 text-stone-400 mx-auto" />
              <h2 className="text-lg font-bold text-[#1F1A17]">
                {isDeadlinePassed
                  ? t(
                      "Đã hết hạn xác nhận tham dự (RSVP)",
                      "The RSVP deadline has passed"
                    )
                  : t(
                      "Cổng xác nhận tham dự hiện đang đóng",
                      "RSVP is currently closed"
                    )}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {t("Vui lòng liên hệ trực tiếp với", "Please contact")}{" "}
                <span className="font-semibold text-[#1F1A17]">{coupleNames}</span>{" "}
                {t(
                  "nếu bạn cần thay đổi thông tin tham dự.",
                  "directly if you need to update your attendance."
                )}
              </p>
              <Link
                to={`/w/${slug}`}
                className="inline-flex items-center justify-center rounded-full bg-[#1F1A17] px-5 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition"
              >
                {t("Quay lại Website cưới", "Back to Wedding Website")}
              </Link>
            </div>
          ) : submitted ? (
            <div className="text-center py-6 space-y-4">
              <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
              <h2 className="text-lg font-bold text-[#1F1A17]">
                {t(
                  `Cảm ơn ${guestName} đã xác nhận!`,
                  `Thank you, ${guestName}, for your RSVP!`
                )}
              </h2>
              <p className="text-xs sm:text-sm text-stone-600">
                {t(
                  "Phản hồi của bạn đã được lưu trực tiếp vào danh sách khách mời của",
                  "Your response has been saved to the guest list of"
                )}{" "}
                <span className="font-semibold text-[#1F1A17]">{coupleNames}</span>.
              </p>
              <Link
                to={`/w/${slug}`}
                className="inline-flex items-center justify-center rounded-full bg-[#1F1A17] px-5 py-2.5 text-xs font-semibold text-white hover:bg-stone-800 transition"
              >
                {t("Xem Website cưới", "View Wedding Website")}
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && error !== "NOT_FOUND" && (
                <div className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-xs text-rose-700">
                  {error}
                </div>
              )}

              {rsvpCfg.restrictToGuestList && (
                <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2 text-[11px] text-amber-800">
                  {t(
                    "Sự kiện này chỉ nhận phản hồi từ khách có tên trong danh sách khách mời. Vui lòng nhập chính xác họ tên của bạn.",
                    "This event only accepts responses from invited guests. Please enter your exact full name."
                  )}
                </div>
              )}

              {requirePassword && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    {t("Mật khẩu sự kiện", "Event Password")}{" "}
                    <span className="text-rose-600">*</span>
                  </label>
                  <input
                    type="password"
                    required
                    value={rsvpPassword}
                    onChange={(e) => setRsvpPassword(e.target.value)}
                    placeholder={t(
                      "Nhập mật khẩu được ghi trên thiệp mời",
                      "Enter the password from your invitation"
                    )}
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">
                  {t("Họ và tên khách mời", "Guest Full Name")}{" "}
                  <span className="text-rose-600">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={guestName}
                  onChange={(e) => setGuestName(e.target.value)}
                  placeholder={t("VD: Nguyễn Văn A", "e.g., John Doe")}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    {t("Số điện thoại", "Phone Number")}
                  </label>
                  <input
                    type="text"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="0901 234 567"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    Email
                  </label>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="email@example.com"
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-semibold text-stone-700">
                  {t(
                    "Bạn có thể đến chung vui cùng chúng mình không?",
                    "Will you be able to celebrate with us?"
                  )}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setAttending(true)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                      attending
                        ? "border-emerald-600 bg-emerald-50 text-emerald-800"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {t("Vui vẻ nhận lời", "Joyfully Accepts")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAttending(false)}
                    className={`rounded-xl border py-2.5 text-xs font-semibold transition cursor-pointer ${
                      !attending
                        ? "border-rose-600 bg-rose-50 text-rose-800"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {t("Tiếc quá không dự được", "Regretfully Declines")}
                  </button>
                </div>
              </div>

              {attending && (
                <div className={`grid grid-cols-1 ${allowPlusOne ? "sm:grid-cols-2" : ""} gap-3`}>
                  {allowPlusOne && (
                    <div className="space-y-1">
                      <label className="block text-xs font-semibold text-stone-700">
                        {t("Số người đi cùng", "Plus-ones / Companions")}
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={10}
                        value={companions}
                        onChange={(e) => setCompanions(e.target.value)}
                        className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                      />
                    </div>
                  )}
                  <div className="space-y-1">
                    <label className="block text-xs font-semibold text-stone-700">
                      {t("Khẩu phần ăn", "Meal Preference")}
                    </label>
                    <select
                      value={meal}
                      onChange={(e) => setMeal(e.target.value)}
                      className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                    >
                      <option value="Món mặn">
                        {t("Món mặn", "Standard Menu")}
                      </option>
                      <option value="Món chay">
                        {t("Món chay", "Vegetarian Menu")}
                      </option>
                      <option value="Suất trẻ em">
                        {t("Suất trẻ em", "Kids Meal")}
                      </option>
                    </select>
                  </div>
                </div>
              )}

              {attending && (
                <div className="space-y-1">
                  <label className="block text-xs font-semibold text-stone-700">
                    {t(
                      "Lưu ý dị ứng / Yêu cầu đặc biệt",
                      "Allergies / Special Dietary Notes"
                    )}
                  </label>
                  <input
                    type="text"
                    value={allergy}
                    onChange={(e) => setAllergy(e.target.value)}
                    placeholder={t(
                      "VD: Không ăn hải sản, cần ghế trẻ em...",
                      "e.g., No seafood, high chair needed..."
                    )}
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                  />
                </div>
              )}

              <div className="space-y-1">
                <label className="block text-xs font-semibold text-stone-700">
                  {t(
                    "Lời chúc gửi cô dâu & chú rể",
                    "Wishes for the Bride & Groom"
                  )}
                </label>
                <textarea
                  rows={3}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder={t(
                    "Chúc hai bạn trăm năm hạnh phúc!",
                    "Wishing you a lifetime of love and happiness!"
                  )}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs sm:text-sm text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 rounded-2xl bg-[#1F1A17] py-3 text-xs sm:text-sm font-semibold text-white hover:bg-stone-800 transition cursor-pointer disabled:opacity-60"
              >
                {submitting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>{t("Đang gửi xác nhận...", "Submitting RSVP...")}</span>
                  </>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>{t("Gửi xác nhận RSVP", "Submit RSVP")}</span>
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
