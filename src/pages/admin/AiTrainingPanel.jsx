import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookOpen,
  CheckCircle2,
  Clock,
  Copy,
  Database,
  Download,
  FileCode2,
  Loader2,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import { useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import aiApi from "../../services/aiApi";
import { extractApiError } from "../../services/api";

const CATEGORY_OPTIONS = [
  { id: "wedding_etiquette", vi: "Nghi lễ & Ngân sách", en: "Customs & Budget" },
  { id: "everwedding_guide", vi: "Hướng dẫn EverWedding", en: "EverWedding Guide" },
  { id: "pricing", vi: "Gói dịch vụ", en: "Pricing & Plans" },
  { id: "faq", vi: "Hỏi đáp (FAQ)", en: "FAQ" },
  { id: "custom", vi: "Tri thức bổ sung", en: "Custom Knowledge" },
];

const EMPTY_DOC_FORM = {
  title: "",
  category: "wedding_etiquette",
  mode: "all",
  keywords: "",
  content: "",
};

function formatDateTime(iso, isEn) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString(isEn ? "en-US" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function AiTrainingPanel() {
  const toast = useToast();
  const { isEnglish, t } = useLanguage();

  const [activeTab, setActiveTab] = useState("knowledge");
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  // System Prompt versions
  const [prompts, setPrompts] = useState([]);
  const [promptMode, setPromptMode] = useState("owner");
  const [newPromptContent, setNewPromptContent] = useState("");
  const [activateOnCreate, setActivateOnCreate] = useState(true);
  const [savingPrompt, setSavingPrompt] = useState(false);
  const [activatingId, setActivatingId] = useState(null);

  // Knowledge Base (RAG)
  const [docs, setDocs] = useState([]);
  const [docForm, setDocForm] = useState(EMPTY_DOC_FORM);
  const [editingDocId, setEditingDocId] = useState(null);
  const [savingDoc, setSavingDoc] = useState(false);
  const [filterCategory, setFilterCategory] = useState("all");
  const [filterMode, setFilterMode] = useState("all");
  const [filterText, setFilterText] = useState("");

  // RAG Search tester
  const [ragQuery, setRagQuery] = useState("");
  const [ragMode, setRagMode] = useState("owner");
  const [searchingRag, setSearchingRag] = useState(false);
  const [ragMatches, setRagMatches] = useState(null);

  // JSONL Export & Live Sandbox
  const [exportMode, setExportMode] = useState("all");
  const [includeKnowledge, setIncludeKnowledge] = useState(true);
  const [includeConversations, setIncludeConversations] = useState(true);
  const [exportingJsonl, setExportingJsonl] = useState(false);
  const [exportPreview, setExportPreview] = useState(null);

  const [testMode, setTestMode] = useState("owner");
  const [testPrompt, setTestPrompt] = useState("");
  const [testingAi, setTestingAi] = useState(false);
  const [testReply, setTestReply] = useState(null);

  const getCategoryLabel = useCallback(
    (id) => {
      const found = CATEGORY_OPTIONS.find((item) => item.id === id);
      if (!found) return id || "FAQ";
      return isEnglish ? found.en : found.vi;
    },
    [isEnglish]
  );

  const loadTrainingData = useCallback(
    async ({ silent = false } = {}) => {
      if (silent) setRefreshing(true);
      else setLoading(true);
      try {
        const [promptRows, docRows] = await Promise.all([
          aiApi.listPrompts(),
          aiApi.listKnowledge(),
        ]);
        setPrompts(promptRows);
        setDocs(docRows);
      } catch (err) {
        toast.error(
          extractApiError(
            err,
            t(
              "Không thể tải dữ liệu quản trị AI từ máy chủ.",
              "Unable to load AI training data from server."
            )
          ).message
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [toast, t]
  );

  useEffect(() => {
    let active = true;
    Promise.all([aiApi.listPrompts(), aiApi.listKnowledge()])
      .then(([promptRows, docRows]) => {
        if (!active) return;
        setPrompts(promptRows);
        setDocs(docRows);
      })
      .catch((err) => {
        if (!active) return;
        toast.error(
          extractApiError(
            err,
            t(
              "Không thể tải dữ liệu quản trị AI từ máy chủ.",
              "Unable to load AI training data from server."
            )
          ).message
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [toast, t]);

  const ownerActivePrompt = useMemo(
    () => prompts.find((p) => p.mode === "owner" && p.is_active) || null,
    [prompts]
  );
  const guestActivePrompt = useMemo(
    () => prompts.find((p) => p.mode === "guest" && p.is_active) || null,
    [prompts]
  );

  const filteredPrompts = useMemo(
    () => prompts.filter((p) => p.mode === promptMode),
    [prompts, promptMode]
  );

  const activeModePrompt = useMemo(
    () => filteredPrompts.find((p) => p.is_active) || null,
    [filteredPrompts]
  );

  const activeDocsCount = useMemo(
    () => docs.filter((d) => d.is_active).length,
    [docs]
  );

  const visibleDocs = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    return docs.filter((doc) => {
      if (filterCategory !== "all" && doc.category !== filterCategory) return false;
      if (filterMode !== "all" && doc.mode !== filterMode) return false;
      if (q) {
        const hay = `${doc.title || ""} ${doc.keywords || ""} ${doc.content || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [docs, filterCategory, filterMode, filterText]);

  // --- Prompt Handlers ---
  const handleSavePrompt = async (e) => {
    e.preventDefault();
    if (!newPromptContent.trim()) return;
    setSavingPrompt(true);
    try {
      const created = await aiApi.createPrompt({
        mode: promptMode,
        content: newPromptContent.trim(),
        activate: activateOnCreate,
      });
      toast.success(
        t(
          `Đã lưu phiên bản System Prompt v${created.version} (${created.mode}).`,
          `Saved System Prompt v${created.version} (${created.mode}).`
        )
      );
      setNewPromptContent("");
      await loadTrainingData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSavingPrompt(false);
    }
  };

  const handleActivatePrompt = async (id) => {
    setActivatingId(id);
    try {
      const updated = await aiApi.activatePrompt(id);
      toast.success(
        t(
          `Đã kích hoạt System Prompt v${updated.version} (${updated.mode}).`,
          `Activated System Prompt v${updated.version} (${updated.mode}).`
        )
      );
      await loadTrainingData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setActivatingId(null);
    }
  };

  const handleClonePromptToEditor = (content) => {
    setNewPromptContent(content || "");
    toast.info(
      t(
        "Đã sao chép nội dung vào khung soạn để tạo phiên bản mới.",
        "Copied prompt into editor for a new version."
      )
    );
  };

  // --- Knowledge Base Handlers ---
  const handleSubmitDoc = async (e) => {
    e.preventDefault();
    if (!docForm.title.trim() || !docForm.content.trim()) return;
    setSavingDoc(true);
    try {
      if (editingDocId) {
        const updated = await aiApi.updateKnowledge(editingDocId, {
          title: docForm.title.trim(),
          category: docForm.category,
          mode: docForm.mode,
          keywords: docForm.keywords.trim(),
          content: docForm.content.trim(),
        });
        setDocs((prev) => prev.map((d) => (d.id === editingDocId ? updated : d)));
        setEditingDocId(null);
        setDocForm(EMPTY_DOC_FORM);
        toast.success(
          t("Đã cập nhật tài liệu tri thức cưới hỏi.", "Knowledge document updated.")
        );
      } else {
        const created = await aiApi.createKnowledge({
          title: docForm.title.trim(),
          category: docForm.category,
          mode: docForm.mode,
          keywords: docForm.keywords.trim(),
          content: docForm.content.trim(),
          is_active: true,
        });
        setDocs((prev) => [created, ...prev]);
        setDocForm(EMPTY_DOC_FORM);
        toast.success(
          t("Đã bổ sung tri thức mới vào kho RAG.", "Added new knowledge document to RAG.")
        );
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSavingDoc(false);
    }
  };

  const handleStartEditDoc = (doc) => {
    setEditingDocId(doc.id);
    setDocForm({
      title: doc.title || "",
      category: doc.category || "custom",
      mode: doc.mode || "all",
      keywords: doc.keywords || "",
      content: doc.content || "",
    });
  };

  const handleCancelEditDoc = () => {
    setEditingDocId(null);
    setDocForm(EMPTY_DOC_FORM);
  };

  const handleToggleDoc = async (doc) => {
    try {
      const updated = await aiApi.updateKnowledge(doc.id, {
        is_active: !doc.is_active,
      });
      setDocs((prev) => prev.map((d) => (d.id === doc.id ? updated : d)));
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleDeleteDoc = async (doc) => {
    try {
      await aiApi.deleteKnowledge(doc.id);
      setDocs((prev) => prev.filter((d) => d.id !== doc.id));
      if (editingDocId === doc.id) {
        handleCancelEditDoc();
      }
      toast.success(t("Đã xóa tài liệu khỏi kho tri thức.", "Deleted knowledge document."));
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  const handleTestRagSearch = async (e) => {
    e.preventDefault();
    if (!ragQuery.trim()) return;
    setSearchingRag(true);
    try {
      const matches = await aiApi.searchKnowledge(ragQuery.trim(), ragMode, 5);
      setRagMatches(matches);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setSearchingRag(false);
    }
  };

  // --- JSONL Export & Sandbox Handlers ---
  const handlePreviewJsonl = async ({ download = false } = {}) => {
    setExportingJsonl(true);
    try {
      const data = await aiApi.exportTrainingJsonl({
        mode: exportMode,
        includeKnowledge,
        includeConversations,
        limit: 150,
      });
      setExportPreview(data);

      if (download) {
        const blob = new Blob([data?.jsonl || ""], {
          type: "application/x-ndjson;charset=utf-8",
        });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `everwedding-ai-dataset-${exportMode}.jsonl`;
        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
        toast.success(
          t(
            `Đã xuất ${data?.totalSamples || 0} mẫu hội thoại & tri thức (.jsonl).`,
            `Exported ${data?.totalSamples || 0} JSONL training samples.`
          )
        );
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setExportingJsonl(false);
    }
  };

  const handleTestLiveAi = async (e) => {
    e.preventDefault();
    if (!testPrompt.trim()) return;
    setTestingAi(true);
    try {
      const result = await aiApi.chat({
        message: testPrompt.trim(),
        mode: testMode,
      });
      setTestReply(result);
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setTestingAi(false);
    }
  };

  const jsonlPreviewLines = useMemo(() => {
    if (!exportPreview?.jsonl) return [];
    return exportPreview.jsonl.split("\n").filter(Boolean).slice(0, 3);
  }, [exportPreview]);

  return (
    <section
      id="ai-training-panel"
      className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 shadow-xs space-y-5"
    >
      {/* Header */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between border-b border-stone-200 pb-4">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FAF8F5] border border-[#8C6B53]/30 text-[#8C6B53]">
            <Sparkles className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-semibold text-[#1F1A17]">
              {t(
                "Bảng quản trị Prompt & Tri thức AI (AiTrainingPanel)",
                "AI Prompt & Knowledge Management (AiTrainingPanel)"
              )}
            </h2>
            <p className="text-xs text-stone-500 mt-0.5">
              {t(
                "Quản lý phiên bản System Prompt theo vai trò, cập nhật kho tri thức cưới hỏi RAG và xuất tập dữ liệu hội thoại JSONL đã che PII.",
                "Manage versioned System Prompts, update the wedding RAG knowledge base, and export PII-sanitized JSONL datasets."
              )}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => loadTrainingData({ silent: true })}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-[#FAF8F5] px-3 py-1.5 text-xs font-medium text-stone-700 hover:bg-stone-100 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`} />
            {t("Làm mới", "Refresh")}
          </button>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
          <div className="text-[11px] font-medium text-stone-500">
            {t("Kho tri thức đang bật", "Active RAG Docs")}
          </div>
          <div className="mt-1 text-xl font-bold text-[#1F1A17]">
            {activeDocsCount}
            <span className="text-xs font-normal text-stone-400"> / {docs.length}</span>
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
          <div className="text-[11px] font-medium text-stone-500">
            {t("Prompt Chủ tiệc (owner)", "Owner Prompt")}
          </div>
          <div className="mt-1 text-xl font-bold text-emerald-700">
            {ownerActivePrompt ? `v${ownerActivePrompt.version}` : t("Mặc định", "Default")}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
          <div className="text-[11px] font-medium text-stone-500">
            {t("Prompt Khách mời (guest)", "Guest Prompt")}
          </div>
          <div className="mt-1 text-xl font-bold text-[#8C6B53]">
            {guestActivePrompt ? `v${guestActivePrompt.version}` : t("Mặc định", "Default")}
          </div>
        </div>
        <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5">
          <div className="text-[11px] font-medium text-stone-500">
            {t("Tổng phiên bản Prompt", "Total Prompt Versions")}
          </div>
          <div className="mt-1 text-xl font-bold text-[#1F1A17]">
            {prompts.length}
          </div>
        </div>
      </div>

      {/* Sub-navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-stone-100 pb-3">
        {[
          {
            id: "knowledge",
            icon: Database,
            label: t(`Kho tri thức cưới hỏi (${docs.length})`, `Knowledge Base (${docs.length})`),
          },
          {
            id: "prompts",
            icon: FileCode2,
            label: t(`Phiên bản System Prompt (${prompts.length})`, `System Prompts (${prompts.length})`),
          },
          {
            id: "export",
            icon: Download,
            label: t("Xuất JSONL & Kiểm thử AI", "JSONL Export & Live Test"),
          },
        ].map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                isActive
                  ? "bg-[#1F1A17] text-[#FAF8F5]"
                  : "bg-[#FAF8F5] text-stone-600 border border-stone-200 hover:bg-stone-100"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {loading ? (
        <div className="flex items-center justify-center gap-2 py-12 text-xs text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#8C6B53]" />
          <span>{t("Đang tải dữ liệu huấn luyện AI...", "Loading AI training data...")}</span>
        </div>
      ) : activeTab === "knowledge" ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: Add / Edit Knowledge Form */}
          <form
            onSubmit={handleSubmitDoc}
            className="lg:col-span-5 space-y-3 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 self-start"
          >
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1F1A17] flex items-center gap-1.5">
                {editingDocId ? (
                  <Pencil className="h-4 w-4 text-[#8C6B53]" />
                ) : (
                  <Plus className="h-4 w-4 text-[#8C6B53]" />
                )}
                <span>
                  {editingDocId
                    ? t("Cập nhật tài liệu tri thức", "Edit Knowledge Document")
                    : t("Bổ sung tri thức cưới hỏi mới", "Add Wedding Knowledge")}
                </span>
              </h3>
              {editingDocId && (
                <button
                  type="button"
                  onClick={handleCancelEditDoc}
                  className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-stone-500 hover:bg-stone-200/70 cursor-pointer"
                >
                  <X className="h-3 w-3" />
                  {t("Hủy sửa", "Cancel")}
                </button>
              )}
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                {t("Tiêu đề tài liệu *", "Document Title *")}
              </label>
              <input
                type="text"
                required
                minLength={3}
                maxLength={255}
                placeholder={t(
                  "VD: Trình tự lễ rước dâu miền Nam & lễ vật chuẩn",
                  "e.g. Vietnamese Wedding Ceremony Steps"
                )}
                value={docForm.title}
                onChange={(e) => setDocForm((p) => ({ ...p, title: e.target.value }))}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div>
                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                  {t("Danh mục", "Category")}
                </label>
                <select
                  value={docForm.category}
                  onChange={(e) => setDocForm((p) => ({ ...p, category: e.target.value }))}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
                >
                  {CATEGORY_OPTIONS.map((opt) => (
                    <option key={opt.id} value={opt.id}>
                      {isEnglish ? opt.en : opt.vi}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                  {t("Phạm vi áp dụng", "Target Mode")}
                </label>
                <select
                  value={docForm.mode}
                  onChange={(e) => setDocForm((p) => ({ ...p, mode: e.target.value }))}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
                >
                  <option value="all">{t("Cả Chủ tiệc & Khách mời", "Both Owner & Guest")}</option>
                  <option value="owner">{t("Chỉ Chủ tiệc (owner)", "Owner only")}</option>
                  <option value="guest">{t("Chỉ Khách mời (guest)", "Guest only")}</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                {t("Từ khóa truy xuất RAG", "RAG Keywords")}
              </label>
              <input
                type="text"
                placeholder={t(
                  "VD: ruoc dau le vat trap gia tien dresscode",
                  "e.g. ceremony budget vietqr rsvp"
                )}
                value={docForm.keywords}
                onChange={(e) => setDocForm((p) => ({ ...p, keywords: e.target.value }))}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-600 mb-1">
                {t("Nội dung chuẩn cho AI tham khảo *", "Knowledge Content *")}
              </label>
              <textarea
                rows={5}
                required
                minLength={10}
                placeholder={t(
                  "Nhập kiến thức cưới hỏi, quy chuẩn ngân sách hoặc hướng dẫn tính năng EverWedding...",
                  "Enter detailed wedding advice or EverWedding guidance..."
                )}
                value={docForm.content}
                onChange={(e) => setDocForm((p) => ({ ...p, content: e.target.value }))}
                className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={savingDoc}
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] py-2.5 text-xs font-semibold text-[#FAF8F5] hover:bg-[#3A312C] disabled:opacity-50 cursor-pointer"
            >
              {savingDoc && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>
                {editingDocId
                  ? t("Lưu cập nhật tri thức", "Save Knowledge Changes")
                  : t("Thêm vào Kho tri thức RAG", "Add to RAG Knowledge Base")}
              </span>
            </button>
          </form>

          {/* Right: RAG Preview + Filter + Docs List */}
          <div className="lg:col-span-7 space-y-3">
            {/* RAG Search Test Bar */}
            <form
              onSubmit={handleTestRagSearch}
              className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3 space-y-2"
            >
              <div className="text-[11px] font-semibold text-stone-600">
                {t("Kiểm thử truy xuất RAG theo câu hỏi mẫu:", "Test RAG Retrieval:")}
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <select
                  value={ragMode}
                  onChange={(e) => setRagMode(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs text-[#1F1A17] focus:outline-none"
                >
                  <option value="owner">owner</option>
                  <option value="guest">guest</option>
                </select>
                <div className="relative flex-1">
                  <Search className="h-3.5 w-3.5 text-stone-400 absolute left-2.5 top-2" />
                  <input
                    type="text"
                    placeholder={t(
                      "Nhập thử câu hỏi (VD: tỷ lệ ngân sách, 5 mẫu thiệp 3D...)",
                      "Try a question (e.g. budget ratio, RSVP...)"
                    )}
                    value={ragQuery}
                    onChange={(e) => setRagQuery(e.target.value)}
                    className="w-full rounded-lg border border-stone-300 bg-white pl-8 pr-3 py-1.5 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={searchingRag || !ragQuery.trim()}
                  className="inline-flex items-center justify-center gap-1 rounded-lg bg-[#8C6B53] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#755742] disabled:opacity-50 cursor-pointer"
                >
                  {searchingRag && <Loader2 className="h-3 w-3 animate-spin" />}
                  {t("Tìm RAG", "Test RAG")}
                </button>
              </div>

              {Array.isArray(ragMatches) && (
                <div className="rounded-lg border border-emerald-200 bg-emerald-50/80 p-2.5 text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold text-emerald-800">
                    <span>
                      {t(
                        `Khớp ${ragMatches.length} tài liệu tri thức:`,
                        `Matched ${ragMatches.length} knowledge doc(s):`
                      )}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRagMatches(null)}
                      className="text-emerald-700 hover:text-emerald-900 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  {ragMatches.length === 0 ? (
                    <p className="text-emerald-700">
                      {t("Chưa có tài liệu nào khớp từ khóa này.", "No matching documents found.")}
                    </p>
                  ) : (
                    ragMatches.map((m) => (
                      <p key={m.id} className="text-emerald-900">
                        • <strong>{m.title}</strong> ({t("điểm khớp", "score")}: {m.score})
                      </p>
                    ))
                  )}
                </div>
              )}
            </form>

            {/* Filter Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <input
                type="text"
                placeholder={t("Lọc danh sách tri thức...", "Filter knowledge docs...")}
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                className="flex-1 min-w-[160px] rounded-lg border border-stone-200 bg-white px-3 py-1.5 text-xs focus:border-[#8C6B53] focus:outline-none"
              />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="all">{t("Mọi danh mục", "All categories")}</option>
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {isEnglish ? opt.en : opt.vi}
                  </option>
                ))}
              </select>
              <select
                value={filterMode}
                onChange={(e) => setFilterMode(e.target.value)}
                className="rounded-lg border border-stone-200 bg-white px-2.5 py-1.5 text-xs focus:outline-none"
              >
                <option value="all">{t("Mọi chế độ", "All modes")}</option>
                <option value="owner">owner</option>
                <option value="guest">guest</option>
              </select>
            </div>

            {/* Knowledge Docs List */}
            <div className="max-h-[460px] overflow-y-auto space-y-2.5 pr-1">
              {visibleDocs.length === 0 ? (
                <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] py-8 text-center text-xs text-stone-500">
                  {t("Không có tài liệu tri thức nào khớp bộ lọc.", "No knowledge documents match.")}
                </div>
              ) : (
                visibleDocs.map((doc) => {
                  const isEditing = editingDocId === doc.id;
                  return (
                    <div
                      key={doc.id}
                      className={`rounded-xl border p-3.5 text-xs transition ${
                        isEditing
                          ? "border-[#8C6B53] bg-[#FAF8F5]"
                          : doc.is_active
                            ? "border-stone-200 bg-white"
                            : "border-stone-200 bg-stone-50 opacity-70"
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="font-semibold text-[#1F1A17]">{doc.title}</span>
                            <span className="rounded-full bg-[#FAF8F5] border border-stone-200 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                              {getCategoryLabel(doc.category)}
                            </span>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                              {doc.mode}
                            </span>
                          </div>
                          <p className="mt-1.5 text-stone-600 leading-relaxed whitespace-pre-wrap">
                            {doc.content}
                          </p>
                          {doc.keywords && (
                            <p className="mt-1.5 text-[10px] text-stone-400 truncate">
                              {t("Từ khóa:", "Keywords:")} {doc.keywords}
                            </p>
                          )}
                        </div>

                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleToggleDoc(doc)}
                            className={`rounded-full px-2.5 py-1 text-[10px] font-semibold cursor-pointer ${
                              doc.is_active
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : "bg-stone-200 text-stone-600"
                            }`}
                          >
                            {doc.is_active ? t("Đang bật", "Active") : t("Đã tắt", "Off")}
                          </button>
                          <button
                            type="button"
                            onClick={() => handleStartEditDoc(doc)}
                            title={t("Chỉnh sửa tài liệu", "Edit document")}
                            className="rounded-md p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#1F1A17] cursor-pointer"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteDoc(doc)}
                            title={t("Xóa tài liệu", "Delete document")}
                            className="rounded-md p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </div>
      ) : activeTab === "prompts" ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-stone-600">
              {t("Chế độ System Prompt:", "Prompt Mode:")}
            </span>
            {[
              { id: "owner", label: t("Trợ lý Cặp đôi (owner)", "Couple Planner (owner)") },
              { id: "guest", label: t("Lễ tân Khách mời (guest)", "Guest Concierge (guest)") },
            ].map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setPromptMode(m.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold border transition cursor-pointer ${
                  promptMode === m.id
                    ? "border-[#8C6B53] bg-[#FAF8F5] text-[#1F1A17]"
                    : "border-stone-200 bg-white text-stone-500 hover:bg-stone-50"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          {activeModePrompt ? (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4 text-xs space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                  <span>
                    {t(
                      `Đang kích hoạt: Phiên bản v${activeModePrompt.version} (${activeModePrompt.mode})`,
                      `Currently Active: Version v${activeModePrompt.version} (${activeModePrompt.mode})`
                    )}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => handleClonePromptToEditor(activeModePrompt.content)}
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-medium text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                >
                  <Copy className="h-3 w-3" />
                  {t("Chép vào khung soạn", "Clone to editor")}
                </button>
              </div>
              <p className="text-emerald-950 whitespace-pre-wrap leading-relaxed">
                {activeModePrompt.content}
              </p>
            </div>
          ) : (
            <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 text-xs text-stone-600">
              {t(
                `Chế độ "${promptMode}" hiện đang dùng System Prompt mặc định trong mã nguồn. Bạn có thể tạo phiên bản v1 bên dưới để tùy biến ngay mà không cần deploy lại.`,
                `Mode "${promptMode}" is currently using the built-in System Prompt. Create v1 below to customize behavior dynamically.`
              )}
            </div>
          )}

          <form
            onSubmit={handleSavePrompt}
            className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-3"
          >
            <div className="flex items-center justify-between gap-2">
              <label className="text-xs font-semibold text-[#1F1A17]">
                {t(
                  `Soạn phiên bản System Prompt mới cho chế độ "${promptMode}":`,
                  `Author a new System Prompt version for "${promptMode}":`
                )}
              </label>
              <span className="text-[11px] text-stone-400">
                {newPromptContent.length} / 8000
              </span>
            </div>
            <textarea
              rows={4}
              required
              minLength={5}
              maxLength={8000}
              placeholder={t(
                "Ví dụ: Luôn nhắc cặp đôi giữ quỹ dự phòng tối thiểu 10%, trình bày rõ ràng theo đơn vị VNĐ và gợi ý kiểm tra cảnh báo 85%/100%...",
                "e.g. Always recommend a 10% wedding contingency reserve and concise bullet summaries..."
              )}
              value={newPromptContent}
              onChange={(e) => setNewPromptContent(e.target.value)}
              className="w-full rounded-xl border border-stone-300 bg-white p-3 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
            />
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label className="inline-flex items-center gap-2 text-xs text-stone-600 cursor-pointer">
                <input
                  type="checkbox"
                  checked={activateOnCreate}
                  onChange={(e) => setActivateOnCreate(e.target.checked)}
                  className="rounded border-stone-300 accent-[#1F1A17]"
                />
                <span>
                  {t("Kích hoạt ngay sau khi lưu phiên bản mới", "Activate immediately after saving")}
                </span>
              </label>

              <button
                type="submit"
                disabled={savingPrompt || !newPromptContent.trim()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#1F1A17] px-4 py-2 text-xs font-semibold text-[#FAF8F5] hover:bg-[#3A312C] disabled:opacity-50 cursor-pointer"
              >
                {savingPrompt && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{t("Lưu phiên bản Prompt mới", "Save New Prompt Version")}</span>
              </button>
            </div>
          </form>

          <div className="space-y-2">
            <div className="text-xs font-semibold text-stone-600">
              {t(
                `Lịch sử phiên bản (${filteredPrompts.length}):`,
                `Version History (${filteredPrompts.length}):`
              )}
            </div>
            {filteredPrompts.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center border border-dashed border-stone-200 rounded-xl">
                {t("Chưa có phiên bản tùy chỉnh nào cho chế độ này.", "No custom versions saved yet.")}
              </p>
            ) : (
              filteredPrompts.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 rounded-xl border border-stone-200 bg-white p-3.5 text-xs"
                >
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center rounded-md bg-[#1F1A17] px-2 py-0.5 text-[10px] font-bold text-[#FAF8F5]">
                        v{p.version}
                      </span>
                      <span className="text-[11px] text-stone-500">
                        {p.users?.full_name || p.users?.email || "Admin"}
                      </span>
                    </div>
                    <p className="text-stone-700 whitespace-pre-wrap leading-relaxed">
                      {p.content}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {p.is_active ? (
                      <span className="rounded-full bg-emerald-100 px-2.5 py-1 text-[10px] font-semibold text-emerald-800">
                        {t("Đang chạy", "Active")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={activatingId === p.id}
                        onClick={() => handleActivatePrompt(p.id)}
                        className="inline-flex items-center gap-1 rounded-full border border-[#8C6B53]/50 bg-[#FAF8F5] px-3 py-1 text-[10px] font-semibold text-[#6F523D] hover:bg-stone-100 disabled:opacity-50 cursor-pointer"
                      >
                        {activatingId === p.id && <Loader2 className="h-3 w-3 animate-spin" />}
                        {t("Kích hoạt", "Activate")}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left: JSONL Export */}
          <div className="lg:col-span-5 rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-3.5 self-start">
            <div className="flex items-start justify-between gap-2">
              <h3 className="text-sm font-semibold text-[#1F1A17] flex items-center gap-1.5">
                <BookOpen className="h-4 w-4 text-[#8C6B53]" />
                <span>{t("Xuất dữ liệu hội thoại JSONL", "Export Conversation JSONL")}</span>
              </h3>
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                <ShieldCheck className="h-3 w-3" />
                {t("Đã che PII", "PII Safe")}
              </span>
            </div>

            <p className="text-xs text-stone-600 leading-relaxed">
              {t(
                "Xuất tập dữ liệu chuẩn OpenAI / LoRA Fine-tuning (.jsonl) từ Kho tri thức cưới hỏi và lịch sử hội thoại thực tế. Toàn bộ SĐT, Email, STK và CCCD được tự động che trước khi xuất.",
                "Export OpenAI / LoRA fine-tuning JSONL datasets from active RAG docs and real chat sessions. Phone, email, bank account, and ID numbers are automatically masked."
              )}
            </p>

            <div className="space-y-2 text-xs">
              <div>
                <label className="block text-[11px] font-medium text-stone-600 mb-1">
                  {t("Lọc chế độ dữ liệu:", "Dataset Mode:")}
                </label>
                <select
                  value={exportMode}
                  onChange={(e) => setExportMode(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-2.5 py-2 text-xs focus:outline-none"
                >
                  <option value="all">{t("Tất cả (owner + guest)", "All (owner + guest)")}</option>
                  <option value="owner">{t("Chỉ Chủ tiệc (owner)", "Owner only")}</option>
                  <option value="guest">{t("Chỉ Khách mời (guest)", "Guest only")}</option>
                </select>
              </div>

              <label className="flex items-center gap-2 text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeKnowledge}
                  onChange={(e) => setIncludeKnowledge(e.target.checked)}
                  className="accent-[#1F1A17]"
                />
                <span>{t("Bao gồm mẫu từ Kho tri thức RAG đang bật", "Include active RAG knowledge")}</span>
              </label>

              <label className="flex items-center gap-2 text-stone-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={includeConversations}
                  onChange={(e) => setIncludeConversations(e.target.checked)}
                  className="accent-[#1F1A17]"
                />
                <span>{t("Bao gồm lịch sử hội thoại thực tế", "Include real chat sessions")}</span>
              </label>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={exportingJsonl || (!includeKnowledge && !includeConversations)}
                onClick={() => handlePreviewJsonl({ download: false })}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-stone-300 bg-white px-3 py-2 text-xs font-semibold text-[#1F1A17] hover:bg-stone-100 disabled:opacity-50 cursor-pointer"
              >
                {exportingJsonl && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>{t("Xem trước mẫu", "Preview Samples")}</span>
              </button>
              <button
                type="button"
                disabled={exportingJsonl || (!includeKnowledge && !includeConversations)}
                onClick={() => handlePreviewJsonl({ download: true })}
                className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#1F1A17] px-3 py-2 text-xs font-semibold text-[#FAF8F5] hover:bg-[#3A312C] disabled:opacity-50 cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>{t("Tải tệp .jsonl", "Download .jsonl")}</span>
              </button>
            </div>

            {exportPreview && (
              <div className="rounded-xl border border-stone-200 bg-white p-3 space-y-2 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-[#1F1A17]">
                  <span>
                    {t("Tổng mẫu:", "Total:")} {exportPreview.totalSamples}
                  </span>
                  <span className="text-stone-500 font-normal">
                    RAG: {exportPreview.knowledgeSamples} · Chat: {exportPreview.conversationSamples}
                  </span>
                </div>
                {jsonlPreviewLines.length > 0 && (
                  <pre className="max-h-36 overflow-auto rounded-lg bg-stone-900 p-2.5 text-[10px] text-emerald-300 leading-relaxed">
                    {jsonlPreviewLines.join("\n")}
                  </pre>
                )}
                {exportPreview.exportedAt && (
                  <div className="text-[10px] text-stone-400">
                    {t("Cập nhật lúc:", "Generated at:")}{" "}
                    {formatDateTime(exportPreview.exportedAt, isEnglish)}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Right: Live AI Tester */}
          <div className="lg:col-span-7 space-y-3">
            <div className="rounded-xl border border-stone-200 bg-white p-4 space-y-3">
              <div>
                <h3 className="text-sm font-semibold text-[#1F1A17]">
                  {t("Kiểm thử phản hồi AI trực tiếp", "Live AI Prompt & RAG Sandbox")}
                </h3>
                <p className="text-xs text-stone-500 mt-0.5">
                  {t(
                    "Gửi câu hỏi kiểm chứng phiên bản System Prompt vừa kích hoạt và số lượng tài liệu RAG được truy xuất.",
                    "Send a test query to verify the active System Prompt version and retrieved RAG docs."
                  )}
                </p>
              </div>

              <form onSubmit={handleTestLiveAi} className="flex flex-col sm:flex-row gap-2">
                <select
                  value={testMode}
                  onChange={(e) => setTestMode(e.target.value)}
                  className="rounded-lg border border-stone-300 bg-[#FAF8F5] px-3 py-2 text-xs font-medium text-[#1F1A17] focus:outline-none"
                >
                  <option value="owner">{t("Chế độ Chủ tiệc (owner)", "Owner mode")}</option>
                  <option value="guest">{t("Chế độ Khách mời (guest)", "Guest mode")}</option>
                </select>
                <input
                  type="text"
                  placeholder={t(
                    "Nhập câu hỏi kiểm thử tri thức cưới hỏi vừa nạp...",
                    "Enter a test question for the chatbot..."
                  )}
                  value={testPrompt}
                  onChange={(e) => setTestPrompt(e.target.value)}
                  className="flex-1 rounded-lg border border-stone-300 px-3 py-2 text-xs text-[#1F1A17] focus:border-[#8C6B53] focus:outline-none"
                />
                <button
                  type="submit"
                  disabled={testingAi || !testPrompt.trim()}
                  className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#8C6B53] px-4 py-2 text-xs font-semibold text-white hover:bg-[#755742] disabled:opacity-50 cursor-pointer"
                >
                  {testingAi ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>{t("Gửi thử", "Send Test")}</span>
                </button>
              </form>

              {testReply && (
                <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-4 space-y-2.5 text-xs">
                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-stone-600">
                    <span className="rounded-full bg-white border border-stone-200 px-2.5 py-0.5">
                      Model: <strong>{testReply.model || "default"}</strong>
                    </span>
                    <span className="rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-emerald-800">
                      Prompt: <strong>v{testReply.promptVersion || 0}</strong>
                    </span>
                    <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-amber-800">
                      RAG: <strong>{testReply.ragUsedCount || 0}</strong>{" "}
                      {t("tài liệu", "docs")}
                    </span>
                    {typeof testReply.latencyMs === "number" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-white border border-stone-200 px-2.5 py-0.5">
                        <Clock className="h-3 w-3 text-stone-400" />
                        {(testReply.latencyMs / 1000).toFixed(1)}s
                      </span>
                    )}
                  </div>

                  {Array.isArray(testReply.ragTitles) && testReply.ragTitles.length > 0 && (
                    <div className="text-[11px] text-stone-500">
                      <strong>{t("Tri thức đã nạp:", "Injected RAG docs:")}</strong>{" "}
                      {testReply.ragTitles.join(" · ")}
                    </div>
                  )}

                  <div className="rounded-lg border border-stone-200 bg-white p-3 text-[#1F1A17] whitespace-pre-wrap leading-relaxed">
                    {testReply.reply}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
