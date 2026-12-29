import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Briefcase,
  CalendarDays,
  Check,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  Flag,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Search,
  Sparkles,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
} from "lucide-react";
import * as XLSX from "xlsx";
import { Modal, useToast } from "../../components/common";
import { useLanguage } from "../../hooks/useLanguage";
import { AI_TOOL_EXECUTED_EVENT } from "../../services/aiActionDispatcher";
import { extractApiError } from "../../services/api";
import taskApi from "../../services/taskApi";
import vendorApi from "../../services/vendorApi";
import weddingApi from "../../services/weddingApi";
import CollaboratorsModal from "../onboarding/CollaboratorsModal";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding } from "./useCurrentWedding";

const MILESTONE_ORDER = [
  "12m",
  "6m",
  "3m",
  "1m",
  "1w",
  "wedding_day",
  "unscheduled",
];

const MILESTONE_META = {
  "12m": {
    label: "Trước lễ cưới 6–12 tháng",
    labelEn: "6–12 Months Before",
    short: "6–12 tháng",
    shortEn: "6–12 mos",
    defaultOffsetDays: -210,
    dot: "bg-indigo-500",
    accent: "text-indigo-700 bg-indigo-50 border-indigo-200",
  },
  "6m": {
    label: "Trước lễ cưới 3–6 tháng",
    labelEn: "3–6 Months Before",
    short: "3–6 tháng",
    shortEn: "3–6 mos",
    defaultOffsetDays: -135,
    dot: "bg-blue-500",
    accent: "text-blue-700 bg-blue-50 border-blue-200",
  },
  "3m": {
    label: "Trước lễ cưới 1–3 tháng",
    labelEn: "1–3 Months Before",
    short: "1–3 tháng",
    shortEn: "1–3 mos",
    defaultOffsetDays: -60,
    dot: "bg-teal-500",
    accent: "text-teal-700 bg-teal-50 border-teal-200",
  },
  "1m": {
    label: "Trước lễ cưới 2–4 tuần",
    labelEn: "2–4 Weeks Before",
    short: "2–4 tuần",
    shortEn: "2–4 wks",
    defaultOffsetDays: -21,
    dot: "bg-amber-500",
    accent: "text-amber-800 bg-amber-50 border-amber-200",
  },
  "1w": {
    label: "Tuần lễ trước ngày cưới",
    labelEn: "Final Week Before",
    short: "Tuần cuối",
    shortEn: "Final wk",
    defaultOffsetDays: -4,
    dot: "bg-orange-500",
    accent: "text-orange-800 bg-orange-50 border-orange-200",
  },
  wedding_day: {
    label: "Ngày diễn ra lễ cưới",
    labelEn: "Wedding Day",
    short: "Ngày cưới",
    shortEn: "Wedding day",
    defaultOffsetDays: 0,
    dot: "bg-rose-500",
    accent: "text-rose-700 bg-rose-50 border-rose-200",
  },
  unscheduled: {
    label: "Chưa xếp ngày đến hạn",
    labelEn: "Unscheduled",
    short: "Chưa hẹn",
    shortEn: "No date",
    defaultOffsetDays: null,
    dot: "bg-stone-400",
    accent: "text-stone-700 bg-stone-100 border-stone-200",
  },
};

const CATEGORY_SUGGESTIONS = [
  "Kế hoạch",
  "Địa điểm",
  "Khách mời",
  "Trang trí",
  "Trang phục",
  "Ảnh & Video",
  "Thiệp mời",
  "Nghi lễ",
  "Chương trình",
  "Bàn tiệc",
  "Nhà cung cấp",
  "Hậu cần",
  "Điều phối",
  "Đón khách",
];

function formatDateDisplay(value, isEnglish = false) {
  if (!value) return "—";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleDateString(isEnglish ? "en-GB" : "vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function addDaysToIsoDate(isoDate, offsetDays) {
  if (!isoDate || offsetDays === null || offsetDays === undefined) return "";
  const d = new Date(isoDate);
  if (Number.isNaN(d.getTime())) return "";
  const next = new Date(
    Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() + offsetDays)
  );
  return next.toISOString().slice(0, 10);
}

function getDaysUntilWedding(weddingDate) {
  if (!weddingDate) return null;
  const target = new Date(weddingDate);
  if (Number.isNaN(target.getTime())) return null;
  const now = new Date();
  const targetUtc = Date.UTC(
    target.getUTCFullYear(),
    target.getUTCMonth(),
    target.getUTCDate()
  );
  const nowUtc = Date.UTC(
    now.getUTCFullYear(),
    now.getUTCMonth(),
    now.getUTCDate()
  );
  return Math.round((targetUtc - nowUtc) / (24 * 60 * 60 * 1000));
}

function getPriorityMeta(priority, isEnglish = false) {
  if (priority === "high") {
    return {
      key: "high",
      label: isEnglish ? "High" : "Ưu tiên cao",
      badge: "bg-rose-50 text-rose-700 border-rose-200",
      dot: "bg-rose-500",
    };
  }
  if (priority === "low") {
    return {
      key: "low",
      label: isEnglish ? "Low" : "Thấp",
      badge: "bg-stone-100 text-stone-600 border-stone-200",
      dot: "bg-stone-400",
    };
  }
  return {
    key: "medium",
    label: isEnglish ? "Medium" : "Trung bình",
    badge: "bg-amber-50 text-amber-800 border-amber-200",
    dot: "bg-amber-500",
  };
}

function getStatusMeta(status, isEnglish = false) {
  if (status === "done") {
    return {
      key: "done",
      label: isEnglish ? "Completed" : "Hoàn thành",
      badge: "bg-emerald-50 text-emerald-700 border-emerald-200",
    };
  }
  if (status === "in_progress") {
    return {
      key: "in_progress",
      label: isEnglish ? "In Progress" : "Đang làm",
      badge: "bg-blue-50 text-blue-700 border-blue-200",
    };
  }
  return {
    key: "todo",
    label: isEnglish ? "To Do" : "Chờ làm",
    badge: "bg-stone-100 text-stone-700 border-stone-200",
  };
}

function getMemberRoleLabel(member, wedding, isEnglish = false) {
  if (member.isOwner) {
    const coupleLabel =
      wedding?.groom_name && wedding?.bride_name
        ? `${wedding.groom_name} & ${wedding.bride_name}`
        : isEnglish
          ? "Bride & Groom"
          : "Cô dâu / Chú rể";
    return isEnglish ? `Owner (${coupleLabel})` : `Chủ sự kiện (${coupleLabel})`;
  }
  if (member.role === "viewer") {
    return isEnglish ? "Co-organizer (Viewer)" : "Người đồng tổ chức (Chỉ xem)";
  }
  return isEnglish ? "Co-organizer (Editor)" : "Người đồng tổ chức";
}

export default function ChecklistPage() {
  const toast = useToast();
  const { isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();
  const weddingId = wedding?.id;

  const [summary, setSummary] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [membersData, setMembersData] = useState({ owner: null, collaborators: [] });
  const [vendors, setVendors] = useState([]);
  const [loadedWeddingId, setLoadedWeddingId] = useState("");
  const [loadError, setLoadError] = useState("");

  // Filters
  const [milestoneFilter, setMilestoneFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all"); // all | todo | in_progress | done | overdue
  const [priorityFilter, setPriorityFilter] = useState("all"); // all | high | medium | low
  const [assigneeFilter, setAssigneeFilter] = useState("all"); // all | unassigned | <userId>
  const [searchQuery, setSearchQuery] = useState("");

  // Inline busy map
  const [busyTaskIds, setBusyTaskIds] = useState({});

  // Modals
  const [isInitModalOpen, setIsInitModalOpen] = useState(false);
  const [selectedMilestones, setSelectedMilestones] = useState([
    "12m",
    "6m",
    "3m",
    "1m",
    "1w",
    "wedding_day",
  ]);
  const [initializing, setInitializing] = useState(false);

  const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [taskForm, setTaskForm] = useState({
    title: "",
    description: "",
    due_date: "",
    priority: "medium",
    status: "todo",
    category: "",
    assignee_id: "",
    vendor_id: "",
  });
  const [savingTask, setSavingTask] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [isCollabOpen, setIsCollabOpen] = useState(false);

  const canFetch = Boolean(weddingId && !String(weddingId).startsWith("local-"));
  const loading = canFetch && loadedWeddingId !== String(weddingId);

  const refreshMembers = useCallback(async () => {
    if (!canFetch) return;
    try {
      const data = await weddingApi.getMembers(weddingId);
      setMembersData({
        owner: data?.owner || null,
        collaborators: Array.isArray(data?.collaborators)
          ? data.collaborators
          : [],
      });
    } catch {
      // ignore if viewer or endpoint temporarily fails
    }
  }, [canFetch, weddingId]);

  const refreshChecklist = useCallback(async () => {
    if (!canFetch) return null;
    const overview = await taskApi.getChecklistOverview(weddingId);
    setSummary(overview.summary);
    setTasks(overview.tasks);
    return overview;
  }, [canFetch, weddingId]);

  // Fetch templates once
  useEffect(() => {
    let cancelled = false;
    taskApi
      .getTaskTemplates()
      .then((list) => {
        if (!cancelled && Array.isArray(list)) {
          setTemplates(list);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  // Fetch checklist overview, collaborators and vendors for current wedding
  useEffect(() => {
    if (!canFetch) return undefined;
    let cancelled = false;

    Promise.allSettled([
      taskApi.getChecklistOverview(weddingId),
      weddingApi.getMembers(weddingId),
      vendorApi.getVendors(weddingId, { limit: 100 }),
    ])
      .then(([overviewRes, membersRes, vendorsRes]) => {
        if (cancelled) return;
        if (overviewRes.status === "fulfilled") {
          setSummary(overviewRes.value.summary);
          setTasks(overviewRes.value.tasks);
          setLoadError("");
        } else {
          setLoadError(
            extractApiError(
              overviewRes.reason,
              t(
                "Không thể tải danh sách checklist công việc.",
                "Failed to load wedding checklist."
              )
            ).message
          );
        }
        if (membersRes.status === "fulfilled" && membersRes.value) {
          setMembersData({
            owner: membersRes.value.owner || null,
            collaborators: Array.isArray(membersRes.value.collaborators)
              ? membersRes.value.collaborators
              : [],
          });
        }
        if (vendorsRes.status === "fulfilled" && vendorsRes.value) {
          setVendors(
            Array.isArray(vendorsRes.value.items) ? vendorsRes.value.items : []
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadedWeddingId(String(weddingId));
      });

    return () => {
      cancelled = true;
    };
  }, [canFetch, weddingId, t]);

  // Live refresh when AI Chatbot confirms an `add_task_draft` action
  useEffect(() => {
    if (!canFetch) return undefined;
    const handleAiToolExecuted = (event) => {
      if (event.detail?.domain === "tasks") {
        refreshChecklist().catch(() => {});
      }
    };
    window.addEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    return () => {
      window.removeEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    };
  }, [canFetch, refreshChecklist]);

  // Unified assignable team list (Owner = Couple + Co-organizers)
  const assignableMembers = useMemo(() => {
    const list = [];
    const seen = new Set();

    if (membersData.owner?.id) {
      seen.add(membersData.owner.id);
      list.push({
        id: membersData.owner.id,
        name:
          membersData.owner.full_name ||
          membersData.owner.email?.split("@")[0] ||
          t("Chủ sự kiện", "Event Owner"),
        email: membersData.owner.email || "",
        role: "owner",
        isOwner: true,
      });
    }

    (membersData.collaborators || []).forEach((c) => {
      const uid = c.userId || c.id;
      if (!uid || seen.has(uid)) return;
      seen.add(uid);
      list.push({
        id: uid,
        name:
          c.fullName ||
          c.full_name ||
          c.email?.split("@")[0] ||
          t("Người đồng tổ chức", "Co-organizer"),
        email: c.email || "",
        role: c.role || "editor",
        isOwner: false,
      });
    });

    return list;
  }, [membersData, t]);

  const assigneeById = useMemo(() => {
    const map = new Map();
    assignableMembers.forEach((m) => map.set(m.id, m));
    return map;
  }, [assignableMembers]);

  const stats = useMemo(() => {
    const totalTasks = summary?.totalTasks ?? tasks.length;
    const doneCount =
      summary?.doneCount ?? tasks.filter((item) => item.status === "done").length;
    const inProgressCount =
      summary?.inProgressCount ??
      tasks.filter((item) => item.status === "in_progress").length;
    const todoCount =
      summary?.todoCount ?? tasks.filter((item) => item.status === "todo").length;
    const overdueCount =
      summary?.overdueCount ?? tasks.filter((item) => item.isOverdue).length;
    const dueSoonCount = summary?.dueSoonCount ?? 0;
    const completionPercent =
      summary?.completionPercent ??
      (totalTasks > 0 ? Math.round((doneCount / totalTasks) * 100) : 0);
    const assignedCount = tasks.filter((item) => Boolean(item.assignee_id)).length;
    const coOrgAssignedCount = tasks.filter(
      (item) =>
        item.assignee_id &&
        membersData.owner?.id &&
        item.assignee_id !== membersData.owner.id
    ).length;

    return {
      totalTasks,
      doneCount,
      inProgressCount,
      todoCount,
      overdueCount,
      dueSoonCount,
      completionPercent: Math.round(Number(completionPercent) || 0),
      assignedCount,
      unassignedCount: Math.max(0, totalTasks - assignedCount),
      coOrgAssignedCount,
      byMilestone: summary?.byMilestone || {},
    };
  }, [summary, tasks, membersData.owner]);

  const filteredTasks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tasks.filter((task) => {
      if (milestoneFilter !== "all" && task.milestone !== milestoneFilter) {
        return false;
      }
      if (statusFilter === "overdue") {
        if (!task.isOverdue) return false;
      } else if (statusFilter !== "all" && task.status !== statusFilter) {
        return false;
      }
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      if (assigneeFilter === "unassigned") {
        if (task.assignee_id) return false;
      } else if (assigneeFilter !== "all" && task.assignee_id !== assigneeFilter) {
        return false;
      }
      if (q) {
        const hay = `${task.title || ""} ${task.description || ""} ${task.category || ""} ${task.assignee?.full_name || ""} ${task.vendor?.name || ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    tasks,
    milestoneFilter,
    statusFilter,
    priorityFilter,
    assigneeFilter,
    searchQuery,
  ]);

  const groupedByMilestone = useMemo(() => {
    const map = new Map();
    MILESTONE_ORDER.forEach((m) => map.set(m, []));
    filteredTasks.forEach((task) => {
      const key = map.has(task.milestone) ? task.milestone : "unscheduled";
      map.get(key).push(task);
    });
    return MILESTONE_ORDER.map((m) => ({
      milestone: m,
      meta: MILESTONE_META[m],
      items: map.get(m) || [],
    })).filter((group) => group.items.length > 0);
  }, [filteredTasks]);

  const weddingDateIso = summary?.weddingDate || wedding?.wedding_date || "";
  const daysToWedding = getDaysUntilWedding(weddingDateIso);

  // --- Handlers ---
  const setTaskBusy = (taskId, isBusy) => {
    setBusyTaskIds((prev) => {
      const next = { ...prev };
      if (isBusy) next[taskId] = true;
      else delete next[taskId];
      return next;
    });
  };

  const handleToggleDone = async (task) => {
    if (!canFetch || busyTaskIds[task.id]) return;
    const nextStatus = task.status === "done" ? "todo" : "done";
    setTaskBusy(task.id, true);
    try {
      await taskApi.updateTask(task.id, { status: nextStatus });
      await refreshChecklist();
      if (nextStatus === "done") {
        toast.success(
          t(`Đã hoàn thành: "${task.title}"`, `Completed: "${task.title}"`)
        );
      }
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể cập nhật trạng thái công việc.", "Failed to update task status.")
        ).message
      );
    } finally {
      setTaskBusy(task.id, false);
    }
  };

  const handleInlineStatusChange = async (task, nextStatus) => {
    if (!canFetch || busyTaskIds[task.id] || task.status === nextStatus) return;
    setTaskBusy(task.id, true);
    try {
      await taskApi.updateTask(task.id, { status: nextStatus });
      await refreshChecklist();
      toast.success(
        t("Đã cập nhật trạng thái công việc.", "Task status updated.")
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể đổi trạng thái.", "Failed to update status.")
        ).message
      );
    } finally {
      setTaskBusy(task.id, false);
    }
  };

  const handleInlineAssigneeChange = async (task, nextAssigneeId) => {
    if (!canFetch || busyTaskIds[task.id]) return;
    const normalized = nextAssigneeId || null;
    if ((task.assignee_id || null) === normalized) return;
    setTaskBusy(task.id, true);
    try {
      await taskApi.updateTask(task.id, { assignee_id: normalized });
      await refreshChecklist();
      const member = normalized ? assigneeById.get(normalized) : null;
      toast.success(
        member
          ? t(
              `Đã phân công "${task.title}" cho ${member.name}`,
              `Assigned "${task.title}" to ${member.name}`
            )
          : t("Đã gỡ người phụ trách công việc.", "Unassigned task.")
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể gán người phụ trách.", "Failed to assign member.")
        ).message
      );
    } finally {
      setTaskBusy(task.id, false);
    }
  };

  const openInitModal = () => {
    setSelectedMilestones(["12m", "6m", "3m", "1m", "1w", "wedding_day"]);
    setIsInitModalOpen(true);
  };

  const toggleMilestoneSelection = (key) => {
    setSelectedMilestones((prev) =>
      prev.includes(key) ? prev.filter((item) => item !== key) : [...prev, key]
    );
  };

  const handleInitTemplates = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (selectedMilestones.length === 0) {
      toast.error(
        t("Vui lòng chọn ít nhất 1 mốc thời gian.", "Please select at least 1 milestone.")
      );
      return;
    }
    setInitializing(true);
    try {
      const res = await taskApi.initTasksFromTemplates(weddingId, {
        milestones: selectedMilestones,
      });
      await refreshChecklist();
      setIsInitModalOpen(false);
      toast.success(
        res?.createdCount > 0
          ? t(
              `Đã khởi tạo ${res.createdCount} công việc chuẩn theo ngày cưới!`,
              `Initialized ${res.createdCount} checklist tasks from your wedding date!`
            )
          : t(
              "Tất cả công việc mẫu của các mốc đã chọn đều đã tồn tại.",
              "All template tasks for the selected milestones already exist."
            )
      );
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể khởi tạo checklist mẫu.", "Failed to initialize template checklist.")
        ).message
      );
    } finally {
      setInitializing(false);
    }
  };

  const openAddTask = (presetMilestone = "") => {
    const presetMeta = MILESTONE_META[presetMilestone];
    const suggestedDate =
      presetMeta && weddingDateIso && presetMeta.defaultOffsetDays !== null
        ? addDaysToIsoDate(weddingDateIso, presetMeta.defaultOffsetDays)
        : "";
    setEditingTask(null);
    setTaskForm({
      title: "",
      description: "",
      due_date: suggestedDate,
      priority:
        presetMilestone === "1w" || presetMilestone === "wedding_day"
          ? "high"
          : "medium",
      status: "todo",
      category: "",
      assignee_id: "",
      vendor_id: "",
    });
    setIsTaskModalOpen(true);
  };

  const openEditTask = (task) => {
    setEditingTask(task);
    setTaskForm({
      title: task.title || "",
      description: task.description || "",
      due_date: task.due_date || "",
      priority: task.priority || "medium",
      status: task.status || "todo",
      category: task.category || "",
      assignee_id: task.assignee_id || "",
      vendor_id: task.vendor_id || "",
    });
    setIsTaskModalOpen(true);
  };

  const handleSaveTask = async (e) => {
    e.preventDefault();
    if (!canFetch) return;
    if (!taskForm.title.trim()) {
      toast.error(t("Vui lòng nhập tiêu đề công việc.", "Please enter a task title."));
      return;
    }

    setSavingTask(true);
    try {
      const payload = {
        title: taskForm.title.trim(),
        description: taskForm.description.trim() || null,
        due_date: taskForm.due_date || null,
        priority: taskForm.priority,
        status: taskForm.status,
        category: taskForm.category.trim() || null,
        assignee_id: taskForm.assignee_id || null,
        vendor_id: taskForm.vendor_id || null,
      };

      if (editingTask) {
        await taskApi.updateTask(editingTask.id, payload);
        toast.success(t("Đã cập nhật công việc!", "Task updated!"));
      } else {
        await taskApi.createTask(weddingId, payload);
        toast.success(t("Đã thêm công việc mới vào checklist!", "New task added!"));
      }

      await refreshChecklist();
      setIsTaskModalOpen(false);
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể lưu công việc.", "Failed to save task.")
        ).message
      );
    } finally {
      setSavingTask(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || !canFetch) return;
    setDeleting(true);
    try {
      await taskApi.deleteTask(deleteTarget.id);
      setDeleteTarget(null);
      await refreshChecklist();
      toast.info(t("Đã xóa công việc khỏi checklist.", "Task removed from checklist."));
    } catch (err) {
      toast.error(
        extractApiError(
          err,
          t("Không thể xóa công việc.", "Failed to delete task.")
        ).message
      );
    } finally {
      setDeleting(false);
    }
  };

  const handleExportExcel = () => {
    const rows = tasks.map((task, idx) => {
      const mMeta = MILESTONE_META[task.milestone] || MILESTONE_META.unscheduled;
      const pMeta = getPriorityMeta(task.priority, false);
      const sMeta = getStatusMeta(task.status, false);
      const member = task.assignee_id ? assigneeById.get(task.assignee_id) : null;
      return {
        STT: idx + 1,
        "Mốc thời gian": mMeta.label,
        "Công việc": task.title,
        "Nhóm": task.category || "Khác",
        "Ưu tiên": pMeta.label,
        "Trạng thái": sMeta.label,
        "Người phụ trách": task.assignee?.full_name || member?.name || "Chưa phân công",
        "Vai trò": member ? getMemberRoleLabel(member, wedding, false) : "—",
        "Hạn hoàn thành": formatDateDisplay(task.due_date, false),
        "Quá hạn": task.isOverdue ? "Quá hạn" : "Không",
        "Nhà cung cấp": task.vendor?.name || "—",
        "Mô tả": task.description || "",
      };
    });

    const wb = XLSX.utils.book_new();
    const ws = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(wb, ws, "ChecklistCongViec");
    XLSX.writeFile(
      wb,
      `EverWedding_Checklist_${wedding?.slug || "dam-cuoi"}.xlsx`
    );
    toast.success(
      t("Đã xuất Checklist công việc ra tệp Excel (.xlsx)!", "Exported checklist to Excel (.xlsx)!")
    );
  };

  const headerActions = (
    <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
      <button
        type="button"
        onClick={handleExportExcel}
        disabled={tasks.length === 0}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] disabled:opacity-40 transition cursor-pointer"
      >
        <Download size={13} />
        <span className="hidden sm:inline">{t("Xuất Excel", "Export Excel")}</span>
      </button>
      <button
        type="button"
        onClick={() => setIsCollabOpen(true)}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] transition cursor-pointer"
      >
        <UserPlus size={13} />
        <span className="hidden md:inline">
          {t("Người đồng tổ chức", "Co-organizers")} ({assignableMembers.length})
        </span>
        <span className="md:hidden">{assignableMembers.length}</span>
      </button>
      <button
        type="button"
        onClick={openInitModal}
        className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#3B52DE] hover:border-[#3B52DE] hover:bg-blue-50/40 transition cursor-pointer"
      >
        <Sparkles size={13} />
        <span>{t("Mẫu theo mốc", "Init Templates")}</span>
      </button>
      <button
        type="button"
        onClick={() => openAddTask()}
        className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
      >
        <Plus size={14} />
        <span>{t("Thêm công việc", "Add Task")}</span>
      </button>
    </div>
  );

  return (
    <FeatureShell
      title={t("Checklist công việc & Phân công", "Wedding Checklist & Assignments")}
      subtitle={t(
        "Khởi tạo đầu việc theo mốc ngày cưới, lọc ưu tiên/trạng thái và gán người phụ trách cho cô dâu, chú rể & người đồng tổ chức",
        "Auto-generate milestone tasks from your wedding date, filter by priority/status, and assign co-organizers"
      )}
      badgeText="CHECKLIST+"
      wedding={wedding}
      actions={headerActions}
    >
      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 text-xs text-stone-500 gap-2.5">
          <Loader2 size={22} className="animate-spin text-[#3B52DE]" />
          <span>{t("Đang tải checklist công việc đám cưới...", "Loading wedding checklist...")}</span>
        </div>
      ) : !canFetch ? (
        <div className="rounded-3xl border border-dashed border-stone-300 bg-stone-50/60 p-10 text-center">
          <ListChecks size={32} className="mx-auto text-stone-400" />
          <p className="mt-3 text-sm font-semibold text-[#1F1A17]">
            {t("Chưa tìm thấy sự kiện cưới đang hoạt động", "No active wedding event found")}
          </p>
          <p className="mt-1 text-xs text-stone-500">
            {t(
              "Vui lòng tạo hoặc chọn sự kiện cưới từ Trung tâm sự kiện để bắt đầu lập checklist công việc.",
              "Please create or select a wedding event from Event Hub to manage your checklist."
            )}
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {loadError && (
            <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
              {loadError}
            </div>
          )}

          {/* 1. OVERDUE / WEDDING DATE BANNER */}
          {stats.overdueCount > 0 ? (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-300 bg-rose-50 px-5 py-3.5 text-xs text-rose-950">
              <div className="flex items-center gap-2.5">
                <AlertTriangle size={18} className="shrink-0 text-rose-600" />
                <span>
                  {t("Có", "You have")}{" "}
                  <b>
                    {stats.overdueCount} {t("công việc quá hạn", "overdue task(s)")}
                  </b>
                  {stats.dueSoonCount > 0
                    ? t(
                        ` và ${stats.dueSoonCount} công việc sắp đến hạn trong 7 ngày tới.`,
                        ` and ${stats.dueSoonCount} task(s) due within 7 days.`
                      )
                    : "."}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStatusFilter("overdue");
                  setMilestoneFilter("all");
                }}
                className="rounded-full bg-rose-600 px-3 py-1 text-[11px] font-bold text-white hover:bg-rose-700 transition cursor-pointer"
              >
                {t("Xem việc quá hạn", "View Overdue")}
              </button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-[#FAF8F5] px-5 py-3.5 text-xs text-stone-700">
              <div className="flex items-center gap-2.5">
                <CalendarDays size={17} className="shrink-0 text-[#3B52DE]" />
                <span>
                  {weddingDateIso ? (
                    <>
                      {t("Ngày cưới dự kiến:", "Wedding date:")}{" "}
                      <b className="text-[#1F1A17]">
                        {formatDateDisplay(weddingDateIso, isEnglish)}
                      </b>
                      {daysToWedding !== null && daysToWedding >= 0 && (
                        <>
                          {" "}
                          ·{" "}
                          <span className="font-semibold text-[#3B52DE]">
                            {t(`Còn ${daysToWedding} ngày`, `${daysToWedding} days left`)}
                          </span>
                        </>
                      )}
                    </>
                  ) : (
                    t(
                      "Chưa thiết lập ngày cưới — các công việc khởi tạo từ mẫu sẽ vào mục Chưa xếp ngày cho đến khi bạn cập nhật ngày cưới.",
                      "No wedding date set yet — initialized template tasks will appear under Unscheduled until you set a date."
                    )
                  )}
                </span>
              </div>
              {stats.dueSoonCount > 0 && (
                <span className="rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                  {stats.dueSoonCount} {t("việc đến hạn trong 7 ngày", "due in 7 days")}
                </span>
              )}
            </div>
          )}

          {/* 2. 4 KPI OVERVIEW CARDS */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {/* Card 1: Completion Progress */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Tiến độ hoàn thành", "Overall Progress")}
                </span>
                <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">
                  {stats.completionPercent}%
                </span>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1A17]">
                {stats.doneCount}
                <span className="text-sm font-medium text-stone-400">
                  {" "}
                  / {stats.totalTasks} {t("việc", "tasks")}
                </span>
              </p>
              <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-stone-100">
                <div
                  className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                  style={{ width: `${stats.completionPercent}%` }}
                />
              </div>
            </div>

            {/* Card 2: In Progress & To Do */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Đang triển khai & Chờ làm", "Active & To Do")}
                </span>
                <CheckSquare size={15} className="text-[#3B52DE]" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[#3B52DE]">
                {stats.inProgressCount}
                <span className="text-sm font-medium text-stone-400">
                  {" "}
                  {t("đang làm", "in progress")}
                </span>
              </p>
              <p className="mt-1.5 text-[11px] text-stone-500">
                {t("Chờ thực hiện:", "To do:")}{" "}
                <b className="text-[#1F1A17]">{stats.todoCount}</b> {t("công việc", "tasks")}
              </p>
            </div>

            {/* Card 3: Overdue & Due Soon */}
            <div
              className={`rounded-2xl border bg-white p-5 ${
                stats.overdueCount > 0 ? "border-rose-300" : "border-stone-200"
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Quá hạn & Sắp đến hạn", "Overdue & Due Soon")}
                </span>
                <Clock
                  size={15}
                  className={stats.overdueCount > 0 ? "text-rose-500" : "text-amber-500"}
                />
              </div>
              <p
                className={`mt-2 text-2xl font-bold ${
                  stats.overdueCount > 0 ? "text-rose-600" : "text-[#1F1A17]"
                }`}
              >
                {stats.overdueCount}
                <span className="text-sm font-medium text-stone-400">
                  {" "}
                  {t("quá hạn", "overdue")}
                </span>
              </p>
              <p className="mt-1.5 text-[11px] text-stone-500">
                {t("Trong 7 ngày tới:", "Due in 7 days:")}{" "}
                <b className="text-amber-700">{stats.dueSoonCount}</b>
              </p>
            </div>

            {/* Card 4: Team Assignments */}
            <div className="rounded-2xl border border-stone-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-stone-500">
                  {t("Phân công phụ trách", "Team Assignments")}
                </span>
                <button
                  type="button"
                  onClick={() => setIsCollabOpen(true)}
                  className="text-[11px] font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  + {t("Mời thêm", "Invite")}
                </button>
              </div>
              <p className="mt-2 text-2xl font-bold text-[#1F1A17]">
                {stats.assignedCount}
                <span className="text-sm font-medium text-stone-400">
                  {" "}
                  / {stats.totalTasks} {t("đã gán", "assigned")}
                </span>
              </p>
              <p className="mt-1.5 text-[11px] text-stone-500">
                {t("Chưa phân công:", "Unassigned:")}{" "}
                <b className="text-[#1F1A17]">{stats.unassignedCount}</b> ·{" "}
                {t("Thành viên:", "Members:")} <b>{assignableMembers.length}</b>
              </p>
            </div>
          </div>

          {/* 3. MILESTONE PROGRESS STRIP */}
          <div className="rounded-2xl border border-stone-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <h2 className="text-sm font-bold text-[#1F1A17] flex items-center gap-2">
                <CalendarDays size={15} className="text-[#3B52DE]" />
                {t("Lộ trình công việc theo mốc thời gian", "Milestone Timeline")}
              </h2>
              {milestoneFilter !== "all" && (
                <button
                  type="button"
                  onClick={() => setMilestoneFilter("all")}
                  className="text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  {t("Xem tất cả mốc", "Show all milestones")}
                </button>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
              {MILESTONE_ORDER.map((key) => {
                const meta = MILESTONE_META[key];
                const counts = stats.byMilestone?.[key] || { total: 0, done: 0 };
                const active = milestoneFilter === key;
                const pct =
                  counts.total > 0
                    ? Math.round((counts.done / counts.total) * 100)
                    : 0;
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setMilestoneFilter((prev) => (prev === key ? "all" : key))
                    }
                    className={`rounded-xl border p-2.5 text-left transition cursor-pointer ${
                      active
                        ? "border-[#3B52DE] bg-blue-50/60 ring-1 ring-[#3B52DE]"
                        : "border-stone-200 bg-stone-50/50 hover:border-stone-300 hover:bg-white"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      <span className="text-[10px] font-bold text-stone-500">
                        {counts.done}/{counts.total}
                      </span>
                    </div>
                    <p className="mt-1.5 text-xs font-bold text-[#1F1A17] truncate">
                      {isEnglish ? meta.shortEn : meta.short}
                    </p>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/80">
                      <div
                        className={`h-full rounded-full transition-all ${
                          pct === 100 && counts.total > 0
                            ? "bg-emerald-500"
                            : "bg-[#3B52DE]"
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* 4. FILTER & SEARCH BAR */}
          <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              {/* Status pills */}
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { key: "all", label: t("Tất cả", "All") },
                  { key: "todo", label: t("Chờ làm", "To Do") },
                  { key: "in_progress", label: t("Đang làm", "In Progress") },
                  { key: "done", label: t("Hoàn thành", "Completed") },
                  { key: "overdue", label: t("Quá hạn", "Overdue") },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => setStatusFilter(item.key)}
                    className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      statusFilter === item.key
                        ? item.key === "overdue"
                          ? "bg-rose-600 text-white"
                          : "bg-[#1F1A17] text-white"
                        : "border border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              {/* Search */}
              <div className="relative w-full sm:w-64">
                <Search
                  size={14}
                  className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-stone-400"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t("Tìm tên việc, nhóm, người phụ trách...", "Search tasks, assignees...")}
                  className="w-full rounded-full border border-stone-200 bg-stone-50/70 py-1.5 pr-3.5 pl-8 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE] focus:bg-white"
                />
              </div>
            </div>

            {/* Priority & Assignee dropdown filters */}
            <div className="flex flex-wrap items-center gap-2.5 border-t border-stone-100 pt-3 text-xs">
              <div className="flex items-center gap-1.5">
                <Flag size={13} className="text-stone-400" />
                <span className="font-semibold text-stone-500">
                  {t("Ưu tiên:", "Priority:")}
                </span>
                <select
                  value={priorityFilter}
                  onChange={(e) => setPriorityFilter(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                >
                  <option value="all">{t("Mọi mức ưu tiên", "All priorities")}</option>
                  <option value="high">{t("Ưu tiên cao", "High")}</option>
                  <option value="medium">{t("Trung bình", "Medium")}</option>
                  <option value="low">{t("Thấp", "Low")}</option>
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <Users size={13} className="text-stone-400" />
                <span className="font-semibold text-stone-500">
                  {t("Phụ trách:", "Assignee:")}
                </span>
                <select
                  value={assigneeFilter}
                  onChange={(e) => setAssigneeFilter(e.target.value)}
                  className="rounded-lg border border-stone-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                >
                  <option value="all">{t("Tất cả thành viên", "All members")}</option>
                  <option value="unassigned">{t("Chưa phân công", "Unassigned")}</option>
                  {assignableMembers.map((member) => (
                    <option key={member.id} value={member.id}>
                      {member.name} — {getMemberRoleLabel(member, wedding, isEnglish)}
                    </option>
                  ))}
                </select>
              </div>

              {(milestoneFilter !== "all" ||
                statusFilter !== "all" ||
                priorityFilter !== "all" ||
                assigneeFilter !== "all" ||
                searchQuery.trim() !== "") && (
                <button
                  type="button"
                  onClick={() => {
                    setMilestoneFilter("all");
                    setStatusFilter("all");
                    setPriorityFilter("all");
                    setAssigneeFilter("all");
                    setSearchQuery("");
                  }}
                  className="ml-auto text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  {t("Đặt lại bộ lọc", "Reset all filters")}
                </button>
              )}
            </div>
          </div>

          {/* 5. TASK LIST GROUPED BY MILESTONE */}
          {tasks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center space-y-4">
              <ListChecks size={36} className="mx-auto text-stone-300" />
              <div className="space-y-1">
                <h3 className="text-base font-bold text-[#1F1A17]">
                  {t("Chưa có công việc nào trong Checklist", "Your wedding checklist is empty")}
                </h3>
                <p className="mx-auto max-w-lg text-xs text-stone-500">
                  {t(
                    "Khởi tạo nhanh 17 công việc chuẩn theo 6 mốc ngày cưới Việt Nam (từ 12 tháng trước đến Ngày cưới) rồi phân công cho cô dâu, chú rể và người đồng tổ chức.",
                    "Generate 17 milestone-based Vietnamese wedding tasks automatically from your wedding date, then assign them to your team."
                  )}
                </p>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={openInitModal}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#2F43C2] transition cursor-pointer"
                >
                  <Sparkles size={14} />
                  {t("Khởi tạo Checklist mẫu theo ngày cưới", "Init Milestone Checklist")}
                </button>
                <button
                  type="button"
                  onClick={() => openAddTask()}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-5 py-2.5 text-xs font-semibold text-[#1F1A17] hover:border-[#3B52DE] transition cursor-pointer"
                >
                  <Plus size={14} />
                  {t("Tự thêm công việc", "Add Custom Task")}
                </button>
              </div>
            </div>
          ) : groupedByMilestone.length === 0 ? (
            <div className="rounded-2xl border border-stone-200 bg-white py-12 text-center space-y-2">
              <p className="text-xs font-medium text-stone-500">
                {t(
                  "Không có công việc nào khớp với bộ lọc hiện tại.",
                  "No tasks match the current filter criteria."
                )}
              </p>
              <button
                type="button"
                onClick={() => {
                  setMilestoneFilter("all");
                  setStatusFilter("all");
                  setPriorityFilter("all");
                  setAssigneeFilter("all");
                  setSearchQuery("");
                }}
                className="text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
              >
                {t("Xóa bộ lọc", "Clear filters")}
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {groupedByMilestone.map(({ milestone, meta, items }) => {
                const doneInGroup = items.filter((item) => item.status === "done").length;
                return (
                  <section
                    key={milestone}
                    className="rounded-2xl border border-stone-200 bg-white overflow-hidden"
                  >
                    {/* Milestone Header */}
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 bg-[#FAF8F5] px-5 py-3.5">
                      <div className="flex items-center gap-2.5">
                        <span className={`h-2.5 w-2.5 rounded-full ${meta.dot}`} />
                        <h3 className="text-sm font-bold text-[#1F1A17]">
                          {isEnglish ? meta.labelEn : meta.label}
                        </h3>
                        <span
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${meta.accent}`}
                        >
                          {doneInGroup}/{items.length} {t("xong", "done")}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => openAddTask(milestone)}
                        className="inline-flex items-center gap-1 rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#1F1A17] hover:border-[#3B52DE] hover:text-[#3B52DE] transition cursor-pointer"
                      >
                        <Plus size={11} />
                        {t("Thêm vào mốc này", "Add here")}
                      </button>
                    </div>

                    {/* Task rows */}
                    <div className="divide-y divide-stone-100">
                      {items.map((task) => {
                        const isDone = task.status === "done";
                        const isBusy = Boolean(busyTaskIds[task.id]);
                        const pMeta = getPriorityMeta(task.priority, isEnglish);
                        const sMeta = getStatusMeta(task.status, isEnglish);

                        return (
                          <div
                            key={task.id}
                            className={`flex flex-col gap-3 px-5 py-3.5 lg:flex-row lg:items-center lg:justify-between transition ${
                              isDone ? "bg-stone-50/50" : "hover:bg-stone-50/70"
                            }`}
                          >
                            {/* Left: checkbox + title + badges */}
                            <div className="flex items-start gap-3 min-w-0 flex-1">
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleToggleDone(task)}
                                aria-label={
                                  isDone
                                    ? t("Đánh dấu chưa hoàn thành", "Mark incomplete")
                                    : t("Đánh dấu hoàn thành", "Mark complete")
                                }
                                className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition cursor-pointer disabled:opacity-50 ${
                                  isDone
                                    ? "border-emerald-600 bg-emerald-600 text-white"
                                    : "border-stone-300 bg-white hover:border-[#3B52DE]"
                                }`}
                              >
                                {isBusy ? (
                                  <Loader2 size={11} className="animate-spin" />
                                ) : isDone ? (
                                  <Check size={12} strokeWidth={3} />
                                ) : null}
                              </button>

                              <div className="min-w-0 flex-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <p
                                    className={`text-xs sm:text-sm font-semibold ${
                                      isDone
                                        ? "line-through text-stone-400"
                                        : "text-[#1F1A17]"
                                    }`}
                                  >
                                    {task.title}
                                  </p>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${pMeta.badge}`}
                                  >
                                    <span className={`h-1.5 w-1.5 rounded-full ${pMeta.dot}`} />
                                    {pMeta.label}
                                  </span>
                                  {task.category && (
                                    <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                      {task.category}
                                    </span>
                                  )}
                                  {task.vendor?.name && (
                                    <span className="inline-flex items-center gap-1 rounded-full border border-indigo-100 bg-indigo-50/60 px-2 py-0.5 text-[10px] font-medium text-indigo-700">
                                      <Briefcase size={10} />
                                      {task.vendor.name}
                                    </span>
                                  )}
                                </div>

                                {task.description && (
                                  <p className="mt-1 text-xs text-stone-500 line-clamp-2">
                                    {task.description}
                                  </p>
                                )}

                                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-stone-500">
                                  {task.due_date ? (
                                    <span
                                      className={`inline-flex items-center gap-1 font-medium ${
                                        task.isOverdue
                                          ? "text-rose-600 font-bold"
                                          : !isDone &&
                                              task.daysUntilDue !== null &&
                                              task.daysUntilDue <= 7
                                            ? "text-amber-700 font-semibold"
                                            : "text-stone-500"
                                      }`}
                                    >
                                      <CalendarDays size={11} />
                                      {formatDateDisplay(task.due_date, isEnglish)}
                                      {task.isOverdue && (
                                        <span className="rounded bg-rose-100 px-1.5 py-0.2 text-[10px] text-rose-700">
                                          {t("Quá hạn", "Overdue")}
                                        </span>
                                      )}
                                    </span>
                                  ) : (
                                    <span className="text-stone-400">
                                      {t("Chưa đặt hạn", "No due date")}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>

                            {/* Right: inline assignee + status + edit/delete */}
                            <div className="flex flex-wrap items-center gap-2 pl-8 lg:pl-0 shrink-0">
                              {/* Inline Assignee Selector */}
                              <div className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-white px-2 py-1">
                                <UserCheck size={12} className="text-stone-400 shrink-0" />
                                <select
                                  value={task.assignee_id || ""}
                                  disabled={isBusy}
                                  onChange={(e) =>
                                    handleInlineAssigneeChange(task, e.target.value)
                                  }
                                  className="max-w-[160px] bg-transparent text-[11px] font-semibold text-[#1F1A17] outline-none cursor-pointer disabled:opacity-50"
                                  title={t("Phân công người phụ trách", "Assign responsible member")}
                                >
                                  <option value="">
                                    {t("Chưa phân công", "Unassigned")}
                                  </option>
                                  {assignableMembers.map((member) => (
                                    <option key={member.id} value={member.id}>
                                      {member.name}
                                      {member.isOwner
                                        ? isEnglish
                                          ? " (Couple)"
                                          : " (Cô dâu/Chú rể)"
                                        : isEnglish
                                          ? " (Co-org)"
                                          : " (Đồng tổ chức)"}
                                    </option>
                                  ))}
                                </select>
                              </div>

                              {/* Inline Status Selector */}
                              <select
                                value={task.status}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleInlineStatusChange(task, e.target.value)
                                }
                                className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold outline-none cursor-pointer disabled:opacity-50 ${sMeta.badge}`}
                                aria-label={t("Trạng thái công việc", "Task status")}
                              >
                                <option value="todo">{t("Chờ làm", "To Do")}</option>
                                <option value="in_progress">
                                  {t("Đang làm", "In Progress")}
                                </option>
                                <option value="done">
                                  {t("Hoàn thành", "Completed")}
                                </option>
                              </select>

                              {/* Edit & Delete */}
                              <button
                                type="button"
                                onClick={() => openEditTask(task)}
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 hover:text-[#1F1A17] transition cursor-pointer"
                                title={t("Chỉnh sửa công việc", "Edit task")}
                              >
                                <Pencil size={13} />
                              </button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget(task)}
                                className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
                                title={t("Xóa công việc", "Delete task")}
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* MODAL 1: KHỞI TẠO CHECKLIST TỪ MẪU CHUẨN THEO NGÀY CƯỚI */}
      <Modal
        isOpen={isInitModalOpen}
        onClose={() => !initializing && setIsInitModalOpen(false)}
        title={t(
          "Khởi tạo Checklist chuẩn theo mốc ngày cưới",
          "Initialize Milestone Checklist from Templates"
        )}
        size="lg"
      >
        <form onSubmit={handleInitTemplates} className="space-y-4">
          <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-xs text-blue-900">
            {weddingDateIso ? (
              <span>
                {t(
                  "Hệ thống sẽ tự động tính hạn hoàn thành cho từng đầu việc dựa trên ngày cưới",
                  "Due dates will be automatically calculated based on your wedding date"
                )}{" "}
                <b>{formatDateDisplay(weddingDateIso, isEnglish)}</b>{" "}
                {t("(bỏ qua các công việc đã tồn tại).", "(skipping any existing titles).")}
              </span>
            ) : (
              <span>
                {t(
                  "Sự kiện chưa thiết lập ngày cưới — bạn vẫn có thể khởi tạo danh sách đầu việc mẫu và cập nhật hạn sau.",
                  "No wedding date is set yet — you can still initialize the template tasks and assign dates later."
                )}
              </span>
            )}
          </div>

          <div className="space-y-2.5 max-h-[52vh] overflow-y-auto pr-1">
            {(templates.length > 0
              ? templates
              : MILESTONE_ORDER.filter((k) => k !== "unscheduled").map((m) => ({
                  milestone: m,
                  name: MILESTONE_META[m].label,
                  task_template_items: [],
                }))
            ).map((tpl) => {
              const checked = selectedMilestones.includes(tpl.milestone);
              const meta = MILESTONE_META[tpl.milestone] || MILESTONE_META.unscheduled;
              const items = tpl.task_template_items || [];
              return (
                <label
                  key={tpl.milestone}
                  className={`block rounded-2xl border p-3.5 transition cursor-pointer ${
                    checked
                      ? "border-[#3B52DE] bg-blue-50/30"
                      : "border-stone-200 bg-white hover:border-stone-300"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleMilestoneSelection(tpl.milestone)}
                        className="h-4 w-4 accent-[#3B52DE]"
                      />
                      <span className={`h-2 w-2 rounded-full ${meta.dot}`} />
                      <span className="text-xs font-bold text-[#1F1A17]">
                        {isEnglish ? meta.labelEn : tpl.name || meta.label}
                      </span>
                    </div>
                    <span className="text-[11px] font-semibold text-stone-500">
                      {items.length} {t("đầu việc", "items")}
                    </span>
                  </div>
                  {items.length > 0 && (
                    <ul className="mt-2 space-y-1 pl-6 text-[11px] text-stone-600">
                      {items.map((item, idx) => {
                        const calcDate = weddingDateIso
                          ? addDaysToIsoDate(weddingDateIso, item.offset_days)
                          : "";
                        return (
                          <li
                            key={item.id || idx}
                            className="flex items-center justify-between gap-2"
                          >
                            <span className="truncate">• {item.title}</span>
                            {calcDate && (
                              <span className="shrink-0 font-mono text-[10px] text-stone-400">
                                {formatDateDisplay(calcDate, isEnglish)}
                              </span>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </label>
              );
            })}
          </div>

          <div className="flex items-center justify-between gap-2 pt-2">
            <button
              type="button"
              onClick={() =>
                setSelectedMilestones((prev) =>
                  prev.length === 6
                    ? []
                    : ["12m", "6m", "3m", "1m", "1w", "wedding_day"]
                )
              }
              className="text-xs font-semibold text-[#3B52DE] hover:underline cursor-pointer"
            >
              {selectedMilestones.length === 6
                ? t("Bỏ chọn tất cả", "Deselect all")
                : t("Chọn tất cả 6 mốc", "Select all 6 milestones")}
            </button>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={initializing}
                onClick={() => setIsInitModalOpen(false)}
                className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
              >
                {t("Hủy", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={initializing || selectedMilestones.length === 0}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 cursor-pointer"
              >
                {initializing ? (
                  <Loader2 size={13} className="animate-spin" />
                ) : (
                  <Sparkles size={13} />
                )}
                {t("Khởi tạo Checklist", "Initialize Checklist")}
              </button>
            </div>
          </div>
        </form>
      </Modal>

      {/* MODAL 2: THÊM / SỬA CÔNG VIỆC */}
      <Modal
        isOpen={isTaskModalOpen}
        onClose={() => !savingTask && setIsTaskModalOpen(false)}
        title={
          editingTask
            ? t("Chỉnh sửa công việc", "Edit Checklist Task")
            : t("Thêm công việc mới", "Add New Task")
        }
        size="md"
      >
        <form onSubmit={handleSaveTask} className="space-y-4">
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                {t("Tiêu đề công việc", "Task Title")} *
              </label>
              <input
                type="text"
                value={taskForm.title}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, title: e.target.value }))
                }
                placeholder={t(
                  "VD: Chốt thực đơn thử món với nhà hàng...",
                  "e.g. Finalize tasting menu with venue..."
                )}
                maxLength={255}
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2.5 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                required
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-stone-700">
                {t("Mô tả / Ghi chú chi tiết", "Description / Notes")}
              </label>
              <textarea
                rows={2}
                value={taskForm.description}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, description: e.target.value }))
                }
                placeholder={t(
                  "Ghi rõ yêu cầu, địa điểm hoặc lưu ý cần bàn giao...",
                  "Add details, location, or handoff instructions..."
                )}
                maxLength={3000}
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Hạn hoàn thành", "Due Date")}
              </label>
              <input
                type="date"
                value={taskForm.due_date}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, due_date: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Nhóm công việc", "Category")}
              </label>
              <input
                type="text"
                list="everwed-task-categories"
                value={taskForm.category}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, category: e.target.value }))
                }
                placeholder={t("VD: Khách mời, Địa điểm, Hậu cần...", "e.g. Guests, Venue...")}
                maxLength={50}
                className="mt-1.5 w-full rounded-xl border border-stone-200 px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              />
              <datalist id="everwed-task-categories">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Mức độ ưu tiên", "Priority")}
              </label>
              <select
                value={taskForm.priority}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, priority: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              >
                <option value="high">{t("Ưu tiên cao", "High")}</option>
                <option value="medium">{t("Trung bình", "Medium")}</option>
                <option value="low">{t("Thấp", "Low")}</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-stone-700">
                {t("Trạng thái", "Status")}
              </label>
              <select
                value={taskForm.status}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, status: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              >
                <option value="todo">{t("Chờ làm", "To Do")}</option>
                <option value="in_progress">{t("Đang làm", "In Progress")}</option>
                <option value="done">{t("Hoàn thành", "Completed")}</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <div className="flex items-center justify-between">
                <label className="block text-xs font-semibold text-stone-700">
                  {t(
                    "Người phụ trách (Cô dâu, Chú rể hoặc Người đồng tổ chức)",
                    "Assignee (Couple or Co-organizer)"
                  )}
                </label>
                <button
                  type="button"
                  onClick={() => setIsCollabOpen(true)}
                  className="text-[11px] font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                >
                  + {t("Mời người đồng tổ chức", "Invite co-organizer")}
                </button>
              </div>
              <select
                value={taskForm.assignee_id}
                onChange={(e) =>
                  setTaskForm((prev) => ({ ...prev, assignee_id: e.target.value }))
                }
                className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
              >
                <option value="">{t("— Chưa phân công —", "— Unassigned —")}</option>
                {assignableMembers.map((member) => (
                  <option key={member.id} value={member.id}>
                    {member.name} — {getMemberRoleLabel(member, wedding, isEnglish)}
                  </option>
                ))}
              </select>
            </div>

            {vendors.length > 0 && (
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-stone-700">
                  {t("Liên kết nhà cung cấp (tùy chọn)", "Linked Vendor (optional)")}
                </label>
                <select
                  value={taskForm.vendor_id}
                  onChange={(e) =>
                    setTaskForm((prev) => ({ ...prev, vendor_id: e.target.value }))
                  }
                  className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-xs text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                >
                  <option value="">
                    {t("— Không liên kết nhà cung cấp —", "— No linked vendor —")}
                  </option>
                  {vendors.map((v) => (
                    <option key={v.id} value={v.id}>
                      {v.name}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              disabled={savingTask}
              onClick={() => setIsTaskModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={savingTask}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 cursor-pointer"
            >
              {savingTask ? (
                <Loader2 size={13} className="animate-spin" />
              ) : (
                <CheckCircle2 size={13} />
              )}
              {editingTask
                ? t("Lưu thay đổi", "Save Changes")
                : t("Tạo công việc", "Create Task")}
            </button>
          </div>
        </form>
      </Modal>

      {/* MODAL 3: XÁC NHẬN XÓA CÔNG VIỆC */}
      <Modal
        isOpen={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        title={t("Xóa công việc khỏi Checklist?", "Delete Checklist Task?")}
        size="sm"
      >
        <div className="space-y-4 text-xs text-stone-600">
          <p>
            {t(
              `Bạn có chắc chắn muốn xóa công việc "${deleteTarget?.title}"?`,
              `Are you sure you want to delete "${deleteTarget?.title}"?`
            )}
          </p>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              disabled={deleting}
              onClick={() => setDeleteTarget(null)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="button"
              disabled={deleting}
              onClick={handleConfirmDelete}
              className="inline-flex items-center gap-1.5 rounded-full bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50 cursor-pointer"
            >
              {deleting && <Loader2 size={13} className="animate-spin" />}
              {t("Xác nhận xóa", "Confirm Delete")}
            </button>
          </div>
        </div>
      </Modal>

      {/* MODAL 4: MỜI / QUẢN LÝ NGƯỜI ĐỒNG TỔ CHỨC */}
      <CollaboratorsModal
        isOpen={isCollabOpen}
        onClose={() => {
          setIsCollabOpen(false);
          refreshMembers();
        }}
        weddingId={weddingId}
      />
    </FeatureShell>
  );
}
