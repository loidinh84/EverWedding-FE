import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  ExternalLink,
  FileSpreadsheet,
  Link2,
  Mail,
  Map,
  Plus,
  Search,
  Share2,
  Trash2,
  Upload,
  Users,
} from "lucide-react";
import { Modal, useToast } from "../../components/common";
import { ROUTE_PATHS } from "../../constants/roles";
import { useLanguage } from "../../hooks/useLanguage";
import FeatureShell from "./FeatureShell";
import { useCurrentWedding, useWeddingFeature } from "./useCurrentWedding";
import {
  createGuest,
  deleteGuest,
  getGuests,
  updateGuest,
} from "../../services/guestApi";
import { extractApiError } from "../../services/api";
import { AI_TOOL_EXECUTED_EVENT } from "../../services/aiActionDispatcher";
import {
  analyzeGuestExcelImport,
  downloadSampleGuestsExcel,
  exportGuestsToExcel,
  parseGuestsExcelFile,
} from "../../utils/guestExcel";
import {
  getRsvpLabel,
  getSideLabel,
  getTagLabel,
  getUnassignedTableLabel,
  isUnassignedTableName,
  mapDbGuestsToUi,
  mapExcelGuestToCreatePayload,
  mapUiRsvpToDb,
  normalizeRsvpCode,
  normalizeSideCode,
} from "../../utils/guestMapper";

const INITIAL_GUESTS = [];
const DEFAULT_TABLES = [
  { id: "t1", name: "Bàn 1 · Nhà gái", capacity: 8, guests: [] },
  { id: "t2", name: "Bàn 2 · Nhà trai", capacity: 8, guests: [] },
  { id: "t3", name: "Bàn 3 · Bạn bè", capacity: 8, guests: [] },
  { id: "t4", name: "Bàn 4 · Đồng nghiệp", capacity: 8, guests: [] },
];

const DEFAULT_TABLE_NAME_EN = {
  "Bàn 1 · Nhà gái": "Table 1 · Bride's Family",
  "Bàn 2 · Nhà trai": "Table 2 · Groom's Family",
  "Bàn 3 · Bạn bè": "Table 3 · Friends",
  "Bàn 4 · Đồng nghiệp": "Table 4 · Colleagues",
};

const RSVP_BADGE = {
  attending: "bg-emerald-50 text-emerald-700",
  declined: "bg-stone-100 text-stone-600",
  pending: "bg-amber-50 text-amber-800",
};

export default function GuestListPage() {
  const toast = useToast();
  const navigate = useNavigate();
  const { language, isEnglish, t } = useLanguage();
  const { wedding } = useCurrentWedding();

  const formatTableName = (name) => {
    if (isUnassignedTableName(name)) {
      return getUnassignedTableLabel(language);
    }
    if (isEnglish && DEFAULT_TABLE_NAME_EN[name]) {
      return DEFAULT_TABLE_NAME_EN[name];
    }
    return name;
  };

  // 1. Metadata bổ sung & bàn tiệc từ feature configs
  const { data: ccData, saveSection: saveGuestData } = useWeddingFeature(
    wedding,
    "collect_contacts",
    {
      guestList: [],
      guestMetaById: {},
    }
  );

  // 2. Quản lý sơ đồ bàn tiệc từ feature "website_config"
  const { data: webConfig, saveSection: saveSeatingData } = useWeddingFeature(
    wedding,
    "website_config",
    {
      seatingTables: DEFAULT_TABLES,
    }
  );

  // 3. Tải danh sách khách mời THẬT từ bảng `guests` trên Neon PostgreSQL
  const [dbGuests, setDbGuests] = useState(null);
  const [isSavingGuest, setIsSavingGuest] = useState(false);
  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [importRows, setImportRows] = useState([]);
  const [importFileName, setImportFileName] = useState("");
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [isImporting, setIsImporting] = useState(false);

  useEffect(() => {
    if (!wedding?.id) return;
    let cancelled = false;
    const loadGuests = () => {
      getGuests(wedding.id)
        .then((rows) => {
          if (!cancelled && Array.isArray(rows)) {
            setDbGuests(rows);
          }
        })
        .catch(() => {
          if (!cancelled) setDbGuests(null);
        });
    };
    loadGuests();

    const handleAiToolExecuted = (event) => {
      const detail = event?.detail;
      if (
        detail?.domain === "guests" &&
        (!detail?.weddingId || detail.weddingId === wedding.id)
      ) {
        loadGuests();
      }
    };
    window.addEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    return () => {
      cancelled = true;
      window.removeEventListener(AI_TOOL_EXECUTED_EVENT, handleAiToolExecuted);
    };
  }, [wedding?.id]);

  const guestMetaById = useMemo(
    () => ccData.guestMetaById || {},
    [ccData.guestMetaById]
  );

  const guests = useMemo(() => {
    if (wedding?.id && Array.isArray(dbGuests)) {
      return mapDbGuestsToUi(dbGuests, guestMetaById, language);
    }
    if (Array.isArray(ccData.guestList) && ccData.guestList.length > 0) {
      return ccData.guestList.map((g) => {
        const sideCode = normalizeSideCode(g.sideCode || g.side);
        const rsvpCode = normalizeRsvpCode(g.rsvpCode || g.rsvp);
        const rawTag = g.rawTag || g.tag || "Bạn bè";
        return {
          ...g,
          sideCode,
          side: getSideLabel(sideCode, language),
          rsvpCode,
          rsvp: getRsvpLabel(rsvpCode, language),
          rawTag,
          tag: getTagLabel(rawTag, language),
          tableName: isUnassignedTableName(g.tableName)
            ? getUnassignedTableLabel(language)
            : g.tableName,
        };
      });
    }
    return wedding?.id ? [] : INITIAL_GUESTS;
  }, [dbGuests, guestMetaById, ccData.guestList, wedding?.id, language]);

  const importAnalysis = useMemo(
    () => analyzeGuestExcelImport(importRows, guests, language),
    [importRows, guests, language]
  );

  const rowsReadyToImport = useMemo(
    () =>
      importAnalysis.rows.filter(
        (row) => !row.isInvalid && (!skipDuplicates || !row.isDuplicate)
      ),
    [importAnalysis.rows, skipDuplicates]
  );

  const tables = useMemo(
    () => (Array.isArray(webConfig.seatingTables) && webConfig.seatingTables.length > 0 ? webConfig.seatingTables : DEFAULT_TABLES),
    [webConfig.seatingTables]
  );

  // State
  const [search, setSearch] = useState("");
  const [rsvpFilter, setRsvpFilter] = useState("all");
  const [sideFilter, setSideFilter] = useState("all");
  const [selectedIds, setSelectedIds] = useState([]);
  const [isAddGuestOpen, setIsAddGuestOpen] = useState(false);
  const [guestForm, setGuestForm] = useState({
    lastName: "",
    firstName: "",
    side: "groom",
    phone: "",
    email: "",
    address: "",
    rsvp: "attending",
    companions: 0,
    tag: "Bạn bè",
    tableId: "",
  });

  // Metrics
  const attendingGuests = useMemo(() => guests.filter((g) => g.rsvpCode === "attending"), [guests]);
  const declinedGuests = useMemo(() => guests.filter((g) => g.rsvpCode === "declined"), [guests]);
  const awaitingGuests = useMemo(() => guests.filter((g) => g.rsvpCode === "pending"), [guests]);
  const responseRate = Math.round(((attendingGuests.length + declinedGuests.length) / Math.max(1, guests.length)) * 100);

  // Filtered guests
  const filteredGuests = useMemo(() => {
    return guests.filter((g) => {
      const matchSearch =
        search === "" ||
        `${g.lastName} ${g.firstName}`.toLowerCase().includes(search.toLowerCase()) ||
        (g.phone && g.phone.includes(search)) ||
        (g.email && g.email.toLowerCase().includes(search.toLowerCase()));

      const matchRsvp = rsvpFilter === "all" || g.rsvpCode === rsvpFilter;
      const matchSide = sideFilter === "all" || g.sideCode === sideFilter;

      return matchSearch && matchRsvp && matchSide;
    });
  }, [guests, search, rsvpFilter, sideFilter]);

  // Actions
  const handleSelectAll = (e) => {
    if (e.target.checked) {
      setSelectedIds(filteredGuests.map((g) => g.id));
    } else {
      setSelectedIds([]);
    }
  };

  const handleToggleSelect = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]));
  };

  const handleAddGuest = async (e) => {
    e.preventDefault();
    if (!guestForm.firstName.trim()) {
      toast.error(t("Vui lòng nhập tên khách mời", "Please enter the guest's first name"));
      return;
    }

    const assignedTable = tables.find((tbl) => tbl.id === guestForm.tableId);
    const fullName = `${guestForm.lastName} ${guestForm.firstName}`.trim();
    const companionsCount = Number(guestForm.companions) || 0;
    const sideCode = normalizeSideCode(guestForm.side);
    const rsvpCode = normalizeRsvpCode(guestForm.rsvp);

    if (wedding?.id && Array.isArray(dbGuests)) {
      try {
        setIsSavingGuest(true);
        const created = await createGuest({
          wedding_id: wedding.id,
          full_name: fullName,
          phone: guestForm.phone.trim() || null,
          email: guestForm.email.trim() || null,
          max_companions: companionsCount,
        });

        let finalRow = created;
        const dbStatus = mapUiRsvpToDb(rsvpCode);
        if (created?.id && dbStatus !== "pending") {
          finalRow = await updateGuest(created.id, { rsvp_status: dbStatus });
        }

        if (finalRow?.id) {
          setDbGuests((prev) => [finalRow, ...(Array.isArray(prev) ? prev : [])]);
          saveGuestData({
            guestMetaById: {
              ...guestMetaById,
              [finalRow.id]: {
                lastName: guestForm.lastName.trim(),
                firstName: guestForm.firstName.trim(),
                side: sideCode,
                address: guestForm.address.trim(),
                tag: guestForm.tag,
                tableId: guestForm.tableId || "",
                tableName: assignedTable ? assignedTable.name : "",
              },
            },
          });
        }
      } catch (err) {
        toast.error(
          extractApiError(
            err,
            t("Không thể lưu khách mời vào CSDL.", "Unable to save guest to the database.")
          ).message
        );
        setIsSavingGuest(false);
        return;
      } finally {
        setIsSavingGuest(false);
      }
    } else {
      const newG = {
        id: `g-${Date.now()}`,
        ...guestForm,
        sideCode,
        side: getSideLabel(sideCode, language),
        rsvpCode,
        rsvp: getRsvpLabel(rsvpCode, language),
        companions: companionsCount,
        rawTag: guestForm.tag,
        tableName: assignedTable ? assignedTable.name : "",
      };
      saveGuestData({ guestList: [newG, ...guests] });
    }

    if (assignedTable) {
      const nextTables = tables.map((tbl) =>
        tbl.id === assignedTable.id && tbl.guests.length < tbl.capacity
          ? { ...tbl, guests: [...tbl.guests, fullName] }
          : tbl
      );
      saveSeatingData({ seatingTables: nextTables });
    }

    toast.success(
      t(
        "Đã lưu khách mời vào Neon Database thành công!",
        "Guest saved to Neon Database successfully!"
      )
    );
    setGuestForm({
      lastName: "",
      firstName: "",
      side: "groom",
      phone: "",
      email: "",
      address: "",
      rsvp: "attending",
      companions: 0,
      tag: "Bạn bè",
      tableId: "",
    });
    setIsAddGuestOpen(false);
  };

  const handleDeleteGuest = async (id) => {
    const target = guests.find((g) => g.id === id);
    if (wedding?.id && Array.isArray(dbGuests)) {
      try {
        await deleteGuest(id);
        setDbGuests((prev) => (Array.isArray(prev) ? prev.filter((g) => g.id !== id) : prev));
        const nextMeta = { ...guestMetaById };
        delete nextMeta[id];
        saveGuestData({ guestMetaById: nextMeta });
      } catch (err) {
        toast.error(
          extractApiError(err, t("Không thể xóa khách mời.", "Unable to delete guest.")).message
        );
        return;
      }
    } else {
      const nextGuests = guests.filter((g) => g.id !== id);
      saveGuestData({ guestList: nextGuests });
    }

    if (target) {
      const fullName = `${target.lastName} ${target.firstName}`.trim();
      const nextTables = tables.map((tbl) => ({
        ...tbl,
        guests: tbl.guests.filter((name) => name !== fullName),
      }));
      saveSeatingData({ seatingTables: nextTables });
    }
    toast.info(t("Đã xóa khách mời khỏi danh sách", "Guest removed from the list"));
  };

  const handleBatchDelete = async () => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    if (wedding?.id && Array.isArray(dbGuests)) {
      try {
        await Promise.all(selectedIds.map((id) => deleteGuest(id)));
        setDbGuests((prev) =>
          Array.isArray(prev) ? prev.filter((g) => !selectedIds.includes(g.id)) : prev
        );
        const nextMeta = { ...guestMetaById };
        selectedIds.forEach((id) => delete nextMeta[id]);
        saveGuestData({ guestMetaById: nextMeta });
      } catch (err) {
        toast.error(
          extractApiError(
            err,
            t("Không thể xóa hàng loạt khách mời.", "Unable to delete selected guests.")
          ).message
        );
        return;
      }
    } else {
      const nextGuests = guests.filter((g) => !selectedIds.includes(g.id));
      saveGuestData({ guestList: nextGuests });
    }
    setSelectedIds([]);
    toast.info(
      t(`Đã xóa ${count} khách mời đã chọn`, `Removed ${count} selected guests`)
    );
  };

  const handleBatchAssignTable = (targetTableId) => {
    if (selectedIds.length === 0) return;
    const count = selectedIds.length;
    const targetTable = tables.find((tbl) => tbl.id === targetTableId);
    const tableName = targetTable ? targetTable.name : "";

    if (wedding?.id && Array.isArray(dbGuests)) {
      const nextMeta = { ...guestMetaById };
      selectedIds.forEach((id) => {
        nextMeta[id] = {
          ...(nextMeta[id] || {}),
          tableId: targetTableId || "",
          tableName,
        };
      });
      saveGuestData({ guestMetaById: nextMeta });
    } else {
      const nextGuests = guests.map((g) =>
        selectedIds.includes(g.id)
          ? { ...g, tableId: targetTableId || null, tableName }
          : g
      );
      saveGuestData({ guestList: nextGuests });
    }
    setSelectedIds([]);
    toast.success(
      t(
        `Đã cập nhật bàn cho ${count} khách mời`,
        `Updated table assignment for ${count} guests`
      )
    );
  };

  const handleUpdateGuestTable = (guestId, newTableId) => {
    const targetTable = tables.find((tbl) => tbl.id === newTableId);
    const targetGuest = guests.find((g) => g.id === guestId);
    if (!targetGuest) return;

    const fullName = `${targetGuest.lastName} ${targetGuest.firstName}`.trim();
    const tableName = targetTable ? targetTable.name : "";

    if (wedding?.id && Array.isArray(dbGuests)) {
      saveGuestData({
        guestMetaById: {
          ...guestMetaById,
          [guestId]: {
            ...(guestMetaById[guestId] || {}),
            tableId: newTableId || "",
            tableName,
          },
        },
      });
    } else {
      const nextGuests = guests.map((g) =>
        g.id === guestId
          ? { ...g, tableId: newTableId || null, tableName }
          : g
      );
      saveGuestData({ guestList: nextGuests });
    }

    // Cập nhật lại trong tables
    const nextTables = tables.map((tbl) => {
      // Bỏ khỏi bàn cũ
      const withoutGuest = tbl.guests.filter((n) => n !== fullName);
      // Thêm vào bàn mới nếu trúng
      if (tbl.id === newTableId && withoutGuest.length < tbl.capacity) {
        return { ...tbl, guests: [...withoutGuest, fullName] };
      }
      return { ...tbl, guests: withoutGuest };
    });
    saveSeatingData({ seatingTables: nextTables });

    toast.success(
      targetTable
        ? t(
            `Đã chuyển ${fullName} vào ${formatTableName(targetTable.name)}`,
            `Moved ${fullName} to ${formatTableName(targetTable.name)}`
          )
        : t(
            `Đã chuyển ${fullName} về Chưa xếp bàn`,
            `Moved ${fullName} to Unassigned`
          )
    );
  };

  const handleExportExcel = () => {
    if (guests.length === 0) {
      toast.warning(
        t(
          "Chưa có khách mời trong danh sách để xuất Excel.",
          "No guests in the list to export to Excel."
        )
      );
      return;
    }
    const weddingTitle =
      wedding?.title ||
      (wedding?.groom_name && wedding?.bride_name
        ? `${wedding.groom_name} & ${wedding.bride_name}`
        : "EverWedding");
    const fileName = exportGuestsToExcel(guests, { weddingTitle, language });
    toast.success(
      t(
        `Đã xuất file Excel đối chiếu "${fileName}" (${guests.length} khách)`,
        `Exported Excel checklist "${fileName}" (${guests.length} guests)`
      )
    );
  };

  const escapeCsvCell = (value = "") => {
    let str = String(value ?? "");
    // Chống Excel CSV Formula Injection (=, +, -, @ ở đầu ô)
    if (/^[=+\-@\t\r]/.test(str)) {
      str = `'${str}`;
    }
    return `"${str.replace(/"/g, '""')}"`;
  };

  const handleExportCsv = () => {
    const header = t(
      "Họ và tên lót,Tên,Phía gia đình,Số điện thoại,Email,Địa chỉ,Xác nhận RSVP,Người đi cùng,Phân loại,Bàn tiệc\n",
      "Last & Middle Name,First Name,Family Side,Phone,Email,Address,RSVP Status,Companions,Group,Table\n"
    );
    const rows = guests
      .map((g) =>
        [
          g.lastName,
          g.firstName,
          g.side,
          g.phone,
          g.email,
          g.address || "",
          g.rsvp,
          g.companions,
          g.tag,
          formatTableName(g.tableName || ""),
        ]
          .map(escapeCsvCell)
          .join(",")
      )
      .join("\n");
    const blob = new Blob([`\uFEFF${header}${rows}`], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = isEnglish ? "wedding-guest-list.csv" : "danh-sach-khach-moi.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      t("Đã xuất file CSV danh sách khách mời", "Exported guest list CSV file")
    );
  };

  const buildPersonalInviteUrl = (guest) => {
    const origin = typeof window !== "undefined" ? window.location.origin : "";
    const guestFullName = `${guest.lastName || ""} ${guest.firstName || ""}`.trim();
    if (guest.inviteToken) {
      return `${origin}/invitation/${encodeURIComponent(guest.inviteToken)}`;
    }
    const params = new URLSearchParams({ view: "true" });
    if (wedding?.slug) params.set("slug", wedding.slug);
    else if (wedding?.id) params.set("weddingId", wedding.id);
    if (guestFullName) params.set("guest", guestFullName);
    return `${origin}/invitation?${params.toString()}`;
  };

  const handleCopyInviteLink = async (guest) => {
    const inviteUrl = buildPersonalInviteUrl(guest);
    const guestFullName =
      `${guest.lastName || ""} ${guest.firstName || ""}`.trim() ||
      t("khách mời", "guest");
    const copiedMsg = t(
      `Đã sao chép đường dẫn mời riêng của ${guestFullName}!`,
      `Copied personal invitation link for ${guestFullName}!`
    );
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success(copiedMsg);
    } catch {
      const textarea = document.createElement("textarea");
      textarea.value = inviteUrl;
      textarea.style.position = "fixed";
      textarea.style.opacity = "0";
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      toast.success(copiedMsg);
    }
  };

  const handleExcelFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!/\.(xlsx|xls|csv)$/i.test(file.name || "")) {
      toast.error(
        t(
          "Định dạng tệp không được hỗ trợ. Vui lòng chọn tệp .xlsx, .xls hoặc .csv.",
          "Unsupported file format. Please select a .xlsx, .xls, or .csv file."
        )
      );
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      toast.error(
        t(
          "Kích thước tệp vượt quá giới hạn 5MB. Vui lòng chia nhỏ danh sách.",
          "File size exceeds the 5MB limit. Please split your list into smaller files."
        )
      );
      return;
    }
    try {
      const parsed = await parseGuestsExcelFile(file, language);
      if (parsed.length === 0) {
        toast.error(
          t(
            "Không tìm thấy dữ liệu khách mời hợp lệ trong file Excel.",
            "No valid guest records found in the Excel file."
          )
        );
        return;
      }
      const analysis = analyzeGuestExcelImport(parsed, guests, language);
      setImportFileName(file.name);
      setImportRows(parsed);
      if (analysis.duplicateCount > 0 || analysis.invalidCount > 0) {
        const issues = [];
        if (analysis.duplicateCount > 0) {
          issues.push(
            t(
              `${analysis.duplicateCount} trùng SĐT/tên`,
              `${analysis.duplicateCount} duplicate phone/name`
            )
          );
        }
        if (analysis.invalidCount > 0) {
          issues.push(
            t(
              `${analysis.invalidCount} lỗi định dạng`,
              `${analysis.invalidCount} format errors`
            )
          );
        }
        toast.info(
          t(
            `Đã đọc ${analysis.total} khách (${analysis.validCount} hợp lệ, phát hiện ${issues.join(", ")}).`,
            `Read ${analysis.total} guests (${analysis.validCount} valid, found ${issues.join(", ")}).`
          )
        );
      } else {
        toast.success(
          t(
            `Đã đọc ${analysis.total} khách hợp lệ từ file "${file.name}".`,
            `Read ${analysis.total} valid guests from "${file.name}".`
          )
        );
      }
    } catch (err) {
      console.error(err);
      toast.error(
        t(
          "Không thể đọc file Excel. Vui lòng dùng đúng định dạng .xlsx, .xls hoặc .csv.",
          "Unable to read the Excel file. Please use a valid .xlsx, .xls, or .csv file."
        )
      );
    }
  };

  const handleConfirmImport = async () => {
    if (rowsReadyToImport.length === 0) {
      toast.warning(
        t(
          "Không có dòng khách mời hợp lệ nào để nhập.",
          "No valid guest rows available to import."
        )
      );
      return;
    }
    setIsImporting(true);
    const skippedDuplicateCount = skipDuplicates ? importAnalysis.duplicateCount : 0;

    try {
      if (wedding?.id && Array.isArray(dbGuests)) {
        const createdRows = [];
        const nextMeta = { ...guestMetaById };
        let failedCount = 0;

        for (const item of rowsReadyToImport) {
          try {
            const { payload, dbRsvpStatus, meta } = mapExcelGuestToCreatePayload(
              item,
              wedding.id
            );
            const created = await createGuest(payload);
            let finalRow = created;
            if (created?.id && dbRsvpStatus !== "pending") {
              try {
                finalRow = await updateGuest(created.id, { rsvp_status: dbRsvpStatus });
              } catch {
                // Giữ nguyên bản ghi đã tạo nếu cập nhật RSVP phụ gặp lỗi
              }
            }
            if (finalRow?.id) {
              createdRows.push(finalRow);
              nextMeta[finalRow.id] = meta;
            }
          } catch {
            failedCount += 1;
          }
        }

        if (createdRows.length > 0) {
          saveGuestData({ guestMetaById: nextMeta });
        }
        const refreshed = await getGuests(wedding.id).catch(() => null);
        if (Array.isArray(refreshed)) {
          setDbGuests(refreshed);
        } else if (createdRows.length > 0) {
          setDbGuests((prev) => [...createdRows, ...(Array.isArray(prev) ? prev : [])]);
        }

        const noteParts = [];
        if (skippedDuplicateCount > 0) {
          noteParts.push(
            t(
              `bỏ qua ${skippedDuplicateCount} dòng trùng`,
              `skipped ${skippedDuplicateCount} duplicates`
            )
          );
        }
        if (failedCount > 0) {
          noteParts.push(
            t(
              `${failedCount} dòng lỗi định dạng/hệ thống`,
              `${failedCount} failed rows`
            )
          );
        }
        if (noteParts.length > 0) {
          toast.info(
            t(
              `Đã nhập ${createdRows.length} khách vào Neon (${noteParts.join(", ")}).`,
              `Imported ${createdRows.length} guests to Neon (${noteParts.join(", ")}).`
            )
          );
        } else {
          toast.success(
            t(
              `Đã nhập thành công ${createdRows.length} khách mời vào Neon Database!`,
              `Successfully imported ${createdRows.length} guests to Neon Database!`
            )
          );
        }
      } else {
        const mappedLocal = rowsReadyToImport.map((item, idx) => ({
          id: `g-imp-${Date.now()}-${idx}`,
          lastName: item.lastName,
          firstName: item.firstName,
          sideCode: item.sideCode || normalizeSideCode(item.side),
          side: item.side,
          phone: item.phone,
          email: item.email,
          address: item.address,
          rsvpCode: item.rsvpCode || normalizeRsvpCode(item.rsvp),
          rsvp: item.rsvp,
          companions: item.companions,
          rawTag: item.rawTag || item.tag,
          tag: item.tag,
          tableId: "",
          tableName: "",
        }));
        saveGuestData({ guestList: [...mappedLocal, ...guests] });
        toast.success(
          skippedDuplicateCount > 0
            ? t(
                `Đã nhập ${mappedLocal.length} khách (bỏ qua ${skippedDuplicateCount} dòng trùng).`,
                `Imported ${mappedLocal.length} guests (skipped ${skippedDuplicateCount} duplicates).`
              )
            : t(
                `Đã nhập ${mappedLocal.length} khách mời!`,
                `Imported ${mappedLocal.length} guests!`
              )
        );
      }

      setIsImportModalOpen(false);
      setImportRows([]);
      setImportFileName("");
    } finally {
      setIsImporting(false);
    }
  };

  return (
    <FeatureShell
      title={t("Danh sách khách mời", "Guest List")}
      subtitle={t(
        `Tổng cộng ${guests.length} khách mời · ${attendingGuests.length} khách xác nhận tham dự`,
        `${guests.length} total guests · ${attendingGuests.length} confirmed attending`
      )}
      badgeText={t("Khách mời", "Guests")}
      wedding={wedding}
      actions={
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.MESSAGING)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#1F1A17] hover:bg-stone-50 transition cursor-pointer"
          >
            <Mail size={13} /> {t("Gửi tin nhắn & Email →", "Messages & Email →")}
          </button>
          <button
            type="button"
            onClick={() => navigate(ROUTE_PATHS.SEATING_CHART)}
            className="inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#1F1A17] hover:bg-stone-50 transition cursor-pointer"
          >
            <Map size={13} /> {t("Sơ đồ bàn tiệc →", "Seating Chart →")}
          </button>
          <button
            type="button"
            onClick={() => setIsImportModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3.5 py-1.5 text-xs font-semibold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
          >
            <FileSpreadsheet size={13} /> {t("Nhập Excel", "Import Excel")}
          </button>
          <button
            type="button"
            onClick={handleExportExcel}
            className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-3.5 py-1.5 text-xs font-semibold text-indigo-800 hover:bg-indigo-100 transition cursor-pointer"
          >
            <Download size={13} /> {t("Xuất Excel (.xlsx)", "Export Excel (.xlsx)")}
          </button>
          <button
            type="button"
            onClick={handleExportCsv}
            className="hidden md:inline-flex items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3.5 py-1.5 text-xs font-semibold text-stone-700 hover:border-[#3B52DE] transition cursor-pointer"
          >
            <Download size={13} /> {t("Xuất CSV", "Export CSV")}
          </button>
          <button
            type="button"
            onClick={() => setIsAddGuestOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17] px-4 py-1.5 text-xs font-semibold text-white hover:bg-stone-800 transition shadow-xs active:scale-95 cursor-pointer"
          >
            <Plus size={14} /> {t("Thêm khách mời", "Add Guest")}
          </button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* =========================================================================
            1. THẺ CHỈ SỐ TỔNG QUAN
           ========================================================================= */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Tổng số khách", "Total Guests")}
            </span>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">{guests.length}</span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t("Khách trong danh sách", "Guests on list")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-emerald-700 block">
              {t("Tham dự chính thức", "Confirmed Attending")}
            </span>
            <span className="text-2xl font-bold text-emerald-700 tabular-nums mt-1 block">{attendingGuests.length}</span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t("Đã xác nhận có mặt", "Confirmed attendance")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-amber-700 block">
              {t("Chờ phản hồi", "Awaiting RSVP")}
            </span>
            <span className="text-2xl font-bold text-amber-700 tabular-nums mt-1 block">{awaitingGuests.length}</span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t("Chưa gửi phản hồi", "No response yet")}
            </span>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Bận không dự", "Declined")}
            </span>
            <span className="text-2xl font-bold text-stone-700 tabular-nums mt-1 block">{declinedGuests.length}</span>
            <span className="text-[11px] text-stone-400 mt-0.5 block">
              {t("Đã gửi lời chúc", "Sent warm wishes")}
            </span>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs">
            <span className="text-xs font-semibold text-stone-500 block">
              {t("Tỷ lệ phản hồi", "Response Rate")}
            </span>
            <span className="text-2xl font-bold text-[#1F1A17] tabular-nums mt-1 block">{responseRate}%</span>
            <div className="h-1.5 w-full bg-stone-100 rounded-full mt-2 overflow-hidden">
              <div className="h-full bg-[#1F1A17] rounded-full" style={{ width: `${responseRate}%` }} />
            </div>
          </div>
        </div>

        {/* =========================================================================
            2. THANH BỘ LỌC & TÌM KIẾM
           ========================================================================= */}
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-stone-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t(
                  "Tìm kiếm theo tên khách, số điện thoại, email...",
                  "Search by guest name, phone number, or email..."
                )}
                className="w-full rounded-xl border border-stone-200 bg-stone-50/50 pl-9 pr-3.5 py-2 text-xs text-[#1F1A17] placeholder:text-stone-400 outline-none focus:border-[#3B52DE] focus:bg-white transition"
              />
            </div>

            {/* Dropdown Filters */}
            <div className="flex items-center gap-2">
              <select
                value={rsvpFilter}
                onChange={(e) => setRsvpFilter(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 outline-none focus:border-[#3B52DE]"
              >
                <option value="all">{t("Trạng thái RSVP: Tất cả", "RSVP Status: All")}</option>
                <option value="attending">{t("Tham dự", "Attending")}</option>
                <option value="pending">{t("Chờ phản hồi", "Pending")}</option>
                <option value="declined">{t("Từ chối", "Declined")}</option>
              </select>

              <select
                value={sideFilter}
                onChange={(e) => setSideFilter(e.target.value)}
                className="rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs font-medium text-stone-700 outline-none focus:border-[#3B52DE]"
              >
                <option value="all">{t("Phía gia đình: Tất cả", "Family Side: All")}</option>
                <option value="groom">{t("Nhà trai", "Groom's Side")}</option>
                <option value="bride">{t("Nhà gái", "Bride's Side")}</option>
                <option value="both">{t("Bạn bè", "Friends")}</option>
              </select>
            </div>
          </div>

          {/* Hàng thao tác hàng loạt (Batch Actions) */}
          {selectedIds.length > 0 && (
            <div className="flex items-center justify-between rounded-xl bg-stone-100/90 px-3.5 py-2 text-xs">
              <span className="font-semibold text-[#1F1A17]">
                {t(
                  `Đã chọn ${selectedIds.length} khách mời`,
                  `${selectedIds.length} guests selected`
                )}
              </span>
              <div className="flex items-center gap-2">
                <select
                  onChange={(e) => {
                    const val = e.target.value;
                    if (!val) return;
                    handleBatchAssignTable(val === "__unassigned__" ? "" : val);
                    e.target.value = "";
                  }}
                  defaultValue=""
                  className="rounded-lg border border-stone-300 bg-white px-2.5 py-1 text-xs font-medium text-stone-700"
                >
                  <option value="" disabled>
                    {t("Gán vào bàn...", "Assign to table...")}
                  </option>
                  <option value="__unassigned__">{t("Chưa xếp bàn", "Unassigned")}</option>
                  {tables.map((tbl) => (
                    <option key={tbl.id} value={tbl.id}>
                      {formatTableName(tbl.name)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleBatchDelete}
                  className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 hover:bg-rose-100 transition"
                >
                  <Trash2 size={12} /> {t("Xóa đã chọn", "Delete selected")}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* =========================================================================
            3. BẢNG DANH SÁCH KHÁCH MỜI
           ========================================================================= */}
        <div className="overflow-hidden rounded-3xl border border-stone-200 bg-white shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-stone-600">
              <thead className="border-b border-stone-200 bg-stone-50/70 text-xs font-semibold text-stone-500">
                <tr>
                  <th className="py-3.5 pl-4 pr-2 w-8">
                    <input
                      type="checkbox"
                      checked={filteredGuests.length > 0 && selectedIds.length === filteredGuests.length}
                      onChange={handleSelectAll}
                      className="rounded border-stone-300 text-[#1F1A17] focus:ring-0 cursor-pointer"
                    />
                  </th>
                  <th className="py-3.5 px-3">{t("Họ và tên", "Full Name")}</th>
                  <th className="py-3.5 px-3">{t("Bên gia đình", "Family Side")}</th>
                  <th className="py-3.5 px-3">{t("Liên hệ", "Contact")}</th>
                  <th className="py-3.5 px-3 text-center">{t("Đi cùng", "Companions")}</th>
                  <th className="py-3.5 px-3">{t("Phân loại", "Group")}</th>
                  <th className="py-3.5 px-3">{t("Bàn tiệc", "Table")}</th>
                  <th className="py-3.5 px-3">{t("Trạng thái RSVP", "RSVP Status")}</th>
                  <th className="py-3.5 pl-3 pr-4 text-right">{t("Thao tác", "Actions")}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {filteredGuests.map((g) => {
                  const isChecked = selectedIds.includes(g.id);
                  const fullName = `${g.lastName} ${g.firstName}`.trim();

                  return (
                    <tr key={g.id} className={`hover:bg-stone-50/60 transition ${isChecked ? "bg-stone-50/80" : ""}`}>
                      <td className="py-3.5 pl-4 pr-2">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => handleToggleSelect(g.id)}
                          className="rounded border-stone-300 text-[#1F1A17] focus:ring-0 cursor-pointer"
                        />
                      </td>

                      <td className="py-3.5 px-3">
                        <div className="flex items-center gap-2.5">
                          <div className="flex h-7 w-7 items-center justify-center rounded-full bg-stone-100 font-bold text-[10px] text-stone-700">
                            {(g.firstName || g.lastName || "?").slice(0, 2).toUpperCase()}
                          </div>
                          <div>
                            <span className="font-semibold text-[#1F1A17] block">{fullName}</span>
                            {g.address && (
                              <span className="text-[10px] text-stone-400 truncate max-w-[180px] block" title={g.address}>
                                {g.address}
                              </span>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="inline-flex rounded-md bg-stone-100 px-2 py-0.5 text-[11px] font-medium text-stone-700">
                          {g.side}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="text-[#1F1A17] block font-mono text-[11px] font-medium">{g.phone || "—"}</span>
                        <div className="flex items-center gap-1 text-[10px] text-stone-500 mt-0.5">
                          <Mail size={10} className="text-stone-400 shrink-0" />
                          <span
                            className="truncate max-w-[150px] font-mono text-stone-600"
                            title={g.email || t("Chưa có email", "No email yet")}
                          >
                            {g.email || "—"}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-3 text-center">
                        <span className="font-semibold text-stone-700">
                          {g.companions > 0 ? `+${g.companions}` : "—"}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className="rounded-full bg-stone-50 border border-stone-200 px-2.5 py-0.5 text-[10px] font-semibold text-stone-600">
                          {g.tag}
                        </span>
                      </td>

                      <td className="py-3.5 px-3">
                        <select
                          value={g.tableId || ""}
                          onChange={(e) => handleUpdateGuestTable(g.id, e.target.value)}
                          className={`rounded-lg border px-2 py-1 text-[11px] font-medium outline-none transition cursor-pointer ${
                            g.tableId
                              ? "border-stone-200 bg-white text-[#1F1A17]"
                              : "border-dashed border-stone-300 bg-stone-50 text-stone-400"
                          }`}
                        >
                          <option value="">{t("Chưa xếp bàn", "Unassigned")}</option>
                          {tables.map((tbl) => (
                            <option key={tbl.id} value={tbl.id}>
                              {formatTableName(tbl.name)}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="py-3.5 px-3">
                        <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-bold ${RSVP_BADGE[g.rsvpCode] || "bg-stone-100 text-stone-700"}`}>
                          {g.rsvp}
                        </span>
                      </td>

                      <td className="py-3.5 pl-3 pr-4 text-right">
                        <div className="inline-flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => handleCopyInviteLink(g)}
                            className="p-1.5 text-stone-500 hover:text-[#3B52DE] rounded-lg hover:bg-indigo-50 transition cursor-pointer"
                            title={t("Sao chép đường dẫn mời riêng", "Copy personal invitation link")}
                          >
                            <Link2 size={13} />
                          </button>
                          <a
                            href={buildPersonalInviteUrl(g)}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="p-1.5 text-stone-400 hover:text-stone-800 rounded-lg hover:bg-stone-100 transition"
                            title={t("Mở thiệp mời riêng", "Open personal invitation")}
                          >
                            <ExternalLink size={13} />
                          </a>
                          <button
                            type="button"
                            onClick={() => handleDeleteGuest(g.id)}
                            className="p-1.5 text-stone-400 hover:text-rose-600 rounded-lg hover:bg-stone-100 transition cursor-pointer"
                            title={t("Xóa khách", "Delete guest")}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredGuests.length === 0 && (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-stone-400">
                      <Users size={32} className="mx-auto mb-2 opacity-30" />
                      <p className="font-medium text-xs">
                        {t(
                          "Không tìm thấy khách mời nào phù hợp với bộ lọc",
                          "No guests match the current filters"
                        )}
                      </p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="flex items-center justify-between border-t border-stone-100 bg-stone-50/50 px-4 py-3 text-xs text-stone-500">
            <span>
              {t(
                `Hiển thị ${filteredGuests.length} / ${guests.length} khách mời`,
                `Showing ${filteredGuests.length} / ${guests.length} guests`
              )}
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => navigate(ROUTE_PATHS.COLLECT_CONTACTS, { state: { wedding } })}
                className="font-semibold text-stone-700 hover:text-[#1F1A17] flex items-center gap-1 cursor-pointer"
              >
                <Share2 size={12} /> {t("Cổng thu thập SĐT & Địa chỉ →", "Collect Contacts Portal →")}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODAL: THÊM KHÁCH MỜI MỚI
         ========================================================================= */}
      <Modal
        isOpen={isAddGuestOpen}
        onClose={() => setIsAddGuestOpen(false)}
        title={t("Thêm khách mời mới", "Add New Guest")}
        size="md"
      >
        <form onSubmit={handleAddGuest} className="space-y-3.5 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Họ và tên lót", "Last & Middle Name")}
              </label>
              <input
                type="text"
                value={guestForm.lastName}
                onChange={(e) => setGuestForm({ ...guestForm, lastName: e.target.value })}
                placeholder={t("VD: Nguyễn Văn", "e.g., Smith")}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Tên khách mời *", "First Name *")}
              </label>
              <input
                type="text"
                required
                value={guestForm.firstName}
                onChange={(e) => setGuestForm({ ...guestForm, firstName: e.target.value })}
                placeholder={t("VD: Nam", "e.g., Alex")}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Phía gia đình", "Family Side")}
              </label>
              <select
                value={guestForm.side}
                onChange={(e) => setGuestForm({ ...guestForm, side: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="groom">{t("Nhà trai", "Groom's Side")}</option>
                <option value="bride">{t("Nhà gái", "Bride's Side")}</option>
                <option value="both">{t("Bạn bè", "Friends")}</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Số lượng đi cùng", "Companions")}
              </label>
              <input
                type="number"
                min={0}
                max={5}
                value={guestForm.companions}
                onChange={(e) => setGuestForm({ ...guestForm, companions: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Số điện thoại", "Phone Number")}
              </label>
              <input
                type="text"
                value={guestForm.phone}
                onChange={(e) => setGuestForm({ ...guestForm, phone: e.target.value })}
                placeholder={t("VD: 0909 123 456", "e.g., 0909 123 456")}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t(
                  "Địa chỉ Email (gửi thiệp & tin nhắn)",
                  "Email Address (for invitations & messages)"
                )}
              </label>
              <input
                type="email"
                value={guestForm.email}
                onChange={(e) => setGuestForm({ ...guestForm, email: e.target.value })}
                placeholder={t("VD: nam.nguyen@example.com", "e.g., alex.smith@example.com")}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              />
            </div>
          </div>

          <div>
            <label className="font-semibold text-stone-700 block mb-1">
              {t("Địa chỉ nhận thiệp giấy", "Mailing Address (for paper invitation)")}
            </label>
            <input
              type="text"
              value={guestForm.address}
              onChange={(e) => setGuestForm({ ...guestForm, address: e.target.value })}
              placeholder={t(
                "VD: 123 Lê Duẩn, Quận 1, TP.HCM",
                "e.g., 123 Le Duan, District 1, HCMC"
              )}
              className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Xác nhận RSVP", "RSVP Status")}
              </label>
              <select
                value={guestForm.rsvp}
                onChange={(e) => setGuestForm({ ...guestForm, rsvp: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="attending">{t("Tham dự", "Attending")}</option>
                <option value="pending">{t("Chờ phản hồi", "Pending")}</option>
                <option value="declined">{t("Từ chối", "Declined")}</option>
              </select>
            </div>
            <div>
              <label className="font-semibold text-stone-700 block mb-1">
                {t("Gán vào bàn tiệc", "Assign Table")}
              </label>
              <select
                value={guestForm.tableId}
                onChange={(e) => setGuestForm({ ...guestForm, tableId: e.target.value })}
                className="w-full rounded-xl border border-stone-200 px-3 py-2 text-xs outline-none focus:border-[#3B52DE]"
              >
                <option value="">{t("Chưa xếp bàn", "Unassigned")}</option>
                {tables.map((tbl) => (
                  <option key={tbl.id} value={tbl.id}>
                    {formatTableName(tbl.name)} ({tbl.guests.length}/{tbl.capacity})
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-stone-100">
            <button
              type="button"
              onClick={() => setIsAddGuestOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50"
            >
              {t("Hủy", "Cancel")}
            </button>
            <button
              type="submit"
              disabled={isSavingGuest}
              className="rounded-full bg-[#1F1A17] px-5 py-2 text-xs font-semibold text-white hover:bg-stone-800 disabled:opacity-60 transition cursor-pointer"
            >
              {isSavingGuest
                ? t("Đang lưu...", "Saving...")
                : t("Lưu khách mời", "Save Guest")}
            </button>
          </div>
        </form>
      </Modal>

      {/* =========================================================================
          MODAL NHẬP DANH SÁCH KHÁCH MỜI TỪ FILE EXCEL (.xlsx, .xls, .csv)
         ========================================================================= */}
      <Modal
        isOpen={isImportModalOpen}
        onClose={() => !isImporting && setIsImportModalOpen(false)}
        title={t("Nhập danh sách khách mời từ Excel", "Import Guest List from Excel")}
        size="lg"
      >
        <div className="space-y-4 text-xs text-stone-700">
          <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="font-bold text-emerald-950">
                {t(
                  "Hỗ trợ file Excel (.xlsx, .xls) và CSV",
                  "Supports Excel (.xlsx, .xls) and CSV files"
                )}
              </p>
              <p className="text-[11px] text-emerald-800 mt-0.5">
                {t(
                  "Cột chuẩn: Họ và tên lót, Tên (hoặc Họ và tên), Phía gia đình, Số điện thoại, Email, Địa chỉ, Xác nhận RSVP, Người đi cùng, Phân loại.",
                  "Supported columns: Last & Middle Name, First Name (or Full Name), Family Side, Phone, Email, Address, RSVP Status, Companions, Group."
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                downloadSampleGuestsExcel({ language });
                toast.success(
                  t(
                    "Đã tải file Excel mẫu (30 khách)!",
                    "Downloaded sample Excel file (30 guests)!"
                  )
                );
              }}
              className="inline-flex items-center gap-1.5 rounded-xl bg-white border border-emerald-300 px-3 py-2 text-[11px] font-bold text-emerald-900 hover:bg-emerald-100 transition shrink-0 cursor-pointer"
            >
              <Download size={13} />
              <span>{t("Tải file Excel mẫu (30 khách)", "Download Sample Excel (30 guests)")}</span>
            </button>
          </div>

          <label className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-stone-300 bg-stone-50/60 hover:bg-stone-100/80 p-6 cursor-pointer transition text-center">
            <Upload className="w-7 h-7 text-stone-500 mb-2" />
            <span className="font-bold text-stone-800">
              {importFileName
                ? t(
                    `Đã chọn: ${importFileName} (${importRows.length} khách)`,
                    `Selected: ${importFileName} (${importRows.length} guests)`
                  )
                : t(
                    "Nhấn vào đây để chọn file Excel (.xlsx / .xls / .csv)",
                    "Click here to choose an Excel file (.xlsx / .xls / .csv)"
                  )}
            </span>
            <span className="text-[11px] text-stone-500 mt-1">
              {t(
                "Dữ liệu sẽ được xem trước và lưu thẳng vào Neon Database",
                "Data will be previewed and saved directly to Neon Database"
              )}
            </span>
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              onChange={handleExcelFileChange}
              className="hidden"
            />
          </label>

          {importAnalysis.total > 0 && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-stone-900">
                    {t(
                      `Xem trước danh sách (${importAnalysis.total} khách):`,
                      `Preview guest list (${importAnalysis.total} guests):`
                    )}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
                    <CheckCircle2 size={12} /> {importAnalysis.validCount} {t("hợp lệ", "valid")}
                  </span>
                  {importAnalysis.duplicateCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-800">
                      <AlertTriangle size={12} /> {importAnalysis.duplicateCount}{" "}
                      {t("trùng SĐT/tên", "duplicate phone/name")}
                    </span>
                  )}
                  {importAnalysis.invalidCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-[11px] font-semibold text-rose-700">
                      <AlertTriangle size={12} /> {importAnalysis.invalidCount}{" "}
                      {t("lỗi định dạng", "format errors")}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setImportRows([]);
                    setImportFileName("");
                  }}
                  className="text-[11px] text-rose-600 hover:underline cursor-pointer"
                >
                  {t("Xóa chọn lại", "Clear & re-select")}
                </button>
              </div>

              {importAnalysis.duplicateCount > 0 && (
                <label className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 px-3 py-2 text-[11px] text-amber-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={skipDuplicates}
                    onChange={(e) => setSkipDuplicates(e.target.checked)}
                    className="h-3.5 w-3.5 rounded accent-[#1F1A17]"
                  />
                  <span>
                    {isEnglish ? (
                      <>
                        Automatically skip <strong>{importAnalysis.duplicateCount}</strong>{" "}
                        duplicate phone/name rows before importing
                      </>
                    ) : (
                      <>
                        Tự động bỏ qua <strong>{importAnalysis.duplicateCount}</strong> dòng trùng
                        lặp SĐT/tên khách trước khi nhập
                      </>
                    )}
                  </span>
                </label>
              )}

              <div className="max-h-60 overflow-y-auto rounded-xl border border-stone-200">
                <table className="w-full text-left border-collapse text-[11px]">
                  <thead className="bg-stone-100 sticky top-0 text-stone-700 font-semibold">
                    <tr>
                      <th className="py-2 px-3">#</th>
                      <th className="py-2 px-3">{t("Họ và tên", "Full Name")}</th>
                      <th className="py-2 px-3">{t("Gia đình", "Family Side")}</th>
                      <th className="py-2 px-3">{t("SĐT", "Phone")}</th>
                      <th className="py-2 px-3">RSVP</th>
                      <th className="py-2 px-3">{t("Đi cùng", "Companions")}</th>
                      <th className="py-2 px-3">{t("Kiểm tra", "Validation")}</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100 bg-white">
                    {importAnalysis.rows.map((row) => (
                      <tr
                        key={row.rowNumber}
                        className={
                          row.isInvalid
                            ? "bg-rose-50/60"
                            : row.isDuplicate
                              ? "bg-amber-50/60"
                              : ""
                        }
                      >
                        <td className="py-1.5 px-3 text-stone-400">{row.rowNumber}</td>
                        <td className="py-1.5 px-3 font-semibold text-stone-900">
                          {row.fullName}
                        </td>
                        <td className="py-1.5 px-3">{row.side}</td>
                        <td className="py-1.5 px-3 font-mono">{row.phone || "-"}</td>
                        <td className="py-1.5 px-3">{row.rsvp}</td>
                        <td className="py-1.5 px-3">+{row.companions}</td>
                        <td className="py-1.5 px-3">
                          {row.isInvalid ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-semibold text-rose-800">
                              <AlertTriangle size={10} /> {row.validationReason}
                            </span>
                          ) : row.isDuplicate ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                              <AlertTriangle size={10} /> {row.duplicateReason}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                              <CheckCircle2 size={10} /> {t("Hợp lệ", "Valid")}
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-stone-100">
            <button
              type="button"
              disabled={isImporting}
              onClick={() => setIsImportModalOpen(false)}
              className="rounded-full border border-stone-200 px-4 py-2 text-xs font-semibold text-stone-700 hover:bg-stone-50 cursor-pointer"
            >
              {t("Đóng", "Close")}
            </button>
            <button
              type="button"
              disabled={rowsReadyToImport.length === 0 || isImporting}
              onClick={handleConfirmImport}
              className="rounded-full bg-[#1F1A17] hover:bg-black disabled:opacity-50 px-5 py-2 text-xs font-semibold text-white transition cursor-pointer"
            >
              {isImporting
                ? t("Đang nhập vào Neon...", "Importing to Neon...")
                : t(
                    `Nhập ${rowsReadyToImport.length} khách vào danh sách`,
                    `Import ${rowsReadyToImport.length} guests`
                  )}
            </button>
          </div>
        </div>
      </Modal>
    </FeatureShell>
  );
}
