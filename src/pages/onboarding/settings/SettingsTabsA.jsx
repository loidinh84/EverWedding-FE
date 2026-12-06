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
import { SectionCard, ToggleRow } from "./SettingsPrimitives";

const DATE_FORMATS = [
  { value: "dd/MM/yyyy", label: "23/08/2027 (Ngày/Tháng/Năm)" },
  { value: "EEEE, dd/MM/yyyy", label: "Thứ Hai, 23 tháng 08, 2027" },
  { value: "MMMM d, yyyy", label: "August 23, 2027 (English)" },
];

const TIMEZONES = [
  { value: "Asia/Ho_Chi_Minh", label: "(GMT+07:00) TP. Hồ Chí Minh / Hà Nội" },
  { value: "Asia/Bangkok", label: "(GMT+07:00) Bangkok" },
  { value: "Asia/Singapore", label: "(GMT+08:00) Singapore" },
  { value: "Asia/Tokyo", label: "(GMT+09:00) Tokyo" },
  { value: "America/Los_Angeles", label: "(GMT-08:00) Pacific Time (US)" },
];

const CURRENCIES = [
  { value: "VND", label: "VND (₫) — Việt Nam Đồng" },
  { value: "USD", label: "USD ($) — US Dollar" },
  { value: "EUR", label: "EUR (€) — Euro" },
  { value: "AUD", label: "AUD (A$) — Australian Dollar" },
];

export function GeneralTab({
  form,
  webCfg,
  onChangeForm,
  onChangeWeb,
  onCopyUrl,
  onOpenDelete,
}) {
  const [editingSlug, setEditingSlug] = useState(false);
  const slugVal = form.slug || "";
  const originHost =
    typeof window !== "undefined" ? window.location.origin : "https://everweb.vn";
  const fullUrl = `${originHost}/w/${slugVal || "dam-cuoi"}`;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">Cài đặt chung</h1>
        <p className="mt-1 text-xs text-stone-500">
          Quản lý đường dẫn sự kiện, thông tin cặp đôi, ngày cưới và địa điểm hiển thị trên Website.
        </p>
      </div>

      {/* Event URL */}
      <SectionCard
        title="Đường dẫn sự kiện EverWedding"
        description="Chia sẻ đường dẫn này cho khách mời để truy cập Website cưới & RSVP."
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
              {editingSlug ? "Xong" : "Sửa"}
            </button>
          </div>
          <button
            type="button"
            onClick={() => onCopyUrl(fullUrl)}
            className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#F5F5F4] py-2.5 text-xs font-semibold text-[#1F1A17] transition hover:bg-[#E7E5E4]"
          >
            <Copy size={14} />
            Sao chép đường dẫn sự kiện
          </button>
        </div>
      </SectionCard>

      {/* Couple Info */}
      <SectionCard
        title="Thông tin cặp đôi"
        description="Hiển thị trên tiêu đề Website, Thiệp điện tử và Email gửi khách mời."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Người thứ nhất (Chú rể)
              </label>
              <input
                type="text"
                value={form.groom_name}
                onChange={(e) => onChangeForm({ groom_name: e.target.value })}
                placeholder="VD: Trần Thanh Khang"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Người thứ hai (Cô dâu)
              </label>
              <input
                type="text"
                value={form.bride_name}
                onChange={(e) => onChangeForm({ bride_name: e.target.value })}
                placeholder="VD: Trần Ngọc An"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Tên hiển thị sự kiện (Event Display Name)
            </label>
            <input
              type="text"
              value={form.title}
              onChange={(e) => onChangeForm({ title: e.target.value })}
              placeholder="VD: Thanh Khang & Ngọc An"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>
        </div>
      </SectionCard>

      {/* Event Date */}
      <SectionCard
        title="Ngày tổ chức"
        description="Dùng cho bộ đếm ngược, thiệp cưới và email nhắc lịch khách mời."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
            {[
              { value: "single", title: "Một ngày cưới", desc: "Phù hợp hầu hết lễ cưới" },
              { value: "range", title: "Khoảng nhiều ngày", desc: "Tiệc vu quy & thành hôn" },
              { value: "hidden", title: "Tạm ẩn ngày", desc: "Chưa hiện ngày trên web" },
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
                  {webCfg.dateDisplayMode === "range" ? "Ngày bắt đầu" : "Ngày cưới chính"}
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
                    Ngày kết thúc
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
                    Định dạng hiển thị ngày
                  </label>
                  <select
                    value={webCfg.dateFormat || "dd/MM/yyyy"}
                    onChange={(e) => onChangeWeb({ dateFormat: e.target.value })}
                    className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
                  >
                    {DATE_FORMATS.map((f) => (
                      <option key={f.value} value={f.value}>
                        {f.label}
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
        title="Địa điểm & Múi giờ"
        description="Thông tin sảnh tiệc, địa chỉ chi tiết và múi giờ sự kiện."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Tên sảnh / Nhà hàng tiệc cưới
              </label>
              <input
                type="text"
                value={form.venue_name}
                onChange={(e) => onChangeForm({ venue_name: e.target.value })}
                placeholder="VD: GEM Center / White Palace"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Múi giờ (Time Zone)
              </label>
              <select
                value={webCfg.timeZone || "Asia/Ho_Chi_Minh"}
                onChange={(e) => onChangeWeb({ timeZone: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                {TIMEZONES.map((tz) => (
                  <option key={tz.value} value={tz.value}>
                    {tz.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Địa chỉ chi tiết (hiển thị trên bản đồ & thiệp)
            </label>
            <input
              type="text"
              value={form.venue_address}
              onChange={(e) => onChangeForm({ venue_address: e.target.value })}
              placeholder="VD: 08 Nguyễn Bỉnh Khiêm, Quận 1, TP. Hồ Chí Minh"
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
              <h2 className="text-sm font-bold text-rose-800">Xóa sự kiện này</h2>
              <p className="mt-0.5 text-xs text-rose-700/80">
                Hành động này sẽ xóa vĩnh viễn hồ sơ đám cưới, danh sách khách mời và các cấu hình liên quan.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onOpenDelete}
            className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-600 hover:text-white transition cursor-pointer"
          >
            <Trash2 size={14} />
            Xóa sự kiện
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
        <h1 className="text-xl font-bold text-[#1F1A17]">Ngôn ngữ &amp; Tiền tệ</h1>
        <p className="mt-1 text-xs text-stone-500">
          Cấu hình ngôn ngữ giao diện khách mời, định dạng giờ và đơn vị tiền tệ cho Quà mừng &amp; Lưu trú.
        </p>
      </div>

      <SectionCard
        title="Ngôn ngữ & Định dạng giờ"
        description="Áp dụng cho menu, nút bấm và nhãn thời gian trên Website công khai."
      >
        <div className="space-y-4">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Ngôn ngữ mặc định của sự kiện
              </label>
              <select
                value={webCfg.defaultLanguage || "vi"}
                onChange={(e) => onChangeWeb({ defaultLanguage: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                <option value="vi">Tiếng Việt (Mặc định: VND · km)</option>
                <option value="en">English (Default: USD · miles)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Định dạng giờ (Time Format)
              </label>
              <select
                value={webCfg.timeFormat || "24h"}
                onChange={(e) => onChangeWeb({ timeFormat: e.target.value })}
                className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              >
                <option value="24h">24 giờ (VD: 18:30)</option>
                <option value="12h">12 giờ (VD: 6:30 PM)</option>
              </select>
            </div>
          </div>

          <div>
            <label className="mb-2 block text-xs font-medium text-stone-600">
              Ngôn ngữ khách mời có thể chọn xem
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
        title="Tiền tệ Quà mừng (Registry Currency)"
        description="Áp dụng cho danh sách quà mừng cưới và quỹ mừng VietQR."
      >
        <select
          value={registryCfg.currency || "VND"}
          onChange={(e) => onChangeRegistry({ currency: e.target.value })}
          className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </SectionCard>

      <SectionCard
        title="Tiền tệ Lưu trú & Khách sạn (Where to Stay)"
        description="Đơn vị tiền tệ hiển thị giá phòng khách sạn đề xuất cho khách mời."
      >
        <select
          value={travelCfg.currency || "VND"}
          onChange={(e) => onChangeTravel({ currency: e.target.value })}
          className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
        >
          {CURRENCIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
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
        <h1 className="text-xl font-bold text-[#1F1A17]">Cài đặt Website</h1>
        <p className="mt-1 text-xs text-stone-500">
          Kiểm soát xuất bản, quyền hiển thị từng trang, mật khẩu sự kiện, banner thông báo và bộ đếm ngược.
        </p>
      </div>

      {/* Visibility */}
      <SectionCard title="Trạng thái xuất bản Website">
        <ToggleRow
          title="Xuất bản Website cưới công khai"
          description="Tắt chế độ này khi bạn đang thiết kế. Khi bật, khách mời có đường dẫn sẽ truy cập được trang cưới."
          badge={isPublished ? "Đang công khai" : "Bản nháp"}
          checked={isPublished}
          onChange={(val) => onChangeForm({ status: val ? "active" : "draft" })}
        />
      </SectionCard>

      {/* Pages visibility */}
      <SectionCard
        title="Quyền hiển thị từng mục trên Website"
        description="Nhấn vào trạng thái mỗi mục để chuyển đổi: Công khai → Mật khẩu → Ẩn."
      >
        <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
          {pages.map((p) => {
            const access = p.access || (p.visible === false ? "hidden" : "public");
            return (
              <div
                key={p.id}
                className="flex items-center justify-between px-4 py-2.5 text-xs"
              >
                <span className="font-medium text-[#1F1A17]">{p.label}</span>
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
                      <Sun size={12} /> Công khai
                    </>
                  ) : access === "password" ? (
                    <>
                      <Lock size={12} /> Mật khẩu
                    </>
                  ) : (
                    <>
                      <Moon size={12} /> Đang ẩn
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
        title="Bảo vệ bằng mật khẩu sự kiện"
        description="Yêu cầu khách mời nhập mật khẩu trước khi xem nội dung riêng tư."
      >
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <input
                type={showPwd ? "text" : "password"}
                value={webCfg.eventPassword || ""}
                onChange={(e) => onChangeWeb({ eventPassword: e.target.value })}
                placeholder="Đặt mật khẩu sự kiện (VD: khangan2027)..."
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 pr-10 text-sm outline-none focus:border-[#3B52DE]"
              />
              <button
                type="button"
                onClick={() => setShowPwd((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-stone-700"
                aria-label="Hiện/ẩn mật khẩu"
              >
                {showPwd ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </div>
            <button
              type="button"
              disabled={!webCfg.eventPassword}
              onClick={() => onCopyText(webCfg.eventPassword, "Đã sao chép mật khẩu sự kiện!")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] disabled:opacity-40"
            >
              <Copy size={13} />
              Sao chép
            </button>
          </div>

          <div className="divide-y divide-stone-100">
            <ToggleRow
              title="Khóa toàn bộ Website bằng mật khẩu"
              description="Khách mời cần nhập đúng mật khẩu ở trên mới xem được trang /w/:slug."
              checked={Boolean(webCfg.passwordProtectSite)}
              onChange={(val) => onChangeWeb({ passwordProtectSite: val })}
            />
            <ToggleRow
              title="Ẩn ngày cưới nếu chưa nhập mật khẩu"
              description="Giữ kín ngày tổ chức cho đến khi khách xác thực."
              checked={Boolean(webCfg.passwordProtectDate)}
              onChange={(val) => onChangeWeb({ passwordProtectDate: val })}
            />
            <ToggleRow
              title="Ẩn địa điểm tổ chức nếu chưa nhập mật khẩu"
              description="Chỉ hiển thị tên sảnh và địa chỉ sau khi khách nhập mật khẩu."
              checked={Boolean(webCfg.passwordProtectLocation)}
              onChange={(val) => onChangeWeb({ passwordProtectLocation: val })}
            />
          </div>
        </div>
      </SectionCard>

      {/* Search Privacy */}
      <SectionCard
        title="Quyền riêng tư tìm kiếm"
        description="Kiểm soát khả năng tìm thấy sự kiện trên EverWedding và công cụ tìm kiếm."
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title="Cho phép khách tìm sự kiện trên EverWedding"
            description="Khách có thể tra cứu sự kiện theo tên cặp đôi trên hệ thống."
            checked={webCfg.allowJoySearch !== false}
            onChange={(val) => onChangeWeb({ allowJoySearch: val })}
          />
          <ToggleRow
            title="Cho phép hiển thị trên Google / công cụ tìm kiếm"
            description="Tắt nếu bạn muốn chỉ những người có đường dẫn trực tiếp mới truy cập được."
            checked={Boolean(webCfg.allowSearchEngines)}
            onChange={(val) => onChangeWeb({ allowSearchEngines: val })}
          />
        </div>
      </SectionCard>

      {/* Announcement Banner */}
      <SectionCard
        title="Banner thông báo nổi bật (Announcement Banner)"
        description="Hiển thị thông báo quan trọng ở đầu Website cưới (VD: đổi giờ đón khách, lưu ý bãi gửi xe)."
      >
        <div className="space-y-3">
          <ToggleRow
            title="Hiển thị Banner thông báo trên Website"
            checked={Boolean(webCfg.announcementEnabled)}
            onChange={(val) => onChangeWeb({ announcementEnabled: val })}
          />
          {webCfg.announcementEnabled && (
            <div className="space-y-3 pt-1">
              <input
                type="text"
                value={webCfg.announcementTitle || ""}
                onChange={(e) => onChangeWeb({ announcementTitle: e.target.value })}
                placeholder="Tiêu đề thông báo (VD: Lưu ý gửi xe & đón khách)"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
              <textarea
                rows={3}
                value={webCfg.announcementMessage || ""}
                onChange={(e) => onChangeWeb({ announcementMessage: e.target.value })}
                placeholder="Nhập nội dung thông báo gửi đến khách mời..."
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
              <button
                type="button"
                onClick={() => setPreviewBanner((v) => !v)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3.5 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE]"
              >
                <Megaphone size={13} />
                {previewBanner ? "Ẩn xem trước" : "Xem trước Banner"}
              </button>
              {previewBanner && (
                <div className="rounded-xl border border-[#C7D2FE] bg-[#EEF2FF] px-4 py-3 text-xs text-[#1E3A8A]">
                  <p className="font-bold">
                    {webCfg.announcementTitle || "Thông báo từ Cô dâu & Chú rể"}
                  </p>
                  <p className="mt-1">
                    {webCfg.announcementMessage || "Chào mừng quý khách đến chung vui cùng chúng mình!"}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      </SectionCard>

      {/* Countdown */}
      <SectionCard title="Đồng hồ đếm ngược (Countdown)">
        <div className="space-y-3">
          <ToggleRow
            title="Hiển thị đồng hồ đếm ngược đến ngày cưới"
            description="Tự động đếm số ngày còn lại dựa theo ngày cưới chính."
            checked={webCfg.showCountdown !== false}
            onChange={(val) => onChangeWeb({ showCountdown: val })}
          />
          {webCfg.showCountdown !== false && (
            <div className="flex items-center gap-2 text-xs text-stone-600">
              <Globe size={14} className="text-[#3B52DE]" />
              <span>Mốc đếm ngược:</span>
              <select
                value={webCfg.countdownTarget || "ceremony"}
                onChange={(e) => onChangeWeb({ countdownTarget: e.target.value })}
                className="rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="ceremony">Lễ Thành Hôn (Ngày cưới chính)</option>
                <option value="reception">Tiệc đãi khách buổi tối</option>
              </select>
            </div>
          )}
        </div>
      </SectionCard>
    </div>
  );
}
