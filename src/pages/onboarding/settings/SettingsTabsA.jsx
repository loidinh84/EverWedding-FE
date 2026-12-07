import { useState } from "react";
import {
  AlertTriangle,
  Copy,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Megaphone,
  Moon,
  Pencil,
  Sun,
  Trash2,
} from "lucide-react";
import { useLanguage } from "../../../hooks/useLanguage";
import { SectionCard, ToggleRow } from "./SettingsPrimitives";

const PAGE_LABELS_EN = {
  home: "Home",
  story: "Our Story",
  schedule: "Schedule",
  qa: "Q & A",
  travel: "Travel & Stay",
  registry: "Registry",
  photos: "Photos",
  rsvp: "RSVP",
  moments: "Photo Moments",
};

const DATE_FORMATS = [
  {
    value: "dd/MM/yyyy",
    label: "23/08/2027 (Ngày/Tháng/Năm)",
    labelEn: "23/08/2027 (Day/Month/Year)",
  },
  {
    value: "EEEE, dd/MM/yyyy",
    label: "Thứ Hai, 23 tháng 08, 2027",
    labelEn: "Monday, 23 August 2027",
  },
  {
    value: "MMMM d, yyyy",
    label: "August 23, 2027 (English)",
    labelEn: "August 23, 2027 (US English)",
  },
];

const TIMEZONES = [
  {
    value: "Asia/Ho_Chi_Minh",
    label: "(GMT+07:00) TP. Hồ Chí Minh / Hà Nội",
    labelEn: "(GMT+07:00) Ho Chi Minh City / Hanoi",
  },
  { value: "Asia/Bangkok", label: "(GMT+07:00) Bangkok", labelEn: "(GMT+07:00) Bangkok" },
  { value: "Asia/Singapore", label: "(GMT+08:00) Singapore", labelEn: "(GMT+08:00) Singapore" },
  { value: "Asia/Tokyo", label: "(GMT+09:00) Tokyo", labelEn: "(GMT+09:00) Tokyo" },
  {
    value: "America/Los_Angeles",
    label: "(GMT-08:00) Pacific Time (US)",
    labelEn: "(GMT-08:00) Pacific Time (US)",
  },
];

const CURRENCIES = [
  {
    value: "VND",
    label: "VND (₫) — Việt Nam Đồng",
    labelEn: "VND (₫) — Vietnamese Dong",
  },
  { value: "USD", label: "USD ($) — US Dollar", labelEn: "USD ($) — US Dollar" },
  { value: "EUR", label: "EUR (€) — Euro", labelEn: "EUR (€) — Euro" },
  {
    value: "AUD",
    label: "AUD (A$) — Australian Dollar",
    labelEn: "AUD (A$) — Australian Dollar",
  },
];

export function GeneralTab({
  form,
  webCfg,
  onChangeForm,
  onChangeWeb,
  onCopyUrl,
  onOpenDelete,
}) {
  const { isEnglish, t } = useLanguage();
  const [editingSlug, setEditingSlug] = useState(false);
  const slugVal = form.slug || "";
  const originHost =
    typeof window !== "undefined" ? window.location.origin : "https://everweb.vn";
  const fullUrl = `${originHost}/w/${slugVal || "dam-cuoi"}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">
          {t("Cài đặt chung", "General Settings")}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {t(
            "Quản lý đường dẫn sự kiện, thông tin cặp đôi, ngày cưới và địa điểm hiển thị trên Website.",
            "Manage your event URL, couple details, wedding date, and venue displayed on your website."
          )}
        </p>
      </div>

      {/* Event URL */}
      <SectionCard
        title={t("Đường dẫn sự kiện EverWedding", "EverWedding Event URL")}
        description={t(
          "Chia sẻ đường dẫn này cho khách mời để truy cập Website cưới & RSVP.",
          "Share this link with guests to visit your wedding website & RSVP."
        )}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="flex flex-1 items-center overflow-hidden rounded-xl border border-stone-200 bg-stone-50 focus-within:border-[#3B52DE] focus-within:bg-white">
              <span className="shrink-0 border-r border-stone-200 bg-stone-100/80 px-3 py-2.5 text-xs font-medium text-stone-500">
                {originHost}/w/
              </span>
              <input
                type="text"
                maxLength={60}
                readOnly={!editingSlug}
                value={slugVal}
                onChange={(e) => onChangeForm({ slug: e.target.value })}
                className="w-full bg-transparent px-3 py-2.5 text-sm font-medium text-[#1F1A17] outline-none read-only:text-stone-600"
              />
              <span className="shrink-0 pr-3 text-[11px] text-stone-400">
                {slugVal.length}/60
              </span>
            </div>
            <button
              type="button"
              onClick={() => setEditingSlug((v) => !v)}
              className="inline-flex shrink-0 items-center gap-1.5 rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE]"
            >
              <Pencil size={13} />
              {editingSlug ? t("Xong", "Done") : t("Sửa", "Edit")}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onCopyUrl(fullUrl)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F4] py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:bg-[#E7E5E4]"
          >
            <Copy size={14} />
            {t("Sao chép đường dẫn sự kiện", "Copy Event URL")}
          </button>
        </div>
      </SectionCard>

      {/* Couple Info */}
      <SectionCard
        title={t("Thông tin cặp đôi", "Couple Information")}
        description={t(
          "Hiển thị trên tiêu đề Website, Thiệp điện tử và Email gửi khách mời.",
          "Displayed in your website header, digital invitations, and guest emails."
        )}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Người thứ nhất (Chú rể)", "Partner 1 (Groom)")}
              </label>
              <input
                type="text"
                value={form.groom_name}
                onChange={(e) => onChangeForm({ groom_name: e.target.value })}
                placeholder={t("VD: Trần Thanh Khang", "e.g., Tran Thanh Khang")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Người thứ hai (Cô dâu)", "Partner 2 (Bride)")}
              </label>
              <input
                type="text"
                value={form.bride_name}
                onChange={(e) => onChangeForm({ bride_name: e.target.value })}
                placeholder={t("VD: Trần Ngọc An", "e.g., Tran Ngoc An")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t("Tên hiển thị sự kiện", "Event Display Name")}
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => onChangeForm({ title: e.target.value })}
              placeholder={t("VD: Thanh Khang & Ngọc An", "e.g., Thanh Khang & Ngoc An")}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>
        </div>
      </SectionCard>

      {/* Event Date */}
      <SectionCard
        title={t("Ngày tổ chức", "Event Date")}
        description={t(
          "Dùng cho bộ đếm ngược, thiệp cưới và email nhắc lịch khách mời.",
          "Used for your countdown timer, invitations, and guest reminders."
        )}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              {
                value: "single",
                title: t("Một ngày cưới", "Single Day"),
                desc: t("Phù hợp hầu hết lễ cưới", "Fits most weddings"),
              },
              {
                value: "range",
                title: t("Khoảng nhiều ngày", "Multi-day Range"),
                desc: t("Tiệc vu quy & thành hôn", "Ceremony & reception days"),
              },
              {
                value: "hidden",
                title: t("Tạm ẩn ngày", "Hide Date"),
                desc: t("Chưa hiện ngày trên web", "Don't show date yet"),
              },
            ].map((opt) => {
              const active = (webCfg.dateDisplayMode || "single") === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onChangeWeb({ dateDisplayMode: opt.value })}
                  className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                    active
                      ? "border-[#3B52DE] bg-[#F5F7FF]"
                      : "border-stone-200 bg-white hover:bg-stone-50"
                  }`}
                >
                  <p className="text-xs font-semibold text-[#1F1A17]">{opt.title}</p>
                  <p className="mt-0.5 text-[11px] text-stone-500">{opt.desc}</p>
                </button>
              );
            })}
          </div>

          {webCfg.dateDisplayMode !== "hidden" && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-stone-600">
                  {webCfg.dateDisplayMode === "range"
                    ? t("Ngày bắt đầu", "Start Date")
                    : t("Ngày cưới chính", "Main Wedding Date")}
                </label>
                <input
                  type="date"
                  value={form.wedding_date}
                  onChange={(e) => onChangeForm({ wedding_date: e.target.value })}
                  className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
                />
              </div>
              {webCfg.dateDisplayMode === "range" ? (
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    {t("Ngày kết thúc", "End Date")}
                  </label>
                  <input
                    type="date"
                    value={webCfg.dateEnd || ""}
                    onChange={(e) => onChangeWeb({ dateEnd: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
                  />
                </div>
              ) : (
                <div>
                  <label className="mb-1 block text-xs font-medium text-stone-600">
                    {t("Định dạng hiển thị ngày", "Date Display Format")}
                  </label>
                  <select
                    value={webCfg.dateFormat || "dd/MM/yyyy"}
                    onChange={(e) => onChangeWeb({ dateFormat: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
                  >
                    {DATE_FORMATS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {isEnglish ? f.labelEn : f.label}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Location */}
      <SectionCard
        title={t("Địa điểm & Múi giờ", "Venue & Time Zone")}
        description={t(
          "Thông tin sảnh tiệc, địa chỉ chi tiết và múi giờ sự kiện.",
          "Venue name, detailed street address, and event time zone."
        )}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Tên sảnh / Nhà hàng tiệc cưới", "Venue / Reception Hall")}
              </label>
              <input
                type="text"
                value={form.venue_name}
                onChange={(e) => onChangeForm({ venue_name: e.target.value })}
                placeholder={t("VD: GEM Center / White Palace", "e.g., GEM Center / White Palace")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Múi giờ (Time Zone)", "Time Zone")}
              </label>
              <select
                value={webCfg.timeZone || "Asia/Ho_Chi_Minh"}
                onChange={(e) => onChangeWeb({ timeZone: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {isEnglish ? tz.labelEn : tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t(
                "Địa chỉ chi tiết (hiển thị trên bản đồ & thiệp)",
                "Detailed Address (shown on map & invitations)"
              )}
            </label>
            <input
              type="text"
              value={form.venue_address}
              onChange={(e) => onChangeForm({ venue_address: e.target.value })}
              placeholder={t(
                "VD: 08 Nguyễn Bỉnh Khiêm, Quận 1, TP. Hồ Chí Minh",
                "e.g., 08 Nguyen Binh Khiem, District 1, Ho Chi Minh City"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>
        </div>
      </SectionCard>

      {/* Danger Zone */}
      <section className="rounded-2xl border border-rose-200 bg-rose-50/40 p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <AlertTriangle size={18} className="mt-0.5 shrink-0 text-rose-600" />
            <div>
              <h2 className="text-sm font-bold text-rose-800">
                {t("Xóa sự kiện này", "Delete This Event")}
              </h2>
              <p className="mt-0.5 text-xs text-rose-700/80">
                {t(
                  "Hành động này sẽ xóa vĩnh viễn hồ sơ đám cưới, danh sách khách mời và các cấu hình liên quan.",
                  "This will permanently delete the wedding profile, guest list, and all related settings."
                )}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDelete}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white transition cursor-pointer"
          >
            <Trash2 size={14} />
            {t("Xóa sự kiện", "Delete Event")}
          </button>
        </div>
      </section>
    </div>
  );
}

export function LanguageCurrencyTab({
  webCfg,
  registryCfg,
  travelCfg,
  onChangeWeb,
  onChangeRegistry,
  onChangeTravel,
}) {
  const { language, setLanguage, isEnglish, t } = useLanguage();
  const guestLangs = Array.isArray(webCfg.guestLanguages)
    ? webCfg.guestLanguages
    : ["vi"];

  const toggleGuestLang = (code) => {
    const exists = guestLangs.includes(code);
    const next = exists
      ? guestLangs.filter((l) => l !== code)
      : [...guestLangs, code];
    onChangeWeb({ guestLanguages: next.length ? next : ["vi"] });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">
          {t("Ngôn ngữ & Tiền tệ", "Language & Currency")}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {t(
            "Cấu hình ngôn ngữ giao diện khách mời, định dạng giờ và đơn vị tiền tệ cho Quà mừng & Lưu trú.",
            "Configure interface language, time format, and currencies for Registry & Travel."
          )}
        </p>
      </div>

      <SectionCard
        title={t("Ngôn ngữ & Định dạng giờ", "Language & Time Format")}
        description={t(
          "Áp dụng cho giao diện ứng dụng, menu, nút bấm và nhãn thời gian trên Website công khai.",
          "Applies to the app interface, navigation menus, buttons, and timestamps on your public website."
        )}
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Ngôn ngữ mặc định của sự kiện", "Default Event Language")}
              </label>
              <select
                value={webCfg.defaultLanguage || language || "vi"}
                onChange={(e) => {
                  const nextLang = e.target.value;
                  onChangeWeb({ defaultLanguage: nextLang });
                  if (nextLang === "vi" || nextLang === "en") {
                    setLanguage(nextLang);
                  }
                }}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                <option value="vi">
                  {t("Tiếng Việt (Mặc định: VND · km)", "Vietnamese (Default: VND · km)")}
                </option>
                <option value="en">English (Default: USD · miles)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Định dạng giờ (Time Format)", "Time Format")}
              </label>
              <select
                value={webCfg.timeFormat || "24h"}
                onChange={(e) => onChangeWeb({ timeFormat: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                <option value="24h">
                  {t("24 giờ (VD: 18:30)", "24-hour (e.g., 18:30)")}
                </option>
                <option value="12h">
                  {t("12 giờ (VD: 6:30 PM)", "12-hour (e.g., 6:30 PM)")}
                </option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-stone-600">
              {t("Ngôn ngữ khách mời có thể chọn xem", "Languages Guests Can Switch To")}
            </label>
            <div className="flex flex-wrap gap-2">
              {[
                { code: "vi", label: "Tiếng Việt" },
                { code: "en", label: "English" },
                { code: "fr", label: "Français" },
                { code: "ja", label: "日本語" },
              ].map((lang) => {
                const selected = guestLangs.includes(lang.code);
                return (
                  <button
                    key={lang.code}
                    type="button"
                    onClick={() => toggleGuestLang(lang.code)}
                    className={`rounded-full border px-3.5 py-1.5 text-xs font-medium transition cursor-pointer ${
                      selected
                        ? "border-[#3B52DE] bg-[#EEF2FF] text-[#3B52DE]"
                        : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {lang.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </SectionCard>

      <SectionCard
        title={t("Tiền tệ Quà mừng (Registry Currency)", "Registry Currency")}
        description={t(
          "Áp dụng cho danh sách quà mừng cưới và quỹ mừng VietQR.",
          "Applies to your wedding gift registry and cash funds."
        )}
      >
        <select
          value={registryCfg.currency || "VND"}
          onChange={(e) => onChangeRegistry({ currency: e.target.value })}
          className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>
              {isEnglish ? c.labelEn : c.label}
            </option>
          ))}
        </select>
      </SectionCard>

      <SectionCard
        title={t("Tiền tệ Lưu trú & Khách sạn (Where to Stay)", "Hotel & Travel Currency")}
        description={t(
          "Đơn vị tiền tệ hiển thị giá phòng khách sạn đề xuất cho khách mời.",
          "Currency displayed for recommended hotel room rates."
        )}
      >
        <select
          value={travelCfg.currency || "VND"}
          onChange={(e) => onChangeTravel({ currency: e.target.value })}
          className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>
              {isEnglish ? c.labelEn : c.label}
            </option>
          ))}
        </select>
      </SectionCard>
    </div>
  );
}

export function WebsiteTab({
  form,
  webCfg,
  onChangeForm,
  onChangeWeb,
  onCopyText,
}) {
  const { isEnglish, t } = useLanguage();
  const [showPwd, setShowPwd] = useState(false);
  const [previewBanner, setPreviewBanner] = useState(false);

  const isPublished = form.status === "published" || form.status === "active";
  const pages = Array.isArray(webCfg.pages) ? webCfg.pages : [];

  const cyclePageAccess = (pageId) => {
    const order = ["public", "password", "hidden"];
    const nextPages = pages.map((p) => {
      if (p.id !== pageId) return p;
      const cur = p.access || (p.visible === false ? "hidden" : "public");
      const next = order[(order.indexOf(cur) + 1) % order.length];
      return { ...p, access: next, visible: next !== "hidden" };
    });
    onChangeWeb({ pages: nextPages });
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">
          {t("Cài đặt Website", "Website Settings")}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {t(
            "Kiểm soát xuất bản, quyền hiển thị từng trang, mật khẩu sự kiện, banner thông báo và bộ đếm ngược.",
            "Control publishing status, page visibility, event password, announcement banner, and countdown."
          )}
        </p>
      </div>

      {/* Visibility */}
      <SectionCard title={t("Trạng thái xuất bản Website", "Website Publishing Status")}>
        <ToggleRow
          title={t("Xuất bản Website cưới công khai", "Publish Wedding Website")}
          description={t(
            "Tắt chế độ này khi bạn đang thiết kế. Khi bật, khách mời có đường dẫn sẽ truy cập được trang cưới.",
            "Turn this off while designing. When enabled, guests with your link can view your wedding site."
          )}
          badge={isPublished ? t("Đang công khai", "Live") : t("Bản nháp", "Draft")}
          checked={isPublished}
          onChange={(val) => onChangeForm({ status: val ? "active" : "draft" })}
        />
      </SectionCard>

      {/* Pages visibility */}
      <SectionCard
        title={t("Quyền hiển thị từng mục trên Website", "Page Visibility Controls")}
        description={t(
          "Nhấn vào trạng thái mỗi mục để chuyển đổi: Công khai → Mật khẩu → Ẩn.",
          "Click each section status to cycle: Public → Password → Hidden."
        )}
      >
        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {pages.map((p) => {
            const access = p.access || (p.visible === false ? "hidden" : "public");
            const pageLabel = isEnglish
              ? PAGE_LABELS_EN[p.id] || p.label
              : p.label;
            return (
              <div
                key={p.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <span className="font-medium text-[#1F1A17]">{pageLabel}</span>
                <button
                  type="button"
                  onClick={() => cyclePageAccess(p.id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                    access === "public"
                      ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                      : access === "password"
                      ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                      : "bg-stone-100 text-stone-500 hover:bg-stone-200"
                  }`}
                >
                  {access === "public" ? (
                    <>
                      <Sun size={12} /> {t("Công khai", "Public")}
                    </>
                  ) : access === "password" ? (
                    <>
                      <Lock size={12} /> {t("Mật khẩu", "Password")}
                    </>
                  ) : (
                    <>
                      <Moon size={12} /> {t("Đang ẩn", "Hidden")}
                    </>
                  )}
                </button>
              </div>
            );
          })}
        </div>
      </SectionCard>

      {/* Password Protection */}
      <SectionCard
        title={t("Bảo vệ bằng mật khẩu sự kiện", "Event Password Protection")}
        description={t(
          "Yêu cầu khách mời nhập mật khẩu trước khi xem nội dung riêng tư.",
          "Require guests to enter a password before viewing private pages."
        )}
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type={showPwd ? "text" : "password"}
                value={webCfg.eventPassword || ""}
                onChange={(e) => onChangeWeb({ eventPassword: e.target.value })}
                placeholder={t(
                  "Đặt mật khẩu sự kiện (VD: khangan2027)...",
                  "Set an event password (e.g., khangan2027)..."
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#3B52DE]"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                aria-label={t("Hiện/ẩn mật khẩu", "Toggle password visibility")}
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <button
              type="button"
              disabled={!webCfg.eventPassword}
              onClick={() =>
                onCopyText(
                  webCfg.eventPassword,
                  t("Đã sao chép mật khẩu sự kiện!", "Event password copied!")
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] disabled:opacity-40"
            >
              <Copy size={13} />
              {t("Sao chép", "Copy")}
            </button>
          </div>

          <div className="divide-y divide-stone-100">
            <ToggleRow
              title={t("Khóa toàn bộ Website bằng mật khẩu", "Password-protect entire website")}
              description={t(
                "Khách mời cần nhập đúng mật khẩu ở trên mới xem được trang /w/:slug.",
                "Guests must enter the password above to view your /w/:slug page."
              )}
              checked={Boolean(webCfg.passwordProtectSite)}
              onChange={(val) => onChangeWeb({ passwordProtectSite: val })}
            />
            <ToggleRow
              title={t("Ẩn ngày cưới nếu chưa nhập mật khẩu", "Hide wedding date until unlocked")}
              description={t(
                "Giữ kín ngày tổ chức cho đến khi khách xác thực.",
                "Keep the wedding date private until guests enter the password."
              )}
              checked={Boolean(webCfg.passwordProtectDate)}
              onChange={(val) => onChangeWeb({ passwordProtectDate: val })}
            />
            <ToggleRow
              title={t("Ẩn địa điểm tổ chức nếu chưa nhập mật khẩu", "Hide venue until unlocked")}
              description={t(
                "Chỉ hiển thị tên sảnh và địa chỉ sau khi khách nhập mật khẩu.",
                "Only display venue name and address after guests enter the password."
              )}
              checked={Boolean(webCfg.passwordProtectLocation)}
              onChange={(val) => onChangeWeb({ passwordProtectLocation: val })}
            />
          </div>
        </div>
      </SectionCard>

      {/* Search Privacy */}
      <SectionCard
        title={t("Quyền riêng tư tìm kiếm", "Search Privacy")}
        description={t(
          "Kiểm soát khả năng tìm thấy sự kiện trên EverWedding và công cụ tìm kiếm.",
          "Control whether your event is searchable on EverWedding and search engines."
        )}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title={t("Cho phép khách tìm sự kiện trên EverWedding", "Allow guests to find event on EverWedding")}
            description={t(
              "Khách có thể tra cứu sự kiện theo tên cặp đôi trên hệ thống.",
              "Guests can search for your wedding by couple names."
            )}
            checked={webCfg.allowJoySearch !== false}
            onChange={(val) => onChangeWeb({ allowJoySearch: val })}
          />
          <ToggleRow
            title={t("Cho phép hiển thị trên Google / công cụ tìm kiếm", "Allow indexing by Google / search engines")}
            description={t(
              "Tắt nếu bạn muốn chỉ những người có đường dẫn trực tiếp mới truy cập được.",
              "Turn off if you only want guests with the direct link to access the site."
            )}
            checked={Boolean(webCfg.allowSearchEngines)}
            onChange={(val) => onChangeWeb({ allowSearchEngines: val })}
          />
        </div>
      </SectionCard>

      {/* Announcement Banner */}
      <SectionCard
        title={t("Banner thông báo nổi bật", "Announcement Banner")}
        description={t(
          "Hiển thị thông báo quan trọng ở đầu Website cưới (VD: đổi giờ đón khách, lưu ý bãi gửi xe).",
          "Display an important notice at the top of your website (e.g., schedule updates, parking notes)."
        )}
      >
        <div className="space-y-3">
          <ToggleRow
            title={t("Hiển thị Banner thông báo trên Website", "Show Announcement Banner on Website")}
            checked={Boolean(webCfg.announcementEnabled)}
            onChange={(val) => onChangeWeb({ announcementEnabled: val })}
          />
          {webCfg.announcementEnabled && (
            <div className="space-y-3 pt-1">
              <input
                type="text"
                value={webCfg.announcementTitle || ""}
                onChange={(e) => onChangeWeb({ announcementTitle: e.target.value })}
                placeholder={t(
                  "Tiêu đề thông báo (VD: Lưu ý gửi xe & đón khách)",
                  "Announcement title (e.g., Parking & Arrival Note)"
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
              <textarea
                rows={3}
                value={webCfg.announcementMessage || ""}
                onChange={(e) => onChangeWeb({ announcementMessage: e.target.value })}
                placeholder={t(
                  "Nhập nội dung thông báo gửi đến khách mời...",
                  "Write an announcement message for your guests..."
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
              <button
                type="button"
                onClick={() => setPreviewBanner((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE]"
              >
                <Megaphone size={13} />
                {previewBanner
                  ? t("Ẩn xem trước", "Hide Preview")
                  : t("Xem trước Banner", "Preview Banner")}
              </button>
              {previewBanner && (
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 text-xs text-[#1E3A8A]">
                  <p className="font-bold">
                    {webCfg.announcementTitle ||
                      t("Thông báo từ Cô dâu & Chú rể", "Note from the Couple")}
                  </p>
                  <p className="mt-1">
                    {webCfg.announcementMessage ||
                      t(
                        "Chào mừng quý khách đến chung vui cùng chúng mình!",
                        "Welcome! We can't wait to celebrate with you!"
                      )}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Countdown */}
      <SectionCard title={t("Đồng hồ đếm ngược", "Countdown Timer")}>
        <div className="space-y-3">
          <ToggleRow
            title={t("Hiển thị đồng hồ đếm ngược đến ngày cưới", "Show Wedding Countdown")}
            description={t(
              "Tự động đếm số ngày còn lại dựa theo ngày cưới chính.",
              "Automatically counts down the remaining days to your main wedding date."
            )}
            checked={webCfg.showCountdown !== false}
            onChange={(val) => onChangeWeb({ showCountdown: val })}
          />
          {webCfg.showCountdown !== false && (
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <Globe size={14} className="text-[#3B52DE]" />
              <span>{t("Mốc đếm ngược:", "Countdown target:")}</span>
              <select
                value={webCfg.countdownTarget || "ceremony"}
                onChange={(e) => onChangeWeb({ countdownTarget: e.target.value })}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="ceremony">
                  {t("Lễ Thành Hôn (Ngày cưới chính)", "Wedding Ceremony (Main Date)")}
                </option>
                <option value="reception">
                  {t("Tiệc đãi khách buổi tối", "Evening Reception")}
                </option>
              </select>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
