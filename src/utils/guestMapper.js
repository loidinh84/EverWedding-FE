const TAG_TRANSLATIONS = [
  { vi: "Bạn bè", en: "Friends" },
  { vi: "Bạn thân", en: "Close Friends" },
  { vi: "Bạn đại học", en: "College Friends" },
  { vi: "Đồng nghiệp", en: "Colleagues" },
  { vi: "Họ hàng", en: "Relatives" },
  { vi: "Gia đình", en: "Family" },
  { vi: "Phù dâu", en: "Bridesmaid" },
  { vi: "Phù rể", en: "Groomsman" },
];

export function normalizeRsvpCode(status) {
  const v = String(status || "").trim().toLowerCase();
  if (
    v === "attending" ||
    v === "accepted" ||
    v === "confirmed" ||
    v === "yes" ||
    v === "có" ||
    v.includes("tham dự")
  ) {
    return "attending";
  }
  if (
    v === "declined" ||
    v === "no" ||
    v === "not attending" ||
    v === "không" ||
    v.includes("từ chối")
  ) {
    return "declined";
  }
  return "pending";
}

export function normalizeSideCode(side) {
  const v = String(side || "").trim().toLowerCase();
  if (v === "bride" || v.includes("gái") || v.includes("bride")) {
    return "bride";
  }
  if (
    v === "both" ||
    v === "mutual" ||
    v.includes("bạn") ||
    v.includes("friend") ||
    v.includes("cả hai") ||
    v.includes("both")
  ) {
    return "both";
  }
  return "groom";
}

export function getRsvpLabel(status, language = "vi") {
  const code = normalizeRsvpCode(status);
  const isEnglish = language === "en";
  if (code === "attending") return isEnglish ? "Attending" : "Tham dự";
  if (code === "declined") return isEnglish ? "Declined" : "Từ chối";
  return isEnglish ? "Pending" : "Chờ phản hồi";
}

export function getSideLabel(side, language = "vi") {
  const code = normalizeSideCode(side);
  const isEnglish = language === "en";
  if (code === "bride") return isEnglish ? "Bride's Side" : "Nhà gái";
  if (code === "both") return isEnglish ? "Friends" : "Bạn bè";
  return isEnglish ? "Groom's Side" : "Nhà trai";
}

export function getTagLabel(tag, language = "vi") {
  const raw = String(tag || "").trim();
  const isEnglish = language === "en";
  if (!raw) return isEnglish ? "Friends" : "Bạn bè";
  const lower = raw.toLowerCase();
  const match = TAG_TRANSLATIONS.find(
    (entry) => entry.vi.toLowerCase() === lower || entry.en.toLowerCase() === lower
  );
  if (match) {
    return isEnglish ? match.en : match.vi;
  }
  return raw;
}

export function getUnassignedTableLabel(language = "vi") {
  return language === "en" ? "Unassigned" : "Chưa xếp bàn";
}

export function isUnassignedTableName(tableName) {
  const normalized = String(tableName || "").trim().toLowerCase();
  return !normalized || normalized === "chưa xếp bàn" || normalized === "unassigned";
}

export function mapDbRsvpToUi(status, language = "vi") {
  return getRsvpLabel(status, language);
}

export function mapUiRsvpToDb(rsvp) {
  const code = normalizeRsvpCode(rsvp);
  if (code === "attending") return "accepted";
  if (code === "declined") return "declined";
  return "pending";
}

export function splitFullName(fullName = "") {
  const parts = String(fullName).trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) {
    return { lastName: "", firstName: parts[0] || "" };
  }
  return {
    lastName: parts.slice(0, -1).join(" "),
    firstName: parts[parts.length - 1],
  };
}

export function normalizePhoneKey(phone = "") {
  let digits = String(phone || "").replace(/[^\d+]/g, "");
  if (!digits) return "";
  if (digits.startsWith("+84")) {
    digits = `0${digits.slice(3)}`;
  } else if (digits.startsWith("84") && digits.length >= 11) {
    digits = `0${digits.slice(2)}`;
  }
  digits = digits.replace(/\D/g, "");
  if (digits.length === 9 && !digits.startsWith("0")) {
    digits = `0${digits}`;
  }
  return digits;
}

export function normalizeNameKey(fullName = "") {
  return String(fullName || "")
    .normalize("NFC")
    .trim()
    .replace(/\s+/g, " ")
    .toLocaleLowerCase("vi-VN");
}

export function mapDbGuestsToUi(dbGuests = [], guestMetaById = {}, language = "vi") {
  return dbGuests.map((row) => {
    const meta = guestMetaById[row.id] || {};
    const { lastName, firstName } = splitFullName(row.full_name);
    const sideCode = normalizeSideCode(meta.side || row.group?.side || "groom");
    const rsvpCode = normalizeRsvpCode(row.rsvp_status);
    const rawTag = meta.tag || row.group?.name || "Bạn bè";
    const tableName = isUnassignedTableName(meta.tableName)
      ? getUnassignedTableLabel(language)
      : meta.tableName;

    return {
      id: row.id,
      fullName: row.full_name,
      lastName: meta.lastName ?? lastName,
      firstName: meta.firstName ?? firstName,
      sideCode,
      side: getSideLabel(sideCode, language),
      phone: row.phone || "",
      email: row.email || "",
      address: meta.address || "",
      rsvpCode,
      rsvp: mapDbRsvpToUi(rsvpCode, language),
      companions: Number(row.max_companions) || 0,
      rawTag,
      tag: getTagLabel(rawTag, language),
      tableId: meta.tableId || "",
      tableName,
      inviteToken: row.invite_token || "",
    };
  });
}

export function mapExcelGuestToCreatePayload(item, weddingId) {
  const fullName =
    String(item?.fullName || "").trim() ||
    `${item?.lastName || ""} ${item?.firstName || ""}`.trim();
  const normalizedPhone = normalizePhoneKey(item?.phone);
  const sideCode = normalizeSideCode(item?.sideCode || item?.side);
  const rsvpCode = normalizeRsvpCode(item?.rsvpCode || item?.rsvp);

  return {
    payload: {
      wedding_id: weddingId,
      full_name: fullName,
      phone: normalizedPhone || null,
      email: String(item?.email || "").trim() || null,
      max_companions: Math.min(10, Math.max(0, Number(item?.companions) || 0)),
    },
    dbRsvpStatus: mapUiRsvpToDb(rsvpCode),
    meta: {
      lastName: item?.lastName || "",
      firstName: item?.firstName || "",
      side: sideCode,
      address: item?.address || "",
      tag: item?.rawTag || item?.tag || "Bạn bè",
      tableId: "",
      tableName: "",
    },
  };
}

export function mapUiGuestToPrintRow(guest, index = 0, language = "vi") {
  const fullName =
    `${guest?.lastName || ""} ${guest?.firstName || ""}`.trim() ||
    String(guest?.fullName || "").trim();
  const rsvpCode = normalizeRsvpCode(guest?.rsvpCode || guest?.rsvp);
  const sideCode = normalizeSideCode(guest?.sideCode || guest?.side);
  const isDeclined = rsvpCode === "declined";
  const companions = isDeclined ? 0 : Math.max(0, Number(guest?.companions) || 0);
  const tableLabel = isUnassignedTableName(guest?.tableName)
    ? getUnassignedTableLabel(language)
    : guest.tableName;

  if (language === "en") {
    return {
      No: index + 1,
      "Full Name": fullName,
      "Family Side": getSideLabel(sideCode, "en"),
      Phone: guest?.phone || "",
      Email: guest?.email || "",
      Address: guest?.address || "",
      Group: getTagLabel(guest?.rawTag || guest?.tag || "Bạn bè", "en"),
      Table: tableLabel,
      "RSVP Status": getRsvpLabel(rsvpCode, "en"),
      Companions: companions,
      "Total Guests": isDeclined ? 0 : 1 + companions,
      "Check-in": "[ ]",
      Notes: "",
    };
  }

  return {
    STT: index + 1,
    "Họ và tên": fullName,
    "Phía gia đình": getSideLabel(sideCode, "vi"),
    "Số điện thoại": guest?.phone || "",
    Email: guest?.email || "",
    "Địa chỉ": guest?.address || "",
    "Phân loại": getTagLabel(guest?.rawTag || guest?.tag || "Bạn bè", "vi"),
    "Bàn tiệc": tableLabel,
    "Xác nhận RSVP": getRsvpLabel(rsvpCode, "vi"),
    "Người đi cùng": companions,
    "Tổng số người": isDeclined ? 0 : 1 + companions,
    "Check-in": "[ ]",
    "Ghi chú": "",
  };
}
