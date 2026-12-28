import * as XLSX from "xlsx";

function safeNumber(value) {
  const n = Number(value);
  return Number.isFinite(n) ? Math.round(n) : 0;
}

function formatDateText(value, isEnglish = false) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleDateString(isEnglish ? "en-US" : "vi-VN");
}

function formatDateTimeText(value, isEnglish = false) {
  if (!value) return "";
  const dt = new Date(value);
  if (Number.isNaN(dt.getTime())) return String(value);
  return dt.toLocaleString(isEnglish ? "en-US" : "vi-VN");
}

function formatRsvpStatus(status, isEnglish = false) {
  const s = String(status || "pending").toLowerCase();
  if (s === "accepted" || s === "attending") {
    return isEnglish ? "Attending" : "Xác nhận tham dự";
  }
  if (s === "declined") {
    return isEnglish ? "Declined" : "Từ chối";
  }
  return isEnglish ? "Pending" : "Chờ phản hồi";
}

function formatFamilySide(side, isEnglish = false) {
  const s = String(side || "").toLowerCase();
  if (s === "groom") return isEnglish ? "Groom's Side" : "Nhà trai";
  if (s === "bride") return isEnglish ? "Bride's Side" : "Nhà gái";
  return isEnglish ? "Both / Friends" : "Chung / Bạn bè";
}

function formatPaymentStatus(status, isEnglish = false) {
  const s = String(status || "unpaid").toLowerCase();
  if (s === "paid") return isEnglish ? "Paid" : "Đã thanh toán";
  if (s === "deposit" || s === "partial") {
    return isEnglish ? "Deposited" : "Đã đặt cọc";
  }
  return isEnglish ? "Unpaid" : "Chưa thanh toán";
}

function formatTaskStatus(status, isEnglish = false) {
  const s = String(status || "todo").toLowerCase();
  if (s === "done") return isEnglish ? "Completed" : "Hoàn thành";
  if (s === "in_progress") return isEnglish ? "In Progress" : "Đang thực hiện";
  return isEnglish ? "To Do" : "Chưa làm";
}

function formatAlertLevel(level, isEnglish = false) {
  const s = String(level || "safe").toLowerCase();
  if (s === "exceeded") return isEnglish ? "Exceeded (>=100%)" : "Vượt hạn mức (>=100%)";
  if (s === "warning") return isEnglish ? "Warning (>=85%)" : "Cảnh báo (>=85%)";
  return isEnglish ? "Safe" : "An toàn";
}

function appendSheet(wb, sheetName, aoaRows, colWidths) {
  const ws = XLSX.utils.aoa_to_sheet(aoaRows);
  if (Array.isArray(colWidths) && colWidths.length > 0) {
    ws["!cols"] = colWidths.map((wch) => ({ wch }));
  }
  XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
}

export const MASTER_EXCEL_SHEET_OPTIONS = [
  {
    key: "overview",
    labelVi: "01. Tổng quan KPI",
    labelEn: "01. KPI Overview",
    required: true,
  },
  {
    key: "rsvp",
    labelVi: "02. Khách mời & RSVP",
    labelEn: "02. Guests & RSVP",
  },
  {
    key: "seating",
    labelVi: "03. Sơ đồ bàn tiệc",
    labelEn: "03. Seating Chart",
  },
  {
    key: "budget",
    labelVi: "04. Thu - Chi & Ngân sách",
    labelEn: "04. Budget & Expenses",
  },
  {
    key: "gifts",
    labelVi: "05. Sổ vàng & Tiền mừng",
    labelEn: "05. Gift Ledger & VietQR",
  },
  {
    key: "operations",
    labelVi: "06. Checklist & Nhắc cọc NCC",
    labelEn: "06. Checklist & Vendor Deposits",
  },
];

/**
 * Xuất Excel tổng hợp đa sheet (RSVP + Sơ đồ bàn + Thu-chi & Tiền mừng + Checklist/NCC)
 * trong thời gian thực (mục tiêu <= 5 phút theo YC07 / EW-86).
 */
export function exportMasterWeddingExcel({
  wedding = null,
  bundle = {},
  language = "vi",
  selectedSheets = ["overview", "rsvp", "seating", "budget", "gifts", "operations"],
  filename,
} = {}) {
  const startedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  const en = language === "en";
  const included = new Set(selectedSheets);
  included.add("overview");

  const coupleTitle = (
    wedding?.title ||
    [wedding?.groom_name, wedding?.bride_name].filter(Boolean).join(" & ") ||
    "EverWedding"
  ).normalize("NFC");

  const guests = Array.isArray(bundle?.guests) ? bundle.guests : [];
  const tables = Array.isArray(bundle?.tables) ? bundle.tables : [];
  const expenses = Array.isArray(bundle?.expenses) ? bundle.expenses : [];
  const gifts = Array.isArray(bundle?.gifts) ? bundle.gifts : [];
  const giftAccounts = Array.isArray(bundle?.giftAccounts)
    ? bundle.giftAccounts
    : [];
  const tasks = Array.isArray(bundle?.tasks) ? bundle.tasks : [];
  const vendors = Array.isArray(bundle?.vendors) ? bundle.vendors : [];
  const reminders = Array.isArray(bundle?.vendorReminders?.reminders)
    ? bundle.vendorReminders.reminders
    : [];
  const albums = Array.isArray(bundle?.albums) ? bundle.albums : [];

  const guestStats = bundle?.guestStats || {
    totalGuests: guests.length,
    attendingGuests: guests.filter(
      (g) => g.rsvp_status === "accepted" || g.rsvp_status === "attending"
    ).length,
    declinedGuests: guests.filter((g) => g.rsvp_status === "declined").length,
    pendingGuests: guests.filter((g) => g.rsvp_status === "pending").length,
    totalAttendeesCount: guests.reduce(
      (sum, g) => sum + safeNumber(g.attending_count),
      0
    ),
  };

  const seatingSummary = bundle?.seatingSummary || {
    totalTables: tables.length,
    totalCapacity: tables.reduce((sum, tb) => sum + safeNumber(tb.capacity), 0),
    assignedSeats: tables.reduce(
      (sum, tb) => sum + safeNumber(tb.occupiedSeats),
      0
    ),
    availableSeats: tables.reduce(
      (sum, tb) => sum + safeNumber(tb.availableSeats),
      0
    ),
    totalGuests: guests.length,
    assignedGuests: 0,
    unassignedGuests: 0,
    fullTables: 0,
  };

  const budgetSummary = bundle?.budgetSummary || {};
  const giftSummary = bundle?.giftSummary || {};
  const taskSummary = bundle?.taskSummary || {};
  const vendorSummary = bundle?.vendorSummary || {};

  // Map guest_id -> table name for RSVP sheet cross-reference
  const guestToTableMap = new Map();
  tables.forEach((tb) => {
    const assignments = Array.isArray(tb.seat_assignments)
      ? tb.seat_assignments
      : [];
    assignments.forEach((asg) => {
      if (asg?.guest_id) {
        guestToTableMap.set(asg.guest_id, tb.name || "");
      }
    });
  });

  const wb = XLSX.utils.book_new();
  wb.Props = {
    Title: en
      ? `EverWedding Master Report - ${coupleTitle}`
      : `Báo cáo tổng hợp đám cưới - ${coupleTitle}`,
    Author: "EverWedding Platform",
    CreatedDate: new Date(),
  };

  const exportedSheets = [];
  let totalDataRows = 0;

  // =========================================================================
  // SHEET 1: KPI OVERVIEW
  // =========================================================================
  const totalBudget = safeNumber(
    budgetSummary.effectiveTotalBudget ||
      budgetSummary.totalBudget ||
      wedding?.total_budget
  );
  const totalSpent = safeNumber(budgetSummary.totalSpent);
  const totalPaid = safeNumber(budgetSummary.totalPaid);
  const totalUnpaid = safeNumber(budgetSummary.totalUnpaid);
  const totalGiftMoney = safeNumber(giftSummary.totalAmount);
  const totalGiftConfirmed = safeNumber(giftSummary.totalConfirmedAmount);
  const netBalance = totalGiftMoney - totalSpent;

  const rsvpResponded =
    safeNumber(guestStats.attendingGuests) +
    safeNumber(guestStats.declinedGuests);
  const rsvpResponseRate =
    guestStats.totalGuests > 0
      ? Math.round((rsvpResponded / guestStats.totalGuests) * 1000) / 10
      : 0;
  const seatFillRate =
    seatingSummary.totalCapacity > 0
      ? Math.round(
          (safeNumber(seatingSummary.assignedSeats) /
            seatingSummary.totalCapacity) *
            1000
        ) / 10
      : 0;
  const totalAlbumPhotos = albums.reduce(
    (sum, a) => sum + safeNumber(a.photoCount ?? a.photos?.length),
    0
  );
  const totalApprovedPhotos = albums.reduce(
    (sum, a) => sum + safeNumber(a.approvedCount),
    0
  );

  const overviewRows = [
    [
      en
        ? "EVERWEDDING — MASTER WEDDING MANAGEMENT REPORT"
        : "EVERWEDDING — BÁO CÁO TỔNG HỢP KẾ HOẠCH ĐÁM CƯỚI",
    ],
    [
      en ? "Wedding Event" : "Tên sự kiện cưới",
      coupleTitle,
      en ? "Exported At" : "Thời điểm xuất báo cáo",
      formatDateTimeText(new Date(), en),
    ],
    [
      en ? "Wedding Date" : "Ngày tổ chức",
      formatDateText(wedding?.wedding_date, en) || (en ? "TBD" : "Chưa chốt"),
      en ? "Venue" : "Địa điểm",
      [wedding?.venue_name, wedding?.venue_address].filter(Boolean).join(" — ") ||
        (en ? "TBD" : "Chưa cập nhật"),
    ],
    [],
    en
      ? ["Domain", "KPI Metric", "Value", "Notes / Status"]
      : ["Phân hệ", "Chỉ số KPI", "Giá trị", "Ghi chú / Trạng thái"],
    [
      en ? "Guests & RSVP" : "Khách mời & RSVP",
      en ? "Total Invited Guests" : "Tổng số khách mời",
      safeNumber(guestStats.totalGuests),
      en
        ? `Response rate: ${rsvpResponseRate}%`
        : `Tỷ lệ phản hồi: ${rsvpResponseRate}%`,
    ],
    [
      en ? "Guests & RSVP" : "Khách mời & RSVP",
      en ? "Confirmed Attending (Guests)" : "Khách xác nhận tham dự",
      safeNumber(guestStats.attendingGuests),
      en
        ? `Total confirmed attendees (incl. companions): ${safeNumber(guestStats.totalAttendeesCount)}`
        : `Tổng số người tham dự (gồm đi cùng): ${safeNumber(guestStats.totalAttendeesCount)}`,
    ],
    [
      en ? "Guests & RSVP" : "Khách mời & RSVP",
      en ? "Pending / Declined" : "Chờ phản hồi / Từ chối",
      `${safeNumber(guestStats.pendingGuests)} / ${safeNumber(guestStats.declinedGuests)}`,
      "",
    ],
    [
      en ? "Seating Chart" : "Sơ đồ bàn tiệc",
      en ? "Tables & Total Capacity" : "Tổng số bàn / Tổng sức chứa ghế",
      `${safeNumber(seatingSummary.totalTables)} / ${safeNumber(seatingSummary.totalCapacity)}`,
      en
        ? `Full tables: ${safeNumber(seatingSummary.fullTables)}`
        : `Bàn đã xếp kín: ${safeNumber(seatingSummary.fullTables)}`,
    ],
    [
      en ? "Seating Chart" : "Sơ đồ bàn tiệc",
      en ? "Assigned Seats / Available Seats" : "Số ghế đã xếp / Còn trống",
      `${safeNumber(seatingSummary.assignedSeats)} / ${safeNumber(seatingSummary.availableSeats)}`,
      en
        ? `Fill rate: ${seatFillRate}% · Unassigned guests: ${safeNumber(seatingSummary.unassignedGuests)}`
        : `Tỷ lệ lấp đầy: ${seatFillRate}% · Khách chưa xếp bàn: ${safeNumber(seatingSummary.unassignedGuests)}`,
    ],
    [
      en ? "Budget & Expenses" : "Thu - Chi & Ngân sách",
      en ? "Total Wedding Budget (VND)" : "Tổng hạn mức ngân sách (VNĐ)",
      totalBudget,
      formatAlertLevel(budgetSummary.alertLevel, en),
    ],
    [
      en ? "Budget & Expenses" : "Thu - Chi & Ngân sách",
      en ? "Total Effective Spent (VND)" : "Tổng chi tiêu dự kiến/thực tế (VNĐ)",
      totalSpent,
      `${Number(budgetSummary.usagePercent || 0)}%`,
    ],
    [
      en ? "Budget & Expenses" : "Thu - Chi & Ngân sách",
      en ? "Total Paid / Remaining to Pay (VND)" : "Đã thanh toán / Còn phải trả (VNĐ)",
      `${totalPaid.toLocaleString("vi-VN")} / ${totalUnpaid.toLocaleString("vi-VN")}`,
      en
        ? `${safeNumber(budgetSummary.expenseCount || expenses.length)} expense items`
        : `${safeNumber(budgetSummary.expenseCount || expenses.length)} khoản chi`,
    ],
    [
      en ? "Wedding Gifts" : "Sổ vàng & Tiền mừng",
      en ? "Total Wedding Gifts Received (VND)" : "Tổng tiền mừng ghi nhận (VNĐ)",
      totalGiftMoney,
      en
        ? `Confirmed: ${totalGiftConfirmed.toLocaleString("vi-VN")} VND (${safeNumber(giftSummary.confirmedCount)}/${safeNumber(giftSummary.totalGifts)})`
        : `Đã xác nhận: ${totalGiftConfirmed.toLocaleString("vi-VN")} đ (${safeNumber(giftSummary.confirmedCount)}/${safeNumber(giftSummary.totalGifts)} lượt)`,
    ],
    [
      en ? "Cashflow Balance" : "Cân đối Thu - Chi",
      en ? "Net Balance (Gifts - Spent, VND)" : "Chênh lệch Tiền mừng - Chi tiêu (VNĐ)",
      netBalance,
      netBalance >= 0
        ? en
          ? "Surplus"
          : "Thặng dư sau tiệc"
        : en
        ? "Net Wedding Investment"
        : "Cần bù từ ngân sách cặp đôi",
    ],
    [
      en ? "Checklist" : "Checklist công việc",
      en ? "Completed / Total Tasks" : "Công việc hoàn thành / Tổng số",
      `${safeNumber(taskSummary.doneCount)} / ${safeNumber(taskSummary.totalTasks || tasks.length)}`,
      en
        ? `Completion: ${Number(taskSummary.completionPercent || 0)}% · Overdue: ${safeNumber(taskSummary.overdueCount)}`
        : `Tiến độ: ${Number(taskSummary.completionPercent || 0)}% · Quá hạn: ${safeNumber(taskSummary.overdueCount)}`,
    ],
    [
      en ? "Vendors" : "Nhà cung cấp",
      en ? "Total Vendors / Signed Contracts" : "Tổng đối tác / Hợp đồng đã ký",
      `${safeNumber(vendorSummary.totalVendors || vendors.length)} / ${safeNumber(vendorSummary.signedContractsCount)}`,
      en
        ? `Overdue deposits: ${safeNumber(vendorSummary.overduePaymentsCount)} · Upcoming (14d): ${safeNumber(vendorSummary.upcomingPaymentsCount)}`
        : `Quá hạn cọc: ${safeNumber(vendorSummary.overduePaymentsCount)} · Sắp đến hạn (14 ngày): ${safeNumber(vendorSummary.upcomingPaymentsCount)}`,
    ],
    [
      en ? "Photo Albums" : "Album & QR Khoảnh khắc",
      en ? "Albums / Approved Photos / Total Photos" : "Số album / Ảnh đã duyệt / Tổng ảnh",
      `${albums.length} / ${totalApprovedPhotos} / ${totalAlbumPhotos}`,
      en
        ? `Pending review: ${safeNumber(bundle?.moderationQueue?.pendingApprovalCount)} · Open reports: ${safeNumber(bundle?.moderationQueue?.openReportedCount)}`
        : `Chờ duyệt: ${safeNumber(bundle?.moderationQueue?.pendingApprovalCount)} · Báo cáo mở: ${safeNumber(bundle?.moderationQueue?.openReportedCount)}`,
    ],
  ];

  appendSheet(
    wb,
    en ? "01_KPI_Overview" : "01_TongQuanKPI",
    overviewRows,
    [24, 38, 28, 48]
  );
  exportedSheets.push("overview");

  // =========================================================================
  // SHEET 2: GUESTS & RSVP
  // =========================================================================
  if (included.has("rsvp")) {
    const rsvpRows = [
      en
        ? [
            "No.",
            "Full Name",
            "Family Side",
            "Group",
            "Phone",
            "Email",
            "RSVP Status",
            "Confirmed Attendees",
            "Max Companions",
            "Assigned Table",
            "Dietary Note",
            "Wish Message",
            "Responded At",
          ]
        : [
            "STT",
            "Họ và tên",
            "Phía gia đình",
            "Nhóm khách",
            "Số điện thoại",
            "Email",
            "Trạng thái RSVP",
            "Số người tham dự",
            "Đi cùng tối đa",
            "Bàn tiệc đã xếp",
            "Ghi chú ăn uống",
            "Lời chúc",
            "Thời gian phản hồi",
          ],
    ];

    guests.forEach((g, idx) => {
      const tableName =
        guestToTableMap.get(g.id) ||
        g.seat_assignments?.tables?.name ||
        (en ? "Unassigned" : "Chưa xếp bàn");
      rsvpRows.push([
        idx + 1,
        g.full_name || "",
        formatFamilySide(g.guest_groups?.side, en),
        g.guest_groups?.name || "",
        g.phone || "",
        g.email || "",
        formatRsvpStatus(g.rsvp_status, en),
        safeNumber(g.attending_count),
        safeNumber(g.max_companions),
        tableName,
        g.dietary_note || "",
        g.wish_message || "",
        formatDateTimeText(g.responded_at, en),
      ]);
    });

    rsvpRows.push([
      "",
      en ? "TOTAL" : "TỔNG CỘNG",
      "",
      "",
      "",
      "",
      `${safeNumber(guestStats.attendingGuests)}/${guests.length}`,
      guests.reduce((sum, g) => sum + safeNumber(g.attending_count), 0),
      guests.reduce((sum, g) => sum + safeNumber(g.max_companions), 0),
      "",
      "",
      "",
      "",
    ]);

    appendSheet(
      wb,
      en ? "02_Guests_RSVP" : "02_KhachMoi_RSVP",
      rsvpRows,
      [6, 26, 15, 18, 15, 24, 18, 16, 14, 20, 22, 34, 20]
    );
    exportedSheets.push("rsvp");
    totalDataRows += guests.length;
  }

  // =========================================================================
  // SHEET 3: SEATING CHART
  // =========================================================================
  if (included.has("seating")) {
    const seatingRows = [
      en
        ? [
            "No.",
            "Table Name",
            "Shape",
            "Menu / Note",
            "Capacity",
            "Occupied Seats",
            "Available Seats",
            "Fill %",
            "Seated Guests (Seats)",
          ]
        : [
            "STT",
            "Tên bàn tiệc",
            "Kiểu bàn",
            "Thực đơn / Ghi chú",
            "Sức chứa",
            "Ghế đã xếp",
            "Ghế trống",
            "Tỷ lệ lấp đầy",
            "Danh sách khách đã xếp (Số ghế)",
          ],
    ];

    let totalCap = 0;
    let totalUsed = 0;
    let totalAvail = 0;

    tables.forEach((tb, idx) => {
      const cap = safeNumber(tb.capacity);
      const used = safeNumber(tb.occupiedSeats);
      const avail = Math.max(0, cap - used);
      const pct = cap > 0 ? `${Math.round((used / cap) * 100)}%` : "0%";
      totalCap += cap;
      totalUsed += used;
      totalAvail += avail;

      const seatList = (tb.seat_assignments || [])
        .map((asg) => {
          const name = asg.guests?.full_name || "Khách";
          const count = safeNumber(asg.seat_count || 1);
          return count > 1 ? `${name} (${count})` : name;
        })
        .join(", ");

      seatingRows.push([
        idx + 1,
        tb.name || "",
        tb.shape || "round",
        tb.menu || "",
        cap,
        used,
        avail,
        pct,
        seatList || (en ? "No guests assigned" : "Chưa có khách"),
      ]);
    });

    seatingRows.push([
      "",
      en ? "TOTAL" : "TỔNG CỘNG",
      "",
      "",
      totalCap,
      totalUsed,
      totalAvail,
      totalCap > 0 ? `${Math.round((totalUsed / totalCap) * 100)}%` : "0%",
      "",
    ]);

    const unassignedGuests = guests.filter((g) => !guestToTableMap.has(g.id));
    if (unassignedGuests.length > 0) {
      seatingRows.push(
        [],
        [
          en
            ? `UNASSIGNED GUESTS (${unassignedGuests.length})`
            : `KHÁCH CHƯA XẾP BÀN (${unassignedGuests.length})`,
        ],
        en
          ? ["No.", "Guest Name", "Group", "RSVP Status", "Attendees"]
          : ["STT", "Họ và tên", "Nhóm khách", "Trạng thái RSVP", "Số người"]
      );
      unassignedGuests.forEach((g, idx) => {
        seatingRows.push([
          idx + 1,
          g.full_name || "",
          g.guest_groups?.name || "",
          formatRsvpStatus(g.rsvp_status, en),
          safeNumber(g.attending_count || 1),
        ]);
      });
    }

    appendSheet(
      wb,
      en ? "03_Seating_Chart" : "03_SoDoBanTiec",
      seatingRows,
      [6, 22, 12, 26, 12, 14, 12, 14, 56]
    );
    exportedSheets.push("seating");
    totalDataRows += tables.length;
  }

  // =========================================================================
  // SHEET 4: BUDGET & EXPENSES (THU-CHI)
  // =========================================================================
  if (included.has("budget")) {
    const categories = Array.isArray(budgetSummary.categories)
      ? budgetSummary.categories
      : [];

    const budgetRows = [
      [
        en
          ? "PART A — BUDGET BY CATEGORY"
          : "PHẦN A — PHÂN BỔ NGÂN SÁCH THEO DANH MỤC",
      ],
      en
        ? [
            "No.",
            "Category",
            "Planned Limit (VND)",
            "Effective Spent (VND)",
            "Paid (VND)",
            "Remaining (VND)",
            "Usage %",
            "Alert Status",
          ]
        : [
            "STT",
            "Danh mục ngân sách",
            "Hạn mức dự kiến (VNĐ)",
            "Chi tiêu hiệu lực (VNĐ)",
            "Đã thanh toán (VNĐ)",
            "Còn lại (VNĐ)",
            "Tỷ lệ dùng (%)",
            "Trạng thái cảnh báo",
          ],
    ];

    categories.forEach((cat, idx) => {
      budgetRows.push([
        idx + 1,
        cat.name || "",
        safeNumber(cat.planned_amount),
        safeNumber(cat.spentAmount),
        safeNumber(cat.paidAmount),
        safeNumber(cat.remainingAmount),
        `${Number(cat.usagePercent || 0)}%`,
        formatAlertLevel(cat.alertLevel, en),
      ]);
    });

    budgetRows.push([
      "",
      en ? "TOTAL BUDGET" : "TỔNG NGÂN SÁCH",
      safeNumber(budgetSummary.totalPlanned),
      totalSpent,
      totalPaid,
      safeNumber(budgetSummary.remainingBudget),
      `${Number(budgetSummary.usagePercent || 0)}%`,
      formatAlertLevel(budgetSummary.alertLevel, en),
    ]);

    budgetRows.push(
      [],
      [
        en
          ? "PART B — DETAILED EXPENSE LEDGER"
          : "PHẦN B — SỔ CHI TIẾT CÁC KHOẢN CHI",
      ],
      en
        ? [
            "No.",
            "Category",
            "Expense Title",
            "Vendor",
            "Estimated (VND)",
            "Actual (VND)",
            "Paid (VND)",
            "Remaining (VND)",
            "Due Date",
            "Payment Status",
          ]
        : [
            "STT",
            "Danh mục",
            "Tên khoản chi",
            "Nhà cung cấp",
            "Dự kiến (VNĐ)",
            "Thực tế (VNĐ)",
            "Đã thanh toán (VNĐ)",
            "Còn lại (VNĐ)",
            "Hạn thanh toán",
            "Trạng thái",
          ]
    );

    expenses.forEach((exp, idx) => {
      const effective = safeNumber(
        exp.effective_amount ||
          Math.max(
            safeNumber(exp.actual_amount) || safeNumber(exp.estimated_amount),
            safeNumber(exp.paid_amount)
          )
      );
      const paid = safeNumber(exp.paid_amount);
      budgetRows.push([
        idx + 1,
        exp.budget_categories?.name || "",
        exp.title || "",
        exp.vendors?.name || "",
        safeNumber(exp.estimated_amount),
        safeNumber(exp.actual_amount),
        paid,
        Math.max(0, effective - paid),
        formatDateText(exp.due_date, en),
        formatPaymentStatus(exp.payment_status, en),
      ]);
    });

    appendSheet(
      wb,
      en ? "04_Budget_Expenses" : "04_ThuChi_NganSach",
      budgetRows,
      [6, 24, 30, 24, 18, 18, 18, 18, 16, 18]
    );
    exportedSheets.push("budget");
    totalDataRows += expenses.length;
  }

  // =========================================================================
  // SHEET 5: GIFT LEDGER & VIETQR (SỔ VÀNG TIỀN MỪNG)
  // =========================================================================
  if (included.has("gifts")) {
    const giftRows = [
      en
        ? [
            "No.",
            "Giver Name",
            "Amount (VND)",
            "Wish / Note",
            "Status",
            "Recorded At",
          ]
        : [
            "STT",
            "Người gửi mừng cưới",
            "Số tiền mừng (VNĐ)",
            "Lời chúc / Ghi chú",
            "Trạng thái",
            "Thời gian ghi nhận",
          ],
    ];

    gifts.forEach((g, idx) => {
      giftRows.push([
        idx + 1,
        g.giver_name || "",
        safeNumber(g.amount),
        g.message || "",
        g.status === "confirmed"
          ? en
            ? "Confirmed"
            : "Đã xác nhận"
          : en
          ? "Pending"
          : "Chờ đối chiếu",
        formatDateTimeText(g.created_at, en),
      ]);
    });

    giftRows.push([
      "",
      en ? "TOTAL GIFT MONEY" : "TỔNG TIỀN MỪNG CƯỚI",
      totalGiftMoney,
      en
        ? `Confirmed: ${totalGiftConfirmed.toLocaleString("vi-VN")} VND`
        : `Đã xác nhận: ${totalGiftConfirmed.toLocaleString("vi-VN")} đ`,
      `${safeNumber(giftSummary.confirmedCount)}/${gifts.length}`,
      "",
    ]);

    if (giftAccounts.length > 0) {
      giftRows.push(
        [],
        [en ? "CONFIGURED VIETQR BANK ACCOUNTS" : "TÀI KHOẢN VIETQR NHẬN MỪNG CƯỚI"],
        en
          ? ["Bank Code", "Account Number", "Account Holder", "Enabled"]
          : ["Mã ngân hàng", "Số tài khoản", "Chủ tài khoản", "Trạng thái"]
      );
      giftAccounts.forEach((acc) => {
        giftRows.push([
          acc.bank_code || "",
          String(acc.account_number || ""),
          acc.account_name || "",
          acc.is_enabled
            ? en
              ? "Active"
              : "Đang bật"
            : en
            ? "Disabled"
            : "Đang tắt",
        ]);
      });
    }

    appendSheet(
      wb,
      en ? "05_Gift_Ledger" : "05_SoVang_TienMung",
      giftRows,
      [6, 28, 20, 44, 18, 22]
    );
    exportedSheets.push("gifts");
    totalDataRows += gifts.length;
  }

  // =========================================================================
  // SHEET 6: CHECKLIST & VENDOR DEPOSIT REMINDERS
  // =========================================================================
  if (included.has("operations")) {
    const opsRows = [
      [en ? "PART A — WEDDING CHECKLIST" : "PHẦN A — CHECKLIST CÔNG VIỆC CƯỚI"],
      en
        ? [
            "No.",
            "Task Title",
            "Milestone",
            "Category",
            "Assignee",
            "Due Date",
            "Priority",
            "Status",
          ]
        : [
            "STT",
            "Tên công việc",
            "Mốc thời gian",
            "Hạng mục",
            "Người phụ trách",
            "Hạn chót",
            "Độ ưu tiên",
            "Trạng thái",
          ],
    ];

    tasks.forEach((task, idx) => {
      opsRows.push([
        idx + 1,
        task.title || "",
        task.milestone || "",
        task.category || "",
        task.assignee?.full_name || task.assignee?.email || "",
        formatDateText(task.due_date, en),
        task.priority || "medium",
        formatTaskStatus(task.status, en),
      ]);
    });

    opsRows.push(
      [],
      [
        en
          ? "PART B — VENDOR CONTRACTS & DEPOSIT REMINDERS"
          : "PHẦN B — ĐỐI TÁC & LỊCH NHẮC ĐẶT CỌC",
      ],
      en
        ? [
            "No.",
            "Vendor Name",
            "Service Category",
            "Phone",
            "Status",
            "Contract Value (VND)",
            "Paid (VND)",
            "Remaining (VND)",
            "Next Due Date",
          ]
        : [
            "STT",
            "Tên nhà cung cấp",
            "Danh mục dịch vụ",
            "Số điện thoại",
            "Trạng thái",
            "Giá trị HĐ (VNĐ)",
            "Đã thanh toán (VNĐ)",
            "Còn phải trả (VNĐ)",
            "Hạn cọc / kế tiếp",
          ]
    );

    vendors.forEach((v, idx) => {
      opsRows.push([
        idx + 1,
        v.name || "",
        v.service_categories?.name || "",
        v.phone || "",
        v.status || "",
        safeNumber(v.paymentSummary?.contractValue),
        safeNumber(v.paymentSummary?.totalPaid),
        safeNumber(v.paymentSummary?.totalRemaining),
        formatDateText(v.paymentSummary?.nextDueDate, en),
      ]);
    });

    if (reminders.length > 0) {
      opsRows.push(
        [],
        [
          en
            ? `URGENT DEPOSIT / PAYMENT ALERTS (${reminders.length})`
            : `CẢNH BÁO HẠN CỌC & THANH TOÁN SẮP TỚI (${reminders.length})`,
        ],
        en
          ? ["Vendor", "Payment Item", "Due Date", "Remaining (VND)", "Urgency"]
          : ["Nhà cung cấp", "Khoản thanh toán", "Hạn chót", "Còn thiếu (VNĐ)", "Mức độ"]
      );
      reminders.forEach((r) => {
        opsRows.push([
          r.vendorName || "",
          r.title || "",
          formatDateText(r.dueDate, en),
          safeNumber(r.remainingAmount),
          r.urgency || "",
        ]);
      });
    }

    appendSheet(
      wb,
      en ? "06_Checklist_Vendors" : "06_Checklist_NCC",
      opsRows,
      [6, 32, 18, 20, 22, 18, 18, 18, 18]
    );
    exportedSheets.push("operations");
    totalDataRows += tasks.length + vendors.length;
  }

  const safeSlug = String(wedding?.slug || coupleTitle || "everwedding")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const dateStamp = new Date().toISOString().slice(0, 10);
  const resolvedFilename =
    filename ||
    (en
      ? `everwedding-master-report-${safeSlug || "wedding"}-${dateStamp}.xlsx`
      : `everwedding-bao-cao-tong-hop-${safeSlug || "cuoi"}-${dateStamp}.xlsx`);

  XLSX.writeFile(wb, resolvedFilename);

  const endedAt =
    typeof performance !== "undefined" ? performance.now() : Date.now();
  const durationMs = Math.max(1, Math.round(endedAt - startedAt));

  return {
    filename: resolvedFilename,
    sheetsCount: exportedSheets.length,
    exportedSheets,
    totalDataRows,
    durationMs,
  };
}
