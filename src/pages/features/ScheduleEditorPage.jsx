import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Calendar,
  CalendarPlus,
  ChevronRight,
  Download,
  ExternalLink,
  MapPin,
  Monitor,
  Plus,
  Search,
  Share2,
  Smartphone,
  Trash2,
} from "lucide-react";
import { LanguageSwitcher, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { CLOUD_ASSETS } from "../../constants/cloudAssets";
import { useLanguage } from "../../hooks/useLanguage";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  buildGoogleCalendarUrl,
  downloadIcsFile,
} from "../../utils/calendarIcs";
import { buildPublicWeddingUrl } from "../../utils/weddingHelpers";

const galleryCeremony = CLOUD_ASSETS.GALLERY_CEREMONY;

const DEFAULT_EVENTS = [
  {
    id: "ev1",
    day: "Trước ngày cưới",
    title: "Tổng duyệt nghi thức lễ (Rehearsal)",
    time: "16:00 - 17:00",
    venue: "Sảnh Hoa Mai - TP. Hồ Chí Minh",
    dresscode: "Trang phục lịch sự",
    description:
      "Buổi tổng duyệt ngắn cùng gia đình và dàn phù dâu, phù rể để mọi thứ diễn ra suôn sẻ.",
    audience: "Tất cả khách",
  },
  {
    id: "ev2",
    day: "Trước ngày cưới",
    title: "Tiệc tối thân mật (Rehearsal Dinner)",
    time: "18:30 - 20:30",
    venue: "Nhà hàng Riverside",
    dresscode: "Cocktail / Smart Casual",
    description:
      "Bữa tối ấm cúng chào đón bạn bè và người thân từ xa tới chung vui.",
    audience: "Gia đình & Bạn thân",
  },
  {
    id: "ev3",
    day: "Ngày cưới chính thức",
    title: "Đón khách & Chụp ảnh lưu niệm",
    time: "17:30 - 18:30",
    venue: "Sảnh Hoa Mai - TP. Hồ Chí Minh",
    dresscode: "Trắng / Be / Pastel",
    description:
      "Check-in tại sảnh hoa, thưởng thức tiệc nhẹ và lưu giữ khoảnh khắc cùng cô dâu chú rể.",
    audience: "Tất cả khách",
  },
  {
    id: "ev4",
    day: "Ngày cưới chính thức",
    title: "Lễ Thành Hôn & Tiệc tối",
    time: "18:30 - 21:30",
    venue: "Sảnh Hoa Mai - TP. Hồ Chí Minh",
    dresscode: "Lịch sự / Dạ tiệc",
    description:
      "Nghi thức trao nhẫn, cắt bánh kem, nâng ly chúc mừng và giao lưu âm nhạc.",
    audience: "Tất cả khách",
  },
  {
    id: "ev5",
    day: "Sau ngày cưới",
    title: "Cà phê sáng chia tay (Post-Wedding Brunch)",
    time: "09:30 - 11:00",
    venue: "Sẽ thông báo sau",
    dresscode: "Thoải mái",
    description:
      "Gặp gỡ nhẹ nhàng trước khi mọi người quay trở lại thành phố.",
    audience: "Tất cả khách",
  },
];

const DAY_GROUP_OPTIONS = [
  { value: "Trước ngày cưới", labelVi: "Trước ngày cưới", labelEn: "Before Wedding Day" },
  { value: "Ngày cưới chính thức", labelVi: "Ngày cưới chính thức", labelEn: "Wedding Day" },
  { value: "Sau ngày cưới", labelVi: "Sau ngày cưới", labelEn: "After Wedding Day" },
  { value: "Chưa chốt ngày", labelVi: "Chưa chốt ngày", labelEn: "Date TBD" },
];

export default function ScheduleEditorPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const coupleNames = (wedding?.title || "EverWedding").normalize("NFC");
  const publicSiteUrl = buildPublicWeddingUrl(wedding?.slug);

  const { data: webConfig, saveSection } = useWeddingFeature(
    wedding,
    "website_config",
    {
      scheduleLayout: "timeline",
      scheduleEvents: DEFAULT_EVENTS,
    }
  );

  const layout = webConfig?.scheduleLayout || "timeline";
  const rawScheduleEvents = webConfig?.scheduleEvents;
  const events = useMemo(
    () =>
      Array.isArray(rawScheduleEvents) && rawScheduleEvents.length > 0
        ? rawScheduleEvents
        : DEFAULT_EVENTS,
    [rawScheduleEvents]
  );

  const [device, setDevice] = useState("desktop");
  const [search, setSearch] = useState("");
  const [editingId, setEditingId] = useState(null);

  const editingEvent = events.find((e) => e.id === editingId) || null;

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q
      ? events.filter(
          (e) =>
            e.title.toLowerCase().includes(q) ||
            (e.venue || "").toLowerCase().includes(q)
        )
      : events;
  }, [events, search]);

  const groupedEvents = useMemo(() => {
    const groups = new Map();
    for (const ev of filteredEvents) {
      const day = ev.day || "Ngày cưới chính thức";
      if (!groups.has(day)) groups.set(day, []);
      groups.get(day).push(ev);
    }
    return Array.from(groups.entries());
  }, [filteredEvents]);

  const getDayLabel = (dayVal) => {
    const found = DAY_GROUP_OPTIONS.find((item) => item.value === dayVal);
    if (!found) return dayVal;
    return isEnglish ? found.labelEn : found.labelVi;
  };

  const handleAddEvent = () => {
    const newEv = {
      id: `ev-${Date.now()}`,
      day: "Ngày cưới chính thức",
      title: t("Sự kiện mới", "New Event"),
      time: "19:00 - 20:00",
      venue: wedding?.venue_name || "Sảnh Hoa Mai - TP. Hồ Chí Minh",
      dresscode: t("Tự chọn", "Smart Casual"),
      description: t(
        "Mô tả ngắn gọn về hoạt động này.",
        "Short description for this wedding milestone."
      ),
      audience: t("Tất cả khách", "All Guests"),
    };
    saveSection({ scheduleEvents: [...events, newEv] });
    setEditingId(newEv.id);
    toast.success(
      t("Đã thêm sự kiện mới vào lịch trình", "Added new event to schedule")
    );
  };

  const handleUpdateEvent = (id, patch) => {
    saveSection({
      scheduleEvents: events.map((ev) =>
        ev.id === id ? { ...ev, ...patch } : ev
      ),
    });
  };

  const handleDeleteEvent = (id) => {
    saveSection({
      scheduleEvents: events.filter((ev) => ev.id !== id),
    });
    if (editingId === id) setEditingId(null);
    toast.info(
      t("Đã xóa sự kiện khỏi lịch trình", "Removed event from schedule")
    );
  };

  const handleExportAllIcs = () => {
    downloadIcsFile({
      events,
      wedding,
      coupleNames,
      siteUrl: publicSiteUrl,
    });
    toast.success(
      t(
        `Đã xuất file lịch .ics gồm ${events.length} sự kiện (tương thích Google / Apple Calendar)!`,
        `Exported .ics calendar with ${events.length} events (Google / Apple Calendar ready)!`
      )
    );
  };

  const handleExportSingleIcs = (ev) => {
    downloadIcsFile({
      events: [ev],
      wedding,
      coupleNames,
      siteUrl: publicSiteUrl,
      filename: `${wedding?.slug || "everwedding"}-${ev.id}.ics`,
    });
    toast.success(
      t(
        `Đã tải file .ics cho "${ev.title}"`,
        `Downloaded .ics file for "${ev.title}"`
      )
    );
  };

  const handleCopyShareLink = () => {
    navigator.clipboard?.writeText(publicSiteUrl);
    toast.success(
      t(
        "Đã sao chép đường dẫn website cưới (đã tích hợp thẻ Open Graph Zalo/Messenger)!",
        "Copied public wedding link (Open Graph ready for Zalo/Messenger)!"
      )
    );
  };

  return (
    <div className="flex min-h-screen flex-col bg-white text-[#1F1A17] font-sans antialiased">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-stone-200 bg-white shadow-2xs">
        <div className="mx-auto w-full max-w-[1440px] min-h-14 flex flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-10 py-2">
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <button
              type="button"
              onClick={() =>
                navigate(ROUTE_PATHS.EVENT_HUB, { state: { wedding } })
              }
              className="inline-flex items-center gap-1.5 rounded-full px-2.5 sm:px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 hover:text-black transition cursor-pointer shrink-0"
              title={t("Quay lại Trung tâm sự kiện", "Back to Event Hub")}
            >
              <ArrowLeft size={15} />
              <span className="hidden sm:inline">
                {t("Trung tâm sự kiện", "Event Hub")}
              </span>
            </button>
            <span className="hidden sm:block h-4 w-px bg-stone-200 shrink-0" />
            <div className="flex items-center gap-1.5 min-w-0">
              <span className="hidden md:inline font-display italic font-bold text-lg text-[#1F1A17] shrink-0">
                .EverWedding
              </span>
              <span className="hidden md:inline text-stone-300 shrink-0">|</span>
              <h1 className="text-xs sm:text-sm font-semibold text-[#1F1A17] truncate">
                {t("Lịch trình ngày cưới", "Wedding Schedule")}
              </h1>
            </div>
            <span className="hidden md:inline-block rounded-md border border-stone-300 px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-stone-500 uppercase shrink-0">
              {t("LỊCH TRÌNH+", "SCHEDULE+")}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <LanguageSwitcher />

            <button
              type="button"
              onClick={handleCopyShareLink}
              className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
              title={t(
                "Sao chép link website cưới (hỗ trợ preview Open Graph Zalo/Messenger)",
                "Copy public website URL (Open Graph ready)"
              )}
            >
              <Share2 size={13} />
              <span>{t("Chia sẻ OG", "Share OG")}</span>
            </button>

            <button
              type="button"
              onClick={handleExportAllIcs}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2F43C2] transition shadow-xs cursor-pointer"
            >
              <Download size={13} />
              <span>{t("Xuất lịch .ics", "Export .ics")}</span>
            </button>

            <div className="flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5">
              <button
                type="button"
                onClick={() => setDevice("desktop")}
                aria-label="Desktop"
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  device === "desktop"
                    ? "bg-white text-[#3B52DE] shadow-2xs"
                    : "text-stone-500"
                }`}
              >
                <Monitor size={15} />
              </button>
              <button
                type="button"
                onClick={() => setDevice("mobile")}
                aria-label="Mobile"
                className={`rounded-md px-2.5 py-1 cursor-pointer ${
                  device === "mobile"
                    ? "bg-white text-[#3B52DE] shadow-2xs"
                    : "text-stone-500"
                }`}
              >
                <Smartphone size={15} />
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Split Editor */}
      <div className="flex flex-1 flex-col lg:flex-row items-stretch lg:items-start">
        {/* Left Sidebar */}
        <aside className="lg:sticky lg:top-14 flex lg:h-[calc(100vh-3.5rem)] w-full lg:w-88 shrink-0 flex-col border-b lg:border-b-0 lg:border-r border-stone-200 bg-white">
          <div className="border-b border-stone-100 px-5 py-3.5 text-xs font-medium text-stone-500">
            Website / {t("Các trang", "Pages")} /{" "}
            <span className="font-semibold text-[#1F1A17]">
              {t("Lịch trình", "Schedule")}
            </span>
          </div>

          <div className="flex-1 space-y-4 overflow-y-auto p-5">
            {editingEvent ? (
              <div className="space-y-3">
                <button
                  type="button"
                  onClick={() => setEditingId(null)}
                  className="text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  ‹ {t("Quay lại danh sách sự kiện", "Back to events list")}
                </button>
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-[#1F1A17]">
                    {t("Chỉnh sửa sự kiện", "Edit Event")}
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleDeleteEvent(editingEvent.id)}
                    className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                    title={t("Xóa sự kiện", "Delete event")}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Tên sự kiện", "Event Title")}
                  </label>
                  <input
                    type="text"
                    value={editingEvent.title}
                    onChange={(e) =>
                      handleUpdateEvent(editingEvent.id, {
                        title: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Nhóm ngày", "Day Group")}
                  </label>
                  <select
                    value={editingEvent.day}
                    onChange={(e) =>
                      handleUpdateEvent(editingEvent.id, {
                        day: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                  >
                    {DAY_GROUP_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {isEnglish ? opt.labelEn : opt.labelVi}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="text-[11px] font-semibold text-stone-700">
                      {t("Khung giờ", "Time Range")}
                    </label>
                    <input
                      type="text"
                      value={editingEvent.time}
                      onChange={(e) =>
                        handleUpdateEvent(editingEvent.id, {
                          time: e.target.value,
                        })
                      }
                      placeholder="18:30 - 21:30"
                      className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <div>
                    <label className="text-[11px] font-semibold text-stone-700">
                      {t("Trang phục", "Dress Code")}
                    </label>
                    <input
                      type="text"
                      value={editingEvent.dresscode || ""}
                      onChange={(e) =>
                        handleUpdateEvent(editingEvent.id, {
                          dresscode: e.target.value,
                        })
                      }
                      className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Địa điểm", "Venue")}
                  </label>
                  <input
                    type="text"
                    value={editingEvent.venue || ""}
                    onChange={(e) =>
                      handleUpdateEvent(editingEvent.id, {
                        venue: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Đối tượng khách mời", "Audience")}
                  </label>
                  <input
                    type="text"
                    value={editingEvent.audience || ""}
                    onChange={(e) =>
                      handleUpdateEvent(editingEvent.id, {
                        audience: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Mô tả chi tiết", "Description")}
                  </label>
                  <textarea
                    rows={3}
                    value={editingEvent.description || ""}
                    onChange={(e) =>
                      handleUpdateEvent(editingEvent.id, {
                        description: e.target.value,
                      })
                    }
                    className="mt-1 w-full rounded-xl border border-stone-200 p-3 text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>

                {/* Xuất nhanh 1 sự kiện sang .ics / Google Calendar */}
                <div className="pt-2 border-t border-stone-100 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => handleExportSingleIcs(editingEvent)}
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] cursor-pointer"
                  >
                    <Download size={12} /> {t("Tải .ics mục này", "Download .ics")}
                  </button>
                  <a
                    href={buildGoogleCalendarUrl({
                      event: editingEvent,
                      wedding,
                      coupleNames,
                      siteUrl: publicSiteUrl,
                    })}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-[11px] font-semibold text-[#3B52DE] hover:bg-indigo-50"
                  >
                    <CalendarPlus size={12} /> Google Calendar
                  </a>
                </div>
              </div>
            ) : (
              <>
                <div>
                  <label className="text-[11px] font-semibold text-stone-700">
                    {t("Bố cục hiển thị (Layout)", "Display Layout")}
                  </label>
                  <select
                    value={layout}
                    onChange={(e) =>
                      saveSection({ scheduleLayout: e.target.value })
                    }
                    className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-semibold outline-none focus:border-[#3B52DE]"
                  >
                    <option value="timeline">
                      {t("Dòng thời gian (Timeline)", "Timeline")}
                    </option>
                    <option value="cards">
                      {t("Thẻ sự kiện (Cards)", "Event Cards")}
                    </option>
                  </select>
                </div>

                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Search
                      size={13}
                      className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
                    />
                    <input
                      type="text"
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      placeholder={t("Lọc sự kiện...", "Filter events...")}
                      className="w-full rounded-full border border-stone-200 bg-stone-50 py-1.5 pr-3 pl-8 text-xs outline-none focus:border-[#3B52DE]"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleAddEvent}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#1F1A17] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#3B52DE] cursor-pointer"
                  >
                    <Plus size={13} /> {t("Thêm mới", "Add")}
                  </button>
                </div>

                <div className="space-y-5">
                  {groupedEvents.map(([day, items]) => (
                    <div key={day}>
                      <p className="mb-2 text-xs font-bold text-[#1F1A17]">
                        {getDayLabel(day)}
                      </p>
                      <div className="divide-y divide-stone-100 rounded-xl border border-stone-200">
                        {items.map((ev) => (
                          <button
                            key={ev.id}
                            type="button"
                            onClick={() => setEditingId(ev.id)}
                            className="flex w-full items-center justify-between px-3.5 py-3 text-left transition hover:bg-stone-50 cursor-pointer"
                          >
                            <div>
                              <p className="text-xs font-bold text-[#1F1A17]">
                                {ev.title}
                              </p>
                              <p className="mt-0.5 text-[11px] text-stone-500">
                                {ev.time}
                              </p>
                              {ev.audience && (
                                <span className="mt-1.5 inline-block rounded-full bg-[#F3F0EA] px-2 py-0.5 text-[10px] font-medium text-stone-700">
                                  {ev.audience}
                                </span>
                              )}
                            </div>
                            <ChevronRight
                              size={15}
                              className="shrink-0 text-stone-400"
                            />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>

          <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50 px-5 py-3 text-xs">
            <span className="text-[11px] text-stone-500">
              {t("Tự động đồng bộ Neon DB", "Auto-synced to Neon DB")}
            </span>
            <button
              type="button"
              onClick={() =>
                toast.success(
                  t("Đã lưu lịch trình lên Neon DB", "Schedule saved to Neon DB")
                )
              }
              className="rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#3B52DE] cursor-pointer"
            >
              {t("Lưu", "Save")}
            </button>
          </div>
        </aside>

        {/* Right Live Preview */}
        <section
          className="min-h-[calc(100vh-3.5rem)] min-w-0 flex-1 px-4 sm:px-8 py-4 sm:py-0"
          style={{
            background:
              "repeating-linear-gradient(180deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 2px, transparent 2px, transparent 10px), linear-gradient(135deg, #563C28 0%, #3E2A1B 50%, #4E3725 100%)",
          }}
        >
          <div
            className={`mx-auto min-h-full bg-[#E7E5E4] text-[#1F1A17] shadow-2xl transition-all ${
              device === "mobile" ? "max-w-[375px]" : "max-w-[740px]"
            }`}
          >
            <img
              src={galleryCeremony}
              alt="Schedule cover"
              className="h-52 w-full object-cover"
            />
            <div className="px-6 py-8">
              <div className="text-center space-y-2">
                <h2 className="font-display text-3xl font-semibold">
                  {t("Lịch trình ngày cưới", "Wedding Schedule")}
                </h2>
                <p className="text-xs text-stone-600">{coupleNames}</p>
                <div className="pt-1 flex flex-wrap justify-center gap-2">
                  <button
                    type="button"
                    onClick={handleExportAllIcs}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#3B52DE] transition cursor-pointer"
                  >
                    <Download size={12} />
                    {t("Tải toàn bộ lịch (.ics)", "Download All (.ics)")}
                  </button>
                </div>
              </div>

              <div className="mt-8 space-y-8">
                {groupedEvents.map(([day, items]) => (
                  <div key={day}>
                    <p className="text-[10px] font-bold tracking-[0.2em] text-stone-500 uppercase">
                      {getDayLabel(day)}
                    </p>
                    <div
                      className={
                        layout === "cards"
                          ? "mt-3 space-y-3"
                          : "mt-3 space-y-5 border-l border-[#1F1A17]/20 pl-5"
                      }
                    >
                      {items.map((ev) => (
                        <div
                          key={ev.id}
                          onClick={() => setEditingId(ev.id)}
                          className={`relative cursor-pointer transition ${
                            layout === "cards"
                              ? "rounded-2xl bg-white/85 p-4 shadow-2xs hover:bg-white"
                              : "hover:opacity-90"
                          }`}
                        >
                          {layout !== "cards" && (
                            <span className="absolute top-1.5 -left-[25px] h-2.5 w-2.5 rounded-full border-2 border-stone-200 bg-[#5D4532]" />
                          )}
                          <p className="text-[10px] font-semibold text-stone-500">
                            {ev.time}
                          </p>
                          <h3 className="mt-0.5 text-base font-bold">
                            {ev.title}
                          </h3>
                          <p className="mt-1 flex items-center gap-1 text-[11px] text-stone-700">
                            <MapPin size={11} /> {ev.venue}
                          </p>
                          {ev.dresscode && (
                            <p className="mt-0.5 text-[11px] text-stone-500">
                              {t("Trang phục:", "Dress code:")} {ev.dresscode}
                            </p>
                          )}
                          <p className="mt-2 text-xs leading-relaxed text-[#4A3A2B]">
                            {ev.description}
                          </p>

                          <div
                            className="mt-3 flex flex-wrap items-center gap-3 text-[10px] font-semibold tracking-wider text-[#5D4532] uppercase"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <a
                              href={buildGoogleCalendarUrl({
                                event: ev,
                                wedding,
                                coupleNames,
                                siteUrl: publicSiteUrl,
                              })}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 hover:text-[#3B52DE] hover:underline"
                            >
                              <Calendar size={11} />{" "}
                              {t("Thêm Google Calendar", "Add to Google Calendar")}
                            </a>
                            <button
                              type="button"
                              onClick={() => handleExportSingleIcs(ev)}
                              className="inline-flex items-center gap-1 hover:text-[#3B52DE] hover:underline cursor-pointer uppercase"
                            >
                              <Download size={11} /> {t("Tải .ics", "Save .ics")}
                            </button>
                            {ev.venue && (
                              <a
                                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(ev.venue)}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-1 hover:text-[#3B52DE] hover:underline"
                              >
                                <ExternalLink size={11} />{" "}
                                {t("Chỉ đường", "Directions")}
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
