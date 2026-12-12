import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  BedDouble,
  Check,
  CheckSquare,
  ExternalLink,
  Gift,
  Globe,
  Languages,
  Loader2,
  Settings,
  Users,
} from "lucide-react";
import { LanguageSwitcher, Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";
import { extractApiError } from "../../services/api";
import weddingApi from "../../services/weddingApi";
import {
  GeneralTab,
  LanguageCurrencyTab,
  WebsiteTab,
} from "./settings/SettingsTabsA";
import {
  AdminsTab,
  RegistryTab,
  RsvpTab,
  WhereToStayTab,
} from "./settings/SettingsTabsB";

const SETTINGS_MENU = [
  { key: "general", label: "Cài đặt chung", labelEn: "General", icon: Settings },
  { key: "language", label: "Ngôn ngữ & Tiền tệ", labelEn: "Language & Currency", icon: Languages },
  { key: "website", label: "Website", labelEn: "Website", icon: Globe },
  { key: "registry", label: "Quà mừng", labelEn: "Registry", icon: Gift },
  { key: "rsvp", label: "Phản hồi RSVP", labelEn: "RSVP", icon: CheckSquare },
  { key: "where-to-stay", label: "Lưu trú", labelEn: "Where to Stay", icon: BedDouble },
  { key: "admins", label: "Cộng tác viên", labelEn: "Collaborators", icon: Users },
];

export default function EventSettingsPage() {
  const { isEnglish, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const toast = useToast();

  const [activeTab, setActiveTab] = useState(
    location.state?.initialTab || "general"
  );
  const [wedding, setWedding] = useState(() => {
    if (location.state?.wedding) return location.state.wedding;
    try {
      const cached =
        sessionStorage.getItem("everweb_pending_wedding") ||
        localStorage.getItem("everweb_recent_wedding");
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });

  const [form, setForm] = useState({
    slug: wedding?.slug || "",
    title: wedding?.title || "",
    groom_name: wedding?.groom_name || "",
    bride_name: wedding?.bride_name || "",
    venue_name: wedding?.venue_name || "",
    venue_address: wedding?.venue_address || "",
    wedding_date: wedding?.wedding_date
      ? String(wedding.wedding_date).slice(0, 10)
      : "",
    status: wedding?.status || "draft",
  });

  const [webCfg, setWebCfg] = useState({});
  const [rsvpCfg, setRsvpCfg] = useState({});
  const [registryCfg, setRegistryCfg] = useState({});
  const [travelCfg, setTravelCfg] = useState({});

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isDirty, setIsDirty] = useState(false);

  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const syncFormFromWedding = (w) => {
    if (!w) return;
    setForm({
      slug: w.slug || "",
      title: w.title || "",
      groom_name: w.groom_name || "",
      bride_name: w.bride_name || "",
      venue_name: w.venue_name || "",
      venue_address: w.venue_address || "",
      wedding_date: w.wedding_date ? String(w.wedding_date).slice(0, 10) : "",
      status: w.status || "draft",
    });
  };

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        let active = wedding;
        if (!active?.id || String(active.id).startsWith("local-")) {
          const items = await weddingApi.getAll();
          if (cancelled) return;
          active = items[0] || null;
        } else {
          active = await weddingApi.getById(active.id);
        }
        if (cancelled || !active) return;

        setWedding(active);
        syncFormFromWedding(active);

        const features = await weddingApi.getFeatures(active.id);
        if (cancelled || !features) return;
        setWebCfg(features.website_config || {});
        setRsvpCfg(features.rsvp_config || {});
        setRegistryCfg(features.registry_config || {});
        setTravelCfg(features.travel_config || {});
      } catch {
        // Ignore silent fetch errors; toast shown on save
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const patchForm = (patch) => {
    setForm((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };
  const patchWeb = (patch) => {
    setWebCfg((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };
  const patchRsvp = (patch) => {
    setRsvpCfg((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };
  const patchRegistry = (patch) => {
    setRegistryCfg((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };
  const patchTravel = (patch) => {
    setTravelCfg((prev) => ({ ...prev, ...patch }));
    setIsDirty(true);
  };

  const handleSave = async (e) => {
    e?.preventDefault();
    if (!wedding?.id || String(wedding.id).startsWith("local-")) {
      toast.error(
        t(
          "Chưa có hồ sơ đám cưới trên máy chủ để lưu",
          "No wedding profile on the server to save yet"
        )
      );
      return;
    }

    setIsSaving(true);
    try {
      const displayTitle =
        form.title.trim() ||
        [form.groom_name.trim(), form.bride_name.trim()]
          .filter(Boolean)
          .join(" & ") ||
        wedding.title;

      const updatedWedding = await weddingApi.update(wedding.id, {
        title: displayTitle,
        slug: form.slug.trim() || wedding.slug,
        groom_name: form.groom_name.trim() || null,
        bride_name: form.bride_name.trim() || null,
        venue_name: form.venue_name.trim() || null,
        venue_address: form.venue_address.trim() || null,
        wedding_date: form.wedding_date || null,
        status: form.status,
      });

      const [nextWeb, nextRsvp, nextReg, nextTravel] = await Promise.all([
        weddingApi.updateFeatureSection(wedding.id, "website_config", webCfg),
        weddingApi.updateFeatureSection(wedding.id, "rsvp_config", rsvpCfg),
        weddingApi.updateFeatureSection(wedding.id, "registry_config", registryCfg),
        weddingApi.updateFeatureSection(wedding.id, "travel_config", travelCfg),
      ]);

      setWedding(updatedWedding);
      syncFormFromWedding(updatedWedding);
      if (nextWeb?.website_config) setWebCfg(nextWeb.website_config);
      if (nextRsvp?.rsvp_config) setRsvpCfg(nextRsvp.rsvp_config);
      if (nextReg?.registry_config) setRegistryCfg(nextReg.registry_config);
      if (nextTravel?.travel_config) setTravelCfg(nextTravel.travel_config);

      sessionStorage.setItem(
        "everweb_pending_wedding",
        JSON.stringify(updatedWedding)
      );
      localStorage.setItem(
        "everweb_recent_wedding",
        JSON.stringify(updatedWedding)
      );
      setIsDirty(false);
      toast.success(
        t(
          "Đã lưu toàn bộ cài đặt sự kiện vào hệ thống!",
          "All event settings saved successfully!"
        )
      );
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t("Không thể lưu thay đổi", "Unable to save changes")
        ).message
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteEvent = async () => {
    if (!wedding?.id) return;
    setIsDeleting(true);
    try {
      await weddingApi.remove(wedding.id);
      sessionStorage.removeItem("everweb_pending_wedding");
      localStorage.removeItem("everweb_recent_wedding");
      toast.success(
        t("Đã xóa sự kiện đám cưới.", "Wedding event deleted.")
      );
      setIsDeleteOpen(false);
      navigate(ROUTE_PATHS.CREATE_EVENT, { replace: true });
    } catch (error) {
      toast.error(
        extractApiError(
          error,
          t("Không thể xóa sự kiện", "Unable to delete event")
        ).message
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleCopyText = (text, msg) => {
    if (!text) return;
    navigator.clipboard?.writeText(text);
    toast.success(msg || t("Đã sao chép!", "Copied!"));
  };

  const expectedDeleteName = (
    wedding?.title ||
    wedding?.slug ||
    t("XOA", "DELETE")
  ).trim();

  return (
    <div className="flex min-h-screen flex-col bg-[#FAF8F5] text-[#1F1A17]">
      {/* Top Bar */}
      <header className="sticky top-0 z-20 flex min-h-14 flex-wrap items-center justify-between gap-2 border-b border-stone-200 bg-white px-4 py-2 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              navigate(ROUTE_PATHS.EVENT_HUB, { state: { wedding } })
            }
            className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-semibold text-stone-700 hover:bg-stone-50 hover:text-[#1F1A17] cursor-pointer"
          >
            <ArrowLeft size={15} />
            {t("Quay lại Hub", "Back to Hub")}
          </button>
          <span className="text-sm font-bold text-[#1F1A17]">
            {t("Cài đặt sự kiện", "Event Settings")}
          </span>
        </div>

        <div className="flex items-center gap-2.5">
          <LanguageSwitcher compact />
          <button
            type="button"
            onClick={() =>
              navigate(ROUTE_PATHS.WEBSITE_PREVIEW, { state: { wedding } })
            }
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 px-3.5 py-1.5 text-xs font-medium text-[#1F1A17] hover:border-[#3B52DE] cursor-pointer"
          >
            <ExternalLink size={13} />
            {t("Xem Website", "View Website")}
          </button>
          {activeTab !== "admins" && (
            <button
              type="button"
              disabled={isSaving || !isDirty}
              onClick={handleSave}
              className="rounded-full bg-[#3B52DE] px-5 py-1.5 text-xs font-semibold text-white transition hover:bg-[#2F43C2] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
            >
              {isSaving ? t("Đang lưu...", "Saving...") : t("Lưu thay đổi", "Save Changes")}
            </button>
          )}
        </div>
      </header>

      <div className="grid flex-1 grid-cols-1 md:grid-cols-12">
        {/* Left Settings Sidebar */}
        <aside className="border-b border-stone-200 bg-white p-4 md:col-span-3 md:border-b-0 md:border-r lg:col-span-2">
          <p className="mb-3 px-2 text-xs text-stone-500">
            Website / <b className="text-[#1F1A17]">{t("Cài đặt", "Settings")}</b>
          </p>
          <nav className="flex gap-1 overflow-x-auto md:flex-col">
            {SETTINGS_MENU.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => setActiveTab(item.key)}
                  className={`inline-flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-medium transition cursor-pointer ${
                    isActive
                      ? "bg-[#EEF2FF] font-semibold text-[#3B52DE]"
                      : "text-stone-700 hover:bg-stone-50"
                  }`}
                >
                  <Icon size={15} />
                  {isEnglish ? item.labelEn : item.label}
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Content */}
        <main className="md:col-span-9 lg:col-span-10">
          {isLoading ? (
            <div className="flex items-center justify-center py-20 text-xs text-stone-500">
              <Loader2 size={18} className="mr-2 animate-spin" />
              {t("Đang tải cấu hình sự kiện...", "Loading event settings...")}
            </div>
          ) : (
            <form
              onSubmit={handleSave}
              className="mx-auto w-full max-w-3xl space-y-6 p-5 sm:p-8"
            >
              {activeTab === "general" && (
                <GeneralTab
                  form={form}
                  webCfg={webCfg}
                  onChangeForm={patchForm}
                  onChangeWeb={patchWeb}
                  onCopyUrl={(url) =>
                    handleCopyText(
                      url,
                      t("Đã sao chép đường dẫn sự kiện!", "Event URL copied!")
                    )
                  }
                  onOpenDelete={() => {
                    setDeleteConfirmText("");
                    setIsDeleteOpen(true);
                  }}
                />
              )}

              {activeTab === "language" && (
                <LanguageCurrencyTab
                  webCfg={webCfg}
                  registryCfg={registryCfg}
                  travelCfg={travelCfg}
                  onChangeWeb={patchWeb}
                  onChangeRegistry={patchRegistry}
                  onChangeTravel={patchTravel}
                />
              )}

              {activeTab === "website" && (
                <WebsiteTab
                  form={form}
                  webCfg={webCfg}
                  onChangeForm={patchForm}
                  onChangeWeb={patchWeb}
                  onCopyText={handleCopyText}
                />
              )}

              {activeTab === "registry" && (
                <RegistryTab
                  registryCfg={registryCfg}
                  onChangeRegistry={patchRegistry}
                  onGoRegistry={() =>
                    navigate(ROUTE_PATHS.REGISTRY, { state: { wedding } })
                  }
                />
              )}

              {activeTab === "rsvp" && (
                <RsvpTab
                  rsvpCfg={rsvpCfg}
                  onChangeRsvp={patchRsvp}
                  onGoRsvpBuilder={() =>
                    navigate(ROUTE_PATHS.RSVP_BUILDER, { state: { wedding } })
                  }
                />
              )}

              {activeTab === "where-to-stay" && (
                <WhereToStayTab
                  travelCfg={travelCfg}
                  onChangeTravel={patchTravel}
                  onGoTravel={() =>
                    navigate(ROUTE_PATHS.TRAVEL, { state: { wedding } })
                  }
                />
              )}

              {activeTab === "admins" && <AdminsTab weddingId={wedding?.id} />}

              {/* Footer Save Bar (shown for all config tabs) */}
              {activeTab !== "admins" && (
                <div className="flex items-center justify-between rounded-2xl border border-stone-200 bg-white px-5 py-3.5">
                  <span className="inline-flex items-center gap-1.5 text-xs text-stone-500">
                    <Check size={14} className="text-emerald-600" />
                    {isDirty
                      ? t("Bạn có thay đổi chưa lưu", "You have unsaved changes")
                      : t("Đã đồng bộ với máy chủ", "Synced with server")}
                  </span>
                  <button
                    type="submit"
                    disabled={isSaving || !isDirty}
                    className="rounded-full bg-[#3B52DE] px-6 py-2 text-xs font-semibold text-white transition hover:bg-[#2F43C2] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
                  >
                    {isSaving
                      ? t("Đang lưu...", "Saving...")
                      : t("Lưu thay đổi", "Save Changes")}
                  </button>
                </div>
              )}
            </form>
          )}
        </main>
      </div>

      {/* Delete Event Confirmation Modal */}
      <Modal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        title={t("Xác nhận xóa sự kiện", "Confirm Event Deletion")}
        size="sm"
      >
        <div className="space-y-4">
          <p className="text-xs leading-relaxed text-stone-600">
            {t(
              "Hành động này không thể hoàn tác. Nhập chính xác ",
              "This action cannot be undone. Type "
            )}
            <span className="font-bold text-[#1F1A17]">{expectedDeleteName}</span>{" "}
            {t(
              "để xác nhận xóa vĩnh viễn sự kiện này.",
              "to permanently delete this event."
            )}
          </p>
          <input
            type="text"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
            placeholder={expectedDeleteName}
            className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-sm outline-none focus:border-rose-500"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsDeleteOpen(false)}
              className="rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-700"
            >
              {t("Huỷ", "Cancel")}
            </button>
            <button
              type="button"
              disabled={
                isDeleting || deleteConfirmText.trim() !== expectedDeleteName
              }
              onClick={handleDeleteEvent}
              className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
            >
              {isDeleting
                ? t("Đang xóa...", "Deleting...")
                : t("Xóa vĩnh viễn", "Delete Permanently")}
            </button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
