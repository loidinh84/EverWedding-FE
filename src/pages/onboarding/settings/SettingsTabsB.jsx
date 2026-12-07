import { useEffect, useState } from "react";
import {
  ExternalLink,
  Gift,
  Loader2,
  Plus,
  QrCode,
  Trash2,
  UserPlus,
} from "lucide-react";
import { useToast } from "../../../components/common";
import { useAuth } from "../../../hooks/useAuth";
import { useLanguage } from "../../../hooks/useLanguage";
import { extractApiError } from "../../../services/api";
import weddingApi from "../../../services/weddingApi";
import { AccordionSection, SectionCard, ToggleRow } from "./SettingsPrimitives";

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

export function RegistryTab({ registryCfg, onChangeRegistry, onGoRegistry }) {
  const { isEnglish, t } = useLanguage();
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">
          {t("Cài đặt Quà mừng (Registry)", "Registry Settings")}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {t(
            "Quản lý hiển thị Hộp quà mừng cưới, đơn vị tiền tệ, địa chỉ nhận quà và tài khoản VietQR.",
            "Manage gift registry display, currency, shipping address, and VietQR account."
          )}
        </p>
      </div>

      <SectionCard
        title={t("Hiển thị & Thanh toán", "Visibility & Checkout")}
        action={
          <button
            type="button"
            onClick={onGoRegistry}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
          >
            <QrCode size={13} />
            {t("Cấu hình VietQR", "Configure VietQR")}
            <ExternalLink size={12} />
          </button>
        }
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title={t("Hiển thị mục Quà mừng trên Website cưới", "Show Registry on Wedding Website")}
            description={t(
              "Đặt tinh tế ở phần Hộp quà mừng cuối trang để khách ở xa gửi lời chúc và quà mừng.",
              "Tastefully placed at the bottom of your site so distant guests can send wishes and gifts."
            )}
            checked={registryCfg.showRegistry !== false}
            onChange={(val) => onChangeRegistry({ showRegistry: val })}
          />
          <ToggleRow
            title={t("Thanh toán nhanh (Seamless Checkout / VietQR)", "Seamless Checkout / VietQR")}
            description={t(
              "Cho phép khách mời quét mã VietQR chuẩn Napas và gửi lời chúc ngay trên trang cưới.",
              "Let guests scan Napas-standard VietQR codes and send wishes directly on your site."
            )}
            checked={registryCfg.seamlessCheckout !== false}
            onChange={(val) => onChangeRegistry({ seamlessCheckout: val })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title={t("Tiền tệ & Địa chỉ nhận quà", "Currency & Shipping Address")}
        description={t(
          "Áp dụng cho danh sách quà tặng vật lý và quỹ mừng cưới.",
          "Applies to physical gifts and wedding cash funds."
        )}
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t("Đơn vị tiền tệ hiển thị", "Display Currency")}
            </label>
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
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t("Địa chỉ nhận quà tặng (Shipping Address)", "Gift Shipping Address")}
            </label>
            <textarea
              rows={2}
              value={registryCfg.shippingAddress || ""}
              onChange={(e) => onChangeRegistry({ shippingAddress: e.target.value })}
              placeholder={t(
                "VD: Số 123 đường ABC, Phường X, Quận Y, TP. Hồ Chí Minh",
                "e.g., 123 ABC Street, District 1, Ho Chi Minh City"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>
        </div>
      </SectionCard>

      <AccordionSection
        title={t("Cài đặt nâng cao", "Advanced Settings")}
        description={t(
          "Hầu hết cặp đôi giữ nguyên thiết lập mặc định.",
          "Most couples keep the default settings."
        )}
        defaultOpen={false}
      >
        <ToggleRow
          title={t("Hỗ trợ khách mời dễ dàng tìm thấy Hộp quà mừng", "Help guests find your Registry")}
          description={t(
            "Hiển thị liên kết nhanh tới Hộp quà mừng sau khi khách hoàn tất xác nhận tham dự RSVP.",
            "Show a quick link to your gift registry after guests complete their RSVP."
          )}
          checked={registryCfg.helpGuestsFindRegistry !== false}
          onChange={(val) => onChangeRegistry({ helpGuestsFindRegistry: val })}
        />
      </AccordionSection>
    </div>
  );
}

export function RsvpTab({ rsvpCfg, onChangeRsvp, onGoRsvpBuilder }) {
  const { t } = useLanguage();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F1A17]">
            {t("Cài đặt Phản hồi RSVP", "RSVP Settings")}
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            {t(
              "Kiểm soát trạng thái mở/đóng RSVP, quyền riêng tư, hạn chót xác nhận và quy tắc khách đi kèm.",
              "Control RSVP open/closed status, privacy, deadline, and plus-one rules."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoRsvpBuilder}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
        >
          <Gift size={13} />
          {t("Chỉnh sửa câu hỏi RSVP", "Edit RSVP Questions")}
        </button>
      </div>

      <SectionCard title={t("Bật / Tắt cổng RSVP", "Enable / Disable RSVP")}>
        <ToggleRow
          title={t("Hiển thị RSVP trên Website cưới", "Show RSVP on Wedding Website")}
          description={t(
            "Khi tắt, nút RSVP sẽ ẩn khỏi Website và biểu mẫu /rsvp/:slug sẽ ngừng tiếp nhận phản hồi mới.",
            "When disabled, the RSVP button is hidden and /rsvp/:slug stops accepting new responses."
          )}
          badge={
            rsvpCfg.isRsvpOpen !== false
              ? t("Đang mở", "Open")
              : t("Đang đóng", "Closed")
          }
          checked={rsvpCfg.isRsvpOpen !== false}
          onChange={(val) => onChangeRsvp({ isRsvpOpen: val })}
        />
      </SectionCard>

      <AccordionSection
        title={t("Quyền riêng tư (Privacy)", "Privacy")}
        description={t(
          "Kiểm soát đối tượng khách mời được phép xác nhận tham dự.",
          "Control who is allowed to submit an RSVP."
        )}
        defaultOpen={true}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title={t("Yêu cầu mật khẩu khi xác nhận RSVP", "Require password for RSVP")}
            description={t(
              "Khách mời cần nhập đúng mật khẩu sự kiện (hoặc mật khẩu RSVP riêng) trước khi gửi phản hồi.",
              "Guests must enter the event password (or dedicated RSVP password) before responding."
            )}
            checked={Boolean(rsvpCfg.requirePassword)}
            onChange={(val) => onChangeRsvp({ requirePassword: val })}
          />
          {rsvpCfg.requirePassword && (
            <div className="py-3">
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t(
                  "Mật khẩu riêng cho RSVP (để trống nếu dùng chung Mật khẩu sự kiện)",
                  "Custom RSVP password (leave blank to reuse Event Password)"
                )}
              </label>
              <input
                type="text"
                value={rsvpCfg.rsvpPassword || ""}
                onChange={(e) => onChangeRsvp({ rsvpPassword: e.target.value })}
                placeholder={t("VD: rsvp2027", "e.g., rsvp2027")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          )}
          <ToggleRow
            title={t("Chỉ cho phép khách trong Danh sách khách mời", "Restrict to Guest List")}
            description={t(
              "Hệ thống chỉ chấp nhận phản hồi khi họ tên, email hoặc số điện thoại khớp với danh sách khách mời đã tạo.",
              "Only accept responses whose name, email, or phone matches your guest list."
            )}
            checked={Boolean(rsvpCfg.restrictToGuestList)}
            onChange={(val) => onChangeRsvp({ restrictToGuestList: val })}
          />
          <ToggleRow
            title={t("Cho phép khách mời tự thêm người đi cùng (+1)", "Allow Plus-Ones (+1)")}
            description={t(
              "Nếu tắt, trường số người đi cùng trên form RSVP sẽ bị ẩn và cố định bằng 0.",
              "When disabled, the companion count field is hidden and fixed to 0."
            )}
            checked={rsvpCfg.allowPlusOne !== false}
            onChange={(val) => onChangeRsvp({ allowPlusOne: val })}
          />
        </div>
      </AccordionSection>

      <AccordionSection
        title={t("Hạn chót xác nhận (RSVP Deadline)", "RSVP Deadline")}
        description={t(
          "Tự động đóng form RSVP sau ngày đã chọn để bạn kịp chốt số lượng bàn tiệc với nhà hàng.",
          "Automatically close the RSVP form after this date to finalize headcount with your venue."
        )}
        defaultOpen={true}
      >
        <div className="space-y-3">
          <ToggleRow
            title={t("Đặt hạn chót xác nhận tham dự", "Set an RSVP deadline")}
            checked={Boolean(rsvpCfg.hasDeadline)}
            onChange={(val) => onChangeRsvp({ hasDeadline: val })}
          />
          {rsvpCfg.hasDeadline && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Ngày chốt danh sách RSVP", "RSVP Cutoff Date")}
              </label>
              <input
                type="date"
                value={rsvpCfg.rsvpDeadline || ""}
                onChange={(e) => onChangeRsvp({ rsvpDeadline: e.target.value })}
                className="w-full max-w-xs rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          )}
        </div>
      </AccordionSection>

      <AccordionSection
        title={t("Cài đặt nâng cao (Advanced)", "Advanced Settings")}
        description={t(
          "Thiết lập email nhắc lịch và báo cáo tổng hợp.",
          "Configure reminder emails and summary digests."
        )}
        defaultOpen={false}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title={t(
              "Tự động nhắc khách mời về thông tin quan trọng của lễ cưới",
              "Automatically remind guests of key wedding details"
            )}
            description={t(
              "Cho phép hệ thống tạo lịch nhắc thông tin giờ tiệc, địa điểm trước ngày cưới.",
              "Let EverWedding send schedule and venue reminders ahead of the wedding day."
            )}
            checked={rsvpCfg.autoRemindGuests !== false}
            onChange={(val) => onChangeRsvp({ autoRemindGuests: val })}
          />
          <ToggleRow
            title={t(
              "Gửi email tổng hợp phản hồi RSVP cho cộng tác viên",
              "Email RSVP summary digests to collaborators"
            )}
            description={t(
              "Khi tắt, chỉ chủ sở hữu sự kiện nhận được thông báo tổng hợp RSVP.",
              "When disabled, only the event owner receives RSVP summaries."
            )}
            checked={rsvpCfg.sendSummaryToCollaborators !== false}
            onChange={(val) =>
              onChangeRsvp({ sendSummaryToCollaborators: val })
            }
          />
        </div>
      </AccordionSection>
    </div>
  );
}

export function WhereToStayTab({ travelCfg, onChangeTravel, onGoTravel }) {
  const { isEnglish, t } = useLanguage();
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F1A17]">
            {t("Cài đặt Lưu trú & Đi lại", "Travel & Stay Settings")}
          </h1>
          <p className="mt-1 text-xs text-stone-500">
            {t(
              "Tùy chỉnh đơn vị tiền tệ, ngày nhận/trả phòng gợi ý, bố cục hiển thị và mã ưu đãi khách sạn.",
              "Customize hotel currency, suggested check-in/out dates, layout, and group discount codes."
            )}
          </p>
        </div>
        <button
          type="button"
          onClick={onGoTravel}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
        >
          {t("Quản lý danh sách khách sạn", "Manage Hotels")}
          <ExternalLink size={12} />
        </button>
      </div>

      <SectionCard title={t("Tiền tệ & Ngày lưu trú gợi ý", "Currency & Suggested Stay Dates")}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t("Tiền tệ hiển thị giá phòng", "Room Rate Currency")}
            </label>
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
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Ngày nhận phòng gợi ý (Check-In)", "Suggested Check-In Date")}
              </label>
              <input
                type="date"
                value={travelCfg.checkInDate || ""}
                onChange={(e) => onChangeTravel({ checkInDate: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Ngày trả phòng gợi ý (Check-Out)", "Suggested Check-Out Date")}
              </label>
              <input
                type="date"
                value={travelCfg.checkOutDate || ""}
                onChange={(e) => onChangeTravel({ checkOutDate: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <ToggleRow
            title={t(
              "Đồng bộ ngày gợi ý theo lịch trình ngày cưới",
              "Sync suggested dates with wedding schedule"
            )}
            checked={travelCfg.syncDatesWithSchedule !== false}
            onChange={(val) => onChangeTravel({ syncDatesWithSchedule: val })}
          />
        </div>
      </SectionCard>

      <SectionCard title={t("Bố cục & Banner mã ưu đãi nhóm", "Layout & Group Discount Banner")}>
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              {t("Kiểu bố cục trang Lưu trú", "Travel Page Layout")}
            </label>
            <select
              value={travelCfg.layout || "map_and_cards"}
              onChange={(e) => onChangeTravel({ layout: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            >
              <option value="map_and_cards">
                {t("Bản đồ & Thẻ khách sạn (Mặc định)", "Map & Hotel Cards (Default)")}
              </option>
              <option value="cards_only">
                {t("Chỉ hiển thị danh sách thẻ khách sạn", "Hotel Cards Only")}
              </option>
              <option value="compact_list">
                {t("Danh sách rút gọn theo khoảng cách", "Compact List by Distance")}
              </option>
            </select>
          </div>

          <div className="divide-y divide-stone-100">
            <ToggleRow
              title={t("Nhắc khách mời đặt phòng sớm", "Remind guests to book early")}
              description={t(
                "Hiển thị gợi ý đặt phòng sớm ở mục Lưu trú và trong email nhắc lịch.",
                "Display an early booking reminder on your Travel page and reminder emails."
              )}
              checked={travelCfg.remindHotelBooking !== false}
              onChange={(val) => onChangeTravel({ remindHotelBooking: val })}
            />
            <ToggleRow
              title={t("Hiển thị banner mã ưu đãi nhóm (Group Code)", "Show Group Code Banner")}
              checked={travelCfg.showGroupCodeBanner !== false}
              onChange={(val) => onChangeTravel({ showGroupCodeBanner: val })}
            />
          </div>

          {travelCfg.showGroupCodeBanner !== false && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                {t("Nội dung mã ưu đãi đặt phòng", "Group Code Details")}
              </label>
              <input
                type="text"
                value={travelCfg.groupCodeText || ""}
                onChange={(e) => onChangeTravel({ groupCodeText: e.target.value })}
                placeholder={t(
                  "VD: Nhập mã KHANGAN2027 để giảm 15% giá phòng",
                  "e.g., Use code KHANGAN2027 for 15% off hotel rooms"
                )}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          )}
        </div>
      </SectionCard>

      <AccordionSection
        title={t("Hỗ trợ khách tìm chỗ ở & Di chuyển", "Guest Travel Helpers")}
        description={t(
          "Chọn các mục gợi ý phụ hiển thị cho khách ở xa.",
          "Choose extra recommendations for out-of-town guests."
        )}
        defaultOpen={false}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title={t("Gợi ý thêm khách sạn gần sảnh tiệc", "Suggest more nearby hotels")}
            checked={travelCfg.showMoreHotels !== false}
            onChange={(val) => onChangeTravel({ showMoreHotels: val })}
          />
          <ToggleRow
            title={t("Hiển thị khu vực lân cận (Neighborhoods)", "Show Nearby Neighborhoods")}
            checked={travelCfg.showNeighborhoods !== false}
            onChange={(val) => onChangeTravel({ showNeighborhoods: val })}
          />
          <ToggleRow
            title={t(
              "Hiển thị dịch vụ thuê xe / đưa đón sân bay",
              "Show Car Rental / Airport Transfers"
            )}
            checked={Boolean(travelCfg.showCarRental)}
            onChange={(val) => onChangeTravel({ showCarRental: val })}
          />
        </div>
      </AccordionSection>
    </div>
  );
}

export function AdminsTab({ weddingId }) {
  const { user } = useAuth();
  const { t } = useLanguage();
  const toast = useToast();

  const [owner, setOwner] = useState(null);
  const [collaborators, setCollaborators] = useState([]);
  const [loadedId, setLoadedId] = useState("");
  const [showAddForm, setShowAddForm] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("editor");
  const [submitting, setSubmitting] = useState(false);

  const canFetch = Boolean(weddingId && !String(weddingId).startsWith("local-"));
  const loading = canFetch && loadedId !== String(weddingId);

  useEffect(() => {
    if (!canFetch) return undefined;
    let cancelled = false;
    weddingApi
      .getMembers(weddingId)
      .then((data) => {
        if (cancelled) return;
        setOwner(data?.owner || null);
        setCollaborators(data?.collaborators || []);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoadedId(String(weddingId));
      });
    return () => {
      cancelled = true;
    };
  }, [canFetch, weddingId]);

  const handleAdd = async (e) => {
    e.preventDefault();
    if (!email.trim()) {
      toast.error(t("Vui lòng nhập email cộng tác viên", "Please enter a collaborator email"));
      return;
    }
    if (!weddingId || String(weddingId).startsWith("local-")) {
      toast.error(t("Chưa có hồ sơ sự kiện trên máy chủ", "No server event profile found yet"));
      return;
    }
    setSubmitting(true);
    try {
      const added = await weddingApi.addMember(weddingId, {
        email: email.trim(),
        role,
      });
      setCollaborators((prev) => [...prev, added]);
      setEmail("");
      setShowAddForm(false);
      toast.success(
        t(
          `Đã thêm ${added.email} làm cộng tác viên`,
          `Added ${added.email} as a collaborator`
        )
      );
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t("Không thể thêm cộng tác viên", "Unable to add collaborator")
        ).message
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (userId) => {
    try {
      await weddingApi.removeMember(weddingId, userId);
      setCollaborators((prev) => prev.filter((c) => c.userId !== userId));
      toast.info(t("Đã gỡ quyền cộng tác viên", "Collaborator access removed"));
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t("Không thể gỡ cộng tác viên", "Unable to remove collaborator")
        ).message
      );
    }
  };

  const ownerEmail = owner?.email || user?.email || "ban@everwedding.vn";
  const ownerName =
    owner?.full_name || user?.full_name || t("Chủ sở hữu sự kiện", "Event Owner");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">
          {t("Quản trị viên & Cộng tác viên", "Admins & Collaborators")}
        </h1>
        <p className="mt-1 text-xs text-stone-500">
          {t(
            "Mời bạn đời, người thân hai họ hoặc Wedding Planner cùng quản lý sự kiện cưới.",
            "Invite your partner, family members, or wedding planner to manage this event together."
          )}
        </p>
      </div>

      <SectionCard title={t("Chủ sở hữu (Owner)", "Owner")}>
        <div className="flex items-center justify-between rounded-xl border border-stone-200 bg-stone-50 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF2FF] text-xs font-bold text-[#3B52DE]">
              {ownerEmail.slice(0, 1).toUpperCase()}
            </div>
            <div>
              <p className="text-sm font-semibold text-[#1F1A17]">{ownerName}</p>
              <p className="text-xs text-stone-500">{ownerEmail}</p>
            </div>
          </div>
          <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 ring-1 ring-stone-200">
            {t("Bạn", "You")}
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title={t("Danh sách cộng tác viên (Collaborators)", "Collaborators")}
        description={t(
          "Người được mời cần đã có tài khoản EverWedding bằng email tương ứng.",
          "Invited members must already have an EverWedding account with that email."
        )}
      >
        {loading ? (
          <div className="flex justify-center py-6 text-stone-400">
            <Loader2 size={18} className="animate-spin" />
          </div>
        ) : collaborators.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-5 text-center text-xs text-stone-500">
            {t(
              "Chưa có cộng tác viên nào. Nhấn nút bên dưới để mời người thân hoặc bạn đời cùng quản lý.",
              "No collaborators yet. Click the button below to invite your partner or family."
            )}
          </div>
        ) : (
          <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
            {collaborators.map((c) => (
              <div
                key={c.userId}
                className="flex items-center justify-between px-4 py-3 text-xs"
              >
                <div>
                  <p className="font-semibold text-[#1F1A17]">
                    {c.fullName || c.email}
                  </p>
                  <p className="text-stone-500">{c.email}</p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-[#EEF2FF] px-2.5 py-0.5 text-[11px] font-medium text-[#3B52DE]">
                    {c.role === "viewer"
                      ? t("Chỉ xem", "Viewer")
                      : t("Biên tập", "Editor")}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(c.userId)}
                    aria-label={t(`Gỡ ${c.email}`, `Remove ${c.email}`)}
                    className="rounded-md p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {showAddForm ? (
          <form
            onSubmit={handleAdd}
            className="mt-4 space-y-3 rounded-xl border border-stone-200 bg-stone-50 p-4"
          >
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder={t(
                  "Nhập email tài khoản EverWedding...",
                  "Enter EverWedding account email..."
                )}
                className="flex-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#3B52DE]"
                autoFocus
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="editor">{t("Quyền chỉnh sửa", "Can edit")}</option>
                <option value="viewer">{t("Chỉ xem", "View only")}</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700"
              >
                {t("Huỷ", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B52DE] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60"
              >
                <UserPlus size={13} />
                {submitting
                  ? t("Đang mời...", "Inviting...")
                  : t("Thêm cộng tác viên", "Add Collaborator")}
              </button>
            </div>
          </form>
        ) : (
          <button
            type="button"
            onClick={() => setShowAddForm(true)}
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-4 py-2 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE]"
          >
            <Plus size={14} />
            {t("Thêm cộng tác viên", "Add Collaborator")}
          </button>
        )}
      </SectionCard>
    </div>
  );
}
