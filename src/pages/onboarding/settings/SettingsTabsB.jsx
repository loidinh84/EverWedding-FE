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
import { extractApiError } from "../../../services/api";
import weddingApi from "../../../services/weddingApi";
import { AccordionSection, SectionCard, ToggleRow } from "./SettingsPrimitives";

const CURRENCIES = [
  { value: "VND", label: "VND (₫) — Việt Nam Đồng" },
  { value: "USD", label: "USD ($) — US Dollar" },
  { value: "EUR", label: "EUR (€) — Euro" },
  { value: "AUD", label: "AUD (A$) — Australian Dollar" },
];

export function RegistryTab({ registryCfg, onChangeRegistry, onGoRegistry }) {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">Cài đặt Quà mừng (Registry)</h1>
        <p className="mt-1 text-xs text-stone-500">
          Quản lý hiển thị Hộp quà mừng cưới, đơn vị tiền tệ, địa chỉ nhận quà và tài khoản VietQR.
        </p>
      </div>

      <SectionCard
        title="Hiển thị & Thanh toán"
        action={
          <button
            type="button"
            onClick={onGoRegistry}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
          >
            <QrCode size={13} />
            Cấu hình VietQR
            <ExternalLink size={12} />
          </button>
        }
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title="Hiển thị mục Quà mừng trên Website cưới"
            description="Đặt tinh tế ở phần Hộp quà mừng cuối trang để khách ở xa gửi lời chúc và quà mừng."
            checked={registryCfg.showRegistry !== false}
            onChange={(val) => onChangeRegistry({ showRegistry: val })}
          />
          <ToggleRow
            title="Thanh toán nhanh (Seamless Checkout / VietQR)"
            description="Cho phép khách mời quét mã VietQR chuẩn Napas và gửi lời chúc ngay trên trang cưới."
            checked={registryCfg.seamlessCheckout !== false}
            onChange={(val) => onChangeRegistry({ seamlessCheckout: val })}
          />
        </div>
      </SectionCard>

      <SectionCard
        title="Tiền tệ & Địa chỉ nhận quà"
        description="Áp dụng cho danh sách quà tặng vật lý và quỹ mừng cưới."
      >
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Đơn vị tiền tệ hiển thị
            </label>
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
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Địa chỉ nhận quà tặng (Shipping Address)
            </label>
            <textarea
              rows={2}
              value={registryCfg.shippingAddress || ""}
              onChange={(e) => onChangeRegistry({ shippingAddress: e.target.value })}
              placeholder="VD: Số 123 đường ABC, Phường X, Quận Y, TP. Hồ Chí Minh"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            />
          </div>
        </div>
      </SectionCard>

      <AccordionSection
        title="Cài đặt nâng cao"
        description="Hầu hết cặp đôi giữ nguyên thiết lập mặc định."
        defaultOpen={false}
      >
        <ToggleRow
          title="Hỗ trợ khách mời dễ dàng tìm thấy Hộp quà mừng"
          description="Hiển thị liên kết nhanh tới Hộp quà mừng sau khi khách hoàn tất xác nhận tham dự RSVP."
          checked={registryCfg.helpGuestsFindRegistry !== false}
          onChange={(val) => onChangeRegistry({ helpGuestsFindRegistry: val })}
        />
      </AccordionSection>
    </div>
  );
}

export function RsvpTab({ rsvpCfg, onChangeRsvp, onGoRsvpBuilder }) {
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F1A17]">Cài đặt Phản hồi RSVP</h1>
          <p className="mt-1 text-xs text-stone-500">
            Kiểm soát trạng thái mở/đóng RSVP, quyền riêng tư, hạn chót xác nhận và quy tắc khách đi kèm.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoRsvpBuilder}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
        >
          <Gift size={13} />
          Chỉnh sửa câu hỏi RSVP
        </button>
      </div>

      <SectionCard title="Bật / Tắt cổng RSVP">
        <ToggleRow
          title="Hiển thị RSVP trên Website cưới"
          description="Khi tắt, nút RSVP sẽ ẩn khỏi Website và biểu mẫu /rsvp/:slug sẽ ngừng tiếp nhận phản hồi mới."
          badge={rsvpCfg.isRsvpOpen !== false ? "Đang mở" : "Đang đóng"}
          checked={rsvpCfg.isRsvpOpen !== false}
          onChange={(val) => onChangeRsvp({ isRsvpOpen: val })}
        />
      </SectionCard>

      <AccordionSection
        title="Quyền riêng tư (Privacy)"
        description="Kiểm soát đối tượng khách mời được phép xác nhận tham dự."
        defaultOpen={true}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title="Yêu cầu mật khẩu khi xác nhận RSVP"
            description="Khách mời cần nhập đúng mật khẩu sự kiện (hoặc mật khẩu RSVP riêng) trước khi gửi phản hồi."
            checked={Boolean(rsvpCfg.requirePassword)}
            onChange={(val) => onChangeRsvp({ requirePassword: val })}
          />
          {rsvpCfg.requirePassword && (
            <div className="py-3">
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Mật khẩu riêng cho RSVP (để trống nếu dùng chung Mật khẩu sự kiện)
              </label>
              <input
                type="text"
                value={rsvpCfg.rsvpPassword || ""}
                onChange={(e) => onChangeRsvp({ rsvpPassword: e.target.value })}
                placeholder="VD: rsvp2027"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          )}
          <ToggleRow
            title="Chỉ cho phép khách trong Danh sách khách mời (Restrict to Guest List)"
            description="Hệ thống chỉ chấp nhận phản hồi khi họ tên, email hoặc số điện thoại khớp với danh sách khách mời đã tạo."
            checked={Boolean(rsvpCfg.restrictToGuestList)}
            onChange={(val) => onChangeRsvp({ restrictToGuestList: val })}
          />
          <ToggleRow
            title="Cho phép khách mời tự thêm người đi cùng (+1)"
            description="Nếu tắt, trường số người đi cùng trên form RSVP sẽ bị ẩn và cố định bằng 0."
            checked={rsvpCfg.allowPlusOne !== false}
            onChange={(val) => onChangeRsvp({ allowPlusOne: val })}
          />
        </div>
      </AccordionSection>

      <AccordionSection
        title="Hạn chót xác nhận (RSVP Deadline)"
        description="Tự động đóng form RSVP sau ngày đã chọn để bạn kịp chốt số lượng bàn tiệc với nhà hàng."
        defaultOpen={true}
      >
        <div className="space-y-3">
          <ToggleRow
            title="Đặt hạn chót xác nhận tham dự"
            checked={Boolean(rsvpCfg.hasDeadline)}
            onChange={(val) => onChangeRsvp({ hasDeadline: val })}
          />
          {rsvpCfg.hasDeadline && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Ngày chốt danh sách RSVP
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
        title="Cài đặt nâng cao (Advanced)"
        description="Thiết lập email nhắc lịch và báo cáo tổng hợp."
        defaultOpen={false}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title="Tự động nhắc khách mời về thông tin quan trọng của lễ cưới"
            description="Cho phép hệ thống tạo lịch nhắc thông tin giờ tiệc, địa điểm trước ngày cưới."
            checked={rsvpCfg.autoRemindGuests !== false}
            onChange={(val) => onChangeRsvp({ autoRemindGuests: val })}
          />
          <ToggleRow
            title="Gửi email tổng hợp phản hồi RSVP cho cộng tác viên"
            description="Khi tắt, chỉ chủ sở hữu sự kiện nhận được thông báo tổng hợp RSVP."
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
  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-[#1F1A17]">Cài đặt Lưu trú &amp; Đi lại</h1>
          <p className="mt-1 text-xs text-stone-500">
            Tùy chỉnh đơn vị tiền tệ, ngày nhận/trả phòng gợi ý, bố cục hiển thị và mã ưu đãi khách sạn.
          </p>
        </div>
        <button
          type="button"
          onClick={onGoTravel}
          className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE]"
        >
          Quản lý danh sách khách sạn
          <ExternalLink size={12} />
        </button>
      </div>

      <SectionCard title="Tiền tệ & Ngày lưu trú gợi ý">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Tiền tệ hiển thị giá phòng
            </label>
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
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Ngày nhận phòng gợi ý (Check-In)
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
                Ngày trả phòng gợi ý (Check-Out)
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
            title="Đồng bộ ngày gợi ý theo lịch trình ngày cưới"
            checked={travelCfg.syncDatesWithSchedule !== false}
            onChange={(val) => onChangeTravel({ syncDatesWithSchedule: val })}
          />
        </div>
      </SectionCard>

      <SectionCard title="Bố cục & Banner mã ưu đãi nhóm">
        <div className="space-y-4">
          <div>
            <label className="mb-1 block text-xs font-medium text-stone-600">
              Kiểu bố cục trang Lưu trú
            </label>
            <select
              value={travelCfg.layout || "map_and_cards"}
              onChange={(e) => onChangeTravel({ layout: e.target.value })}
              className="w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
            >
              <option value="map_and_cards">Bản đồ &amp; Thẻ khách sạn (Mặc định)</option>
              <option value="cards_only">Chỉ hiển thị danh sách thẻ khách sạn</option>
              <option value="compact_list">Danh sách rút gọn theo khoảng cách</option>
            </select>
          </div>

          <div className="divide-y divide-stone-100">
            <ToggleRow
              title="Nhắc khách mời đặt phòng sớm"
              description="Hiển thị gợi ý đặt phòng sớm ở mục Lưu trú và trong email nhắc lịch."
              checked={travelCfg.remindHotelBooking !== false}
              onChange={(val) => onChangeTravel({ remindHotelBooking: val })}
            />
            <ToggleRow
              title="Hiển thị banner mã ưu đãi nhóm (Group Code)"
              checked={travelCfg.showGroupCodeBanner !== false}
              onChange={(val) => onChangeTravel({ showGroupCodeBanner: val })}
            />
          </div>

          {travelCfg.showGroupCodeBanner !== false && (
            <div>
              <label className="mb-1 block text-xs font-medium text-stone-600">
                Nội dung mã ưu đãi đặt phòng
              </label>
              <input
                type="text"
                value={travelCfg.groupCodeText || ""}
                onChange={(e) => onChangeTravel({ groupCodeText: e.target.value })}
                placeholder="VD: Nhập mã KHANGAN2027 để giảm 15% giá phòng"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#3B52DE]"
              />
            </div>
          )}
        </div>
      </SectionCard>

      <AccordionSection
        title="Hỗ trợ khách tìm chỗ ở & Di chuyển"
        description="Chọn các mục gợi ý phụ hiển thị cho khách ở xa."
        defaultOpen={false}
      >
        <div className="divide-y divide-stone-100">
          <ToggleRow
            title="Gợi ý thêm khách sạn gần sảnh tiệc"
            checked={travelCfg.showMoreHotels !== false}
            onChange={(val) => onChangeTravel({ showMoreHotels: val })}
          />
          <ToggleRow
            title="Hiển thị khu vực lân cận (Neighborhoods)"
            checked={travelCfg.showNeighborhoods !== false}
            onChange={(val) => onChangeTravel({ showNeighborhoods: val })}
          />
          <ToggleRow
            title="Hiển thị dịch vụ thuê xe / đưa đón sân bay"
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
      toast.error("Vui lòng nhập email cộng tác viên");
      return;
    }
    if (!weddingId || String(weddingId).startsWith("local-")) {
      toast.error("Chưa có hồ sơ sự kiện trên máy chủ");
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
      toast.success(`Đã thêm ${added.email} làm cộng tác viên`);
    } catch (error) {
      toast.error(extractApiError(error, "Không thể thêm cộng tác viên").message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemove = async (userId) => {
    try {
      await weddingApi.removeMember(weddingId, userId);
      setCollaborators((prev) => prev.filter((c) => c.userId !== userId));
      toast.info("Đã gỡ quyền cộng tác viên");
    } catch (error) {
      toast.error(extractApiError(error, "Không thể gỡ cộng tác viên").message);
    }
  };

  const ownerEmail = owner?.email || user?.email || "ban@everwedding.vn";
  const ownerName = owner?.full_name || user?.full_name || "Chủ sở hữu sự kiện";

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-[#1F1A17]">Quản trị viên &amp; Cộng tác viên</h1>
        <p className="mt-1 text-xs text-stone-500">
          Mời bạn đời, người thân hai họ hoặc Wedding Planner cùng quản lý sự kiện cưới.
        </p>
      </div>

      <SectionCard title="Chủ sở hữu (Owner)">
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
            Bạn
          </span>
        </div>
      </SectionCard>

      <SectionCard
        title="Danh sách cộng tác viên (Collaborators)"
        description="Người được mời cần đã có tài khoản EverWedding bằng email tương ứng."
      >
        {loading ? (
          <div className="flex justify-center py-6 text-stone-400">
            <Loader2 size={18} className="animate-spin" />
          </div>
        ) : collaborators.length === 0 ? (
          <div className="rounded-xl border border-dashed border-stone-200 bg-stone-50 px-4 py-5 text-center text-xs text-stone-500">
            Chưa có cộng tác viên nào. Nhấn nút bên dưới để mời người thân hoặc bạn đời cùng quản lý.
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
                    {c.role === "viewer" ? "Chỉ xem" : "Biên tập"}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRemove(c.userId)}
                    aria-label={`Gỡ ${c.email}`}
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
                placeholder="Nhập email tài khoản EverWedding..."
                className="flex-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs outline-none focus:border-[#3B52DE]"
                autoFocus
              />
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="editor">Quyền chỉnh sửa</option>
                <option value="viewer">Chỉ xem</option>
              </select>
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowAddForm(false)}
                className="rounded-lg border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-medium text-stone-700"
              >
                Huỷ
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B52DE] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-60"
              >
                <UserPlus size={13} />
                {submitting ? "Đang mời..." : "Thêm cộng tác viên"}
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
            Thêm cộng tác viên
          </button>
        )}
      </SectionCard>
    </div>
  );
}
