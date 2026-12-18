import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  CalendarDays,
  Check,
  ChevronDown,
  Globe,
  LogOut,
  Menu,
  Plus,
  Search,
  User,
  X,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import { ROUTE_PATHS } from "../../constants/roles";
import {
  getActiveSubscription,
  getLocalizedPricingData,
  saveActiveSubscription,
} from "../../constants/pricingPlans";
import subscriptionApi from "../../services/subscriptionApi";
import { LANGUAGE_OPTIONS } from "../../context/languageContextObject";
import { useAuth } from "../../hooks/useAuth";
import { useLanguage } from "../../hooks/useLanguage";
import { UserProfileModal } from "../../components/common";
import everwebLogo from "../../assets/image/everweb-logo.jpg";

export default function LandingNavbar({ onOpenDashboard }) {
  const { user, isAuthenticated, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  const navigate = useNavigate();
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false);
  const [isLangMenuOpen, setIsLangMenuOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [activeSub, setActiveSub] = useState(() => getActiveSubscription());
  const userMenuRef = useRef(null);
  const langMenuRef = useRef(null);

  const { promoConfig } = getLocalizedPricingData(language);

  useEffect(() => {
    const syncSub = () => setActiveSub(getActiveSubscription());
    window.addEventListener("everweb:subscription-updated", syncSub);
    return () =>
      window.removeEventListener("everweb:subscription-updated", syncSub);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) return undefined;
    let cancelled = false;
    subscriptionApi
      .getMySubscription()
      .then((res) => {
        if (!cancelled && res?.subscription) {
          saveActiveSubscription(res.subscription);
          setActiveSub(res.subscription);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [isAuthenticated]);

  const initials = (user?.full_name || user?.email || "U")
    .slice(0, 1)
    .toUpperCase();
  const displayName =
    user?.full_name || user?.email?.split("@")[0] || t("Tài khoản", "Account");

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled((window.scrollY || 0) > 20);
    };

    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (userMenuRef.current && !userMenuRef.current.contains(event.target)) {
        setIsUserMenuOpen(false);
      }
      if (langMenuRef.current && !langMenuRef.current.contains(event.target)) {
        setIsLangMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const currentLangOption =
    LANGUAGE_OPTIONS.find((opt) => opt.code === language) ||
    LANGUAGE_OPTIONS[0];

  return (
    <div className="fixed top-0 left-0 right-0 z-50 w-full select-none">
      <div className="bg-[#3446EB] text-white text-xs font-medium relative w-full h-10 shrink-0">
        <div className="mx-auto w-full max-w-[1440px] flex h-10 items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <div className="flex items-center gap-1.5 min-w-0 lg:shrink-0 overflow-x-auto ew-no-scrollbar">
            <span className="rounded-full bg-white/20 px-3 py-1 font-semibold text-white whitespace-nowrap shrink-0">
              {t("EverWedding Cưới", "EverWedding")}
            </span>
            <a
              href="#scene-invites"
              className="rounded-full px-2.5 py-1 text-white/80 hover:text-white hover:bg-white/10 transition whitespace-nowrap shrink-0"
            >
              {t("Thiệp số", "Invitations")}
            </a>
            <a
              href="#scene-rsvp"
              className="hidden sm:inline-block rounded-full px-2.5 py-1 text-white/80 hover:text-white hover:bg-white/10 transition whitespace-nowrap shrink-0"
            >
              {t("Xác nhận tham dự", "RSVP")}
            </a>
            <a
              href="#ai-assistant"
              className="hidden 2xl:inline-block rounded-full px-2.5 py-1 text-white/80 hover:text-white hover:bg-white/10 transition whitespace-nowrap shrink-0"
            >
              {t("Trợ lý AI", "AI Assistant")}
            </a>
          </div>

          <div className="hidden xl:flex flex-1 min-w-0 items-center justify-center gap-2 text-white/95">
            <span className="truncate">
              {promoConfig.label}: {promoConfig.description}
            </span>
            <a
              href="#pricing"
              className="inline-flex items-center gap-1 underline underline-offset-4 font-semibold text-white hover:text-white/90 whitespace-nowrap shrink-0"
            >
              <span>{t("Khám phá ngay", "Explore now")}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </a>
          </div>

          <div className="flex items-center gap-3 text-white/90 shrink-0">
            <a
              href="#pricing"
              className="hidden md:flex items-center gap-1.5 hover:text-white transition cursor-pointer whitespace-nowrap shrink-0"
            >
              <Search className="h-3.5 w-3.5 shrink-0" />
              <span>{t("Tìm sự kiện", "Find a wedding")}</span>
            </a>

            <div ref={langMenuRef} className="relative">
              <button
                type="button"
                onClick={() => setIsLangMenuOpen((prev) => !prev)}
                className="flex items-center gap-1.5 rounded-full bg-white/12 hover:bg-white/20 px-2.5 py-1 text-white transition cursor-pointer whitespace-nowrap shrink-0"
                aria-label={t("Chuyển đổi ngôn ngữ", "Switch language")}
                aria-expanded={isLangMenuOpen}
              >
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span>{currentLangOption.label}</span>
                <ChevronDown
                  className={`h-3 w-3 shrink-0 opacity-80 transition-transform duration-150 ${
                    isLangMenuOpen ? "rotate-180" : ""
                  }`}
                />
              </button>

              <AnimatePresence>
                {isLangMenuOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.96 }}
                    transition={{ duration: 0.14 }}
                    className="absolute right-0 mt-2 w-40 rounded-xl border border-[#EAE3DB] bg-white p-1.5 text-[#231F1C] shadow-xl z-50"
                  >
                    {LANGUAGE_OPTIONS.map((opt) => {
                      const active = opt.code === language;
                      return (
                        <button
                          key={opt.code}
                          type="button"
                          onClick={() => {
                            setLanguage(opt.code);
                            setIsLangMenuOpen(false);
                          }}
                          className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-xs font-medium transition cursor-pointer ${
                            active
                              ? "bg-[#EEF0FD] text-[#3446EB] font-semibold"
                              : "text-[#231F1C] hover:bg-[#F6F4F0]"
                          }`}
                        >
                          <span className="flex items-center gap-2">
                            <span className="inline-flex h-5 w-6 items-center justify-center rounded bg-black/5 text-[10px] font-bold">
                              {opt.shortLabel}
                            </span>
                            <span>{opt.label}</span>
                          </span>
                          {active && <Check className="h-3.5 w-3.5" />}
                        </button>
                      );
                    })}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </div>

      <header
        className={`w-full transition-all duration-300 ${
          isScrolled
            ? "bg-white/95 backdrop-blur-md border-b border-[#EAE3DB] shadow-xs"
            : "bg-transparent border-b border-transparent"
        }`}
      >
        <div className="mx-auto w-full max-w-[1440px] flex h-18 items-center justify-between gap-4 px-4 sm:px-6 lg:px-10">
          <a
            href="#cover"
            className="flex items-center gap-2.5 group shrink-0 whitespace-nowrap"
          >
            <img
              src={everwebLogo}
              alt="EverWedding Logo"
              className="h-9 w-9 rounded-xl object-cover border border-white/30 shadow-sm shrink-0"
            />
            <span
              className={`font-display text-2xl sm:text-3xl font-normal tracking-tight transition-colors duration-300 ${
                isScrolled
                  ? "text-[#231F1C]"
                  : "text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.85)]"
              }`}
            >
              Ever
              <span
                className={`italic font-light transition-colors duration-300 ${
                  isScrolled ? "text-[#C5A059]" : "text-[#F5E6D3]"
                }`}
              >
                Wedding
              </span>
            </span>
          </a>

          <nav
            className={`hidden lg:flex items-center gap-5 xl:gap-7 text-[13px] xl:text-sm font-medium whitespace-nowrap transition-colors duration-300 ${
              isScrolled ? "text-[#231F1C]" : "text-white"
            }`}
          >
            <a
              href="#pillars"
              className={`whitespace-nowrap transition ${
                isScrolled
                  ? "hover:text-[#5239D8]"
                  : "hover:text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              }`}
            >
              {t("Kế hoạch & Thiệp cưới", "Planning & Invites")}
            </a>
            <a
              href="#ai-assistant"
              className={`whitespace-nowrap transition ${
                isScrolled
                  ? "hover:text-[#5239D8]"
                  : "hover:text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              }`}
            >
              {t("Cố vấn cưới AI", "AI Wedding Advisor")}
            </a>
            <a
              href="#messaging"
              className={`whitespace-nowrap transition ${
                isScrolled
                  ? "hover:text-[#5239D8]"
                  : "hover:text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              }`}
            >
              {t("Nhắn tin & Sơ đồ bàn", "Messaging & Seating")}
            </a>
            <a
              href="#pricing"
              className={`whitespace-nowrap transition ${
                isScrolled
                  ? "hover:text-[#5239D8]"
                  : "hover:text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
              }`}
            >
              {t("Bảng giá", "Pricing")}
            </a>
          </nav>

          <div className="flex items-center gap-2.5 sm:gap-3 shrink-0">
            {isAuthenticated ? (
              <div ref={userMenuRef} className="relative">
                <button
                  type="button"
                  onClick={() => setIsUserMenuOpen((prev) => !prev)}
                  className={`flex items-center gap-2 rounded-full border py-1 pl-1.5 pr-2.5 sm:pr-3 text-xs font-semibold transition cursor-pointer whitespace-nowrap shrink-0 ${
                    isScrolled
                      ? "border-[#EAE3DB] bg-[#FAF8F5] text-[#231F1C] hover:border-[#3B52DE]"
                      : "border-white/30 bg-black/35 text-white hover:bg-black/50 backdrop-blur-md"
                  }`}
                >
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#3B52DE] text-white font-bold text-xs shadow-xs">
                    {initials}
                  </div>
                  <span className="hidden sm:inline lg:hidden xl:inline max-w-[130px] truncate">
                    {displayName}
                  </span>
                  <ChevronDown className="h-3.5 w-3.5 shrink-0 opacity-70" />
                </button>

                <AnimatePresence>
                  {isUserMenuOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8, scale: 0.95 }}
                      animate={{ opacity: 1, y: 0, scale: 1 }}
                      exit={{ opacity: 0, y: 8, scale: 0.95 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-56 rounded-2xl border border-[#EAE3DB] bg-white p-2 text-[#231F1C] shadow-xl z-50 select-none"
                    >
                      <div className="px-3 py-2 border-b border-[#F0EAE1]">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs font-bold truncate text-[#231F1C]">
                            {user?.full_name ||
                              t("Tài khoản của bạn", "Your account")}
                          </p>
                          <span
                            className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase ${
                              activeSub?.planId === "vip"
                                ? "bg-[#FBF6EC] text-[#9F7B34] border border-[#C5A059]/30"
                                : activeSub?.planId === "pro"
                                ? "bg-[#EEF0FD] text-[#3446EB]"
                                : "bg-stone-100 text-stone-600"
                            }`}
                          >
                            {activeSub?.planId || "free"}
                          </span>
                        </div>
                        <p className="text-[11px] text-[#8C7A68] truncate mt-0.5">
                          {user?.email}
                        </p>
                      </div>
                      <div className="py-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            navigate(ROUTE_PATHS.CREATE_EVENT);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#231F1C] hover:bg-[#F6F4F0] transition"
                        >
                          <Plus className="h-4 w-4 text-[#3B52DE]" />
                          <span>{t("Tạo sự kiện mới", "Create new event")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            setIsProfileModalOpen(true);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#2C2117] hover:bg-[#F6F4F0] transition cursor-pointer"
                        >
                          <User className="h-4 w-4 text-[#3B52DE]" />
                          <span>{t("Xem hồ sơ", "View profile")}</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            navigate(ROUTE_PATHS.EVENT_HUB);
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-[#231F1C] hover:bg-[#F6F4F0] transition"
                        >
                          <CalendarDays className="h-4 w-4 text-[#3B52DE]" />
                          <span>{t("Trung tâm sự kiện", "Event Hub")}</span>
                        </button>
                      </div>
                      <div className="border-t border-[#F0EAE1] pt-1">
                        <button
                          type="button"
                          onClick={() => {
                            setIsUserMenuOpen(false);
                            logout();
                          }}
                          className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-xs font-medium text-rose-600 hover:bg-rose-50 transition"
                        >
                          <LogOut className="h-4 w-4" />
                          <span>{t("Đăng xuất", "Sign out")}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.LOGIN)}
                className={`hidden sm:inline-block text-sm font-medium whitespace-nowrap shrink-0 transition cursor-pointer ${
                  isScrolled
                    ? "text-[#231F1C] hover:text-[#5239D8]"
                    : "text-white hover:text-white/80 drop-shadow-[0_1px_2px_rgba(0,0,0,0.85)]"
                }`}
              >
                {t("Đăng nhập", "Log in")}
              </button>
            )}

            <button
              type="button"
              onClick={onOpenDashboard}
              className={`rounded-full px-4 sm:px-5 py-2 sm:py-2.5 text-xs sm:text-sm font-semibold whitespace-nowrap shrink-0 shadow-md transition duration-200 cursor-pointer ${
                isScrolled
                  ? "bg-[#5239D8] text-white hover:bg-[#432BC2]"
                  : "bg-white text-[#231F1C] hover:bg-neutral-100"
              }`}
            >
              {t("Bắt đầu ngay", "Get Started")}
            </button>

            <button
              type="button"
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className={`rounded-lg p-2 transition lg:hidden cursor-pointer ${
                isScrolled
                  ? "text-[#231F1C] hover:bg-[#EAE3DB]"
                  : "text-white hover:bg-white/10"
              }`}
              aria-label={t("Mở menu", "Open menu")}
            >
              {isMobileMenuOpen ? (
                <X className="h-6 w-6" />
              ) : (
                <Menu className="h-6 w-6" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {isMobileMenuOpen && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
              className={`border-b px-6 py-4 lg:hidden backdrop-blur-md ${
                isScrolled
                  ? "border-[#EAE3DB] bg-white text-[#231F1C]"
                  : "border-white/10 bg-black/90 text-white"
              }`}
            >
              <div className="flex flex-col gap-3 text-sm font-medium">
                <a
                  href="#pillars"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  {t("Kế hoạch & Thiệp cưới", "Planning & Invites")}
                </a>
                <a
                  href="#ai-assistant"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  {t("Cố vấn cưới AI", "AI Wedding Advisor")}
                </a>
                <a
                  href="#messaging"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  {t("Nhắn tin & Sơ đồ bàn", "Messaging & Seating")}
                </a>
                <a
                  href="#pricing"
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="py-1.5"
                >
                  {t("Bảng giá", "Pricing")}
                </a>

                <div className="flex items-center justify-between pt-2 border-t border-stone-200/30">
                  <span className="text-xs opacity-75 flex items-center gap-1.5">
                    <Globe className="h-3.5 w-3.5" />
                    {t("Ngôn ngữ", "Language")}
                  </span>
                  <div className="inline-flex rounded-full border border-current/20 p-0.5 text-xs">
                    {LANGUAGE_OPTIONS.map((opt) => (
                      <button
                        key={opt.code}
                        type="button"
                        onClick={() => setLanguage(opt.code)}
                        className={`rounded-full px-3 py-1 font-semibold transition cursor-pointer ${
                          language === opt.code
                            ? "bg-[#5239D8] text-white"
                            : "opacity-75 hover:opacity-100"
                        }`}
                      >
                        {opt.shortLabel}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-stone-200/40">
                  {isAuthenticated ? (
                    <div className="space-y-2">
                      <div className="flex items-center gap-2.5 pb-2">
                        <div className="flex h-7 w-7 items-center justify-center rounded-full bg-[#3B52DE] text-white font-bold text-xs">
                          {initials}
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-xs truncate">
                            {displayName}
                          </p>
                          <p className="text-[11px] opacity-70 truncate">
                            {user?.email}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          navigate(ROUTE_PATHS.CREATE_EVENT);
                        }}
                        className="w-full text-left py-1.5 text-xs font-semibold text-[#3B52DE]"
                      >
                        + {t("Tạo sự kiện mới", "Create new event")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          setIsProfileModalOpen(true);
                        }}
                        className="w-full text-left py-1.5 text-xs font-semibold flex items-center gap-1.5"
                      >
                        <User className="h-3.5 w-3.5 text-[#3B52DE]" />
                        <span>{t("Xem hồ sơ tài khoản", "View account profile")}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          navigate(ROUTE_PATHS.EVENT_HUB);
                        }}
                        className="w-full text-left py-1.5 text-xs font-semibold text-[#3B52DE]"
                      >
                        → {t("Trung tâm sự kiện", "Event Hub")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          logout();
                        }}
                        className="w-full text-left py-1.5 text-xs font-medium text-rose-500"
                      >
                        {t("Đăng xuất", "Sign out")}
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-3">
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          navigate(ROUTE_PATHS.LOGIN);
                        }}
                        className="py-1.5 text-xs font-semibold"
                      >
                        {t("Đăng nhập", "Log in")}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setIsMobileMenuOpen(false);
                          onOpenDashboard();
                        }}
                        className="rounded-full bg-[#5239D8] px-4 py-1.5 text-xs font-semibold text-white"
                      >
                        {t("Bắt đầu ngay", "Get Started")}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>
      <UserProfileModal
        isOpen={isProfileModalOpen}
        onClose={() => setIsProfileModalOpen(false)}
      />
    </div>
  );
}
