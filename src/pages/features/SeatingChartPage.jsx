import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  ArrowRightLeft,
  Check,
  GripVertical,
  List,
  Loader2,
  Map as MapIcon,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  COURSE_OPTIONS,
  DEFAULT_MENU_SETS,
  DEFAULT_SEED_TABLES,
  SIDE_FILTER_OPTIONS,
  TABLE_SHAPE_OPTIONS,
  getCourseLabel,
} from "./seating-chart/constants";
import RoundTableVisual from "./seating-chart/RoundTableVisual";
import tableApi from "../../services/tableApi";
import { extractApiError } from "../../services/api";
import {
  getRsvpLabel,
  getSideLabel,
  getTagLabel,
  normalizeRsvpCode,
  normalizeSideCode,
} from "../../utils/guestMapper";
import {
  MAX_SEATS_PER_ASSIGNMENT,
  calculateSeatingMetrics,
  validateSeatAssignmentCapacity,
  validateSeatCountUpdate,
  validateTableCapacityResize,
} from "../../utils/seatingHelpers";

const SIDE_BADGE_STYLES = {
  groom: "bg-sky-50 text-sky-700 border-sky-200",
  bride: "bg-rose-50 text-rose-700 border-rose-200",
  both: "bg-violet-50 text-violet-700 border-violet-200",
};

const RSVP_BADGE_STYLES = {
  attending: "bg-emerald-50 text-emerald-700",
  pending: "bg-amber-50 text-amber-800",
  declined: "bg-stone-100 text-stone-500",
};

export default function SeatingChartPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { language, isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();
  const weddingId = wedding?.id;
  const coupleNames = (wedding?.title || "EverWedding").normalize("NFC");

  // 1. Metadata bổ sung từ collect_contacts (side / tag lưu khi nhập từ GuestListPage)
  const { data: ccData } = useWeddingFeature(wedding, "collect_contacts", {
    guestList: [],
    guestMetaById: {},
  });

  // 2. Danh sách Set thực đơn & ghi chú ăn chay/dị ứng của từng bàn
  const { data: webConfig, saveSection: saveMenuConfig } = useWeddingFeature(
    wedding,
    "website_config",
    {
      menuSets: DEFAULT_MENU_SETS,
      tableMenus: {},
    }
  );

  // 3. State dữ liệu thật từ Neon PostgreSQL (/api/tables)
  const [rawTables, setRawTables] = useState([]);
  const [rawUnassigned, setRawUnassigned] = useState([]);
  const [summary, setSummary] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isBusy, setIsBusy] = useState(false);
  const [loadError, setLoadError] = useState("");

  // UI controls
  const [seatingViewMode, setSeatingViewMode] = useState("floor"); // "floor" | "cards" | "menu"
  const [selectedTableId, setSelectedTableId] = useState("");
  const [sideFilter, setSideFilter] = useState("all"); // "all" | "groom" | "bride" | "both"
  const [onlyAttending, setOnlyAttending] = useState(false);
  const [seatingSearch, setSeatingSearch] = useState("");
  const [dragPayload, setDragPayload] = useState(null);

  // Modals: Add / Edit Table
  const [isAddTableOpen, setIsAddTableOpen] = useState(false);
  const [newTableName, setNewTableName] = useState("");
  const [newTableCap, setNewTableCap] = useState(8);
  const [newTableShape, setNewTableShape] = useState("round");
  const [newTableMenuSetId, setNewTableMenuSetId] = useState("set-main");

  const [editingTable, setEditingTable] = useState(null);
  const [editTableName, setEditTableName] = useState("");
  const [editTableCap, setEditTableCap] = useState(8);
  const [editTableShape, setEditTableShape] = useState("round");

  // Modals: Menu
  const [activeSetId, setActiveSetId] = useState("set-main");
  const [newDishCourse, setNewDishCourse] = useState("Món chính");
  const [newDishName, setNewDishName] = useState("");
  const [menuModalTableId, setMenuModalTableId] = useState(null);
  const [isAddSetOpen, setIsAddSetOpen] = useState(false);
  const [newSetName, setNewSetName] = useState("");

  const rawGuestMetaById = ccData?.guestMetaById;
  const rawMenuSets = webConfig?.menuSets;
  const rawTableMenus = webConfig?.tableMenus;

  const guestMetaById = useMemo(
    () => rawGuestMetaById || {},
    [rawGuestMetaById]
  );

  const menuSets = useMemo(
    () =>
      Array.isArray(rawMenuSets) && rawMenuSets.length > 0
        ? rawMenuSets
        : DEFAULT_MENU_SETS,
    [rawMenuSets]
  );

  const tableMenus = useMemo(() => rawTableMenus || {}, [rawTableMenus]);

  const getMenuSetDisplayName = useCallback(
    (setObj) => {
      if (!setObj) return "";
      return isEnglish && setObj.nameEn ? setObj.nameEn : setObj.name;
    },
    [isEnglish]
  );

  // Tải đồng bộ toàn bộ sơ đồ bàn + khách chưa xếp + thống kê từ API thật
  const loadSeatingData = useCallback(
    async ({ silent = false } = {}) => {
      if (!weddingId) return;
      if (!silent) setIsLoading(true);
      setLoadError("");
      try {
        const [tablesRes, unassignedRes, summaryRes] = await Promise.all([
          tableApi.getTables(weddingId),
          tableApi.getUnassignedGuests(weddingId),
          tableApi.getSeatingSummary(weddingId),
        ]);
        const safeTables = Array.isArray(tablesRes) ? tablesRes : [];
        setRawTables(safeTables);
        setRawUnassigned(Array.isArray(unassignedRes) ? unassignedRes : []);
        setSummary(summaryRes || null);

        setSelectedTableId((prev) => {
          if (prev && safeTables.some((item) => item.id === prev)) return prev;
          return safeTables[0]?.id || "";
        });
      } catch (err) {
        const apiErr = extractApiError(
          err,
          t(
            "Không thể tải dữ liệu sơ đồ bàn tiệc từ máy chủ.",
            "Could not load seating chart data from server."
          )
        );
        setLoadError(apiErr.message);
        if (!silent) toast.error(apiErr.message);
      } finally {
        if (!silent) setIsLoading(false);
      }
    },
    [weddingId, t, toast]
  );

  useEffect(() => {
    if (!weddingId) return undefined;
    let cancelled = false;
    Promise.all([
      tableApi.getTables(weddingId),
      tableApi.getUnassignedGuests(weddingId),
      tableApi.getSeatingSummary(weddingId),
    ])
      .then(([tablesRes, unassignedRes, summaryRes]) => {
        if (cancelled) return;
        const safeTables = Array.isArray(tablesRes) ? tablesRes : [];
        setRawTables(safeTables);
        setRawUnassigned(Array.isArray(unassignedRes) ? unassignedRes : []);
        setSummary(summaryRes || null);
        setLoadError("");
        setSelectedTableId((prev) => {
          if (prev && safeTables.some((item) => item.id === prev)) return prev;
          return safeTables[0]?.id || "";
        });
      })
      .catch((err) => {
        if (cancelled) return;
        const apiErr = extractApiError(
          err,
          t(
            "Không thể tải dữ liệu sơ đồ bàn tiệc từ máy chủ.",
            "Could not load seating chart data from server."
          )
        );
        setLoadError(apiErr.message);
      });
    return () => {
      cancelled = true;
    };
  }, [weddingId, t]);

  // Chuẩn hóa danh sách bàn kèm seatSlots (trải phẳng theo seat_count) & tên thực đơn
  const tables = useMemo(() => {
    return rawTables.map((tb) => {
      const assignments = Array.isArray(tb.seat_assignments)
        ? tb.seat_assignments
        : [];
      const seatSlots = [];

      const normalizedAssignments = assignments.map((asgn) => {
        const guest = asgn.guests || {};
        const meta = guestMetaById[asgn.guest_id] || {};
        const sideCode = normalizeSideCode(
          guest.guest_groups?.side || meta.side || "groom"
        );
        const sideLabel = getSideLabel(sideCode, language);
        const groupName = guest.guest_groups?.name || meta.tag || "";
        const fullName = guest.full_name || t("Khách mời", "Guest");
        const seatCount = Math.max(1, Number(asgn.seat_count) || 1);

        for (let i = 0; i < seatCount; i += 1) {
          seatSlots.push({
            assignmentId: asgn.id,
            guestId: asgn.guest_id,
            tableId: tb.id,
            fullName,
            seatCount,
            sideCode,
            sideLabel,
            groupName,
            isCompanion: i > 0,
          });
        }

        return {
          id: asgn.id,
          guestId: asgn.guest_id,
          tableId: tb.id,
          fullName,
          seatCount,
          sideCode,
          sideLabel,
          groupName: getTagLabel(groupName, language),
          rsvpCode: normalizeRsvpCode(guest.rsvp_status),
        };
      });

      const occupiedSeats =
        typeof tb.occupiedSeats === "number"
          ? tb.occupiedSeats
          : seatSlots.length;
      const capacity = Math.max(1, Number(tb.capacity) || 8);
      const availableSeats = Math.max(0, capacity - occupiedSeats);

      const cfg = tableMenus[tb.id];
      const matchedSet =
        (cfg?.setId && menuSets.find((s) => s.id === cfg.setId)) ||
        (tb.menu && menuSets.find((s) => s.name === tb.menu)) ||
        null;
      const menuDisplay = matchedSet
        ? getMenuSetDisplayName(matchedSet)
        : tb.menu || "";

      return {
        ...tb,
        capacity,
        occupiedSeats,
        availableSeats,
        assignments: normalizedAssignments,
        seatSlots,
        menuDisplay,
        menuSetId: matchedSet?.id || cfg?.setId || menuSets[0]?.id || "set-main",
      };
    });
  }, [rawTables, guestMetaById, language, t, tableMenus, menuSets, getMenuSetDisplayName]);

  // Chuẩn hóa danh sách khách chưa xếp chỗ từ API thật
  const unassignedGuests = useMemo(() => {
    return rawUnassigned.map((g) => {
      const meta = guestMetaById[g.id] || {};
      const sideCode = normalizeSideCode(
        g.guest_groups?.side || meta.side || "groom"
      );
      const rsvpCode = normalizeRsvpCode(g.rsvp_status);
      const rawTag = g.guest_groups?.name || meta.tag || "Bạn bè";
      const seatCount = Math.max(
        1,
        Number(g.suggestedSeatCount) ||
          (Number(g.attending_count) > 0 ? Number(g.attending_count) : 1)
      );

      return {
        id: g.id,
        fullName: g.full_name || "",
        phone: g.phone || "",
        sideCode,
        sideLabel: getSideLabel(sideCode, language),
        groupId: g.group_id || g.guest_groups?.id || null,
        groupLabel: getTagLabel(rawTag, language),
        rsvpCode,
        rsvpLabel: getRsvpLabel(rsvpCode, language),
        seatCount,
      };
    });
  }, [rawUnassigned, guestMetaById, language]);

  // Lọc khách chưa xếp theo phía gia đình (hai họ), trạng thái RSVP & từ khóa tìm kiếm
  const filteredUnassigned = useMemo(() => {
    const q = seatingSearch.trim().toLowerCase();
    return unassignedGuests.filter((g) => {
      if (g.rsvpCode === "declined") return false;
      if (onlyAttending && g.rsvpCode !== "attending") return false;
      if (sideFilter !== "all" && g.sideCode !== sideFilter) return false;
      if (q) {
        const haystack =
          `${g.fullName} ${g.phone} ${g.sideLabel} ${g.groupLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [unassignedGuests, onlyAttending, sideFilter, seatingSearch]);

  // Đếm khách chưa xếp theo từng nhóm hai họ để gắn badge trên bộ lọc
  const sideCounts = useMemo(() => {
    const base = unassignedGuests.filter(
      (g) => g.rsvpCode !== "declined" && (!onlyAttending || g.rsvpCode === "attending")
    );
    return {
      all: base.length,
      groom: base.filter((g) => g.sideCode === "groom").length,
      bride: base.filter((g) => g.sideCode === "bride").length,
      both: base.filter((g) => g.sideCode === "both").length,
    };
  }, [unassignedGuests, onlyAttending]);

  // Metrics trực quan
  const {
    totalSeats,
    totalSeatedSeats,
    totalAvailableSeats,
    unassignedSeatDemand,
    seatPercentage,
    seatShortfall,
  } = useMemo(
    () => calculateSeatingMetrics(tables, unassignedGuests, summary),
    [tables, unassignedGuests, summary]
  );
  const totalAssignedGuests = useMemo(
    () =>
      summary?.assignedGuests ??
      tables.reduce((sum, tb) => sum + tb.assignments.length, 0),
    [summary, tables]
  );
  const activeUnassignedList = useMemo(
    () => unassignedGuests.filter((g) => g.rsvpCode !== "declined"),
    [unassignedGuests]
  );

  const activeTable =
    tables.find((tb) => tb.id === selectedTableId) || tables[0] || null;

  // =========================================================================
  // ACTIONS KẾT NỐI API THẬT (/api/tables)
  // =========================================================================

  const handleSeedDefaultTables = async () => {
    if (!weddingId || isBusy) return;
    setIsBusy(true);
    try {
      for (let i = 0; i < DEFAULT_SEED_TABLES.length; i += 1) {
        const tpl = DEFAULT_SEED_TABLES[i];
        await tableApi.createTable({
          wedding_id: weddingId,
          name: tpl.name,
          capacity: tpl.capacity,
          shape: tpl.shape,
          menu: tpl.menu,
          pos_x: (i % 2) * 320,
          pos_y: Math.floor(i / 2) * 320,
        });
      }
      await loadSeatingData({ silent: true });
      toast.success(
        t(
          "Đã khởi tạo 4 bàn tiệc mẫu thành công!",
          "Created 4 default banquet tables!"
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAddTable = async (e) => {
    e.preventDefault();
    if (!weddingId || !newTableName.trim() || isBusy) return;
    const cap = Math.max(1, Math.min(100, Number(newTableCap) || 8));
    const chosenSet = menuSets.find((s) => s.id === newTableMenuSetId);
    setIsBusy(true);
    try {
      const created = await tableApi.createTable({
        wedding_id: weddingId,
        name: newTableName.trim(),
        capacity: cap,
        shape: newTableShape,
        menu: chosenSet?.name || null,
        pos_x: (tables.length % 3) * 300,
        pos_y: Math.floor(tables.length / 3) * 300,
      });
      if (created?.id && chosenSet) {
        saveMenuConfig({
          tableMenus: {
            ...tableMenus,
            [created.id]: { setId: chosenSet.id, note: "" },
          },
        });
      }
      await loadSeatingData({ silent: true });
      if (created?.id) setSelectedTableId(created.id);
      setNewTableName("");
      setIsAddTableOpen(false);
      toast.success(
        t(
          `Đã tạo bàn "${created?.name || newTableName.trim()}" (${cap} ghế)`,
          `Created table "${created?.name || newTableName.trim()}" (${cap} seats)`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const openEditTableModal = (tableObj) => {
    if (!tableObj) return;
    setEditingTable(tableObj);
    setEditTableName(tableObj.name);
    setEditTableCap(tableObj.capacity);
    setEditTableShape(tableObj.shape || "round");
  };

  const handleSaveEditTable = async (e) => {
    e.preventDefault();
    if (!editingTable || !editTableName.trim() || isBusy) return;
    const nextCap = Math.max(1, Math.min(100, Number(editTableCap) || 8));
    const resizeCheck = validateTableCapacityResize(editingTable, nextCap);
    if (!resizeCheck.ok) {
      toast.error(
        t(
          `Cảnh báo vượt sức chứa: Bàn "${editingTable.name}" đang có ${editingTable.occupiedSeats} ghế đã xếp, không thể giảm xuống ${nextCap} ghế!`,
          `Capacity warning: Table "${editingTable.name}" currently has ${editingTable.occupiedSeats} seated guests and cannot shrink to ${nextCap} seats!`
        )
      );
      return;
    }

    setIsBusy(true);
    try {
      await tableApi.updateTable(editingTable.id, {
        name: editTableName.trim(),
        capacity: nextCap,
        shape: editTableShape,
      });
      await loadSeatingData({ silent: true });
      setEditingTable(null);
      toast.success(
        t("Đã cập nhật thông tin bàn tiệc.", "Updated table settings.")
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteTable = async (tableObj) => {
    if (!tableObj || isBusy) return;
    setIsBusy(true);
    try {
      await tableApi.deleteTable(tableObj.id);
      await loadSeatingData({ silent: true });
      toast.info(
        t(`Đã xóa bàn "${tableObj.name}"`, `Deleted table "${tableObj.name}"`)
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAssignGuestToTable = async (
    targetTableId,
    guestObj,
    { move = false } = {}
  ) => {
    if (!targetTableId || !guestObj?.guestId || isBusy) return;
    const targetTable = tables.find((tb) => tb.id === targetTableId);
    if (!targetTable) return;

    const neededSeats = Math.max(1, Number(guestObj.seatCount) || 1);
    const capCheck = validateSeatAssignmentCapacity(targetTable, neededSeats, {
      sourceTableId: guestObj.sourceTableId || null,
    });
    if (!capCheck.ok) {
      toast.error(
        t(
          `Cảnh báo vượt sức chứa: Bàn "${targetTable.name}" chỉ còn ${targetTable.availableSeats} ghế trống (khách "${guestObj.fullName}" cần ${neededSeats} ghế)!`,
          `Capacity warning: Table "${targetTable.name}" only has ${targetTable.availableSeats} seat(s) left ("${guestObj.fullName}" needs ${neededSeats})!`
        )
      );
      return;
    }

    setIsBusy(true);
    try {
      await tableApi.assignSeat(targetTableId, {
        guest_id: guestObj.guestId,
        seat_count: neededSeats,
        move,
      });
      await loadSeatingData({ silent: true });
      toast.success(
        move
          ? t(
              `Đã chuyển "${guestObj.fullName}" sang ${targetTable.name}`,
              `Moved "${guestObj.fullName}" to ${targetTable.name}`
            )
          : t(
              `Đã xếp "${guestObj.fullName}" (${neededSeats} ghế) vào ${targetTable.name}`,
              `Assigned "${guestObj.fullName}" (${neededSeats} seat(s)) to ${targetTable.name}`
            )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDropGuestOnTable = async (targetTableId, payload) => {
    setDragPayload(null);
    if (!payload?.guestId) return;
    if (payload.sourceTableId === targetTableId) return;
    await handleAssignGuestToTable(targetTableId, payload, {
      move: Boolean(payload.sourceTableId),
    });
  };

  const handleSeatClick = async (tableId) => {
    setSelectedTableId(tableId);
    if (filteredUnassigned.length === 0) {
      toast.info(
        t(
          "Không có khách chưa xếp phù hợp bộ lọc hiện tại.",
          "No unassigned guests match the current filter."
        )
      );
      return;
    }
    const first = filteredUnassigned[0];
    await handleAssignGuestToTable(tableId, {
      guestId: first.id,
      fullName: first.fullName,
      seatCount: first.seatCount,
    });
  };

  const handleRemoveAssignment = async (assignmentObj) => {
    if (!assignmentObj?.assignmentId && !assignmentObj?.id) return;
    if (isBusy) return;
    const asgnId = assignmentObj.assignmentId || assignmentObj.id;
    setIsBusy(true);
    try {
      await tableApi.removeSeatAssignment(asgnId);
      await loadSeatingData({ silent: true });
      toast.info(
        t(
          `Đã gỡ "${assignmentObj.fullName}" khỏi bàn tiệc`,
          `Removed "${assignmentObj.fullName}" from table`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleMoveAssignment = async (assignmentObj, nextTableId) => {
    if (!assignmentObj?.id || !nextTableId || nextTableId === assignmentObj.tableId || isBusy) {
      return;
    }
    const targetTable = tables.find((tb) => tb.id === nextTableId);
    if (targetTable && assignmentObj.seatCount > targetTable.availableSeats) {
      toast.error(
        t(
          `Cảnh báo vượt sức chứa: Bàn "${targetTable.name}" chỉ còn ${targetTable.availableSeats} ghế trống (cần ${assignmentObj.seatCount} ghế)!`,
          `Capacity warning: Table "${targetTable.name}" only has ${targetTable.availableSeats} seat(s) left (needs ${assignmentObj.seatCount})!`
        )
      );
      return;
    }
    setIsBusy(true);
    try {
      await tableApi.updateSeatAssignment(assignmentObj.id, {
        table_id: nextTableId,
      });
      await loadSeatingData({ silent: true });
      toast.success(
        t(
          `Đã chuyển "${assignmentObj.fullName}" sang ${targetTable?.name || "bàn mới"}`,
          `Moved "${assignmentObj.fullName}" to ${targetTable?.name || "new table"}`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleUpdateSeatCount = async (assignmentObj, nextSeatCount) => {
    if (!assignmentObj?.id || isBusy) {
      return;
    }
    const tableObj = tables.find((tb) => tb.id === assignmentObj.tableId);
    const updateCheck = validateSeatCountUpdate(
      tableObj,
      assignmentObj.seatCount,
      nextSeatCount
    );
    if (!updateCheck.ok) {
      if (updateCheck.reason === "exceeds_capacity" && tableObj) {
        toast.error(
          t(
            `Cảnh báo vượt sức chứa: Bàn "${tableObj.name}" chỉ còn ${tableObj.availableSeats} ghế trống!`,
            `Capacity warning: Table "${tableObj.name}" only has ${tableObj.availableSeats} empty seat(s) left!`
          )
        );
      }
      return;
    }
    setIsBusy(true);
    try {
      await tableApi.updateSeatAssignment(assignmentObj.id, {
        seat_count: nextSeatCount,
      });
      await loadSeatingData({ silent: true });
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const handleAutoSeat = async () => {
    if (!weddingId || isBusy) return;
    if (tables.length === 0) {
      toast.info(
        t(
          "Chưa có bàn tiệc nào! Hãy tạo bàn trước khi tự động xếp chỗ.",
          "No tables yet! Please create tables before auto-assigning."
        )
      );
      return;
    }
    if (activeUnassignedList.length === 0) {
      toast.info(
        t(
          "Tất cả khách mời đều đã được xếp bàn.",
          "All eligible guests are already seated."
        )
      );
      return;
    }

    setIsBusy(true);
    try {
      const res = await tableApi.autoAssignSeats({
        wedding_id: weddingId,
        only_attending: onlyAttending,
        include_declined: false,
        reset_existing: false,
      });
      await loadSeatingData({ silent: true });
      const data = res?.data || {};
      if (data.assignedCount > 0) {
        toast.success(
          t(
            `Đã tự động xếp theo nhóm cho ${data.assignedCount} khách (${data.assignedSeats} ghế).`,
            `Auto-assigned ${data.assignedCount} guests (${data.assignedSeats} seats) by group.`
          )
        );
      } else {
        toast.info(
          res?.message ||
            t(
              "Không còn bàn trống phù hợp để xếp thêm khách.",
              "No suitable empty seats available for remaining guests."
            )
        );
      }
      if (data.unassignedCount > 0) {
        toast.info(
          t(
            `Lưu ý: Còn ${data.unassignedCount} khách chưa thể xếp do không đủ ghế trống — hãy thêm bàn tiệc.`,
            `Note: ${data.unassignedCount} guest(s) remain unseated due to insufficient capacity — add more tables.`
          )
        );
      }
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  // Gán Set thực đơn cho 1 bàn (lưu thẳng xuống PostgreSQL tables.menu + config note)
  const handleAssignMenuToTable = async (tableId, setId) => {
    const chosenSet = menuSets.find((s) => s.id === setId);
    if (!chosenSet) return;
    const prevCfg = tableMenus[tableId] || {};
    saveMenuConfig({
      tableMenus: {
        ...tableMenus,
        [tableId]: { ...prevCfg, setId },
      },
    });
    try {
      await tableApi.updateTable(tableId, { menu: chosenSet.name });
      await loadSeatingData({ silent: true });
      toast.success(
        t(
          `Đã gán "${chosenSet.name}" cho bàn tiệc`,
          `Assigned "${getMenuSetDisplayName(chosenSet)}" to table`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    }
  };

  // Áp dụng Set thực đơn cho TẤT CẢ các bàn
  const handleApplyMenuToAllTables = async () => {
    const chosenSet = menuSets.find((s) => s.id === activeSetId);
    if (!chosenSet || tables.length === 0 || isBusy) return;
    setIsBusy(true);
    try {
      const nextMenus = { ...tableMenus };
      for (const tb of tables) {
        nextMenus[tb.id] = { ...(nextMenus[tb.id] || {}), setId: activeSetId };
      }
      saveMenuConfig({ tableMenus: nextMenus });
      await Promise.all(
        tables.map((tb) => tableApi.updateTable(tb.id, { menu: chosenSet.name }))
      );
      await loadSeatingData({ silent: true });
      toast.success(
        t(
          `Đã áp dụng "${chosenSet.name}" cho tất cả ${tables.length} bàn tiệc`,
          `Applied "${getMenuSetDisplayName(chosenSet)}" to all ${tables.length} tables`
        )
      );
    } catch (err) {
      toast.error(extractApiError(err).message);
    } finally {
      setIsBusy(false);
    }
  };

  const activeMenuSet =
    menuSets.find((s) => s.id === activeSetId) || menuSets[0];

  return (
    <FeatureShell
      title={t("Sơ đồ bàn tiệc", "Seating Chart")}
      subtitle={t(
        `Quản lý ${tables.length} bàn tiệc · Đã xếp ${totalSeatedSeats}/${totalSeats} ghế (${seatPercentage}%)`,
        `Manage ${tables.length} tables · Seated ${totalSeatedSeats}/${totalSeats} seats (${seatPercentage}%)`
      )}
      badgeText={t("Bàn tiệc", "Seating")}
      wedding={wedding}
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.GUEST_LIST)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#1F1A17] hover:bg-stone-50 transition cursor-pointer"
          >
            <Users size={13} /> {t("Danh sách khách mời →", "Guest List →")}
          </button>
          <button
            type="button"
            disabled={isBusy || tables.length === 0}
            onClick={handleAutoSeat}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] hover:text-[#3B52DE] disabled:opacity-50 transition cursor-pointer"
          >
            <Sparkles size={13} /> {t("Tự động xếp theo nhóm", "Auto-Assign by Group")}
          </button>
          <button
            type="button"
            onClick={() => setIsAddTableOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus size={14} /> {t("Thêm bàn mới", "Add Table")}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* =========================================================================
            1. THẺ CHỈ SỐ TIẾN ĐỘ & TỶ LỆ GHẾ TRỐNG / ĐÃ XẾP
           ========================================================================= */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-3.5">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Tổng số bàn", "Total Tables")}
            </span>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">
              {tables.length} {t("bàn", "tables")}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {summary?.fullTables ?? tables.filter((tb) => tb.availableSeats === 0).length}{" "}
              {t("bàn đã đủ chỗ", "full tables")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Tổng sức chứa", "Total Capacity")}
            </span>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">
              {totalSeats} {t("ghế", "seats")}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t(`Còn trống ${totalAvailableSeats} ghế`, `${totalAvailableSeats} seats available`)}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-emerald-700 block">
              {t("Đã xếp chỗ", "Seated")}
            </span>
            <span className="text-2xl font-bold text-emerald-700 tabular-nums mt-1 block">
              {totalSeatedSeats} {t("ghế", "seats")}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {totalAssignedGuests} {t("khách đã có bàn", "guests assigned")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-amber-700 block">
              {t("Chưa xếp chỗ", "Unseated")}
            </span>
            <span className="text-2xl font-bold text-amber-700 tabular-nums mt-1 block">
              {activeUnassignedList.length} {t("khách", "guests")}
            </span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t(`Cần ${unassignedSeatDemand} ghế`, `Needs ${unassignedSeatDemand} seats`)}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-4 lg:col-span-1 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-stone-500">
                {t("Tỷ lệ lấp đầy", "Occupancy")}
              </span>
              <span className="text-[11px] font-semibold text-stone-500 tabular-nums">
                {totalSeatedSeats}/{totalSeats}
              </span>
            </div>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">
              {seatPercentage}%
            </span>
            <div className="h-1.5 w-full bg-stone-100 rounded-full mt-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all ${
                  seatPercentage >= 100
                    ? "bg-emerald-600"
                    : seatPercentage >= 80
                      ? "bg-amber-500"
                      : "bg-[#1F1A17]"
                }`}
                style={{ width: `${seatPercentage}%` }}
              />
            </div>
          </div>
        </div>

        {/* =========================================================================
            CẢNH BÁO VƯỢT SỨC CHỨA TOÀN SẢNH / LỖI TẢI API
           ========================================================================= */}
        {seatShortfall > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800">
            <div className="flex items-start gap-2.5">
              <AlertTriangle size={16} className="shrink-0 mt-0.5 text-rose-600" />
              <div>
                <p className="font-bold text-rose-900">
                  {t(
                    `Cảnh báo vượt sức chứa sảnh tiệc: Thiếu ${seatShortfall} ghế trống!`,
                    `Hall Capacity Warning: Short by ${seatShortfall} seat(s)!`
                  )}
                </p>
                <p className="text-[11px] text-rose-700 mt-0.5">
                  {t(
                    `Hiện có ${activeUnassignedList.length} khách chưa xếp (cần ${unassignedSeatDemand} ghế) nhưng toàn sảnh chỉ còn ${totalAvailableSeats} ghế trống.`,
                    `${activeUnassignedList.length} unseated guests need ${unassignedSeatDemand} seats, but only ${totalAvailableSeats} empty seats remain.`
                  )}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setIsAddTableOpen(true)}
              className="shrink-0 inline-flex items-center gap-1 rounded-full bg-rose-600 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 transition cursor-pointer"
            >
              <Plus size={13} /> {t("Thêm bàn ngay", "Add Table Now")}
            </button>
          </div>
        )}

        {loadError && (
          <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => loadSeatingData()}
              className="inline-flex items-center gap-1 rounded-full bg-amber-700 px-3 py-1 text-white font-semibold hover:bg-amber-800 cursor-pointer"
            >
              <RefreshCw size={12} /> {t("Thử lại", "Retry")}
            </button>
          </div>
        )}

        {/* =========================================================================
            2. THANH ĐIỀU KHIỂN & CHUYỂN CHẾ ĐỘ XEM
           ========================================================================= */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap rounded-2xl border border-stone-200 bg-white p-1 text-xs">
            <button
              type="button"
              onClick={() => setSeatingViewMode("floor")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold transition cursor-pointer ${
                seatingViewMode === "floor"
                  ? "bg-[#1F1A17] text-white shadow-2xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <MapIcon size={14} /> {t("Mặt bằng sảnh (Bàn tròn)", "Floor Plan (Round)")}
            </button>
            <button
              type="button"
              onClick={() => setSeatingViewMode("cards")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold transition cursor-pointer ${
                seatingViewMode === "cards"
                  ? "bg-[#1F1A17] text-white shadow-2xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <List size={14} /> {t("Danh sách chi tiết", "Detailed List")}
            </button>
            <button
              type="button"
              onClick={() => setSeatingViewMode("menu")}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 font-semibold transition cursor-pointer ${
                seatingViewMode === "menu"
                  ? "bg-[#1F1A17] text-white shadow-2xs"
                  : "text-stone-600 hover:text-stone-900"
              }`}
            >
              <UtensilsCrossed size={14} /> {t("Thực đơn bàn tiệc", "Table Menus")}
            </button>
          </div>

          <div className="flex items-center gap-2 text-xs">
            {isBusy && (
              <span className="inline-flex items-center gap-1 text-stone-500">
                <Loader2 size={13} className="animate-spin" />
                {t("Đang lưu...", "Saving...")}
              </span>
            )}
            {activeTable && (
              <>
                <span className="text-stone-500 font-medium">
                  {t("Bàn đang chọn:", "Selected:")}
                </span>
                <span className="rounded-full bg-stone-100 border border-stone-200 px-3 py-1 font-semibold text-[#1F1A17]">
                  {activeTable.name} ({activeTable.occupiedSeats}/{activeTable.capacity}{" "}
                  {t("ghế", "seats")})
                </span>
              </>
            )}
          </div>
        </div>

        {/* =========================================================================
            3. BỐ CỤC CHÍNH SƠ ĐỒ BÀN TIỆC
           ========================================================================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* CỘT TRÁI (4 cols): KHÁCH CHƯA XẾP THEO NHÓM HAI HỌ & CHI TIẾT BÀN ĐANG CHỌN */}
          <div className="lg:col-span-4 space-y-5">
            {/* Box 1: Khách chưa xếp chỗ */}
            <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs space-y-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <h4 className="font-semibold text-xs text-[#1F1A17]">
                    {t("Khách chưa xếp bàn", "Unseated Guests")}
                  </h4>
                  <p className="text-[11px] text-stone-500">
                    {t(
                      "Kéo thả khách vào bàn tròn hoặc bấm xếp nhanh",
                      "Drag guests onto a table or click quick assign"
                    )}
                  </p>
                </div>
                <span className="rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800">
                  {filteredUnassigned.length}
                </span>
              </div>

              {/* Bộ lọc nhóm hai họ (Nhà trai / Nhà gái / Bạn bè) */}
              <div className="flex flex-wrap gap-1.5">
                {SIDE_FILTER_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setSideFilter(opt.value)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition cursor-pointer ${
                      sideFilter === opt.value
                        ? "bg-[#1F1A17] text-white"
                        : "bg-stone-100 text-stone-600 hover:bg-stone-200"
                    }`}
                  >
                    {isEnglish ? opt.labelEn : opt.labelVi} ({sideCounts[opt.value] ?? 0})
                  </button>
                ))}
              </div>

              {/* Ô tìm kiếm + bộ lọc chỉ khách xác nhận tham dự */}
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    size={13}
                    className="absolute left-3 top-1/2 -translate-y-1/2 text-stone-400"
                  />
                  <input
                    type="text"
                    value={seatingSearch}
                    onChange={(e) => setSeatingSearch(e.target.value)}
                    placeholder={t(
                      "Tìm tên, SĐT hoặc nhóm khách...",
                      "Search name, phone or group..."
                    )}
                    className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-8 pr-3 py-1.5 text-xs outline-none focus:border-[#3B52DE]"
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] text-stone-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={onlyAttending}
                    onChange={(e) => setOnlyAttending(e.target.checked)}
                    className="rounded border-stone-300 accent-[#1F1A17]"
                  />
                  {t(
                    "Chỉ hiện khách đã xác nhận Tham dự (RSVP)",
                    "Only show confirmed Attending guests"
                  )}
                </label>
              </div>

              {/* Danh sách khách chưa xếp (hỗ trợ kéo thả) */}
              <div className="space-y-2 max-h-[320px] overflow-y-auto pr-1">
                {isLoading ? (
                  <div className="py-8 flex items-center justify-center gap-2 text-xs text-stone-400">
                    <Loader2 size={15} className="animate-spin" />
                    {t("Đang tải danh sách...", "Loading guests...")}
                  </div>
                ) : filteredUnassigned.length === 0 ? (
                  <div className="py-8 text-center text-xs text-stone-400">
                    <Check size={20} className="mx-auto text-emerald-600 mb-1" />
                    <span>
                      {activeUnassignedList.length === 0
                        ? t(
                            "Toàn bộ khách mời đã được xếp bàn đầy đủ.",
                            "All guests have been assigned to tables."
                          )
                        : t(
                            "Không có khách phù hợp bộ lọc này.",
                            "No unassigned guests match this filter."
                          )}
                    </span>
                  </div>
                ) : (
                  filteredUnassigned.map((g) => {
                    const enoughOnActive =
                      activeTable && g.seatCount <= activeTable.availableSeats;
                    return (
                      <div
                        key={g.id}
                        draggable
                        onDragStart={(e) => {
                          const payload = {
                            guestId: g.id,
                            fullName: g.fullName,
                            seatCount: g.seatCount,
                            sourceTableId: null,
                          };
                          e.dataTransfer.setData(
                            "application/json",
                            JSON.stringify(payload)
                          );
                          e.dataTransfer.effectAllowed = "move";
                          setDragPayload(payload);
                        }}
                        onDragEnd={() => setDragPayload(null)}
                        className="rounded-2xl border border-stone-200 bg-stone-50/50 hover:bg-white hover:border-stone-300 px-3 py-2.5 flex items-center justify-between gap-2 text-xs transition cursor-grab active:cursor-grabbing"
                      >
                        <div className="flex items-start gap-2 min-w-0">
                          <GripVertical
                            size={14}
                            className="shrink-0 text-stone-400 mt-0.5"
                          />
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F1A17] truncate">
                              {g.fullName}
                            </p>
                            <div className="flex flex-wrap items-center gap-1 mt-1">
                              <span
                                className={`rounded-full border px-1.5 py-0.2 text-[10px] font-semibold ${
                                  SIDE_BADGE_STYLES[g.sideCode] ||
                                  "bg-stone-100 text-stone-600 border-stone-200"
                                }`}
                              >
                                {g.sideLabel}
                              </span>
                              <span
                                className={`rounded-full px-1.5 py-0.2 text-[10px] font-medium ${
                                  RSVP_BADGE_STYLES[g.rsvpCode] ||
                                  "bg-stone-100 text-stone-600"
                                }`}
                              >
                                {g.rsvpLabel}
                              </span>
                              <span className="text-[10px] text-stone-500">
                                · {g.seatCount} {t("ghế", "seat(s)")}
                              </span>
                            </div>
                          </div>
                        </div>

                        {activeTable && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleAssignGuestToTable(activeTable.id, {
                                guestId: g.id,
                                fullName: g.fullName,
                                seatCount: g.seatCount,
                              })
                            }
                            className={`shrink-0 inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-semibold transition cursor-pointer ${
                              enoughOnActive
                                ? "bg-stone-900/5 hover:bg-[#1F1A17] hover:text-white text-stone-700"
                                : "bg-rose-50 text-rose-700 hover:bg-rose-100"
                            }`}
                            title={
                              enoughOnActive
                                ? t(
                                    `Xếp vào ${activeTable.name}`,
                                    `Assign to ${activeTable.name}`
                                  )
                                : t(
                                    `Bàn ${activeTable.name} không đủ ${g.seatCount} ghế`,
                                    `${activeTable.name} does not have ${g.seatCount} empty seats`
                                  )
                            }
                          >
                            <UserPlus size={12} />
                            {activeTable.name.split("·")[0].trim()}
                          </button>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Box 2: Chi tiết bàn đang chọn (quản lý khách đã xếp, chuyển bàn, chỉnh số ghế) */}
            {activeTable && (
              <div className="rounded-3xl border border-stone-200 bg-stone-50/70 p-5 shadow-2xs space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <h4 className="font-semibold text-xs text-[#1F1A17] truncate">
                      {activeTable.name}
                    </h4>
                    <p className="text-[11px] text-stone-500">
                      {activeTable.occupiedSeats}/{activeTable.capacity}{" "}
                      {t("ghế đã xếp", "seats occupied")} ·{" "}
                      {activeTable.availableSeats} {t("ghế trống", "empty")}
                    </p>
                    {activeTable.menuDisplay && (
                      <p className="text-[11px] font-medium text-[#3B52DE] mt-0.5 truncate">
                        🍽 {activeTable.menuDisplay}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditTableModal(activeTable)}
                      className="p-1.5 text-stone-500 hover:text-[#1F1A17] rounded-lg hover:bg-stone-200/60 transition cursor-pointer"
                      title={t("Chỉnh sửa bàn", "Edit table")}
                    >
                      <Pencil size={13} />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteTable(activeTable)}
                      className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 transition cursor-pointer"
                      title={t("Xóa bàn này", "Delete table")}
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                </div>

                {/* Danh sách khách đã xếp trong bàn đang chọn */}
                <div className="space-y-2 text-xs max-h-[280px] overflow-y-auto pr-1">
                  {activeTable.assignments.length === 0 ? (
                    <div className="rounded-xl border border-dashed border-stone-200 bg-white/70 py-5 text-center text-[11px] text-stone-400">
                      {t(
                        "Bàn này chưa có khách. Kéo khách từ trên xuống hoặc bấm xếp nhanh.",
                        "No guests at this table yet. Drag guests here or quick assign."
                      )}
                    </div>
                  ) : (
                    activeTable.assignments.map((asgn) => (
                      <div
                        key={asgn.id}
                        className="rounded-xl border border-stone-200 bg-white px-3 py-2 space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div className="min-w-0">
                            <p className="font-semibold text-[#1F1A17] truncate">
                              {asgn.fullName}
                            </p>
                            <span
                              className={`inline-block mt-0.5 rounded-full border px-1.5 py-0.2 text-[10px] font-semibold ${
                                SIDE_BADGE_STYLES[asgn.sideCode] ||
                                "bg-stone-100 text-stone-600 border-stone-200"
                              }`}
                            >
                              {asgn.sideLabel}
                            </span>
                          </div>
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() => handleRemoveAssignment(asgn)}
                            className="text-stone-400 hover:text-rose-600 p-1 rounded-lg hover:bg-rose-50 cursor-pointer"
                            title={t("Gỡ khỏi bàn", "Remove from table")}
                          >
                            <X size={13} />
                          </button>
                        </div>

                        {/* Điều chỉnh số ghế & chuyển sang bàn khác */}
                        <div className="flex items-center justify-between gap-2 pt-1 border-t border-stone-100">
                          <div className="inline-flex items-center gap-1 text-[11px] text-stone-600">
                            <span>{t("Số ghế:", "Seats:")}</span>
                            <button
                              type="button"
                              disabled={isBusy || asgn.seatCount <= 1}
                              onClick={() =>
                                handleUpdateSeatCount(asgn, asgn.seatCount - 1)
                              }
                              className="w-5 h-5 rounded border border-stone-200 bg-stone-50 font-bold hover:bg-stone-200 disabled:opacity-40 cursor-pointer"
                            >
                              -
                            </button>
                            <span className="w-5 text-center font-bold tabular-nums text-[#1F1A17]">
                              {asgn.seatCount}
                            </span>
                            <button
                              type="button"
                              disabled={
                                isBusy ||
                                activeTable.availableSeats <= 0 ||
                                asgn.seatCount >= MAX_SEATS_PER_ASSIGNMENT
                              }
                              onClick={() =>
                                handleUpdateSeatCount(asgn, asgn.seatCount + 1)
                              }
                              className="w-5 h-5 rounded border border-stone-200 bg-stone-50 font-bold hover:bg-stone-200 disabled:opacity-40 cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          {tables.length > 1 && (
                            <div className="inline-flex items-center gap-1">
                              <ArrowRightLeft size={11} className="text-stone-400" />
                              <select
                                value={activeTable.id}
                                disabled={isBusy}
                                onChange={(e) =>
                                  handleMoveAssignment(asgn, e.target.value)
                                }
                                className="rounded-lg border border-stone-200 bg-stone-50 px-1.5 py-0.5 text-[10px] font-medium text-stone-700 outline-none focus:border-[#3B52DE]"
                              >
                                {tables.map((tb) => (
                                  <option key={tb.id} value={tb.id}>
                                    {tb.name.split("·")[0].trim()} ({tb.occupiedSeats}/{tb.capacity})
                                  </option>
                                ))}
                              </select>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* CỘT PHẢI (8 cols): MẶT BẰNG BÀN TRÒN / DANH SÁCH / THỰC ĐƠN */}
          <div className="lg:col-span-8 space-y-5">
            {/* Thanh chọn nhanh bàn tiệc */}
            {tables.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-stone-500">
                  {t("Bàn tiệc:", "Tables:")}
                </span>
                {tables.map((tb) => (
                  <button
                    key={tb.id}
                    type="button"
                    onClick={() => setSelectedTableId(tb.id)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                      selectedTableId === tb.id
                        ? "bg-[#1F1A17] text-white shadow-xs"
                        : "bg-white border border-stone-200 text-stone-700 hover:bg-stone-50"
                    }`}
                  >
                    <span>{tb.name}</span>
                    <span className="ml-1.5 opacity-75 tabular-nums">
                      ({tb.occupiedSeats}/{tb.capacity})
                    </span>
                  </button>
                ))}
              </div>
            )}

            {/* Trạng thái trống khi chưa có bàn nào trong DB */}
            {!isLoading && tables.length === 0 ? (
              <div className="rounded-3xl border border-dashed border-stone-300 bg-white p-10 text-center space-y-4">
                <div className="mx-auto w-12 h-12 rounded-2xl bg-stone-100 flex items-center justify-center text-stone-600">
                  <MapIcon size={22} />
                </div>
                <div>
                  <h3 className="text-base font-bold text-[#1F1A17]">
                    {t(
                      "Chưa có bàn tiệc nào trong sự kiện này",
                      "No banquet tables created yet"
                    )}
                  </h3>
                  <p className="text-xs text-stone-500 mt-1 max-w-md mx-auto">
                    {t(
                      "Hãy tạo nhanh 4 bàn mẫu (Nhà gái, Nhà trai, Bạn bè, Đồng nghiệp) hoặc tự thêm bàn tiệc với sức chứa & thực đơn riêng.",
                      "Quickly initialize 4 sample tables (Bride's family, Groom's family, Friends, Colleagues) or create custom tables."
                    )}
                  </p>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={handleSeedDefaultTables}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#3B52DE] px-5 py-2 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 transition cursor-pointer"
                  >
                    <Sparkles size={14} />
                    {t("Khởi tạo nhanh 4 bàn mẫu", "Create 4 Sample Tables")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsAddTableOpen(true)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 transition cursor-pointer"
                  >
                    <Plus size={14} /> {t("Tự thêm bàn mới", "Add Custom Table")}
                  </button>
                </div>
              </div>
            ) : seatingViewMode === "floor" ? (
              /* CHẾ ĐỘ 1: MẶT BẰNG SẢNH TIỆC CƯỚI - BÀN TRÒN TƯƠNG TÁC */
              <div className="rounded-3xl border border-stone-200 bg-stone-50/60 p-6 sm:p-8 shadow-inner min-h-[600px] flex flex-col justify-between">
                {/* Sân khấu chính + chú giải màu hai họ */}
                <div className="space-y-3">
                  <div className="mx-auto max-w-sm w-full rounded-2xl bg-[#1F1A17] text-white py-3 px-6 text-center shadow-md">
                    <p className="text-xs font-medium text-amber-400">
                      {t("Sân khấu chính & lễ đường", "Main Stage & Ceremony")}
                    </p>
                    <p className="font-display italic text-sm font-bold mt-0.5">
                      {coupleNames}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center justify-center gap-4 text-[11px] text-stone-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
                      {t("Nhà trai", "Groom's Side")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      {t("Nhà gái", "Bride's Side")}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-violet-500" />
                      {t("Bạn bè / Chung", "Friends / Both")}
                    </span>
                    <span className="text-stone-400">
                      · {t("Kéo khách từ cột trái thả vào bàn tròn", "Drag guests onto any round table")}
                    </span>
                  </div>
                </div>

                {/* Lưới các bàn tròn tương tác */}
                <div className="my-8 grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6 justify-items-center">
                  {tables.map((tb) => (
                    <RoundTableVisual
                      key={tb.id}
                      table={tb}
                      isSelected={selectedTableId === tb.id}
                      dragPayload={dragPayload}
                      onSelectTable={() => setSelectedTableId(tb.id)}
                      onOpenMenu={() => setMenuModalTableId(tb.id)}
                      onSeatClick={handleSeatClick}
                      onRemoveAssignment={handleRemoveAssignment}
                      onDropGuest={handleDropGuestOnTable}
                      onDragStartSeatedGuest={setDragPayload}
                      onDragEndGuest={() => setDragPayload(null)}
                    />
                  ))}
                </div>

                {/* Cửa đón khách chính */}
                <div className="mx-auto max-w-xs w-full text-center border-t-2 border-dashed border-stone-300 pt-3 text-xs font-medium text-stone-400">
                  ↓ {t("Lối vào sảnh tiệc & bàn lễ tân", "Main Hall Entrance & Reception")}
                </div>
              </div>
            ) : seatingViewMode === "cards" ? (
              /* CHẾ ĐỘ 2: DANH SÁCH CHI TIẾT TỪNG BÀN */
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {tables.map((tb) => (
                  <div
                    key={tb.id}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={(e) => {
                      e.preventDefault();
                      let payload = dragPayload;
                      if (!payload) {
                        try {
                          payload = JSON.parse(e.dataTransfer.getData("application/json"));
                        } catch {
                          payload = null;
                        }
                      }
                      if (payload?.guestId) handleDropGuestOnTable(tb.id, payload);
                    }}
                    className={`rounded-3xl border bg-white p-6 shadow-2xs space-y-4 transition ${
                      selectedTableId === tb.id
                        ? "border-[#1F1A17] ring-1 ring-[#1F1A17]"
                        : "border-stone-200"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-base font-semibold text-[#1F1A17]">
                          {tb.name}
                        </h4>
                        <p className="text-xs text-stone-500">
                          {tb.occupiedSeats}/{tb.capacity} {t("ghế", "seats")} ·{" "}
                          {tb.menuDisplay || t("Chưa gán thực đơn", "No menu assigned")}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => setMenuModalTableId(tb.id)}
                          className="p-1.5 text-stone-500 hover:text-[#3B52DE] rounded-lg hover:bg-indigo-50 cursor-pointer"
                          title={t("Gán thực đơn", "Assign menu")}
                        >
                          <UtensilsCrossed size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => openEditTableModal(tb)}
                          className="p-1.5 text-stone-500 hover:text-[#1F1A17] rounded-lg hover:bg-stone-100 cursor-pointer"
                          title={t("Sửa bàn", "Edit table")}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteTable(tb)}
                          className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-rose-50 cursor-pointer"
                          title={t("Xóa bàn", "Delete table")}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-1.5 text-xs divide-y divide-stone-100">
                      {tb.assignments.length === 0 ? (
                        <p className="py-3 text-stone-400 italic">
                          {t("Chưa có khách được xếp vào bàn này.", "No guests assigned yet.")}
                        </p>
                      ) : (
                        tb.assignments.map((asgn, i) => (
                          <div
                            key={asgn.id}
                            className="pt-2 flex items-center justify-between gap-2"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <span className="font-medium text-[#1F1A17] truncate">
                                {i + 1}. {asgn.fullName}
                              </span>
                              <span className="text-[10px] text-stone-500 shrink-0">
                                ({asgn.seatCount} {t("ghế", "seat(s)")} · {asgn.sideLabel})
                              </span>
                            </div>
                            <button
                              type="button"
                              onClick={() => handleRemoveAssignment(asgn)}
                              className="text-xs text-stone-400 hover:text-rose-600 font-semibold cursor-pointer shrink-0"
                            >
                              {t("Gỡ", "Remove")}
                            </button>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              /* CHẾ ĐỘ 3: THỰC ĐƠN BÀN TIỆC */
              <div className="space-y-6">
                {/* 1. Quản lý danh sách món trong từng Set thực đơn */}
                <div className="rounded-3xl border border-stone-200 bg-white p-6 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h4 className="text-sm font-bold text-[#1F1A17]">
                        {t("Danh sách món ăn theo Set thực đơn", "Banquet Menu Sets & Dishes")}
                      </h4>
                      <p className="text-xs text-stone-500">
                        {t(
                          "Chỉnh sửa món trong từng Set và gán trực tiếp xuống từng bàn tiệc bên dưới",
                          "Customize dishes in each set and assign directly to banquet tables below"
                        )}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy || tables.length === 0}
                      onClick={handleApplyMenuToAllTables}
                      className="rounded-full bg-[#3B52DE] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#2F43C2] disabled:opacity-50 cursor-pointer"
                    >
                      {t("Áp dụng cho tất cả bàn", "Apply to All Tables")}
                    </button>
                  </div>

                  {/* Chọn Set + Tạo Set mới */}
                  <div className="flex flex-wrap items-center gap-2">
                    {menuSets.map((s) => (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setActiveSetId(s.id)}
                        className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition cursor-pointer ${
                          activeSetId === s.id
                            ? "bg-[#1F1A17] text-white"
                            : "border border-stone-200 bg-stone-50 text-stone-600 hover:border-[#3B52DE]"
                        }`}
                      >
                        {getMenuSetDisplayName(s)} ({s.dishes.length}{" "}
                        {t("món", "dishes")})
                      </button>
                    ))}
                    <button
                      type="button"
                      onClick={() => setIsAddSetOpen(true)}
                      className="inline-flex items-center gap-1 rounded-full border border-dashed border-[#3B52DE]/50 bg-[#EEF2FF]/50 px-3.5 py-1.5 text-xs font-semibold text-[#3B52DE] hover:bg-[#EEF2FF] cursor-pointer"
                    >
                      <Plus size={12} /> {t("Tạo Set mới", "New Menu Set")}
                    </button>
                  </div>

                  {/* Form thêm món mới vào Set */}
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (!newDishName.trim()) return;
                      const updatedSets = menuSets.map((s) =>
                        s.id === activeSetId
                          ? {
                              ...s,
                              dishes: [
                                ...s.dishes,
                                {
                                  id: `dish-${Date.now()}`,
                                  course: newDishCourse,
                                  name: newDishName.trim(),
                                },
                              ],
                            }
                          : s
                      );
                      saveMenuConfig({ menuSets: updatedSets });
                      setNewDishName("");
                      toast.success(
                        t("Đã thêm món mới vào thực đơn", "Added dish to menu set")
                      );
                    }}
                    className="flex flex-wrap gap-2 text-xs"
                  >
                    <select
                      value={newDishCourse}
                      onChange={(e) => setNewDishCourse(e.target.value)}
                      className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-medium outline-none focus:border-[#3B52DE]"
                    >
                      {COURSE_OPTIONS.map((c) => (
                        <option key={c.value} value={c.value}>
                          {isEnglish ? c.labelEn : c.labelVi}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      value={newDishName}
                      onChange={(e) => setNewDishName(e.target.value)}
                      placeholder={t(
                        "Nhập tên món ăn mới (VD: Cá tầm nướng muối ớt)...",
                        "Enter new dish name..."
                      )}
                      className="flex-1 min-w-[200px] rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                    />
                    <button
                      type="submit"
                      className="inline-flex items-center gap-1 rounded-xl bg-[#1F1A17] px-4 py-2 font-semibold text-white hover:bg-[#3B52DE] cursor-pointer"
                    >
                      <Plus size={13} /> {t("Thêm món", "Add Dish")}
                    </button>
                  </form>

                  {/* Danh sách món của Set đang chọn */}
                  <div className="divide-y divide-stone-100 rounded-2xl border border-stone-100 bg-stone-50/50">
                    {(activeMenuSet?.dishes || []).map((dish, i) => (
                      <div
                        key={dish.id || i}
                        className="flex items-center justify-between px-4 py-2.5 text-xs"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#3B52DE] border border-stone-200">
                            {getCourseLabel(dish.course, isEnglish)}
                          </span>
                          <span className="font-medium text-[#1F1A17]">
                            {dish.name}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            const updatedSets = menuSets.map((s) =>
                              s.id === activeSetId
                                ? {
                                    ...s,
                                    dishes: s.dishes.filter((d) => d.id !== dish.id),
                                  }
                                : s
                            );
                            saveMenuConfig({ menuSets: updatedSets });
                            toast.info(
                              t("Đã xóa món khỏi thực đơn", "Removed dish from menu")
                            );
                          }}
                          className="rounded-lg p-1 text-stone-400 hover:bg-rose-50 hover:text-rose-600 cursor-pointer"
                          title={t("Xóa món", "Remove dish")}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Gán thực đơn & ghi chú cho từng bàn */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {tables.map((tb) => {
                    const cfg = tableMenus[tb.id] || {};
                    const currentSetId = tb.menuSetId;
                    const currentNote = cfg.note || "";
                    const currentSet =
                      menuSets.find((s) => s.id === currentSetId) || menuSets[0];

                    return (
                      <div
                        key={tb.id}
                        className="rounded-3xl border border-stone-200 bg-white p-5 shadow-2xs space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h5 className="text-sm font-bold text-[#1F1A17]">
                              {tb.name}
                            </h5>
                            <p className="text-[11px] text-stone-500">
                              {tb.occupiedSeats}/{tb.capacity} {t("ghế", "seats")}
                            </p>
                          </div>
                          <select
                            value={currentSetId}
                            onChange={(e) =>
                              handleAssignMenuToTable(tb.id, e.target.value)
                            }
                            className="rounded-xl border border-stone-200 bg-stone-50 px-2.5 py-1.5 text-xs font-semibold text-[#1F1A17] outline-none focus:border-[#3B52DE]"
                          >
                            {menuSets.map((s) => (
                              <option key={s.id} value={s.id}>
                                {getMenuSetDisplayName(s)}
                              </option>
                            ))}
                          </select>
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                          {(currentSet?.dishes || []).map((d) => (
                            <span
                              key={d.id}
                              className="rounded-lg bg-stone-100 px-2 py-1 text-[11px] text-stone-700"
                            >
                              {d.name}
                            </span>
                          ))}
                        </div>

                        <input
                          type="text"
                          value={currentNote}
                          onChange={(e) =>
                            saveMenuConfig({
                              tableMenus: {
                                ...tableMenus,
                                [tb.id]: { ...cfg, setId: currentSetId, note: e.target.value },
                              },
                            })
                          }
                          placeholder={t(
                            "Ghi chú bàn (VD: 2 suất chay, không hải sản)...",
                            "Table notes (e.g. 2 vegetarian, nut allergy)..."
                          )}
                          className="w-full rounded-xl border border-stone-200 bg-stone-50/60 px-3 py-1.5 text-xs outline-none focus:border-[#3B52DE]"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODAL: THÊM BÀN TIỆC MỚI
         ========================================================================= */}
      <Modal
        isOpen={isAddTableOpen}
        onClose={() => setIsAddTableOpen(false)}
        title={t("Thêm bàn tiệc mới", "Add New Banquet Table")}
        size="sm"
      >
        <form onSubmit={handleAddTable} className="space-y-4 text-xs">
          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Tên bàn tiệc *", "Table Name *")}
            </label>
            <input
              type="text"
              required
              maxLength={50}
              value={newTableName}
              onChange={(e) => setNewTableName(e.target.value)}
              placeholder={t("VD: Bàn 5 · Bạn đại học", "e.g. Table 5 · College Friends")}
              className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Số ghế (Sức chứa)", "Seat Capacity")}
              </label>
              <input
                type="number"
                min={1}
                max={100}
                required
                value={newTableCap}
                onChange={(e) => setNewTableCap(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Hình dạng bàn", "Table Shape")}
              </label>
              <select
                value={newTableShape}
                onChange={(e) => setNewTableShape(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
              >
                {TABLE_SHAPE_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {isEnglish ? opt.labelEn : opt.labelVi}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Thực đơn gán cho bàn", "Assigned Menu Set")}
            </label>
            <select
              value={newTableMenuSetId}
              onChange={(e) => setNewTableMenuSetId(e.target.value)}
              className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
            >
              {menuSets.map((s) => (
                <option key={s.id} value={s.id}>
                  {getMenuSetDisplayName(s)}
                </option>
              ))}
            </select>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddTableOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={isBusy}
              className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 transition cursor-pointer"
            >
              {t("Tạo bàn tiệc", "Create Table")}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODAL: CHỈNH SỬA BÀN TIỆC
         ========================================================================= */}
      <Modal
        isOpen={Boolean(editingTable)}
        onClose={() => setEditingTable(null)}
        title={t("Chỉnh sửa bàn tiệc", "Edit Table")}
        size="sm"
      >
        {editingTable && (
          <form onSubmit={handleSaveEditTable} className="space-y-4 text-xs">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Tên bàn tiệc *", "Table Name *")}
              </label>
              <input
                type="text"
                required
                maxLength={50}
                value={editTableName}
                onChange={(e) => setEditTableName(e.target.value)}
                className="w-full rounded-xl border border-stone-200 px-3.5 py-2.5 outline-none focus:border-[#3B52DE]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t(
                    `Số ghế (tối thiểu ${Math.max(1, editingTable.occupiedSeats)})`,
                    `Capacity (min ${Math.max(1, editingTable.occupiedSeats)})`
                  )}
                </label>
                <input
                  type="number"
                  min={Math.max(1, editingTable.occupiedSeats)}
                  max={100}
                  required
                  value={editTableCap}
                  onChange={(e) => setEditTableCap(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
                />
              </div>

              <div>
                <label className="font-semibold text-stone-700 block mb-1">
                  {t("Hình dạng bàn", "Table Shape")}
                </label>
                <select
                  value={editTableShape}
                  onChange={(e) => setEditTableShape(e.target.value)}
                  className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
                >
                  {TABLE_SHAPE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {isEnglish ? opt.labelEn : opt.labelVi}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
              <button
                type="button"
                onClick={() => setEditingTable(null)}
                className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
              >
                {t("Hủy", "Cancel")}
              </button>
              <button
                type="submit"
                disabled={isBusy}
                className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-50 transition cursor-pointer"
              >
                {t("Lưu thay đổi", "Save Changes")}
              </button>
            </div>
          </form>
        )}
      </Modal>

      {/* =========================================================================
          MODAL: XEM & GÁN THỰC ĐƠN KHI BẤM VÀO TRUNG TÂM BÀN TRÒN
         ========================================================================= */}
      <Modal
        isOpen={Boolean(menuModalTableId)}
        onClose={() => setMenuModalTableId(null)}
        title={`${t("Thực đơn", "Menu")} · ${
          tables.find((tb) => tb.id === menuModalTableId)?.name || t("Bàn tiệc", "Table")
        }`}
        size="md"
      >
        {menuModalTableId &&
          (() => {
            const tbObj = tables.find((item) => item.id === menuModalTableId);
            const cfg = tableMenus[menuModalTableId] || {};
            const currentSetId =
              tbObj?.menuSetId || cfg.setId || menuSets[0]?.id || "set-main";
            const currentSet =
              menuSets.find((s) => s.id === currentSetId) || menuSets[0];
            const currentNote = cfg.note || "";

            return (
              <div className="space-y-4 text-xs">
                <div>
                  <label className="block font-semibold text-[#1F1A17] mb-1.5">
                    {t("Chọn Set thực đơn cho bàn này", "Select Menu Set for this table")}
                  </label>
                  <select
                    value={currentSetId}
                    onChange={(e) =>
                      handleAssignMenuToTable(menuModalTableId, e.target.value)
                    }
                    className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3 py-2 font-semibold outline-none focus:border-[#3B52DE]"
                  >
                    {menuSets.map((s) => (
                      <option key={s.id} value={s.id}>
                        {getMenuSetDisplayName(s)} ({s.dishes.length} {t("món", "dishes")})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="max-h-56 overflow-y-auto divide-y divide-stone-100 rounded-2xl border border-stone-200 bg-stone-50/50">
                  {(currentSet?.dishes || []).map((d, idx) => (
                    <div
                      key={d.id || idx}
                      className="flex items-center justify-between px-3.5 py-2.5"
                    >
                      <span className="font-medium text-[#1F1A17]">{d.name}</span>
                      <span className="rounded-full bg-white px-2.5 py-0.5 text-[10px] font-semibold text-[#3B52DE] border border-stone-200">
                        {getCourseLabel(d.course, isEnglish)}
                      </span>
                    </div>
                  ))}
                </div>

                <div>
                  <label className="block font-semibold text-[#1F1A17] mb-1">
                    {t(
                      "Ghi chú món chay / dị ứng riêng của bàn",
                      "Dietary / Allergy Notes for this table"
                    )}
                  </label>
                  <input
                    type="text"
                    value={currentNote}
                    onChange={(e) =>
                      saveMenuConfig({
                        tableMenus: {
                          ...tableMenus,
                          [menuModalTableId]: {
                            ...cfg,
                            setId: currentSetId,
                            note: e.target.value,
                          },
                        },
                      })
                    }
                    placeholder={t(
                      "VD: 2 suất chay, không hải sản...",
                      "e.g. 2 vegetarian meals, no shellfish..."
                    )}
                    className="w-full rounded-xl border border-stone-200 px-3 py-2 outline-none focus:border-[#3B52DE]"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-stone-100">
                  <button
                    type="button"
                    onClick={() => {
                      setMenuModalTableId(null);
                      setSeatingViewMode("menu");
                    }}
                    className="font-semibold text-[#3B52DE] hover:underline cursor-pointer"
                  >
                    {t("Chỉnh sửa / Tạo Set thực đơn mới →", "Edit / Create Menu Sets →")}
                  </button>
                  <button
                    type="button"
                    onClick={() => setMenuModalTableId(null)}
                    className="rounded-full bg-[#1F1A17] px-4 py-2 font-semibold text-white cursor-pointer"
                  >
                    {t("Xong", "Done")}
                  </button>
                </div>
              </div>
            );
          })()}
      </Modal>

      {/* =========================================================================
          MODAL: TẠO SET THỰC ĐƠN MỚI
         ========================================================================= */}
      <Modal
        isOpen={isAddSetOpen}
        onClose={() => setIsAddSetOpen(false)}
        title={t("Tạo Set thực đơn mới", "Create New Menu Set")}
        size="sm"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!newSetName.trim()) return;
            const created = {
              id: `set-${Date.now()}`,
              name: newSetName.trim(),
              dishes: [],
            };
            saveMenuConfig({ menuSets: [...menuSets, created] });
            setActiveSetId(created.id);
            setNewSetName("");
            setIsAddSetOpen(false);
            toast.success(
              t(
                `Đã tạo "${created.name}", bạn có thể thêm món ngay!`,
                `Created "${created.name}", you can add dishes now!`
              )
            );
          }}
          className="space-y-3 text-xs"
        >
          <input
            type="text"
            required
            autoFocus
            value={newSetName}
            onChange={(e) => setNewSetName(e.target.value)}
            placeholder={t(
              "Tên Set thực đơn (VD: Thực đơn Hải sản cao cấp)",
              "Menu set name (e.g. Premium Seafood Menu)"
            )}
            className="w-full rounded-xl border border-stone-200 px-3 py-2.5 outline-none focus:border-[#3B52DE]"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setIsAddSetOpen(false)}
              className="rounded-lg border border-stone-200 px-4 py-2 font-medium cursor-pointer"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              className="rounded-lg bg-[#3B52DE] px-4 py-2 font-semibold text-white cursor-pointer"
            >
              {t("Tạo Set", "Create Set")}
            </button>
          </div>
        </form>
      </Modal>
    </FeatureShell>
  );
}
