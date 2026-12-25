import { useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  BedDouble,
  Building2,
  Bus,
  Car,
  Check,
  Clock,
  Compass,
  Copy,
  Edit3,
  ExternalLink,
  Heart,
  Info,
  MapPin,
  MessageSquare,
  Navigation,
  Phone,
  Plane,
  Plus,
  Share2,
  Sparkles,
  Star,
  Trash2,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { CLOUD_ASSETS } from "../../constants/cloudAssets";
import { useLanguage } from "../../hooks/useLanguage";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  INITIAL_HOTELS,
  INITIAL_LOCAL_GUIDES,
  INITIAL_SHUTTLES,
} from "./travel/constants";
import { buildPublicWeddingUrl } from "../../utils/weddingHelpers";

const heroWedding = CLOUD_ASSETS.HERO_WEDDING;

export default function TravelPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const venueName =
    wedding?.venue_name || "Sảnh Hoa Mai - Trung tâm Hội nghị White Palace";
  const venueAddress =
    wedding?.venue_address ||
    "194 Hoàng Văn Thụ, Phường 9, Phú Nhuận, TP. Hồ Chí Minh";

  const { data: travelData, saveSection } = useWeddingFeature(
    wedding,
    "travel_config",
    {
      hotels: INITIAL_HOTELS,
      shuttles: INITIAL_SHUTTLES,
      promoCode: "EVERWED20",
      guestNote:
        "Tụi mình đã làm việc và giữ khối phòng ưu đãi riêng giảm đến 20% cho khách tham dự tiệc cưới. Quý khách ở xa hãy đọc mã EVERWED20 hoặc đặt qua link bên dưới để nhận giá tốt nhất nhé!",
    }
  );

  const promoCode = travelData?.promoCode || "EVERWED20";
  const rawHotels = travelData?.hotels;
  const rawShuttles = travelData?.shuttles;
  const hotels = useMemo(
    () => (Array.isArray(rawHotels) && rawHotels.length > 0 ? rawHotels : INITIAL_HOTELS),
    [rawHotels]
  );
  const shuttles = useMemo(
    () => (Array.isArray(rawShuttles) ? rawShuttles : INITIAL_SHUTTLES),
    [rawShuttles]
  );
  const guestNote = travelData?.guestNote || "";

  const [activeTab, setActiveTab] = useState(
    location.state?.initialTab || "hotels"
  );
  const [starFilter, setStarFilter] = useState("all");

  // Modal States
  const [isAddHotelOpen, setIsAddHotelOpen] = useState(false);
  const [editingHotel, setEditingHotel] = useState(null);
  const [hotelForm, setHotelForm] = useState({
    name: "",
    stars: 5,
    distance: "",
    address: "",
    price: "",
    originalPrice: "",
    code: promoCode,
    phone: "",
    isHostHotel: false,
    bookingUrl: "",
    amenitiesText: "Bữa sáng buffet, Hồ bơi, Gần sảnh tiệc",
  });

  const [isAddShuttleOpen, setIsAddShuttleOpen] = useState(false);
  const [shuttleForm, setShuttleForm] = useState({
    route: "",
    type: "Limousine 16 chỗ",
    departureTimes: "",
    pickupLocation: "",
    driverInfo: "",
    note: "",
  });

  const [isEditNoteOpen, setIsEditNoteOpen] = useState(false);
  const [noteDraft, setNoteDraft] = useState(guestNote);
  const [promoDraft, setPromoDraft] = useState(promoCode);

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(t(`Đã sao chép ${label}`, `Copied ${label}`));
  };

  const filteredHotels = useMemo(() => {
    if (starFilter === "all") return hotels;
    if (starFilter === "host") return hotels.filter((h) => h.isHostHotel);
    if (starFilter === "5star") return hotels.filter((h) => Number(h.stars) === 5);
    if (starFilter === "4star") return hotels.filter((h) => Number(h.stars) === 4);
    if (starFilter === "near") {
      return hotels.filter(
        (h) => (h.distance || "").includes("m") || (h.distance || "").includes("0.")
      );
    }
    return hotels;
  }, [hotels, starFilter]);

  const handleOpenAddHotel = () => {
    setEditingHotel(null);
    setHotelForm({
      name: "",
      stars: 5,
      distance: "",
      address: "",
      price: "",
      originalPrice: "",
      code: promoCode,
      phone: "",
      isHostHotel: false,
      bookingUrl: "",
      amenitiesText: "Bữa sáng buffet, Hồ bơi, Check-in sớm",
    });
    setIsAddHotelOpen(true);
  };

  const handleOpenEditHotel = (h) => {
    setEditingHotel(h);
    setHotelForm({
      name: h.name,
      stars: h.stars || 5,
      distance: h.distance || "",
      address: h.address || "",
      price: h.price || "",
      originalPrice: h.originalPrice || "",
      code: h.code || promoCode,
      phone: h.phone || "",
      isHostHotel: Boolean(h.isHostHotel),
      bookingUrl: h.bookingUrl || "",
      amenitiesText: (h.amenities || []).join(", "),
    });
    setIsAddHotelOpen(true);
  };

  const handleSaveHotel = (e) => {
    e.preventDefault();
    if (!hotelForm.name.trim()) return;

    const amenitiesList = hotelForm.amenitiesText
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const newHotel = {
      id: editingHotel ? editingHotel.id : `h-${Date.now()}`,
      name: hotelForm.name.trim(),
      stars: Number(hotelForm.stars) || 5,
      distance: hotelForm.distance.trim() || t("Gần sảnh tiệc", "Near venue"),
      address: hotelForm.address.trim() || venueAddress,
      price:
        hotelForm.price.trim() ||
        t("Liên hệ nhận giá ưu đãi", "Contact for wedding rate"),
      originalPrice: hotelForm.originalPrice.trim() || "",
      code: hotelForm.code.trim() || promoCode,
      phone: hotelForm.phone.trim() || "",
      isHostHotel: Boolean(hotelForm.isHostHotel),
      rating: editingHotel?.rating || "9.2",
      reviewCount: editingHotel?.reviewCount || 120,
      amenities:
        amenitiesList.length > 0
          ? amenitiesList
          : [t("Bữa sáng", "Breakfast"), t("Wi-Fi miễn phí", "Free Wi-Fi")],
      image: editingHotel?.image || heroWedding,
      bookingUrl: hotelForm.bookingUrl.trim() || "",
    };

    const nextHotels = editingHotel
      ? hotels.map((h) => (h.id === editingHotel.id ? newHotel : h))
      : [newHotel, ...hotels];

    saveSection({ hotels: nextHotels });
    toast.success(
      editingHotel
        ? t("Đã cập nhật thông tin khách sạn", "Updated hotel details")
        : t("Đã thêm khách sạn gợi ý mới", "Added new recommended hotel")
    );
    setIsAddHotelOpen(false);
  };

  const handleDeleteHotel = (id) => {
    const nextHotels = hotels.filter((h) => h.id !== id);
    saveSection({ hotels: nextHotels });
    toast.info(t("Đã xóa khách sạn khỏi danh sách", "Removed hotel"));
  };

  const handleSaveShuttle = (e) => {
    e.preventDefault();
    if (!shuttleForm.route.trim()) return;

    const newShuttle = {
      id: `sh-${Date.now()}`,
      route: shuttleForm.route.trim(),
      type: shuttleForm.type.trim() || "Xe 16 chỗ",
      departureTimes:
        shuttleForm.departureTimes.trim() || t("Theo thông báo", "TBA"),
      pickupLocation:
        shuttleForm.pickupLocation.trim() ||
        t("Điểm đón trung tâm", "Central pickup"),
      driverInfo: shuttleForm.driverInfo.trim() || t("Đang cập nhật", "TBA"),
      note:
        shuttleForm.note.trim() ||
        t("Xe đưa đón miễn phí dành cho khách mời.", "Complimentary guest shuttle."),
      status: t("Đang mở đăng ký", "Open"),
    };

    saveSection({ shuttles: [...shuttles, newShuttle] });
    toast.success(t("Đã thêm tuyến xe đưa đón khách mời", "Added shuttle route"));
    setIsAddShuttleOpen(false);
    setShuttleForm({
      route: "",
      type: "Limousine 16 chỗ",
      departureTimes: "",
      pickupLocation: "",
      driverInfo: "",
      note: "",
    });
  };

  const handleDeleteShuttle = (id) => {
    const next = shuttles.filter((s) => s.id !== id);
    saveSection({ shuttles: next });
    toast.info(t("Đã xóa tuyến xe đưa đón", "Removed shuttle route"));
  };

  return (
    <FeatureShell
      title={t("Cẩm nang Lưu trú & Đi lại", "Travel & Accommodations")}
      subtitle={`${t("Địa điểm tiệc cưới:", "Wedding Venue:")} ${venueName}`}
      wedding={wedding}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              navigate(ROUTE_PATHS.MESSAGING, {
                state: { wedding, draftType: "accommodations" },
              })
            }
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition cursor-pointer"
          >
            <MessageSquare size={13} className="text-[#3B52DE]" />{" "}
            {t("Gửi khảo sát nơi ở", "Survey Guests")}
          </button>
          <button
            type="button"
            onClick={() =>
              handleCopy(
                buildPublicWeddingUrl(wedding?.slug),
                t("link cẩm nang cưới", "wedding travel guide link")
              )
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition cursor-pointer"
          >
            <Share2 size={13} /> {t("Chia sẻ", "Share")}
          </button>
          <button
            type="button"
            onClick={handleOpenAddHotel}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs cursor-pointer active:scale-95"
          >
            <Plus size={14} /> {t("Thêm khách sạn", "Add Hotel")}
          </button>
        </div>
      }
    >
      {/* HERO OVERVIEW */}
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold tracking-wider text-stone-700 uppercase">
                <MapPin size={13} className="text-rose-500" />{" "}
                {t("Địa điểm tổ chức hôn lễ", "Wedding Venue")}
              </span>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${venueName} ${venueAddress}`)}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B52DE] hover:underline"
              >
                <span>{t("Mở Google Maps", "Open Google Maps")}</span>
                <ExternalLink size={12} />
              </a>
            </div>

            <h2 className="mt-4 text-xl sm:text-2xl font-bold tracking-tight text-[#1F1A17]">
              {venueName}
            </h2>
            <p className="mt-1.5 text-xs sm:text-sm text-stone-600">
              {venueAddress}
            </p>

            <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-stone-100 pt-4 text-xs">
              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Plane size={15} />
                </div>
                <div>
                  <p className="text-[10px] text-stone-400">
                    {t("Từ sân bay", "From Airport")}
                  </p>
                  <p className="font-semibold text-[#1F1A17]">
                    {t("25 phút taxi", "25 min by taxi")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <div className="h-8 w-8 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Car size={15} />
                </div>
                <div>
                  <p className="text-[10px] text-stone-400">
                    {t("Bãi đỗ xe", "Parking")}
                  </p>
                  <p className="font-semibold text-emerald-700">
                    {t("Miễn phí 100%", "100% Free")}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 col-span-2 sm:col-span-1">
                <div className="h-8 w-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Bus size={15} />
                </div>
                <div>
                  <p className="text-[10px] text-stone-400">
                    {t("Xe đưa đón", "Guest Shuttle")}
                  </p>
                  <p className="font-semibold text-[#1F1A17]">
                    {shuttles.length} {t("tuyến", "routes")}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-stone-100">
            <button
              type="button"
              onClick={() =>
                handleCopy(
                  `${venueName}, ${venueAddress}`,
                  t("địa chỉ sảnh tiệc", "venue address")
                )
              }
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              <Copy size={13} /> {t("Sao chép địa chỉ", "Copy Address")}
            </button>
            <a
              href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${venueName} ${venueAddress}`)}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 hover:bg-stone-100 transition"
            >
              <Navigation size={13} /> {t("Chỉ đường Google Maps", "Get Directions")}
            </a>
          </div>
        </div>

        {/* Wedding Room Block */}
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-stone-50/70 p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-[10px] font-bold text-amber-900 uppercase tracking-wider">
                <Sparkles size={12} className="text-amber-600" />{" "}
                {t("Khối phòng ưu đãi 20%", "20% Wedding Room Block")}
              </span>
              <button
                type="button"
                onClick={() => {
                  setNoteDraft(guestNote);
                  setPromoDraft(promoCode);
                  setIsEditNoteOpen(true);
                }}
                className="text-xs font-semibold text-[#3B52DE] hover:underline inline-flex items-center gap-1 cursor-pointer"
              >
                <Edit3 size={12} /> {t("Chỉnh sửa", "Edit")}
              </button>
            </div>

            <div>
              <p className="text-xs text-stone-500 font-medium">
                {t("Mã đặt phòng đặc quyền tiệc cưới", "Wedding Group Promo Code")}
              </p>
              <div className="mt-1.5 flex items-center gap-2">
                <span className="rounded-2xl border-2 border-dashed border-stone-300 bg-white px-4 py-2 font-mono text-base sm:text-lg font-bold tracking-wider text-[#1F1A17]">
                  {promoCode}
                </span>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(promoCode, t("mã ưu đãi", "promo code"))
                  }
                  className="rounded-xl bg-[#1F1A17] p-2.5 text-white hover:bg-stone-800 transition cursor-pointer"
                  title={t("Sao chép mã ưu đãi", "Copy promo code")}
                >
                  <Copy size={16} />
                </button>
              </div>
            </div>

            <p className="text-xs leading-relaxed text-stone-600 bg-white/80 p-3.5 rounded-2xl border border-stone-200/60">
              “{guestNote}”
            </p>
          </div>

          <div className="mt-5 pt-3 border-t border-stone-200/60 flex items-center justify-between text-xs text-stone-500">
            <span>{t("Hạn áp dụng: Trước 7 ngày", "Valid until 7 days prior")}</span>
            <span className="font-semibold text-emerald-700">
              {t("Tiết kiệm 400k – 800k/đêm", "Save 400k – 800k/night")}
            </span>
          </div>
        </div>
      </div>

      {/* TAB NAVIGATION */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex flex-wrap gap-1.5 sm:gap-2">
          {[
            {
              key: "hotels",
              label: t("Nơi lưu trú & Khách sạn", "Hotels & Stay"),
              count: hotels.length,
              icon: Building2,
            },
            {
              key: "shuttles",
              label: t("Xe đưa đón & Lộ trình", "Shuttles & Transport"),
              count: shuttles.length,
              icon: Bus,
            },
            {
              key: "guides",
              label: t("Ẩm thực & Điểm đến", "Local Guides"),
              count: INITIAL_LOCAL_GUIDES.length,
              icon: Compass,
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
                <span
                  className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                    active ? "bg-white/20 text-white" : "bg-stone-200 text-stone-700"
                  }`}
                >
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        {activeTab === "hotels" && (
          <div className="flex items-center gap-1.5 text-xs">
            <span className="text-stone-400 text-[11px] font-medium hidden sm:inline">
              {t("Lọc:", "Filter:")}
            </span>
            {[
              { key: "all", label: t("Tất cả", "All") },
              { key: "host", label: t("Khách sạn chính", "Host Hotel") },
              { key: "5star", label: t("5 sao", "5-Star") },
              { key: "4star", label: t("4 sao", "4-Star") },
              { key: "near", label: t("Gần nhất", "Nearest") },
            ].map((f) => (
              <button
                key={f.key}
                type="button"
                onClick={() => setStarFilter(f.key)}
                className={`rounded-full px-3 py-1 text-[11px] font-semibold transition cursor-pointer ${
                  starFilter === f.key
                    ? "bg-stone-200 text-[#1F1A17]"
                    : "text-stone-500 hover:bg-stone-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* TAB 1: HOTELS */}
      {activeTab === "hotels" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {filteredHotels.map((h) => (
              <div
                key={h.id}
                className="group flex flex-col justify-between rounded-3xl border border-stone-200 bg-white overflow-hidden shadow-2xs hover:shadow-md transition-all duration-200"
              >
                <div className="relative h-44 w-full bg-stone-100 overflow-hidden">
                  <img
                    src={h.image || heroWedding}
                    alt={h.name}
                    className="h-full w-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

                  {h.isHostHotel && (
                    <div className="absolute top-3 left-3 rounded-full bg-amber-400 text-stone-950 px-2.5 py-0.5 text-[10px] font-bold shadow-xs flex items-center gap-1 uppercase tracking-wider">
                      <Heart size={10} className="fill-current" />{" "}
                      {t("Nơi CD-CR ở", "Couple's Hotel")}
                    </div>
                  )}

                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between text-white text-xs">
                    <span className="flex items-center gap-1">
                      {Array.from({ length: h.stars || 5 }).map((_, i) => (
                        <Star
                          key={i}
                          size={13}
                          className="fill-amber-400 text-amber-400"
                        />
                      ))}
                    </span>
                    <span className="rounded-lg bg-black/60 backdrop-blur-xs px-2 py-0.5 text-[11px] font-bold">
                      ★ {h.rating || "9.4"} / 10
                    </span>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-base font-bold text-[#1F1A17] leading-snug group-hover:text-[#3B52DE] transition">
                        {h.name}
                      </h3>
                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() => handleOpenEditHotel(h)}
                          className="p-1.5 text-stone-400 hover:text-stone-800 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                          title={t("Sửa thông tin", "Edit")}
                        >
                          <Edit3 size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteHotel(h.id)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                          title={t("Xóa khách sạn", "Delete")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <p className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <MapPin size={13} /> {h.distance}
                    </p>
                    <p className="mt-0.5 text-[11px] text-stone-500 line-clamp-1">
                      {h.address}
                    </p>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(h.amenities || []).map((am, i) => (
                        <span
                          key={i}
                          className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600"
                        >
                          {am}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-stone-100 pt-3">
                    <div className="flex items-baseline justify-between">
                      <div>
                        <span className="text-[10px] text-stone-400 uppercase tracking-wider block">
                          {t("Giá ưu đãi tiệc cưới", "Wedding Rate")}
                        </span>
                        <span className="text-sm sm:text-base font-bold text-[#1F1A17] tabular-nums">
                          {h.price}
                        </span>
                      </div>
                      {h.originalPrice && (
                        <span className="text-xs text-stone-400 line-through tabular-nums">
                          {h.originalPrice}
                        </span>
                      )}
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleCopy(
                            `${h.name} - ĐT: ${h.phone || "028 3823 3333"} (Mã: ${h.code || promoCode})`,
                            t("thông tin đặt phòng", "booking info")
                          )
                        }
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-stone-200 bg-white py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 transition cursor-pointer"
                      >
                        <Copy size={12} /> {t("Sao chép", "Copy")}
                      </button>
                      <a
                        href={h.bookingUrl || "#"}
                        target="_blank"
                        rel="noreferrer"
                        className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] py-2 text-xs font-semibold text-white hover:bg-stone-800 transition"
                      >
                        <span>{t("Đặt phòng", "Book")}</span>
                        <ExternalLink size={12} />
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-stone-50 p-4 sm:p-5 flex items-start gap-3 text-xs text-stone-600">
            <Info size={18} className="text-[#3B52DE] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-[#1F1A17]">
                {t("Mẹo cho cô dâu chú rể:", "Tip for the couple:")}
              </p>
              <p className="mt-0.5 leading-relaxed">
                {t(
                  `Khi khách mời đặt phòng qua mã ${promoCode}, khách sạn sẽ tự động ghi chú nhóm tiệc cưới để hỗ trợ nhận phòng sớm và chuẩn bị quà chào mừng từ gia đình.`,
                  `When guests book using code ${promoCode}, the hotel links their reservation to your wedding room block for early check-in support.`
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: SHUTTLES */}
      {activeTab === "shuttles" && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-base font-bold text-[#1F1A17]">
                {t("Lịch trình xe đưa đón khách mời", "Guest Shuttle Schedule")}
              </h3>
              <p className="text-xs text-stone-500">
                {t(
                  "Xe đời mới có điều hòa, nước khoáng & gắn biển đón đoàn cưới",
                  "Air-conditioned shuttles with wedding signage for out-of-town guests"
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setIsAddShuttleOpen(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] cursor-pointer"
            >
              <Plus size={13} /> {t("Thêm tuyến xe", "Add Shuttle")}
            </button>
          </div>

          {shuttles.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-3">
              <Bus size={28} className="mx-auto text-stone-400" />
              <p className="text-xs text-stone-500">
                {t(
                  "Chưa có tuyến xe đưa đón nào. Bấm 'Thêm tuyến xe' để cung cấp giờ đón cho khách ở xa.",
                  "No shuttle routes yet. Click 'Add Shuttle' to share pickup times with your guests."
                )}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {shuttles.map((s) => (
                <div
                  key={s.id}
                  className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4 flex flex-col justify-between"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2.5">
                        <div className="h-10 w-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold shrink-0">
                          <Bus size={20} />
                        </div>
                        <div>
                          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                            {s.type}
                          </span>
                          <h4 className="mt-1 text-sm font-bold text-[#1F1A17] leading-snug">
                            {s.route}
                          </h4>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDeleteShuttle(s.id)}
                        className="text-stone-400 hover:text-rose-600 p-1 cursor-pointer"
                        title={t("Xóa tuyến", "Delete route")}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>

                    <div className="rounded-2xl bg-stone-50 p-3.5 space-y-2 text-xs border border-stone-100">
                      <div className="flex items-center gap-2 text-stone-700">
                        <Clock size={13} className="text-stone-400" />
                        <span className="text-stone-500">
                          {t("Giờ xuất phát:", "Departure:")}
                        </span>
                        <span className="font-bold text-[#1F1A17]">
                          {s.departureTimes}
                        </span>
                      </div>
                      <div className="flex items-start gap-2 text-stone-700">
                        <MapPin size={13} className="text-stone-400 mt-0.5" />
                        <div>
                          <span className="text-stone-500">
                            {t("Điểm đón:", "Pickup:")}{" "}
                          </span>
                          <span className="font-medium text-[#1F1A17]">
                            {s.pickupLocation}
                          </span>
                        </div>
                      </div>
                      <div className="flex items-center gap-2 text-stone-700">
                        <Phone size={13} className="text-stone-400" />
                        <span className="text-stone-500">
                          {t("Liên hệ tài xế:", "Driver:")}
                        </span>
                        <span className="font-medium text-[#1F1A17]">
                          {s.driverInfo}
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-stone-500 italic">“{s.note}”</p>
                  </div>

                  <div className="pt-3 border-t border-stone-100 flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-emerald-700 flex items-center gap-1">
                      <Check size={13} /> {s.status}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        handleCopy(
                          `${s.route} - ${s.departureTimes} - ${s.pickupLocation} (${s.driverInfo})`,
                          t("lịch trình xe", "shuttle schedule")
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                    >
                      <Share2 size={12} /> {t("Gửi cho khách", "Copy for guests")}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Hướng dẫn phương tiện cá nhân */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="h-9 w-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold mb-3">
                <Car size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1F1A17]">
                {t("Đi bằng Ô tô riêng", "Private Car")}
              </h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                {t(
                  "Hầm xe B1 & B2 có bảo vệ hướng dẫn trực tiếp, miễn phí gửi xe cho khách mời dự tiệc.",
                  "Complimentary basement parking with security guidance directly to the main lobby."
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="h-9 w-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center font-bold mb-3">
                <Navigation size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1F1A17]">
                {t("Đi bằng Grab / Taxi", "Ride-hailing / Taxi")}
              </h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                {t(
                  `Đặt điểm đến tại sảnh chính: ${venueName}.`,
                  `Set drop-off directly at the main entrance of ${venueName}.`
                )}
              </p>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="h-9 w-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center font-bold mb-3">
                <BedDouble size={18} />
              </div>
              <h4 className="text-sm font-bold text-[#1F1A17]">
                {t("Khách từ sân bay", "Airport Transfer")}
              </h4>
              <p className="mt-1 text-xs text-stone-600 leading-relaxed">
                {t(
                  "Cách sân bay khoảng 25 phút di chuyển. Nên đặt xe trước qua Grab hoặc taxi chính hãng tại ga đến.",
                  "About 25 minutes from the airport via Grab or official airport taxis."
                )}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: LOCAL GUIDES */}
      {activeTab === "guides" && (
        <div className="space-y-6">
          <div>
            <h3 className="text-base font-bold text-[#1F1A17]">
              {t(
                "Gợi ý địa điểm ẩm thực & tham quan quanh sảnh tiệc",
                "Recommended Dining & Landmarks Nearby"
              )}
            </h3>
            <p className="text-xs text-stone-500">
              {t(
                "Dành cho bạn bè và khách quý ở xa có thêm thời gian khám phá thành phố",
                "Curated local spots for out-of-town guests before or after the wedding"
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {INITIAL_LOCAL_GUIDES.map(
              ({
                id,
                title,
                category,
                categoryEn,
                distance,
                highlight,
                highlightEn,
                address,
                icon: Icon,
              }) => (
                <div
                  key={id}
                  className="flex flex-col justify-between rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs hover:border-[#3B52DE] transition"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-stone-100 text-[#1F1A17]">
                        <Icon size={18} />
                      </div>
                      <span className="text-[10px] font-bold text-stone-500 uppercase tracking-wider bg-stone-50 px-2 py-0.5 rounded-md">
                        {isEnglish && categoryEn ? categoryEn : category}
                      </span>
                    </div>

                    <h4 className="mt-3 text-sm font-bold text-[#1F1A17]">
                      {title}
                    </h4>
                    <p className="mt-1 flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                      <MapPin size={11} /> {distance}
                    </p>
                    <p className="mt-2 text-xs leading-relaxed text-stone-600">
                      {isEnglish && highlightEn ? highlightEn : highlight}
                    </p>
                  </div>

                  <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between text-xs">
                    <span className="text-stone-400 text-[11px] truncate max-w-[150px]">
                      {address}
                    </span>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${title} ${address}`)}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-semibold text-[#3B52DE] hover:underline shrink-0"
                    >
                      {t("Bản đồ →", "Map →")}
                    </a>
                  </div>
                </div>
              )
            )}
          </div>
        </div>
      )}

      {/* MODAL: ADD / EDIT HOTEL */}
      <Modal
        isOpen={isAddHotelOpen}
        onClose={() => setIsAddHotelOpen(false)}
        title={
          editingHotel
            ? t("Chỉnh sửa thông tin khách sạn", "Edit Hotel")
            : t("Thêm khách sạn gợi ý mới", "Add Recommended Hotel")
        }
        size="md"
      >
        <form onSubmit={handleSaveHotel} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên khách sạn *", "Hotel Name *")}
            </label>
            <input
              type="text"
              required
              value={hotelForm.name}
              onChange={(e) =>
                setHotelForm({ ...hotelForm, name: e.target.value })
              }
              placeholder="Lotte Hotel Saigon"
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Hạng sao", "Star Rating")}
              </label>
              <select
                value={hotelForm.stars}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, stars: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value={5}>{t("5 sao cao cấp", "5 Stars")}</option>
                <option value={4}>{t("4 sao sang trọng", "4 Stars")}</option>
                <option value={3}>{t("3 sao tiện nghi", "3 Stars")}</option>
                <option value={2}>{t("Homestay / Căn hộ", "Boutique / Homestay")}</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Khoảng cách đến sảnh", "Distance to Venue")}
              </label>
              <input
                type="text"
                value={hotelForm.distance}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, distance: e.target.value })
                }
                placeholder={t("VD: Cách sảnh 800 m", "e.g. 800m away")}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Địa chỉ cụ thể", "Address")}
            </label>
            <input
              type="text"
              value={hotelForm.address}
              onChange={(e) =>
                setHotelForm({ ...hotelForm, address: e.target.value })
              }
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Giá ưu đãi tiệc cưới", "Wedding Rate")}
              </label>
              <input
                type="text"
                value={hotelForm.price}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, price: e.target.value })
                }
                placeholder="2.400.000 đ / đêm"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Giá gốc niêm yết", "Original Price")}
              </label>
              <input
                type="text"
                value={hotelForm.originalPrice}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, originalPrice: e.target.value })
                }
                placeholder="3.100.000 đ"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Mã ưu đãi (Promo Code)", "Promo Code")}
              </label>
              <input
                type="text"
                value={hotelForm.code}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, code: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Hotline lễ tân", "Front Desk Phone")}
              </label>
              <input
                type="text"
                value={hotelForm.phone}
                onChange={(e) =>
                  setHotelForm({ ...hotelForm, phone: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Link đặt phòng", "Booking URL")}
            </label>
            <input
              type="url"
              value={hotelForm.bookingUrl}
              onChange={(e) =>
                setHotelForm({ ...hotelForm, bookingUrl: e.target.value })
              }
              placeholder="https://..."
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tiện ích (ngăn cách bởi dấu phẩy)", "Amenities (comma-separated)")}
            </label>
            <input
              type="text"
              value={hotelForm.amenitiesText}
              onChange={(e) =>
                setHotelForm({ ...hotelForm, amenitiesText: e.target.value })
              }
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <label className="flex items-center gap-2 pt-1 cursor-pointer">
            <input
              type="checkbox"
              checked={hotelForm.isHostHotel}
              onChange={(e) =>
                setHotelForm({ ...hotelForm, isHostHotel: e.target.checked })
              }
              className="h-4 w-4 rounded-sm border-stone-300 accent-[#1F1A17]"
            />
            <span className="text-xs font-semibold text-stone-800">
              {t(
                "Đánh dấu là Khách sạn chính (nơi cô dâu chú rể lưu trú)",
                "Mark as Host Hotel (couple's stay)"
              )}
            </span>
          </label>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddHotelOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              {editingHotel
                ? t("Cập nhật", "Update")
                : t("Thêm vào danh sách", "Add Hotel")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: ADD SHUTTLE */}
      <Modal
        isOpen={isAddShuttleOpen}
        onClose={() => setIsAddShuttleOpen(false)}
        title={t("Thêm tuyến xe đưa đón khách mời", "Add Guest Shuttle Route")}
        size="md"
      >
        <form onSubmit={handleSaveShuttle} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên lộ trình / Tuyến xe *", "Route Name *")}
            </label>
            <input
              type="text"
              required
              value={shuttleForm.route}
              onChange={(e) =>
                setShuttleForm({ ...shuttleForm, route: e.target.value })
              }
              placeholder={t(
                "VD: Tuyến Sân bay Tân Sơn Nhất → Sảnh tiệc",
                "e.g. Airport → Wedding Venue"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Loại xe", "Vehicle Type")}
              </label>
              <select
                value={shuttleForm.type}
                onChange={(e) =>
                  setShuttleForm({ ...shuttleForm, type: e.target.value })
                }
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="Limousine 16 chỗ">Limousine 16 chỗ</option>
                <option value="Xe Universe 29 chỗ">Xe Universe 29 chỗ</option>
                <option value="Xe Universe 45 chỗ">Xe Universe 45 chỗ</option>
                <option value="Xe 7 chỗ cao cấp">Xe 7 chỗ cao cấp</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Khung giờ xuất phát", "Departure Times")}
              </label>
              <input
                type="text"
                value={shuttleForm.departureTimes}
                onChange={(e) =>
                  setShuttleForm({
                    ...shuttleForm,
                    departureTimes: e.target.value,
                  })
                }
                placeholder="10:30 & 16:00"
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Điểm đón chi tiết", "Pickup Location")}
            </label>
            <input
              type="text"
              value={shuttleForm.pickupLocation}
              onChange={(e) =>
                setShuttleForm({
                  ...shuttleForm,
                  pickupLocation: e.target.value,
                })
              }
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Thông tin tài xế & Biển số", "Driver & License Plate")}
            </label>
            <input
              type="text"
              value={shuttleForm.driverInfo}
              onChange={(e) =>
                setShuttleForm({ ...shuttleForm, driverInfo: e.target.value })
              }
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Ghi chú cho khách mời", "Guest Note")}
            </label>
            <textarea
              rows={2}
              value={shuttleForm.note}
              onChange={(e) =>
                setShuttleForm({ ...shuttleForm, note: e.target.value })
              }
              className="w-full rounded-xl border border-stone-200 p-2.5 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddShuttleOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              {t("Thêm tuyến xe", "Add Route")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL: EDIT NOTE & PROMO CODE */}
      <Modal
        isOpen={isEditNoteOpen}
        onClose={() => setIsEditNoteOpen(false)}
        title={t("Chỉnh sửa thông điệp lưu trú & mã ưu đãi", "Edit Travel Note & Promo")}
        size="sm"
      >
        <div className="space-y-3.5 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Mã ưu đãi (Promo Code)", "Promo Code")}
            </label>
            <input
              type="text"
              value={promoDraft}
              onChange={(e) => setPromoDraft(e.target.value.toUpperCase())}
              className="w-full rounded-xl border border-stone-200 px-3 py-2 font-mono font-bold outline-none focus:border-[#3B52DE]"
            />
          </div>
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Lời nhắn gửi khách ở xa", "Message to Out-of-Town Guests")}
            </label>
            <textarea
              rows={4}
              value={noteDraft}
              onChange={(e) => setNoteDraft(e.target.value)}
              className="w-full rounded-xl border border-stone-200 p-3 text-xs outline-none focus:border-[#3B52DE] leading-relaxed"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsEditNoteOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-1.5 text-xs font-semibold text-stone-700 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="button"
              onClick={() => {
                saveSection({
                  guestNote: noteDraft.trim(),
                  promoCode: promoDraft.trim() || "EVERWED20",
                });
                toast.success(t("Đã cập nhật thông tin lưu trú", "Travel info updated"));
                setIsEditNoteOpen(false);
              }}
              className="rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
            >
              {t("Lưu thay đổi", "Save")}
            </button>
          </div>
        </div>
      </Modal>
    </FeatureShell>
  );
}
