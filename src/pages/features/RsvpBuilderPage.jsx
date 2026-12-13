import { useEffect, useMemo, useState } from "react";
import {
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Heart,
  HelpCircle,
  Info,
  MessageSquare,
  Plus,
  Search,
  Send,
  Settings,
  Share2,
  Sparkles,
  Trash2,
  Users,
  Utensils,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { CLOUD_ASSETS } from "../../constants/cloudAssets";
import { useLanguage } from "../../hooks/useLanguage";
import { getGuestStats } from "../../services/guestApi";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  INITIAL_ANSWERS,
  INITIAL_QUESTIONS,
  RSVP_DEFAULT_SETTINGS,
  getLocalizedRsvpAllergyLabel,
  getLocalizedRsvpMealLabel,
  getLocalizedRsvpQuestion,
  getLocalizedRsvpQuestionTypes,
  getLocalizedRsvpStatusLabel,
  resolveLocalizedRsvpThankYou,
} from "./rsvp-builder/constants";

export default function RsvpBuilderPage() {
  const toast = useToast();
  const { language, isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();
  const [dbStats, setDbStats] = useState(null);

  useEffect(() => {
    const wid = wedding?.id;
    if (!wid || String(wid).startsWith("local-")) return undefined;
    let active = true;
    const loadStats = () => {
      getGuestStats(wid)
        .then((stats) => {
          if (active && stats) setDbStats(stats);
        })
        .catch(() => {});
    };
    loadStats();
    window.addEventListener("focus", loadStats);
    return () => {
      active = false;
      window.removeEventListener("focus", loadStats);
    };
  }, [wedding?.id]);

  const coupleNames = (wedding?.title || "Trần Thanh Khang & Mai Khanh").normalize("NFC");
  const rsvpSlug = wedding?.slug || "khang-an";
  const rsvpUrl = `${window.location.origin}/rsvp/${rsvpSlug}`;

  const { data: rsvpData, saveSection } = useWeddingFeature(
    wedding,
    "rsvp_config",
    {
      questions: INITIAL_QUESTIONS,
      answers: INITIAL_ANSWERS,
      isRsvpOpen: true,
      requirePassword: false,
      rsvpPassword: "",
      deadlineDate: "2027-08-15",
      thankYouMessage: RSVP_DEFAULT_SETTINGS.thankYouMessage,
    }
  );

  const [activeTab, setActiveTab] = useState("questions"); // questions | responses | catering | settings
  const [responseSearch, setResponseSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all"); // all | attending | declined
  const [isPreviewOpen, setIsPreviewOpen] = useState(false);

  // Modal Add Question
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newType, setNewType] = useState("Lựa chọn (Có / Không)");
  const [newRequired, setNewRequired] = useState(false);

  const questions = useMemo(() => rsvpData.questions || INITIAL_QUESTIONS, [rsvpData.questions]);
  const localizedQuestions = useMemo(
    () => questions.map((q) => getLocalizedRsvpQuestion(q, language)),
    [questions, language]
  );
  const questionTypes = useMemo(
    () => getLocalizedRsvpQuestionTypes(language),
    [language]
  );
  const answers = useMemo(() => rsvpData.answers || INITIAL_ANSWERS, [rsvpData.answers]);
  const isRsvpOpen = rsvpData.isRsvpOpen ?? true;
  const requirePassword = Boolean(rsvpData.requirePassword);
  const rsvpPassword = rsvpData.rsvpPassword || "";
  const deadlineDate = rsvpData.rsvpDeadline || rsvpData.deadlineDate || "2027-08-15";
  const thankYouMessage = resolveLocalizedRsvpThankYou(
    rsvpData.thankYouMessage,
    language
  );

  // Realtime metrics đồng bộ từ GET /api/guests/stats (Neon PostgreSQL)
  const attendingGuests = useMemo(() => answers.filter((a) => a.attending), [answers]);
  const declinedGuests = useMemo(() => answers.filter((a) => !a.attending), [answers]);
  const answersAttendingSeats = useMemo(
    () => attendingGuests.reduce((sum, a) => sum + 1 + (Number(a.companions) || 0), 0),
    [attendingGuests]
  );
  const attendingCount = dbStats ? dbStats.attendingGuests : attendingGuests.length;
  const declinedCount = dbStats ? dbStats.declinedGuests : declinedGuests.length;
  const awaitingCount = dbStats ? dbStats.pendingGuests : 0;
  const totalGuests = dbStats ? dbStats.totalGuests : attendingCount + declinedCount;
  const totalAttendingSeats = dbStats
    ? dbStats.totalAttendeesCount
    : answersAttendingSeats;
  const respondedCount = attendingCount + declinedCount;
  const responsePct =
    totalGuests > 0 ? Math.round((respondedCount / totalGuests) * 100) : 0;

  const allergyNotes = useMemo(
    () =>
      attendingGuests.filter(
        (a) =>
          a.allergy &&
          a.allergy !== "Không" &&
          a.allergy !== "None" &&
          String(a.allergy).trim() !== ""
      ),
    [attendingGuests]
  );

  // Meal breakdown
  const mealBreakdown = useMemo(() => {
    let man = 0;
    let chay = 0;
    let treem = 0;
    for (const a of attendingGuests) {
      const seats = 1 + (Number(a.companions) || 0);
      const mealLower = String(a.meal || "").toLowerCase();
      const allergyLower = String(a.allergy || "").toLowerCase();
      if (
        a.meal === "Món chay" ||
        mealLower.includes("chay") ||
        mealLower.includes("vegetarian") ||
        allergyLower.includes("chay") ||
        allergyLower.includes("vegetarian")
      ) {
        chay += seats;
      } else if (
        a.meal === "Suất trẻ em" ||
        mealLower.includes("trẻ em") ||
        mealLower.includes("kids") ||
        allergyLower.includes("trẻ em") ||
        allergyLower.includes("kids")
      ) {
        treem += 1;
        man += Math.max(0, seats - 1);
      } else {
        man += seats;
      }
    }
    return { man, chay, treem, total: man + chay + treem };
  }, [attendingGuests]);

  const estimatedTables = Math.ceil(mealBreakdown.total / 10);

  // Filtered answers
  const filteredAnswers = useMemo(() => {
    const q = responseSearch.trim().toLowerCase();
    return answers.filter((a) => {
      const matchStatus =
        statusFilter === "all" ||
        (statusFilter === "attending" && a.attending) ||
        (statusFilter === "declined" && !a.attending);
      const localizedMeal = getLocalizedRsvpMealLabel(a.meal, language).toLowerCase();
      const matchText =
        !q ||
        String(a.guest || "").toLowerCase().includes(q) ||
        String(a.note || "").toLowerCase().includes(q) ||
        String(a.tableGroup || "").toLowerCase().includes(q) ||
        String(a.meal || "").toLowerCase().includes(q) ||
        localizedMeal.includes(q);
      return matchStatus && matchText;
    });
  }, [answers, responseSearch, statusFilter, language]);

  const handleCopy = (text, label) => {
    navigator.clipboard?.writeText(text);
    toast.success(t(`Đã sao chép ${label}`, `Copied ${label}`));
  };

  const handleRemindRsvp = () => {
    navigator.clipboard?.writeText(rsvpUrl);
    toast.info(
      t(
        "Tính năng gửi nhắc tự động dự kiến phát hành ở Sprint 5. Đã sao chép link RSVP để bạn gửi nhanh qua Zalo/Email.",
        "Automated reminders are coming soon. The RSVP link has been copied so you can share it via Zalo/Email."
      )
    );
  };

  const toggleQuestionActive = (id) => {
    const next = questions.map((q) => (q.id === id ? { ...q, active: !q.active } : q));
    saveSection({ questions: next });
    toast.success(t("Đã cập nhật trạng thái câu hỏi", "Question status updated"));
  };

  const handleDeleteQuestion = (id) => {
    const next = questions.filter((q) => q.id !== id);
    saveSection({ questions: next });
    toast.info(t("Đã xóa câu hỏi khỏi form RSVP", "Question removed from RSVP form"));
  };

  const handleAddQuestion = (e) => {
    e.preventDefault();
    if (!newTitle.trim()) return;
    const created = {
      id: `q-${Date.now()}`,
      title: newTitle.trim(),
      type: newType,
      required: newRequired,
      active: true,
      desc: "Câu hỏi tùy chỉnh cho khách mời",
      descEn: "Custom question for guests",
      followUps: [],
      followUpsEn: [],
    };
    saveSection({ questions: [...questions, created] });
    toast.success(t("Đã thêm câu hỏi RSVP mới", "New RSVP question added"));
    setNewTitle("");
    setIsAddOpen(false);
  };

  const handleExportCsv = () => {
    const headers = isEnglish
      ? "Full Name,Attendance Status,Companions,Meal Choice,Dietary / Allergy Notes,Guest Group,Wishes,Submitted At\n"
      : "Họ và tên,Trạng thái tham dự,Số người đi cùng,Khẩu phần ăn,Yêu cầu kiêng dị ứng,Nhóm khách,Lời chúc,Thời gian\n";
    const rows = answers
      .map(
        (a) =>
          `"${a.guest || ""}","${getLocalizedRsvpStatusLabel(a, language)}","${a.companions || 0}","${getLocalizedRsvpMealLabel(a.meal, language)}","${getLocalizedRsvpAllergyLabel(a.allergy, language)}","${a.tableGroup || ""}","${a.note || ""}","${a.time || ""}"`
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${headers}${rows}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isEnglish
      ? `rsvp-responses-${rsvpSlug}.csv`
      : `danh-sach-rsvp-${rsvpSlug}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      t(
        "Đã xuất danh sách phản hồi RSVP ra file CSV",
        "Exported RSVP responses to CSV"
      )
    );
  };

  return (
    <FeatureShell
      title={t("Câu hỏi & Phản hồi RSVP", "RSVP Questions & Responses")}
      subtitle={t(
        `Xác nhận tham dự trực tuyến · Điểm danh: ${totalAttendingSeats} khách đã nhận lời`,
        `Online attendance confirmation · Confirmed: ${totalAttendingSeats} attending ${totalAttendingSeats === 1 ? "seat" : "seats"}`
      )}
      badgeText="RSVP+"
      wedding={wedding}
      actions={
        <div className="flex items-center gap-2">
          {/* Toggle trạng thái RSVP */}
          <button
            type="button"
            onClick={() => {
              saveSection({ isRsvpOpen: !isRsvpOpen });
              toast.info(
                !isRsvpOpen
                  ? t("Đã mở cổng nhận phản hồi RSVP", "RSVP portal opened")
                  : t("Đã tạm đóng cổng nhận RSVP", "RSVP portal paused")
              );
            }}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
              isRsvpOpen
                ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                : "bg-stone-100 text-stone-600"
            }`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${isRsvpOpen ? "bg-emerald-600" : "bg-stone-400"}`} />
            <span>
              {isRsvpOpen
                ? t("Cổng RSVP Đang mở", "RSVP Open")
                : t("Cổng RSVP Đang đóng", "RSVP Closed")}
            </span>
          </button>

          {/* Nút gửi nhắc nhở RSVP */}
          <button
            type="button"
            onClick={handleRemindRsvp}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition cursor-pointer"
          >
            <MessageSquare size={13} className="text-[#3B52DE]" />{" "}
            {t("Gửi nhắc RSVP", "Remind Guests")}
          </button>

          {/* Nút Sao chép link */}
          <button
            type="button"
            onClick={() => handleCopy(rsvpUrl, t("link RSVP", "RSVP link"))}
            className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:bg-stone-50 transition"
          >
            <Share2 size={13} /> {t("Chia sẻ", "Share")}
          </button>

          {/* Nút Xem trước form */}
          <button
            type="button"
            onClick={() => setIsPreviewOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95"
          >
            <Eye size={13} /> {t("Xem trước form", "Preview Form")}
          </button>
        </div>
      }
    >
      {/* =========================================================================
          HERO OVERVIEW: BẢO CHỨNG TIẾN ĐỘ RSVP & ĐỊNH LƯỢNG MÂM CỖ
         ========================================================================= */}
      <div className="mb-8 grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Khối Tiến độ phản hồi */}
        <div className="lg:col-span-7 rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-stone-100 px-3 py-1 text-[11px] font-bold tracking-wider text-stone-700 uppercase">
                <CheckCircle2 size={13} className="text-emerald-600" />{" "}
                {t("Tỷ lệ phản hồi khách mời", "Guest Response Rate")}
              </span>
              <span className="text-xs font-semibold text-stone-500">
                {t("Hạn chót:", "Deadline:")}{" "}
                <span className="font-bold text-[#1F1A17]">{deadlineDate}</span>
              </span>
            </div>

            <div className="mt-4 flex items-baseline gap-3">
              <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[#1F1A17] tabular-nums">
                {totalAttendingSeats}{" "}
                <span className="text-lg font-normal text-stone-500">
                  {t(
                    "ghế tham dự",
                    totalAttendingSeats === 1 ? "attending seat" : "attending seats"
                  )}
                </span>
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                {t(`${responsePct}% phản hồi`, `${responsePct}% responded`)}
              </span>
            </div>

            <p className="mt-1.5 text-xs text-stone-600">
              {t(
                `Đã nhận phản hồi từ ${respondedCount} / ${totalGuests} khách mời · Còn ${awaitingCount} khách đang chờ xác nhận`,
                `Received responses from ${respondedCount} / ${totalGuests} guests · ${awaitingCount} awaiting reply`
              )}
            </p>

            {/* Thanh tiến trình đa màu */}
            <div className="mt-5 space-y-1.5">
              <div className="h-3 w-full rounded-full bg-stone-100 overflow-hidden flex">
                <div
                  className="h-full bg-[#1F1A17] transition-all duration-500"
                  style={{ width: `${totalGuests > 0 ? Math.round((attendingCount / totalGuests) * 100) : 0}%` }}
                  title={t("Tham dự", "Attending")}
                />
                <div
                  className="h-full bg-stone-400 transition-all duration-500"
                  style={{ width: `${totalGuests > 0 ? Math.round((declinedCount / totalGuests) * 100) : 0}%` }}
                  title={t("Từ chối", "Declined")}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between text-[11px] text-stone-500 pt-1">
                <span className="flex items-center gap-1.5 font-medium text-[#1F1A17]">
                  <span className="h-2 w-2 rounded-full bg-[#1F1A17]" />
                  <span>
                    {t(
                      `Sẽ tham dự (${attendingCount} khách · ${totalAttendingSeats} ghế)`,
                      `Attending (${attendingCount} guests · ${totalAttendingSeats} seats)`
                    )}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-stone-400" />
                  <span>
                    {t(
                      `Bận không đến (${declinedCount} khách)`,
                      `Declined (${declinedCount} guests)`
                    )}
                  </span>
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-stone-200" />
                  <span>
                    {t(
                      `Chưa trả lời (${awaitingCount} khách)`,
                      `Awaiting (${awaitingCount} guests)`
                    )}
                  </span>
                </span>
              </div>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-4 border-t border-stone-100 text-xs">
            <button
              type="button"
              onClick={() => handleCopy(rsvpUrl, t("link RSVP", "RSVP link"))}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              <Copy size={13} /> {t("Sao chép link form RSVP", "Copy RSVP form link")}
            </button>
            <button
              type="button"
              onClick={handleRemindRsvp}
              className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-1.5 font-semibold text-stone-700 hover:bg-stone-100 transition cursor-pointer"
            >
              <Send size={13} />{" "}
              {t(
                `Sao chép link nhắc ${awaitingCount} khách chưa trả lời`,
                `Copy reminder link for ${awaitingCount} awaiting guests`
              )}
            </button>
          </div>
        </div>

        {/* Khối Tóm tắt Thực đơn tiệc cưới */}
        <div className="lg:col-span-5 rounded-3xl border border-stone-200 bg-stone-50/70 p-6 sm:p-7 flex flex-col justify-between">
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                {t("Định lượng suất ăn nhà hàng", "Catering & Meal Count")}
              </span>
              <span className="rounded-full bg-stone-200 px-2.5 py-0.5 text-[11px] font-bold text-stone-700">
                {t(
                  `Ước tính ${estimatedTables} bàn tiệc`,
                  `Est. ${estimatedTables} ${estimatedTables === 1 ? "table" : "tables"}`
                )}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                <Utensils size={18} className="mx-auto text-amber-600 mb-1" />
                <span className="text-[10px] font-bold text-stone-500 uppercase block">
                  {t("Món Mặn", "Standard")}
                </span>
                <span className="text-xl font-bold text-[#1F1A17] tabular-nums">{mealBreakdown.man}</span>
                <span className="text-[10px] text-stone-400 block">
                  {t("suất", mealBreakdown.man === 1 ? "meal" : "meals")}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                <Sparkles size={18} className="mx-auto text-emerald-600 mb-1" />
                <span className="text-[10px] font-bold text-stone-500 uppercase block">
                  {t("Ăn Chay", "Vegetarian")}
                </span>
                <span className="text-xl font-bold text-[#1F1A17] tabular-nums">{mealBreakdown.chay}</span>
                <span className="text-[10px] text-stone-400 block">
                  {t("suất", mealBreakdown.chay === 1 ? "meal" : "meals")}
                </span>
              </div>

              <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-center">
                <Heart size={18} className="mx-auto text-purple-600 mb-1" />
                <span className="text-[10px] font-bold text-stone-500 uppercase block">
                  {t("Trẻ Em", "Kids")}
                </span>
                <span className="text-xl font-bold text-[#1F1A17] tabular-nums">{mealBreakdown.treem}</span>
                <span className="text-[10px] text-stone-400 block">
                  {t("suất", mealBreakdown.treem === 1 ? "meal" : "meals")}
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-stone-200 bg-white p-3.5 text-xs space-y-1">
              <span className="font-semibold text-[#1F1A17] flex items-center gap-1.5">
                <Info size={14} className="text-[#3B52DE]" />{" "}
                {t("Lưu ý kiêng kỵ ẩm thực:", "Dietary & allergy notes:")}
              </span>
              <p className="text-[11px] text-stone-500 leading-relaxed">
                {allergyNotes.length > 0
                  ? t(
                      `Có ${allergyNotes.length} phản hồi ghi chú dị ứng/yêu cầu đặc biệt: ${allergyNotes
                        .slice(0, 3)
                        .map((a) => `${a.guest} (${a.allergy})`)
                        .join(", ")}.`,
                      `${allergyNotes.length} ${allergyNotes.length === 1 ? "guest noted" : "guests noted"} allergies or special dietary requests: ${allergyNotes
                        .slice(0, 3)
                        .map((a) => `${a.guest} (${a.allergy})`)
                        .join(", ")}.`
                    )
                  : t(
                      "Chưa có ghi chú kiêng kỵ hoặc dị ứng thực phẩm nào từ khách mời.",
                      "No dietary restrictions or food allergy notes from guests yet."
                    )}
              </p>
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-stone-200/60 flex items-center justify-between text-xs">
            <span className="text-stone-500">
              {t(
                `Khẩu phần đã chốt: ${mealBreakdown.total} suất`,
                `Confirmed meals: ${mealBreakdown.total}`
              )}
            </span>
            <button
              type="button"
              onClick={() => setActiveTab("catering")}
              className="font-semibold text-[#3B52DE] hover:underline"
            >
              {t("Chi tiết thực đơn →", "View catering details →")}
            </button>
          </div>
        </div>
      </div>

      {/* =========================================================================
          TAB NAVIGATION CÂN ĐỐI
         ========================================================================= */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex flex-wrap gap-2">
          {[
            {
              key: "questions",
              label: t("Câu hỏi khảo sát RSVP", "RSVP Questions"),
              count: questions.length,
              icon: HelpCircle,
            },
            {
              key: "responses",
              label: t("Danh sách phản hồi", "Responses"),
              count: answers.length,
              icon: Users,
            },
            {
              key: "catering",
              label: t("Định lượng thực đơn & Bàn tiệc", "Catering & Tables"),
              count: null,
              icon: Utensils,
            },
            {
              key: "settings",
              label: t("Cài đặt & Hạn chót", "Settings & Deadline"),
              count: null,
              icon: Settings,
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
                {tab.count !== null && (
                  <span
                    className={`flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10px] font-bold ${
                      active ? "bg-white/20 text-white" : "bg-stone-200 text-stone-700"
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {activeTab === "questions" && (
          <button
            type="button"
            onClick={() => setIsAddOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs cursor-pointer active:scale-95"
          >
            <Plus size={14} /> {t("Thêm câu hỏi", "Add Question")}
          </button>
        )}

        {activeTab === "responses" && (
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] transition"
          >
            <Download size={13} /> {t("Xuất file CSV", "Export CSV")}
          </button>
        )}
      </div>

      {/* =========================================================================
          TAB 1: CÂU HỎI KHẢO SÁT RSVP (2 CỘT: DANH SÁCH CÂU HỎI & LIVE PREVIEW FORM)
         ========================================================================= */}
      {activeTab === "questions" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* CỘT TRÁI: DANH SÁCH CÂU HỎI */}
          <div className="lg:col-span-7 space-y-4">
            {localizedQuestions.map((q, idx) => (
              <div
                key={q.id}
                className={`rounded-3xl border bg-white p-5 sm:p-6 shadow-2xs transition-all ${
                  q.active ? "border-stone-200" : "border-stone-200/60 opacity-60 bg-stone-50/50"
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-stone-100 font-bold text-xs text-[#1F1A17]">
                      {idx + 1}
                    </span>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h4 className="text-sm font-bold text-[#1F1A17]">{q.title}</h4>
                        {q.required && (
                          <span className="rounded-md bg-stone-100 px-1.5 py-0.5 text-[9px] font-bold text-stone-600 uppercase">
                            {t("Bắt buộc", "Required")}
                          </span>
                        )}
                        <span className="rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                          {q.type}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-stone-500">{q.desc}</p>
                    </div>
                  </div>

                  {/* Switch Bật/Tắt câu hỏi */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => toggleQuestionActive(q.id)}
                      className={`relative inline-flex h-5 w-9 items-center rounded-full transition-colors cursor-pointer ${
                        q.active ? "bg-[#1F1A17]" : "bg-stone-300"
                      }`}
                      title={
                        q.active
                          ? t("Tắt câu hỏi này", "Disable this question")
                          : t("Bật câu hỏi này", "Enable this question")
                      }
                    >
                      <span
                        className={`inline-block h-3.5 w-3.5 transform rounded-full bg-white transition-transform ${
                          q.active ? "translate-x-4.5" : "translate-x-1"
                        }`}
                      />
                    </button>
                    {!q.required && (
                      <button
                        type="button"
                        onClick={() => handleDeleteQuestion(q.id)}
                        className="p-1 text-stone-400 hover:text-rose-600 transition rounded-lg"
                        title={t("Xóa câu hỏi", "Delete question")}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Các câu hỏi phụ đi kèm (Follow-up logic) */}
                {q.followUps && q.followUps.length > 0 && (
                  <div className="mt-4 pt-3.5 border-t border-stone-100">
                    <span className="text-[11px] font-semibold text-stone-500 uppercase tracking-wider block mb-2">
                      {t(
                        "Logic câu hỏi đi kèm (Nếu khách chọn Có tham dự):",
                        "Conditional follow-ups (if guest selects Attending):"
                      )}
                    </span>
                    <div className="space-y-1.5 pl-3 border-l-2 border-stone-200">
                      {q.followUps.map((fu, fidx) => (
                        <p key={fidx} className="text-xs text-stone-600 flex items-center gap-1.5">
                          <span className="h-1 w-1 rounded-full bg-stone-400" />
                          <span>{fu}</span>
                        </p>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>

          {/* CỘT PHẢI: MÔ PHỎNG LIVE FORM RSVP TRÊN ĐIỆN THOẠI */}
          <div className="lg:col-span-5 space-y-4 sticky top-20">
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-bold text-[#1F1A17]">
                {t("Mô phỏng biểu mẫu khách điền", "Guest form preview")}
              </span>
              <span className="text-[11px] text-stone-400">
                {t("Xem trực tiếp", "Live Preview")}
              </span>
            </div>

            {/* MOCKUP IPHONE */}
            <div className="mx-auto w-full max-w-[340px] rounded-[40px] border-[6px] border-[#1F1A17] bg-white p-3 shadow-xl overflow-hidden">
              <div className="mx-auto mb-3 h-4 w-24 rounded-full bg-[#1F1A17]" />

              <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-xs">
                <img
                  src={CLOUD_ASSETS.RSVP_ARCH_029}
                  alt={t("Ảnh cưới", "Wedding")}
                  className="h-32 w-full object-cover object-top"
                />
                <div className="p-4 space-y-4">
                  <div className="text-center">
                    <span className="font-display italic text-lg font-bold text-[#1F1A17]">
                      .EverWedding
                    </span>
                    <h4 className="mt-1 text-sm font-bold text-[#1F1A17]">
                      {t("Xác nhận tham dự hôn lễ", "Wedding RSVP")}
                    </h4>
                    <p className="mt-0.5 text-[10px] text-stone-500">
                      {coupleNames}
                    </p>
                  </div>

                  {/* Mô phỏng câu hỏi 1 */}
                  <div className="rounded-xl border border-stone-200 p-3 space-y-2 bg-stone-50">
                    <p className="font-bold text-[#1F1A17] text-[11px]">
                      {t(
                        "Bạn có thể đến chung vui cùng chúng mình không? *",
                        "Will you be able to join our wedding celebration? *"
                      )}
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        className="rounded-lg bg-[#1F1A17] text-white py-1.5 font-semibold text-[11px] shadow-2xs"
                      >
                        {t("Vui vẻ nhận lời", "Joyfully Accepts")}
                      </button>
                      <button
                        type="button"
                        className="rounded-lg border border-stone-200 bg-white text-stone-600 py-1.5 font-medium text-[11px]"
                      >
                        {t("Rất tiếc không thể", "Regretfully Declines")}
                      </button>
                    </div>
                  </div>

                  {/* Mô phỏng câu hỏi 2 */}
                  <div className="rounded-xl border border-stone-200 p-3 space-y-2 bg-stone-50">
                    <p className="font-bold text-[#1F1A17] text-[11px]">
                      {t("Chọn khẩu phần ăn tiệc cưới", "Select your wedding meal")}
                    </p>
                    <div className="flex gap-2">
                      <span className="flex-1 text-center py-1 rounded-md border border-[#1F1A17] bg-white font-semibold text-[10px] text-[#1F1A17]">
                        {t("Món mặn", "Standard")}
                      </span>
                      <span className="flex-1 text-center py-1 rounded-md border border-stone-200 bg-white font-medium text-[10px] text-stone-600">
                        {t("Ăn chay", "Vegetarian")}
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    className="w-full rounded-xl bg-[#1F1A17] py-2.5 text-xs font-semibold text-white shadow-xs"
                  >
                    {t("Gửi phản hồi RSVP", "Submit RSVP")}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 2: DANH SÁCH PHẢN HỒI RSVP (RESPONSES TABLE)
         ========================================================================= */}
      {activeTab === "responses" && (
        <div className="space-y-5">
          {/* Thanh tìm kiếm & Bộ lọc */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-stone-200 bg-white p-4 sm:p-5 shadow-2xs">
            <div className="relative flex-1 min-w-[260px]">
              <Search
                size={14}
                className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-stone-400"
              />
              <input
                type="text"
                value={responseSearch}
                onChange={(e) => setResponseSearch(e.target.value)}
                placeholder={t(
                  "Tìm tên khách, nhóm khách hoặc món ăn...",
                  "Search guest name, group, or meal..."
                )}
                className="w-full rounded-full border border-stone-200 bg-stone-50 py-2.5 pr-4 pl-9 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <span className="text-stone-400 text-[11px] font-medium hidden sm:inline">
                {t("Trạng thái:", "Status:")}
              </span>
              {[
                { key: "all", label: t("Tất cả", "All") },
                { key: "attending", label: t("Tham dự", "Attending") },
                { key: "declined", label: t("Từ chối", "Declined") },
              ].map((f) => (
                <button
                  key={f.key}
                  type="button"
                  onClick={() => setStatusFilter(f.key)}
                  className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                    statusFilter === f.key
                      ? "bg-[#1F1A17] text-white shadow-xs"
                      : "bg-stone-100 text-stone-600 hover:bg-stone-200/70"
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Bảng dữ liệu phản hồi */}
          <div className="overflow-x-auto rounded-3xl border border-stone-200 bg-white shadow-2xs">
            <table className="min-w-full divide-y divide-stone-100 text-xs">
              <thead className="bg-stone-50 text-left font-semibold text-stone-700">
                <tr>
                  <th className="px-5 py-3.5">{t("Khách mời", "Guest")}</th>
                  <th className="px-5 py-3.5">{t("Xác nhận tham dự", "RSVP Status")}</th>
                  <th className="px-5 py-3.5 text-center">{t("Người đi cùng", "Companions")}</th>
                  <th className="px-5 py-3.5">{t("Thực đơn chọn", "Meal Choice")}</th>
                  <th className="px-5 py-3.5">{t("Kiêng dị ứng", "Allergies / Dietary")}</th>
                  <th className="px-5 py-3.5">{t("Lời chúc mừng", "Wishes")}</th>
                  <th className="px-5 py-3.5 text-right">{t("Thời gian", "Submitted")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredAnswers.length === 0 ? (
                  <tr>
                    <td
                      colSpan={7}
                      className="px-5 py-10 text-center text-xs text-stone-400"
                    >
                      {answers.length === 0
                        ? t(
                            "Chưa có khách mời nào gửi phản hồi RSVP.",
                            "No guests have submitted an RSVP yet."
                          )
                        : t(
                            "Không tìm thấy phản hồi nào phù hợp với bộ lọc.",
                            "No responses match your search or filter."
                          )}
                    </td>
                  </tr>
                ) : (
                  filteredAnswers.map((a) => (
                    <tr key={a.id} className="hover:bg-stone-50/70 transition">
                      <td className="px-5 py-4">
                        <p className="font-bold text-[#1F1A17]">{a.guest}</p>
                        {a.tableGroup && (
                          <span className="inline-block mt-0.5 rounded-md bg-stone-100 px-2 py-0.5 text-[10px] font-semibold text-stone-600">
                            {a.tableGroup}
                          </span>
                        )}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            a.attending
                              ? "bg-emerald-50 text-emerald-700"
                              : "bg-stone-100 text-stone-600"
                          }`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${a.attending ? "bg-emerald-600" : "bg-stone-400"}`} />
                          <span>{getLocalizedRsvpStatusLabel(a, language)}</span>
                        </span>
                      </td>
                      <td className="px-5 py-4 text-center font-bold text-[#1F1A17]">
                        {a.companions > 0 ? `+${a.companions}` : t("Đi 1 mình", "Solo")}
                      </td>
                      <td className="px-5 py-4">
                        <span className="font-semibold text-stone-800">
                          {getLocalizedRsvpMealLabel(a.meal, language)}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-stone-500">
                        {getLocalizedRsvpAllergyLabel(a.allergy, language)}
                      </td>
                      <td className="px-5 py-4 text-stone-600 italic max-w-xs truncate" title={a.note}>
                        "{a.note || "—"}"
                      </td>
                      <td className="px-5 py-4 text-right text-stone-400 text-[11px] whitespace-nowrap">
                        {a.time}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 3: ĐỊNH LƯỢNG THỰC ĐƠN & BÀN TIỆC
         ========================================================================= */}
      {activeTab === "catering" && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-3">
              <div className="h-10 w-10 rounded-2xl bg-amber-50 text-amber-700 flex items-center justify-center font-bold">
                <Utensils size={20} />
              </div>
              <h4 className="text-base font-bold text-[#1F1A17]">
                {t("Suất Tiệc Mặn Tiêu Chuẩn", "Standard Banquet Meals")}
              </h4>
              <p className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                {mealBreakdown.man}{" "}
                <span className="text-xs font-normal text-stone-500">
                  {t("suất chính", mealBreakdown.man === 1 ? "main meal" : "main meals")}
                </span>
              </p>
              <p className="text-xs text-stone-500 leading-relaxed">
                {t(
                  "Áp dụng thực đơn 6 món cao cấp đã chọn tại Sảnh Hoa Mai.",
                  "Applies to the selected 6-course wedding banquet menu."
                )}
              </p>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-3">
              <div className="h-10 w-10 rounded-2xl bg-emerald-50 text-emerald-700 flex items-center justify-center font-bold">
                <Sparkles size={20} />
              </div>
              <h4 className="text-base font-bold text-[#1F1A17]">
                {t("Suất Thực Đơn Chay", "Vegetarian Menu Meals")}
              </h4>
              <p className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                {mealBreakdown.chay}{" "}
                <span className="text-xs font-normal text-stone-500">
                  {t(
                    "suất chay",
                    mealBreakdown.chay === 1 ? "vegetarian meal" : "vegetarian meals"
                  )}
                </span>
              </p>
              <p className="text-xs text-stone-500 leading-relaxed">
                {t(
                  "Được chuẩn bị mâm tiệc chay riêng biệt, không dùng ngũ vị tân.",
                  "Prepared as a dedicated vegetarian banquet menu."
                )}
              </p>
            </div>

            <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-3">
              <div className="h-10 w-10 rounded-2xl bg-purple-50 text-purple-700 flex items-center justify-center font-bold">
                <Users size={20} />
              </div>
              <h4 className="text-base font-bold text-[#1F1A17]">
                {t("Suất Trẻ Em & Dự Phòng", "Kids & Reserve Meals")}
              </h4>
              <p className="text-2xl font-bold text-[#1F1A17] tabular-nums">
                {mealBreakdown.treem + 10}{" "}
                <span className="text-xs font-normal text-stone-500">
                  {t("suất dự phòng", "reserve meals")}
                </span>
              </p>
              <p className="text-xs text-stone-500 leading-relaxed">
                {t(
                  "Nhà hàng giữ 1 bàn dự phòng (10 ghế) sẵn sàng phục vụ khách phát sinh.",
                  "The venue holds 1 reserve table (10 seats) ready for walk-in guests."
                )}
              </p>
            </div>
          </div>

          <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
            <h4 className="text-sm font-bold text-[#1F1A17]">
              {t(
                "Gợi ý sắp xếp bàn tiệc (10 người / bàn):",
                "Suggested table arrangement (10 guests / table):"
              )}
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="rounded-2xl border border-stone-200 p-4 bg-stone-50">
                <span className="font-bold text-[#1F1A17] block">
                  {t("Bàn tiệc Họ hàng nhà trai", "Groom's Family Tables")}
                </span>
                <span className="text-stone-500 text-[11px] mt-1 block">
                  {t("4 bàn · 40 khách", "4 tables · 40 guests")}
                </span>
              </div>
              <div className="rounded-2xl border border-stone-200 p-4 bg-stone-50">
                <span className="font-bold text-[#1F1A17] block">
                  {t("Bàn tiệc Họ hàng nhà gái", "Bride's Family Tables")}
                </span>
                <span className="text-stone-500 text-[11px] mt-1 block">
                  {t("4 bàn · 40 khách", "4 tables · 40 guests")}
                </span>
              </div>
              <div className="rounded-2xl border border-stone-200 p-4 bg-stone-50">
                <span className="font-bold text-[#1F1A17] block">
                  {t("Bàn Bạn bè & Đồng nghiệp", "Friends & Colleagues Tables")}
                </span>
                <span className="text-stone-500 text-[11px] mt-1 block">
                  {t("5 bàn · 50 khách", "5 tables · 50 guests")}
                </span>
              </div>
              <div className="rounded-2xl border border-stone-200 p-4 bg-stone-50">
                <span className="font-bold text-[#1F1A17] block">
                  {t("Bàn Tiệc Chay & Trẻ em", "Vegetarian & Kids Table")}
                </span>
                <span className="text-stone-500 text-[11px] mt-1 block">
                  {t("1 bàn riêng · 10 khách", "1 dedicated table · 10 guests")}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          TAB 4: CÀI ĐẶT & HẠN CHÓT RSVP
         ========================================================================= */}
      {activeTab === "settings" && (
        <div className="max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 sm:p-7 shadow-2xs space-y-6 text-xs">
          <div>
            <h3 className="text-base font-bold text-[#1F1A17]">
              {t("Cài đặt & Bảo mật cổng RSVP", "RSVP Settings & Security")}
            </h3>
            <p className="mt-0.5 text-stone-500">
              {t(
                "Quản lý ngày hết hạn và mật khẩu bảo mật danh sách khách mời",
                "Manage your RSVP deadline and guest list access passcode"
              )}
            </p>
          </div>

          <div className="space-y-4">
            {/* Hạn chót */}
            <div className="space-y-1.5">
              <label className="font-semibold text-stone-700 block">
                {t("Ngày hạn chót nhận phản hồi RSVP", "RSVP response deadline")}
              </label>
              <input
                type="date"
                value={deadlineDate}
                onChange={(e) => {
                  const val = e.target.value;
                  saveSection({
                    deadlineDate: val,
                    rsvpDeadline: val,
                    hasDeadline: Boolean(val),
                  });
                  toast.success(
                    t("Đã cập nhật ngày hạn chót", "RSVP deadline updated")
                  );
                }}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 font-medium outline-none focus:border-[#3B52DE]"
              />
            </div>

            {/* Khóa mật khẩu */}
            <div className="pt-2 border-t border-stone-100 space-y-2">
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-semibold text-[#1F1A17] block">
                    {t(
                      "Yêu cầu mã PIN / Mật khẩu truy cập",
                      "Require PIN / Access Passcode"
                    )}
                  </span>
                  <span className="text-stone-500 text-[11px]">
                    {t(
                      "Chỉ những khách được cung cấp mã mới có thể điền form RSVP",
                      "Only guests with the passcode can submit the RSVP form"
                    )}
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={requirePassword}
                  onChange={(e) => {
                    saveSection({ requirePassword: e.target.checked });
                    toast.info(
                      e.target.checked
                        ? t("Đã bật mật khẩu RSVP", "RSVP passcode enabled")
                        : t("Đã tắt mật khẩu RSVP", "RSVP passcode disabled")
                    );
                  }}
                  className="h-4 w-4 rounded-sm border-stone-300 accent-[#1F1A17]"
                />
              </div>

              {requirePassword && (
                <div className="pt-2">
                  <input
                    type="text"
                    value={rsvpPassword}
                    onChange={(e) => saveSection({ rsvpPassword: e.target.value })}
                    placeholder={t(
                      "Nhập mã PIN (VD: 2027)",
                      "Enter PIN code (e.g. 2027)"
                    )}
                    className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 font-mono text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>
              )}
            </div>

            {/* Thông điệp cảm ơn sau khi gửi */}
            <div className="pt-2 border-t border-stone-100 space-y-1.5">
              <label className="font-semibold text-stone-700 block">
                {t(
                  "Lời cảm ơn sau khi khách gửi RSVP thành công",
                  "Thank-you message after RSVP submission"
                )}
              </label>
              <textarea
                rows={3}
                value={thankYouMessage}
                onChange={(e) => saveSection({ thankYouMessage: e.target.value })}
                className="w-full rounded-xl border border-stone-200 p-3 leading-relaxed outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL: THÊM CÂU HỎI RSVP MỚI
         ========================================================================= */}
      <Modal
        isOpen={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        title={t("Thêm câu hỏi RSVP mới", "Add New RSVP Question")}
        size="sm"
      >
        <form onSubmit={handleAddQuestion} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tiêu đề câu hỏi *", "Question title *")}
            </label>
            <input
              type="text"
              required
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder={t(
                "VD: Bạn có cần hỗ trợ xe đưa đón không?",
                "e.g. Do you need shuttle transportation?"
              )}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              autoFocus
            />
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Loại câu trả lời", "Answer type")}
            </label>
            <select
              value={newType}
              onChange={(e) => setNewType(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
            >
              {questionTypes.map((qt) => (
                <option key={qt.value} value={qt.value}>
                  {qt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="checkbox"
              id="newReq"
              checked={newRequired}
              onChange={(e) => setNewRequired(e.target.checked)}
              className="h-4 w-4 rounded-sm border-stone-300 accent-[#1F1A17]"
            />
            <label htmlFor="newReq" className="text-xs font-semibold text-stone-800 cursor-pointer">
              {t(
                "Đánh dấu là câu hỏi bắt buộc trả lời",
                "Mark as a required question"
              )}
            </label>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition"
            >
              {t("Thêm câu hỏi", "Add Question")}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODAL: XEM TRƯỚC FORM RSVP HOÀN CHỈNH
         ========================================================================= */}
      <Modal
        isOpen={isPreviewOpen}
        onClose={() => setIsPreviewOpen(false)}
        title={t("Xem trước Form RSVP khách mời", "Guest RSVP Form Preview")}
        size="sm"
      >
        <div className="overflow-hidden rounded-2xl border border-stone-200 bg-white text-xs">
          <img
            src={CLOUD_ASSETS.RSVP_ARCH_029}
            alt={t("Ảnh bìa", "Cover")}
            className="h-36 w-full object-cover object-top"
          />
          <div className="p-5 space-y-4">
            <div className="text-center">
              <span className="font-display italic text-lg font-bold text-[#1F1A17]">
                .EverWedding
              </span>
              <h4 className="mt-1 text-sm font-bold text-[#1F1A17]">
                {t("Xác nhận tham dự hôn lễ", "Wedding RSVP")}
              </h4>
              <p className="mt-0.5 text-[11px] text-stone-500">
                {coupleNames}
              </p>
            </div>

            {localizedQuestions
              .filter((q) => q.active)
              .map((q) => (
                <div key={q.id} className="rounded-xl border border-stone-200 bg-stone-50 p-3 space-y-1.5">
                  <label className="font-bold text-[#1F1A17] text-[11px] block">
                    {q.title} {q.required && <span className="text-rose-500">*</span>}
                  </label>
                  <input
                    type="text"
                    disabled
                    placeholder={t(
                      "Khách mời sẽ chọn hoặc điền tại đây...",
                      "Guests will select or type their answer here..."
                    )}
                    className="w-full rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs text-stone-400"
                  />
                </div>
              ))}

            <button
              type="button"
              onClick={() => setIsPreviewOpen(false)}
              className="w-full rounded-xl bg-[#1F1A17] py-2.5 text-xs font-semibold text-white shadow-xs"
            >
              {t("Đóng xem trước", "Close Preview")}
            </button>
          </div>
        </div>
      </Modal>
    </FeatureShell>
  );
}
