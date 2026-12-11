export function mapDbRsvpToUi(status) {
  if (status === "attending" || status === "accepted") return "Tham dự";
  if (status === "declined") return "Từ chối";
  return "Chờ phản hồi";
}

export function mapUiRsvpToDb(rsvp) {
  if (rsvp === "Tham dự") return "accepted";
  if (rsvp === "Từ chối") return "declined";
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

export function mapDbGuestsToUi(dbGuests = [], guestMetaById = {}) {
  return dbGuests.map((row) => {
    const meta = guestMetaById[row.id] || {};
    const { lastName, firstName } = splitFullName(row.full_name);
    return {
      id: row.id,
      fullName: row.full_name,
      lastName: meta.lastName ?? lastName,
      firstName: meta.firstName ?? firstName,
      side: meta.side || (row.group?.side === "bride" ? "Nhà gái" : "Nhà trai"),
      phone: row.phone || "",
      email: row.email || "",
      address: meta.address || "",
      rsvp: mapDbRsvpToUi(row.rsvp_status),
      companions: Number(row.max_companions) || 0,
      tag: meta.tag || row.group?.name || "Bạn bè",
      tableId: meta.tableId || "",
      tableName: meta.tableName || "Chưa xếp bàn",
      inviteToken: row.invite_token || "",
    };
  });
}

export function mapExcelGuestToCreatePayload(item, weddingId) {
  const fullName =
    String(item?.fullName || "").trim() ||
    `${item?.lastName || ""} ${item?.firstName || ""}`.trim();
  const normalizedPhone = normalizePhoneKey(item?.phone);

  return {
    payload: {
      wedding_id: weddingId,
      full_name: fullName,
      phone: normalizedPhone || null,
      email: String(item?.email || "").trim() || null,
      max_companions: Math.min(10, Math.max(0, Number(item?.companions) || 0)),
    },
    dbRsvpStatus: mapUiRsvpToDb(item?.rsvp),
    meta: {
      lastName: item?.lastName || "",
      firstName: item?.firstName || "",
      side: item?.side || "Nhà trai",
      address: item?.address || "",
      tag: item?.tag || "Bạn bè",
      tableId: "",
      tableName: "Chưa xếp bàn",
    },
  };
}

export function mapUiGuestToPrintRow(guest, index = 0) {
  const fullName =
    `${guest?.lastName || ""} ${guest?.firstName || ""}`.trim() ||
    String(guest?.fullName || "").trim();
  const isDeclined = guest?.rsvp === "Từ chối";
  const companions = isDeclined ? 0 : Math.max(0, Number(guest?.companions) || 0);

  return {
    STT: index + 1,
    "Họ và tên": fullName,
    "Phía gia đình": guest?.side || "Nhà trai",
    "Số điện thoại": guest?.phone || "",
    Email: guest?.email || "",
    "Địa chỉ": guest?.address || "",
    "Phân loại": guest?.tag || "Bạn bè",
    "Bàn tiệc": guest?.tableName || "Chưa xếp bàn",
    "Xác nhận RSVP": guest?.rsvp || "Chờ phản hồi",
    "Người đi cùng": companions,
    "Tổng số người": isDeclined ? 0 : 1 + companions,
    "Check-in": "[ ]",
    "Ghi chú": "",
  };
}
